/**
 * Decides when a full-screen ad may be shown. All pacing rules live here so
 * they can be tuned from real data without touching game code. Ads are only
 * ever requested at natural breaks (between levels or rounds), never mid-board.
 */

export interface AdPacingConfig {
  /** No ads during the first minutes of a session. */
  readonly graceMs: number;
  /** Minimum time between two full-screen ads. */
  readonly minIntervalMs: number;
  /** Completed boards needed between two full-screen ads. */
  readonly boardsBetweenBreaks: number;
}

export const DEFAULT_AD_PACING: AdPacingConfig = {
  graceMs: 3 * 60_000,
  minIntervalMs: 3 * 60_000,
  boardsBetweenBreaks: 3,
};

export interface AdPacer {
  recordBoardCompleted(): void;
  shouldBreak(now: number): boolean;
  recordBreak(now: number): void;
}

export function createAdPacer(sessionStart: number, config: AdPacingConfig = DEFAULT_AD_PACING): AdPacer {
  let boardsSinceBreak = 0;
  let lastBreakAt: number | null = null;
  return {
    recordBoardCompleted() {
      boardsSinceBreak++;
    },
    shouldBreak(now) {
      if (now - sessionStart < config.graceMs) return false;
      if (boardsSinceBreak < config.boardsBetweenBreaks) return false;
      return lastBreakAt === null || now - lastBreakAt >= config.minIntervalMs;
    },
    recordBreak(now) {
      lastBreakAt = now;
      boardsSinceBreak = 0;
    },
  };
}
