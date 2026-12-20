export type Stars = 1 | 2 | 3;

/**
 * Star rating from the number of moves (one move = two cards turned).
 * Calibrated with a simulated player who forgets about 10% of seen cards:
 * their median lands near the 3-star line, so 3 stars is reachable but earned.
 * Integer maths avoids floating-point surprises (1.8 * 5 !== 9 in floats).
 */
export function starThresholds(pairs: number): { three: number; two: number } {
  return { three: Math.ceil((pairs * 18) / 10), two: Math.ceil((pairs * 26) / 10) };
}

export function starsFor(moves: number, pairs: number): Stars {
  const { three, two } = starThresholds(pairs);
  if (moves <= three) return 3;
  if (moves <= two) return 2;
  return 1;
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
