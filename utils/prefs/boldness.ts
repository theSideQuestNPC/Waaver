/** How bold the palette colours look, 0 (soft) to 100 (vivid). UI only; kept in the backup with the settings. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export const BOLDNESS_KEY = 'waaver.theme.boldness.v1';
/** Bolder than the plain palette from the start; 50 is the palette exactly as defined. */
export const DEFAULT_BOLDNESS = 75;

const listeners = new Set<() => void>();
let cache: number | null = null;

export function normaliseBoldness(raw: unknown): number {
  const n = typeof raw === 'string' ? Number(raw) : typeof raw === 'number' ? raw : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : DEFAULT_BOLDNESS;
}

/** The saturation multiplier for a boldness: 0 is 30% of the colour, 50 is as defined, 100 is 2.4 times as strong. */
export function boldnessFactor(boldness: number): number {
  const b = normaliseBoldness(boldness);
  return b <= 50 ? 0.3 + (b / 50) * 0.7 : 1 + ((b - 50) / 50) * 1.4;
}

export function getBoldness(): number {
  if (cache === null) {
    try {
      cache = normaliseBoldness(kvGet(BOLDNESS_KEY));
    } catch {
      cache = DEFAULT_BOLDNESS;
    }
  }
  return cache;
}

export function setBoldness(value: number): void {
  cache = normaliseBoldness(value);
  try {
    kvSet(BOLDNESS_KEY, String(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function resetBoldnessCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useBoldness(): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getBoldness,
    () => DEFAULT_BOLDNESS,
  );
}
