import type { GameState } from "../game/engine";
import { LEVELS } from "../game/levels";
import type { Stars } from "../game/scoring";

/**
 * Everything the game remembers lives in one versioned JSON object in
 * localStorage on the player's own device. Nothing is sent to a server.
 */

export type ThemeSetting = "system" | "light" | "dark";

export interface Settings {
  readonly sound: boolean;
  readonly haptics: boolean;
  readonly theme: ThemeSetting;
}

export interface LevelRecord {
  readonly stars: Stars;
  readonly bestMoves: number;
  readonly bestTimeMs: number;
}

export interface DailyRecord {
  readonly stars: Stars;
  readonly moves: number;
  readonly timeMs: number;
}

export interface DailyInProgress {
  readonly day: number;
  readonly game: GameState;
  readonly elapsedMs: number;
}

export interface SaveData {
  readonly version: 1;
  readonly levels: Readonly<Record<string, LevelRecord>>;
  readonly daily: {
    readonly results: Readonly<Record<string, DailyRecord>>;
    readonly inProgress: DailyInProgress | null;
  };
  readonly challenge: { readonly bestScore: number; readonly bestRound: number; readonly runs: number };
  readonly settings: Settings;
}

export const SAVE_KEY = "pairs-game.save";

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  levels: {},
  daily: { results: {}, inProgress: null },
  challenge: { bestScore: 0, bestRound: 0, runs: 0 },
  settings: { sound: true, haptics: true, theme: "system" },
};

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
const isStars = (value: unknown): value is Stars => value === 1 || value === 2 || value === 3;

function isGameState(value: unknown): value is GameState {
  if (!isObject(value) || !Array.isArray(value.cards) || !Array.isArray(value.picks)) return false;
  const cardsOk = value.cards.every(
    (c: unknown) =>
      isObject(c) && isCount(c.id) && isCount(c.symbol) && (c.state === "hidden" || c.state === "revealed" || c.state === "matched"),
  );
  return (
    cardsOk &&
    value.cards.length > 0 &&
    isCount(value.moves) &&
    isCount(value.matchedPairs) &&
    isCount(value.totalPairs) &&
    value.totalPairs * 2 === value.cards.length &&
    isCount(value.combo) &&
    isCount(value.bestCombo) &&
    isCount(value.mismatchId) &&
    isCount(value.eventSeq) &&
    typeof value.pendingMismatch === "boolean"
  );
}

function parseRecords<T>(value: unknown, check: (r: Json) => boolean): Record<string, T> {
  if (!isObject(value)) return {};
  const out: Record<string, T> = {};
  for (const [key, record] of Object.entries(value)) {
    if (isObject(record) && check(record)) out[key] = record as T;
  }
  return out;
}

/** Turns whatever is stored into valid SaveData; bad or missing parts fall back to defaults. */
export function parseSave(raw: string | null): SaveData {
  if (!raw) return DEFAULT_SAVE;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_SAVE;
  }
  if (!isObject(data) || data.version !== 1) return DEFAULT_SAVE;

  const daily = isObject(data.daily) ? data.daily : {};
  const progress = daily.inProgress;
  const challenge = isObject(data.challenge) ? data.challenge : {};
  const settings = isObject(data.settings) ? data.settings : {};

  return {
    version: 1,
    levels: parseRecords<LevelRecord>(data.levels, (r) => isStars(r.stars) && isCount(r.bestMoves) && isCount(r.bestTimeMs)),
    daily: {
      results: parseRecords<DailyRecord>(daily.results, (r) => isStars(r.stars) && isCount(r.moves) && isCount(r.timeMs)),
      inProgress:
        isObject(progress) && Number.isInteger(progress.day) && isCount(progress.elapsedMs) && isGameState(progress.game)
          ? (progress as unknown as DailyInProgress)
          : null,
    },
    challenge: {
      bestScore: isCount(challenge.bestScore) ? challenge.bestScore : 0,
      bestRound: isCount(challenge.bestRound) ? challenge.bestRound : 0,
      runs: isCount(challenge.runs) ? challenge.runs : 0,
    },
    settings: {
      sound: typeof settings.sound === "boolean" ? settings.sound : DEFAULT_SAVE.settings.sound,
      haptics: typeof settings.haptics === "boolean" ? settings.haptics : DEFAULT_SAVE.settings.haptics,
      theme: settings.theme === "light" || settings.theme === "dark" ? settings.theme : "system",
    },
  };
}

// ---- Pure update helpers (easy to test) ----

export function withLevelResult(save: SaveData, levelId: string, result: LevelRecord): SaveData {
  const previous = save.levels[levelId];
  const record: LevelRecord = previous
    ? {
        stars: Math.max(previous.stars, result.stars) as Stars,
        bestMoves: Math.min(previous.bestMoves, result.bestMoves),
        bestTimeMs: Math.min(previous.bestTimeMs, result.bestTimeMs),
      }
    : result;
  return { ...save, levels: { ...save.levels, [levelId]: record } };
}

/** Only the first completed attempt of a day counts; later calls are ignored. */
export function withDailyResult(save: SaveData, day: number, result: DailyRecord): SaveData {
  if (save.daily.results[day]) return save;
  return { ...save, daily: { results: { ...save.daily.results, [day]: result }, inProgress: null } };
}

export function withDailyProgress(save: SaveData, progress: DailyInProgress | null): SaveData {
  return { ...save, daily: { ...save.daily, inProgress: progress } };
}

export function withChallengeRun(save: SaveData, score: number, round: number): SaveData {
  return {
    ...save,
    challenge: {
      bestScore: Math.max(save.challenge.bestScore, score),
      bestRound: Math.max(save.challenge.bestRound, round),
      runs: save.challenge.runs + 1,
    },
  };
}

// ---- Derived values ----

/** Nothing played yet: the game opens straight into the first level. */
export function isNewPlayer(save: SaveData): boolean {
  return Object.keys(save.levels).length === 0 && Object.keys(save.daily.results).length === 0 && save.challenge.runs === 0 && save.daily.inProgress === null;
}

export function isLevelUnlocked(save: SaveData, index: number): boolean {
  if (index <= 0) return true;
  const previous = LEVELS[index - 1];
  return previous !== undefined && save.levels[previous.id] !== undefined;
}

/** The level the Play button should open: the first unlocked, unfinished one. */
export function nextLevelIndex(save: SaveData): number {
  const open = LEVELS.find((level) => isLevelUnlocked(save, level.index) && !save.levels[level.id]);
  return open ? open.index : LEVELS.length - 1;
}

export function totalStars(save: SaveData): number {
  return Object.values(save.levels).reduce((sum, record) => sum + record.stars, 0);
}

/** Consecutive days played, ending today (or yesterday if today is still open). */
export function dailyStreak(save: SaveData, today: number): number {
  const played = (day: number) => save.daily.results[day] !== undefined;
  let day = played(today) ? today : today - 1;
  let streak = 0;
  while (played(day)) {
    streak++;
    day--;
  }
  return streak;
}

export function bestDailyStreak(save: SaveData): number {
  const days = Object.keys(save.daily.results)
    .map(Number)
    .filter(Number.isInteger)
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && days[i - 1] === day - 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}
