import { describe, expect, it } from "vitest";
import { createGame } from "../game/engine";
import { LEVELS } from "../game/levels";
import {
  bestDailyStreak,
  dailyStreak,
  DEFAULT_SAVE,
  isLevelUnlocked,
  nextLevelIndex,
  parseSave,
  totalStars,
  withChallengeRun,
  withDailyProgress,
  withDailyResult,
  withLevelResult,
} from "./save";

const level = (i: number) => LEVELS[i]!.id;

describe("parseSave", () => {
  it("falls back to defaults for missing or corrupted data", () => {
    expect(parseSave(null)).toEqual(DEFAULT_SAVE);
    expect(parseSave("{not json")).toEqual(DEFAULT_SAVE);
    expect(parseSave(JSON.stringify({ version: 99 }))).toEqual(DEFAULT_SAVE);
  });

  it("keeps valid parts and drops invalid ones", () => {
    const raw = JSON.stringify({
      version: 1,
      levels: { [level(0)]: { stars: 3, bestMoves: 2, bestTimeMs: 4000 }, broken: { stars: 7 } },
      daily: { results: { 5: { stars: 2, moves: 20, timeMs: 60000 } }, inProgress: { day: 6, elapsedMs: 1, game: { cards: "x" } } },
      challenge: { bestScore: 120, bestRound: "3" },
      settings: { sound: false, theme: "neon" },
    });
    const save = parseSave(raw);
    expect(Object.keys(save.levels)).toEqual([level(0)]);
    expect(save.daily.results[5]?.moves).toBe(20);
    expect(save.daily.inProgress).toBeNull();
    expect(save.challenge).toEqual({ bestScore: 120, bestRound: 0, runs: 0 });
    expect(save.settings).toEqual({ sound: false, haptics: true, theme: "system" });
  });

  it("round-trips an in-progress daily game", () => {
    const save = withDailyProgress(DEFAULT_SAVE, { day: 3, elapsedMs: 5000, game: createGame([0, 1, 0, 1]) });
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });
});

describe("progress", () => {
  it("keeps the best stars, moves and time separately", () => {
    let save = withLevelResult(DEFAULT_SAVE, level(0), { stars: 2, bestMoves: 5, bestTimeMs: 9000 });
    save = withLevelResult(save, level(0), { stars: 1, bestMoves: 4, bestTimeMs: 12000 });
    expect(save.levels[level(0)]).toEqual({ stars: 2, bestMoves: 4, bestTimeMs: 9000 });
  });

  it("unlocks levels one after another", () => {
    expect(isLevelUnlocked(DEFAULT_SAVE, 0)).toBe(true);
    expect(isLevelUnlocked(DEFAULT_SAVE, 1)).toBe(false);
    const save = withLevelResult(DEFAULT_SAVE, level(0), { stars: 1, bestMoves: 9, bestTimeMs: 1 });
    expect(isLevelUnlocked(save, 1)).toBe(true);
    expect(nextLevelIndex(DEFAULT_SAVE)).toBe(0);
    expect(nextLevelIndex(save)).toBe(1);
    expect(totalStars(save)).toBe(1);
  });

  it("counts only the first daily result of a day", () => {
    let save = withDailyResult(DEFAULT_SAVE, 10, { stars: 1, moves: 30, timeMs: 1 });
    save = withDailyResult(save, 10, { stars: 3, moves: 10, timeMs: 1 });
    expect(save.daily.results[10]?.moves).toBe(30);
  });

  it("computes current and best daily streaks", () => {
    let save = DEFAULT_SAVE;
    for (const day of [1, 2, 3, 7, 8]) save = withDailyResult(save, day, { stars: 2, moves: 20, timeMs: 1 });
    expect(dailyStreak(save, 8)).toBe(2);
    expect(dailyStreak(save, 9)).toBe(2); // today not played yet: streak still alive
    expect(dailyStreak(save, 10)).toBe(0);
    expect(bestDailyStreak(save)).toBe(3);
  });

  it("tracks the best challenge run", () => {
    let save = withChallengeRun(DEFAULT_SAVE, 300, 4);
    save = withChallengeRun(save, 200, 5);
    expect(save.challenge).toEqual({ bestScore: 300, bestRound: 5, runs: 2 });
  });
});
