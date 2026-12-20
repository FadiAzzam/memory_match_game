/**
 * Timed Challenge: clear increasingly large boards before the clock runs out.
 * Consecutive matches build a combo; leftover time becomes bonus points.
 */

const ROUND_PAIRS = [3, 4, 6, 8, 10, 12, 12, 15] as const;
const MAX_COMBO_MULTIPLIER = 5;

export const CHALLENGE_DECK_ROTATION = ["fruits", "animals", "ocean", "nature", "food", "travel", "games", "studio"] as const;

/** Pairs for a 1-based round number; stays at 15 pairs after the last entry. */
export function roundPairs(round: number): number {
  const index = Math.min(Math.max(round, 1), ROUND_PAIRS.length) - 1;
  return ROUND_PAIRS[index] as number;
}

/** Time limit in milliseconds: generous for small boards, tighter later. */
export function roundTimeMs(round: number): number {
  const pairs = roundPairs(round);
  const extraRounds = Math.max(0, round - ROUND_PAIRS.length);
  const seconds = Math.max(30, 10 + pairs * 4 - extraRounds * 3);
  return seconds * 1000;
}

export function roundDeckId(round: number): string {
  return CHALLENGE_DECK_ROTATION[(Math.max(round, 1) - 1) % CHALLENGE_DECK_ROTATION.length] as string;
}

/** Points for a match, given the combo count *including* this match. */
export function matchPoints(combo: number): number {
  return 10 * Math.min(Math.max(combo, 1), MAX_COMBO_MULTIPLIER);
}

/** Bonus for finishing a round with time left: 5 points per whole second. */
export function timeBonus(remainingMs: number): number {
  return Math.floor(Math.max(0, remainingMs) / 1000) * 5;
}

/** Seconds granted when the player watches an optional rewarded ad. */
export const REWARDED_EXTRA_MS = 15_000;
