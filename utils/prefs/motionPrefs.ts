/** Three looks-and-feel switches: shapes that turn, items that pop in, and a dock that shrinks while you scroll. UI only. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export interface MotionPrefs {
  /** Master switch. Off turns every animation in the app off, the same as the system's reduce-motion setting. */
  animations: boolean;
  /** Soft shapes turn slowly. */
  spin: boolean;
  /** Cards, tiles and buttons spring into place when a screen opens. */
  popIn: boolean;
  /** The dock gets a little smaller while the list scrolls down. */
  dockShrink: boolean;
}

export const MOTION_PREFS_KEY = 'waaver.motion.v1';
const DEFAULTS: MotionPrefs = { animations: true, spin: true, popIn: true, dockShrink: true };

const listeners = new Set<() => void>();
let cache: MotionPrefs | null = null;

function read(): MotionPrefs {
  let raw: unknown = null;
  try {
    raw = kvGet(MOTION_PREFS_KEY);
  } catch {
    raw = null;
  }
  let o: Record<string, unknown> = {};
  try {
    o = typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    o = {};
  }
  return { animations: o.animations !== false, spin: o.spin !== false, popIn: o.popIn !== false, dockShrink: o.dockShrink !== false };
}

/** Every switch is on until the person turns it off. */
export function getMotionPrefs(): MotionPrefs {
  if (cache === null) cache = read();
  return cache;
}

export function setMotionPrefs(patch: Partial<MotionPrefs>): void {
  cache = { ...getMotionPrefs(), ...patch };
  try {
    kvSet(MOTION_PREFS_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

/** Forgets the cached value so the next read comes from storage (a restored backup, or a test). */
export function resetMotionPrefsCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useMotionPrefs(): MotionPrefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getMotionPrefs,
    () => DEFAULTS,
  );
}
