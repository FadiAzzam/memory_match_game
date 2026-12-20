import { describe, expect, it } from "vitest";
import { createGame, gameReducer, isWon, settleForResume, type GameState } from "./engine";

// Layout used by most tests: symbol 0 at cards 0 and 2, symbol 1 at cards 1 and 3.
const LAYOUT = [0, 1, 0, 1];

function flip(state: GameState, ...indices: number[]): GameState {
  return indices.reduce((s, index) => gameReducer(s, { type: "flip", index }), state);
}

function revealedUnmatched(state: GameState): number {
  return state.cards.filter((c) => c.state === "revealed").length;
}

describe("createGame", () => {
  it("starts with every card hidden", () => {
    const game = createGame(LAYOUT);
    expect(game.cards.every((c) => c.state === "hidden")).toBe(true);
    expect(game.totalPairs).toBe(2);
    expect(game.moves).toBe(0);
  });

  it("rejects layouts where a symbol does not appear exactly twice", () => {
    expect(() => createGame([0, 0, 0, 1])).toThrow();
    expect(() => createGame([0, 1, 2])).toThrow();
    expect(() => createGame([])).toThrow();
  });
});

describe("flipping cards", () => {
  it("matches two equal cards and counts one move", () => {
    const game = flip(createGame(LAYOUT), 0, 2);
    expect(game.cards[0]?.state).toBe("matched");
    expect(game.cards[2]?.state).toBe("matched");
    expect(game.moves).toBe(1);
    expect(game.matchedPairs).toBe(1);
    expect(game.lastEvent).toMatchObject({ kind: "match", won: false });
  });

  it("keeps a mismatch visible until hideMismatch is sent", () => {
    const game = flip(createGame(LAYOUT), 0, 1);
    expect(game.pendingMismatch).toBe(true);
    expect(revealedUnmatched(game)).toBe(2);
    expect(game.lastEvent.kind).toBe("mismatch");

    const hidden = gameReducer(game, { type: "hideMismatch", mismatchId: game.mismatchId });
    expect(revealedUnmatched(hidden)).toBe(0);
    expect(hidden.pendingMismatch).toBe(false);
  });

  it("ignores clicks on face-up or matched cards", () => {
    const one = flip(createGame(LAYOUT), 0);
    expect(flip(one, 0)).toBe(one);
    const matched = flip(createGame(LAYOUT), 0, 2);
    expect(flip(matched, 2)).toBe(matched);
  });

  it("ignores out-of-range indices", () => {
    const game = createGame(LAYOUT);
    expect(flip(game, 99)).toBe(game);
  });

  it("wins only when every pair is matched", () => {
    const game = flip(createGame(LAYOUT), 0, 2, 1, 3);
    expect(isWon(game)).toBe(true);
    expect(game.lastEvent).toMatchObject({ kind: "match", won: true });
    expect(game.moves).toBe(2);
    // Further input after winning is ignored.
    expect(flip(game, 0)).toBe(game);
  });

  it("tracks combos and resets them on a mismatch", () => {
    const layout = [0, 0, 1, 1, 2, 3, 2, 3];
    let game = flip(createGame(layout), 0, 1, 2, 3);
    expect(game.combo).toBe(2);
    game = flip(game, 4, 5); // mismatch
    expect(game.combo).toBe(0);
    expect(game.bestCombo).toBe(2);
  });
});

describe("regressions from the 2023 prototype", () => {
  it("never shows more than two unmatched cards, even with rapid clicking", () => {
    // The old version let players flip every card during the 1 s mismatch delay.
    const layout = [0, 1, 2, 3, 0, 1, 2, 3];
    let game = createGame(layout);
    for (let i = 0; i < layout.length; i++) {
      game = flip(game, i);
      expect(revealedUnmatched(game)).toBeLessThanOrEqual(2);
    }
  });

  it("cannot be won by clicking every card in order", () => {
    // The old version counted a level as done when all cards were *flipped*.
    const layout = [0, 1, 2, 3, 0, 1, 2, 3];
    let game = createGame(layout);
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < layout.length; i++) game = flip(game, i);
    }
    expect(isWon(game)).toBe(false);
  });

  it("flipping a new card hides a pending mismatch immediately", () => {
    let game = flip(createGame(LAYOUT), 0, 1); // mismatch
    game = flip(game, 2);
    expect(game.cards[0]?.state).toBe("hidden");
    expect(game.cards[1]?.state).toBe("hidden");
    expect(game.cards[2]?.state).toBe("revealed");
    expect(game.picks).toEqual([2]);
  });

  it("ignores a stale hide request from an older mismatch", () => {
    const layout = [0, 1, 2, 0, 1, 2];
    let game = flip(createGame(layout), 0, 1); // mismatch #1
    const staleId = game.mismatchId;
    game = flip(game, 2, 0); // hides #1, then mismatch #2 (2 vs 0)
    const after = gameReducer(game, { type: "hideMismatch", mismatchId: staleId });
    expect(after).toBe(game);
    expect(revealedUnmatched(after)).toBe(2);
  });
});

describe("settleForResume", () => {
  it("turns face-up unmatched cards back down but keeps matches and moves", () => {
    let game = flip(createGame([0, 0, 1, 2, 1, 2]), 0, 1, 2);
    game = settleForResume(game);
    expect(game.cards.map((c) => c.state)).toEqual(["matched", "matched", "hidden", "hidden", "hidden", "hidden"]);
    expect(game.moves).toBe(1);
    expect(game.picks).toEqual([]);
  });
});
