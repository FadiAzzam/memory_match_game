import { createBoardSymbols } from "./board";
import { DECKS } from "./decks";
import { seededRng } from "./rng";
import { formatTime, type Stars } from "./scoring";

/**
 * Daily Challenge: one board per calendar day, identical for every player,
 * so results can be compared and shared fairly. Uses the player's local date.
 */

/** Puzzle #1 is this date. Set it to the public launch date before launch. */
export const DAILY_EPOCH = { year: 2026, month: 12, day: 1 } as const;
export const DAILY_PAIRS = 10;

const DAY_MS = 86_400_000;

/** 1-based puzzle number for the given local date. */
export function dailyNumber(date: Date): number {
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const epoch = Date.UTC(DAILY_EPOCH.year, DAILY_EPOCH.month - 1, DAILY_EPOCH.day);
  return Math.floor((today - epoch) / DAY_MS) + 1;
}

export function dailyDeckId(day: number): string {
  const deck = DECKS[((day % DECKS.length) + DECKS.length) % DECKS.length];
  return (deck ?? DECKS[0]!).id;
}

export function dailyBoard(day: number): number[] {
  const deck = DECKS.find((d) => d.id === dailyDeckId(day))!;
  return createBoardSymbols(DAILY_PAIRS, deck.symbols.length, seededRng(`daily-${day}`));
}

/** Milliseconds until local midnight, when the next puzzle unlocks. */
export function msUntilNextDaily(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

export function shareText(options: {
  gameName: string;
  day: number;
  stars: Stars;
  moves: number;
  timeMs: number;
  url?: string;
}): string {
  const stars = "⭐".repeat(options.stars) + "☆".repeat(3 - options.stars);
  const lines = [
    `${options.gameName} · Daily #${options.day}`,
    `${stars} ${options.moves} moves · ${formatTime(options.timeMs)}`,
  ];
  if (options.url) lines.push(options.url);
  return lines.join("\n");
}
