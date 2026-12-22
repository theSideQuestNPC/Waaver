/** What a swipe on a wave does. UI only; the actions themselves are the existing pause, resume and remove. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export type SwipeRightChoice = 'toggle' | 'remove' | 'off';
export type SwipeLeftChoice = 'remove' | 'off';

export interface SwipePrefs {
  /** `toggle` pauses or resumes, and removes a finished wave. */
  right: SwipeRightChoice;
  left: SwipeLeftChoice;
}

export const SWIPE_PREFS_KEY = 'waaver.swipe.v1';
export const DEFAULT_SWIPE_PREFS: SwipePrefs = { right: 'toggle', left: 'remove' };

const listeners = new Set<() => void>();
let cache: SwipePrefs | null = null;

/** Turns whatever was stored into a valid pair: an unknown word falls back to the default for its side. */
export function normaliseSwipePrefs(raw: unknown): SwipePrefs {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const right = o.right === 'remove' || o.right === 'off' || o.right === 'toggle' ? o.right : DEFAULT_SWIPE_PREFS.right;
  const left = o.left === 'off' || o.left === 'remove' ? o.left : DEFAULT_SWIPE_PREFS.left;
  return { right, left };
}

function read(): SwipePrefs {
  try {
    const raw = kvGet(SWIPE_PREFS_KEY);
    return normaliseSwipePrefs(typeof raw === 'string' ? JSON.parse(raw) : null);
  } catch {
    return DEFAULT_SWIPE_PREFS;
  }
}

export function getSwipePrefs(): SwipePrefs {
  if (cache === null) cache = read();
  return cache;
}

export function setSwipePrefs(patch: Partial<SwipePrefs>): void {
  cache = normaliseSwipePrefs({ ...getSwipePrefs(), ...patch });
  try {
    kvSet(SWIPE_PREFS_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

/** Forgets the cached value so the next read comes from storage (a restored backup, or a test). */
export function resetSwipePrefsCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useSwipePrefs(): SwipePrefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSwipePrefs,
    () => DEFAULT_SWIPE_PREFS,
  );
}
