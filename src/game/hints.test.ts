import { describe, expect, it } from "vitest";
import { createGame, gameReducer, type GameState } from "./engine";
import {
  FREE_HINT_COOLDOWN_MS,
  HINT_MOVE_COST,
  hintOption,
  NO_HINTS_USED,
  pickHintPair,
  REWARDED_HINT_COOLDOWN_MS,
} from "./hints";
import { seededRng } from "./rng";

// Symbols: 0 at cards 0+3, 1 at cards 1+4, 2 at cards 2+5.
const LAYOUT = [0, 1, 2, 0, 1, 2];
const flip = (state: GameState, ...indices: number[]) => indices.reduce((s, index) => gameReducer(s, { type: "flip", index }), state);

describe("hint action", () => {
  it("costs moves, records an event and leaves the cards face down", () => {
    const game = gameReducer(createGame(LAYOUT), { type: "hint", indices: [0, 3], cost: HINT_MOVE_COST });
    expect(game.moves).toBe(HINT_MOVE_COST);
    expect(game.lastEvent).toEqual({ kind: "hint", indices: [0, 3] });
    expect(game.cards.every((c) => c.state === "hidden")).toBe(true);
    expect(game.eventSeq).toBe(1);
  });

  it("ignores invalid hints", () => {
    const game = createGame(LAYOUT);
    expect(gameReducer(game, { type: "hint", indices: [0, 1], cost: 2 })).toBe(game); // not a pair
    expect(gameReducer(game, { type: "hint", indices: [0, 0], cost: 2 })).toBe(game);
    const matched = flip(game, 0, 3);
    expect(gameReducer(matched, { type: "hint", indices: [0, 3], cost: 2 })).toBe(matched); // already matched
  });
});

describe("pickHintPair", () => {
  it("only offers pairs whose two cards are both face down", () => {
    const game = flip(createGame(LAYOUT), 0, 3, 1); // pair 0 matched, card 1 face up
    for (let seed = 0; seed < 20; seed++) {
      expect(pickHintPair(game, seededRng(`s${seed}`))).toEqual([2, 5]);
    }
  });

  it("returns null when no pair is fully hidden", () => {
    const game = flip(createGame([0, 1, 0, 1]), 0, 2, 1);
    expect(pickHintPair(game, seededRng("x"))).toBeNull();
  });
});

describe("hintOption", () => {
  const game = createGame(LAYOUT);
  const t0 = 1_000_000;

  it("offers the first hint for free", () => {
    expect(hintOption(game, NO_HINTS_USED, t0, true)).toEqual({ kind: "free" });
  });

  it("without ads, the next hint is free after a cooldown", () => {
    const history = { freeUsedAt: t0, rewardedUsedAt: null };
    expect(hintOption(game, history, t0 + 1000, false)).toEqual({ kind: "wait", readyInMs: FREE_HINT_COOLDOWN_MS - 1000 });
    expect(hintOption(game, history, t0 + FREE_HINT_COOLDOWN_MS, false)).toEqual({ kind: "free" });
  });

  it("with ads, offers wait-or-watch and never back-to-back ads", () => {
    expect(hintOption(game, { freeUsedAt: t0, rewardedUsedAt: null }, t0 + 1000, true)).toEqual({ kind: "rewarded" });
    const afterAd = { freeUsedAt: t0, rewardedUsedAt: t0 + 1000 };
    expect(hintOption(game, afterAd, t0 + 2000, true)).toEqual({ kind: "wait", readyInMs: REWARDED_HINT_COOLDOWN_MS - 1000 });
    expect(hintOption(game, afterAd, t0 + 1000 + REWARDED_HINT_COOLDOWN_MS, true)).toEqual({ kind: "rewarded" });
  });

  it("is unavailable when only one pair is left or the board is solved", () => {
    const almost = flip(createGame(LAYOUT), 0, 3, 1, 4);
    expect(hintOption(almost, NO_HINTS_USED, t0, true)).toEqual({ kind: "unavailable" });
  });
});
