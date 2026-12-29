/** One reading of a speed at a moment, in bytes per second. */
export interface SpeedPoint {
  at: number;
  value: number;
  /** Upload at the same moment, where it is read. */
  up?: number;
}

/**
 * Turns real readings into a row of bars: the window is cut into `count` equal slices and each bar is the fastest
 * reading in its slice. A slice with no reading is `null`, so the chart shows an empty slot, never a made-up value.
 */
export function speedBars(points: readonly SpeedPoint[], now: number, windowMs: number, count: number): (number | null)[] {
  const bars: (number | null)[] = Array.from({ length: count }, () => null);
  const start = now - windowMs;
  for (const p of points) {
    if (p.at < start || p.at > now) continue;
    const i = Math.min(count - 1, Math.floor(((p.at - start) / windowMs) * count));
    bars[i] = Math.max(bars[i] ?? 0, p.value);
  }
  return bars;
}
