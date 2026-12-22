/**
 * Steady speed and time-left helpers.
 * Pure functions with no imports so Node can run them directly in tests.
 */

/** Time constant of the speed moving average. */
export const TAU_MS = 5000;
/** A longer gap between samples (app was in the background) resets the average. */
export const RESET_GAP_MS = 15_000;
/** Below this rate the time left is unknown. */
const MIN_ETA_BPS = 1024;

/** Exponential moving average of a rate. `prev` is null for the first sample. */
export function smoothRate(prev: number | null | undefined, sample: number, dtMs: number): number {
  const s = Number.isFinite(sample) && sample > 0 ? sample : 0;
  if (prev == null || !Number.isFinite(prev) || dtMs > RESET_GAP_MS) return s;
  if (dtMs <= 0) return prev;
  const alpha = 1 - Math.exp(-dtMs / TAU_MS);
  const next = prev + alpha * (s - prev);
  // The average never reaches 0 on its own. Below 1 B/s it reads "0 B/s" anyway, so it snaps to 0
  // and the row stops changing (and re-rendering) once the transfer is idle.
  return s === 0 && next < 1 ? 0 : next;
}

/** Seconds left, or -1 when the rate is under 1 KB/s. */
export function etaSecs(remainingBytes: number, smoothedBps: number): number {
  if (!Number.isFinite(smoothedBps) || smoothedBps < MIN_ETA_BPS) return -1;
  if (!Number.isFinite(remainingBytes) || remainingBytes <= 0) return 0;
  return Math.ceil(remainingBytes / smoothedBps);
}

const UNKNOWN = '—';
// Short on purpose: a row's left side shares one line with the percent, size and speed, and "under a minute left" got cut off.
const UNDER_MINUTE = '<1 min';
const OVER_DAY = 'over a day';
const DAY = 86_400;

type Band = 'under' | 'min' | 'hour' | 'day';

function bandOf(secs: number): Band {
  if (secs < 60) return 'under';
  if (secs < 59.5 * 60) return 'min';
  if (secs < DAY) return 'hour';
  return 'day';
}

function labelFor(secs: number): string {
  switch (bandOf(secs)) {
    case 'under':
      return UNDER_MINUTE;
    case 'min':
      return `${Math.max(1, Math.round(secs / 60))} min`;
    case 'hour': {
      const total = Math.min(24 * 60 - 5, Math.round(secs / 300) * 5);
      const h = Math.floor(total / 60);
      const m = total % 60;
      return m === 0 ? `${h} h` : `${h} h ${m} min`;
    }
    default:
      return OVER_DAY;
  }
}

/** The number of seconds a label stands for. NaN for the unknown dash. */
export function etaLabelSecs(label: string): number {
  if (label === UNDER_MINUTE) return 30;
  if (label === OVER_DAY) return DAY;
  const hm = /^(\d+) h(?: (\d+) min)?$/.exec(label);
  if (hm) return Number(hm[1]) * 3600 + Number(hm[2] ?? 0) * 60;
  const m = /^(\d+) min$/.exec(label);
  if (m) return Number(m[1]) * 60;
  return NaN;
}

/**
 * Time-left label in coarse steps. Pass the label shown last time: it is kept
 * while the new value is within 10% of what it stands for and in the same step.
 */
export function formatEta(secs: number, prevLabel: string | null | undefined): string {
  if (!Number.isFinite(secs) || secs < 0) return UNKNOWN;
  const next = labelFor(secs);
  if (!prevLabel || prevLabel === next) return next;
  const prevSecs = etaLabelSecs(prevLabel);
  if (!Number.isFinite(prevSecs)) return next;
  if (bandOf(prevSecs) !== bandOf(secs)) return next;
  return Math.abs(secs - prevSecs) <= prevSecs * 0.1 ? prevLabel : next;
}

export type EtaPhraseInput = {
  /** Bytes still to come, or null when the size isn't known. */
  remainingBytes: number | null;
  /** The speed now, smoothed (see smoothRate). */
  smoothedBps: number;
  /** Bytes are meant to be arriving: not paused, queued, done or failed. */
  running: boolean;
  /** Seconds since the last byte arrived while it is meant to be running, or null when unknown. */
  idleSecs?: number | null;
  /** The compact label shown last time ("12 min"), so a small wobble in speed doesn't change the words (see formatEta). */
  prevLabel?: string | null;
};

/**
 * The time left as a sentence: "12 minutes remaining", "About 1 hour 20 minutes", "Almost complete".
 * Only real numbers go in: remaining bytes over the download speed. Returns null when there is nothing to say
 * (paused, done, queued), "Calculating…" while the speed or the size isn't known yet, and "Waiting for data"
 * when it is meant to be running but nothing has arrived for a while.
 */
export function etaPhrase({ remainingBytes, smoothedBps, running, idleSecs, prevLabel }: EtaPhraseInput): string | null {
  if (!running) return null;
  if (remainingBytes != null && remainingBytes <= 0) return null;
  if (idleSecs != null && idleSecs >= 30) return 'Waiting for data';
  if (remainingBytes == null) return 'Calculating…';
  const secs = etaSecs(remainingBytes, smoothedBps);
  if (secs < 0) return 'Calculating…';
  if (secs < 10) return 'Almost complete';
  const s = etaLabelSecs(formatEta(secs, prevLabel ?? null));
  if (!Number.isFinite(s)) return 'Calculating…';
  if (s < 60) return 'Less than a minute remaining';
  if (s >= DAY) return 'More than a day remaining';
  if (s < 3600) {
    const m = Math.round(s / 60);
    return `${m} ${m === 1 ? 'minute' : 'minutes'} remaining`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  const hours = `${h} ${h === 1 ? 'hour' : 'hours'}`;
  return m === 0 ? `About ${hours}` : `About ${hours} ${m} ${m === 1 ? 'minute' : 'minutes'}`;
}
