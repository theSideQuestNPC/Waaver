/** Which quick controls Settings shows, in the order they were added. UI only. */
import { useSyncExternalStore } from 'react';
import { DEFAULT_QUICK_CONTROLS, QUICK_CONTROL_IDS, type QuickControlId } from '../../constants/quickControls.ts';
import { kvGet, kvSet } from './kv.ts';

export interface QuickControlPrefs {
  ids: QuickControlId[];
  /** The download limit the Speed limit control last turned off, in bytes per second, so turning it on brings the same one back. */
  lastLimit: number;
}

export const QUICK_CONTROLS_KEY = 'waaver.quickControls.v1';
/** 1 MB/s, what Speed limit turns on when no limit was ever set. */
export const FIRST_LIMIT = 1_048_576;

const listeners = new Set<() => void>();
let cache: QuickControlPrefs | null = null;

/** Unknown and repeated ids are dropped. An empty list is kept: it means the person removed every control. */
export function normaliseQuickControls(raw: unknown): QuickControlPrefs {
  const o = (raw && typeof raw === 'object' ? raw : {}) as { ids?: unknown; lastLimit?: unknown };
  const known = (id: unknown): id is QuickControlId => (QUICK_CONTROL_IDS as unknown[]).includes(id);
  const ids = Array.isArray(o.ids) ? Array.from(new Set(o.ids.filter(known))) : [...DEFAULT_QUICK_CONTROLS];
  const lastLimit = typeof o.lastLimit === 'number' && Number.isFinite(o.lastLimit) && o.lastLimit > 0 ? o.lastLimit : FIRST_LIMIT;
  return { ids, lastLimit };
}

function read(): QuickControlPrefs {
  try {
    const raw = kvGet(QUICK_CONTROLS_KEY);
    return normaliseQuickControls(typeof raw === 'string' ? JSON.parse(raw) : null);
  } catch {
    return normaliseQuickControls(null);
  }
}

export function getQuickControls(): QuickControlPrefs {
  if (cache === null) cache = read();
  return cache;
}

export function setQuickControls(patch: Partial<QuickControlPrefs>): void {
  cache = normaliseQuickControls({ ...getQuickControls(), ...patch });
  try {
    kvSet(QUICK_CONTROLS_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function resetQuickControlsCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useQuickControls(): QuickControlPrefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getQuickControls,
    getQuickControls,
  );
}
