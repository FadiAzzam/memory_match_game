import { describe, expect, it } from "vitest";
import { createBoardSymbols } from "./board";
import { roundDeckId, roundPairs, roundTimeMs, matchPoints, timeBonus } from "./challenge";
import { DAILY_PAIRS, dailyBoard, dailyDeckId, dailyNumber, msUntilNextDaily, shareText } from "./daily";
import { DECKS, getDeck } from "./decks";
import { CHAPTER_COUNT, LEVELS, LEVELS_PER_CHAPTER } from "./levels";
import { bestGrid } from "./layout";
import { seededRng, shuffle } from "./rng";
import { formatTime, starsFor } from "./scoring";

describe("rng", () => {
  it("is deterministic for the same seed", () => {
    const a = seededRng("abc");
    const b = seededRng("abc");
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("shuffle keeps every element and does not mutate the input", () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const result = shuffle(input, seededRng("x"));
    expect([...result].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("decks", () => {
  it("have unique ids and enough unique symbols for the largest board", () => {
    const maxPairs = Math.max(...LEVELS.map((l) => l.pairs), roundPairs(99), DAILY_PAIRS);
    expect(new Set(DECKS.map((d) => d.id)).size).toBe(DECKS.length);
    for (const deck of DECKS) {
      expect(deck.symbols.length).toBeGreaterThanOrEqual(maxPairs);
      expect(new Set(deck.symbols.map((s) => s.glyph)).size).toBe(deck.symbols.length);
      expect(new Set(deck.symbols.map((s) => s.name)).size).toBe(deck.symbols.length);
    }
  });

  it("never use emoji that need a variation selector", () => {
    for (const deck of DECKS) for (const symbol of deck.symbols) expect(symbol.glyph).not.toMatch(/\uFE0F/);
  });
});

describe("levels", () => {
  it("cover every chapter with a deck and stable unique ids", () => {
    expect(LEVELS).toHaveLength(CHAPTER_COUNT * LEVELS_PER_CHAPTER);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    LEVELS.forEach((level, i) => {
      expect(level.index).toBe(i);
      expect(() => getDeck(level.deckId)).not.toThrow();
      expect(level.pairs).toBeLessThanOrEqual(getDeck(level.deckId).symbols.length);
    });
  });

  it("start easy", () => {
    expect(LEVELS[0]?.pairs).toBe(2);
  });
});

describe("board", () => {
  it("places each chosen symbol exactly twice", () => {
    const symbols = createBoardSymbols(6, 16, seededRng("board"));
    expect(symbols).toHaveLength(12);
    const counts = new Map<number, number>();
    symbols.forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1));
    expect([...counts.values()].every((c) => c === 2)).toBe(true);
    expect(counts.size).toBe(6);
  });

  it("refuses impossible requests", () => {
    expect(() => createBoardSymbols(20, 16, seededRng("x"))).toThrow();
    expect(() => createBoardSymbols(0, 16, seededRng("x"))).toThrow();
  });
});

describe("scoring", () => {
  it("awards stars from move counts", () => {
    expect(starsFor(6, 6)).toBe(3); // perfect
    expect(starsFor(11, 6)).toBe(3); // ceil(1.8 * 6) = 11
    expect(starsFor(12, 6)).toBe(2);
    expect(starsFor(16, 6)).toBe(2); // ceil(2.6 * 6) = 16
    expect(starsFor(17, 6)).toBe(1);
    expect(starsFor(9, 5)).toBe(3); // 1.8 * 5 must be exactly 9
  });

  it("formats times as m:ss", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(61_999)).toBe("1:01");
    expect(formatTime(-5)).toBe("0:00");
  });
});

describe("daily challenge", () => {
  it("numbers days from the epoch in local time", () => {
    expect(dailyNumber(new Date(2026, 11, 1, 0, 1))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 1, 23, 59))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 20, 12))).toBe(20);
    expect(dailyNumber(new Date(2027, 0, 1, 8))).toBe(32);
  });

  it("gives every player the same board on the same day", () => {
    expect(dailyBoard(42)).toEqual(dailyBoard(42));
    expect(dailyBoard(42)).not.toEqual(dailyBoard(43));
    expect(dailyBoard(42)).toHaveLength(DAILY_PAIRS * 2);
    expect(() => getDeck(dailyDeckId(-3))).not.toThrow();
  });

  it("counts down to local midnight", () => {
    expect(msUntilNextDaily(new Date(2026, 11, 20, 23, 0, 0))).toBe(3_600_000);
  });

  it("builds a spoiler-free share text", () => {
    const text = shareText({ gameName: "Pairadise", day: 7, stars: 2, moves: 19, timeMs: 75_000 });
    expect(text).toBe("Pairadise · Daily #7\n⭐⭐☆ 19 moves · 1:15");
  });
});

describe("timed challenge", () => {
  it("grows boards, keeps time limits sensible and rotates decks", () => {
    expect(roundPairs(1)).toBe(3);
    expect(roundPairs(50)).toBe(15);
    for (let round = 1; round <= 30; round++) {
      expect(roundTimeMs(round)).toBeGreaterThanOrEqual(30_000);
      expect(() => getDeck(roundDeckId(round))).not.toThrow();
    }
    expect(roundTimeMs(20)).toBeLessThan(roundTimeMs(8));
  });

  it("scores combos and leftover time", () => {
    expect(matchPoints(1)).toBe(10);
    expect(matchPoints(3)).toBe(30);
    expect(matchPoints(12)).toBe(50);
    expect(timeBonus(12_900)).toBe(60);
    expect(timeBonus(-1)).toBe(0);
  });
});

describe("grid layout", () => {
  const options = { gap: 8, aspect: 0.8, maxCardWidth: 140 };

  it("fits the largest board on a small phone without overflow", () => {
    const layout = bestGrid(30, 360, 520, options);
    expect(layout.columns * layout.rows).toBeGreaterThanOrEqual(30);
    expect(layout.columns * layout.cardWidth + (layout.columns - 1) * 8).toBeLessThanOrEqual(360);
    expect(layout.rows * layout.cardHeight + (layout.rows - 1) * 8).toBeLessThanOrEqual(520);
    expect(layout.cardWidth).toBeGreaterThanOrEqual(55);
  });

  it("uses a square-ish arrangement for small boards on wide screens", () => {
    const layout = bestGrid(4, 1200, 700, options);
    expect(layout.cardWidth).toBe(140);
    expect(layout.rows).toBeLessThanOrEqual(2);
  });
});
