/** The two comparisons a transfer page's tiles make with the person's own history. Pure. */
import type { Slice } from './slice.ts';
import { isTimed } from './parts.ts';
import { dayNumber } from './time.ts';

export interface TileFacts {
  /** Bytes per second across every timed finish on record. Null with none. */
  usual: number | null;
  /** The fastest finish on record, bytes per second. */
  best: number | null;
  /** Downloaded in the last 7 days, and today. */
  week: number;
  today: number;
  /** The last 7 days' bytes, oldest first, today last. */
  days: number[];
}

/** `slice` must be the All range; `today` is a day number. */
export function tileFacts(slice: Pick<Slice, 'rows' | 'best' | 'dailyAll'>, today: number): TileFacts {
  let bytes = 0;
  let secs = 0;
  for (const r of slice.rows) {
    if (!isTimed(r)) continue;
    bytes += r.sessionBytes;
    secs += r.activeSecs;
  }
  const days = [0, 0, 0, 0, 0, 0, 0];
  for (const d of slice.dailyAll) {
    const age = today - dayNumber(d.day);
    if (age >= 0 && age < 7) days[6 - age] += d.downloaded;
  }
  return { usual: secs > 0 ? bytes / secs : null, best: slice.best.fastest?.value ?? null, week: days.reduce((a, b) => a + b, 0), today: days[6], days };
}
