import { isWon, type GameState } from "./engine";
import type { Rng } from "./rng";

/**
 * Hints (Levels mode only): a hidden pair is shown for a moment.
 * - Each hint adds HINT_MOVE_COST moves, so stars stay meaningful.
 * - The first hint on a board is free; after that a free hint returns after a
 *   cooldown ("wait"), or, where the platform supports it, right away for an
 *   optional rewarded ad ("watch"), with its own cooldown so ads are never
 *   watched back to back. Players always have a free option.
 */

export const HINT_MOVE_COST = 2;
export const HINT_PEEK_MS = 1400;
export const FREE_HINT_COOLDOWN_MS = 120_000;
export const REWARDED_HINT_COOLDOWN_MS = 60_000;

export interface HintHistory {
  /** When the last free hint was used on this board, or null. */
  readonly freeUsedAt: number | null;
  /** When the last ad-funded hint was used on this board, or null. */
  readonly rewardedUsedAt: number | null;
}

export const NO_HINTS_USED: HintHistory = { freeUsedAt: null, rewardedUsedAt: null };

export type HintOption =
  | { readonly kind: "free" }
  | { readonly kind: "rewarded" }
  | { readonly kind: "wait"; readonly readyInMs: number }
  | { readonly kind: "unavailable" };

export function hintOption(game: GameState, history: HintHistory, now: number, supportsRewarded: boolean): HintOption {
  if (isWon(game) || game.totalPairs - game.matchedPairs <= 1) return { kind: "unavailable" };
  const freeReadyAt = history.freeUsedAt === null ? now : history.freeUsedAt + FREE_HINT_COOLDOWN_MS;
  if (now >= freeReadyAt) return { kind: "free" };
  // `now` may lag the moment a hint was used by up to a clock tick; never show more than a full cooldown.
  if (!supportsRewarded) return { kind: "wait", readyInMs: Math.min(freeReadyAt - now, FREE_HINT_COOLDOWN_MS) };
  const rewardedReadyAt = history.rewardedUsedAt === null ? now : history.rewardedUsedAt + REWARDED_HINT_COOLDOWN_MS;
  if (now >= rewardedReadyAt) return { kind: "rewarded" };
  return { kind: "wait", readyInMs: Math.min(Math.min(freeReadyAt, rewardedReadyAt) - now, FREE_HINT_COOLDOWN_MS) };
}

/** A random pair whose two cards are both face down, or null if there is none. */
export function pickHintPair(game: GameState, rng: Rng): [number, number] | null {
  const positions = new Map<number, number[]>();
  game.cards.forEach((card, index) => {
    if (card.state !== "hidden") return;
    const list = positions.get(card.symbol) ?? [];
    list.push(index);
    positions.set(card.symbol, list);
  });
  const pairs = [...positions.values()].filter((list): list is [number, number] => list.length === 2);
  if (pairs.length === 0) return null;
  return pairs[Math.min(pairs.length - 1, Math.floor(rng() * pairs.length))] ?? null;
}
