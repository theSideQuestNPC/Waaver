/** How speeds are written everywhere in the app: bytes (MB/s), bits (Mbps) or binary bytes (MiB/s). */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export type SpeedUnit = 'bytes' | 'bits' | 'binary';

export const SPEED_UNIT_KEY = 'waaver.speedUnit.v1';
export const SPEED_UNITS: readonly SpeedUnit[] = ['bytes', 'bits', 'binary'];

const listeners = new Set<() => void>();
let cache: SpeedUnit | null = null;

function isUnit(v: unknown): v is SpeedUnit {
  return v === 'bytes' || v === 'bits' || v === 'binary';
}

/** Bytes unless the user chose another. Read on every format, so it must stay cheap. */
export function getSpeedUnit(): SpeedUnit {
  if (cache !== null) return cache;
  let saved: unknown = null;
  try {
    saved = kvGet(SPEED_UNIT_KEY);
  } catch {
    saved = null;
  }
  cache = isUnit(saved) ? saved : 'bytes';
  return cache;
}

export function setSpeedUnit(unit: SpeedUnit): void {
  if (!isUnit(unit)) return;
  cache = unit;
  try {
    kvSet(SPEED_UNIT_KEY, unit);
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

/** Forgets the cached value so the next read comes from storage again (a restored backup, or a test). */
export function resetSpeedUnitCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

/** Subscribe a component to the unit, so its speed text rewrites when the choice changes. */
export function useSpeedUnit(): [SpeedUnit, (unit: SpeedUnit) => void] {
  const unit = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSpeedUnit,
    getSpeedUnit,
  );
  return [unit, setSpeedUnit];
}
