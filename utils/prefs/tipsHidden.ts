/** Which tips on the empty Waves screen the person swiped away. They stay away until "Show tips" brings them back. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export const TIPS_HIDDEN_KEY = 'waaver.tips.hidden.v1';

const listeners = new Set<() => void>();
let cache: string[] | null = null;
const EMPTY: string[] = [];

/** Keeps only text ids, once each. */
export function normaliseHiddenTips(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 40))];
}

function read(): string[] {
  try {
    const raw = kvGet(TIPS_HIDDEN_KEY);
    return normaliseHiddenTips(typeof raw === 'string' ? JSON.parse(raw) : null);
  } catch {
    return [];
  }
}

export function getHiddenTips(): string[] {
  if (cache === null) cache = read();
  return cache;
}

function save(next: string[]): void {
  cache = next;
  try {
    kvSet(TIPS_HIDDEN_KEY, JSON.stringify(next));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function hideTip(id: string): void {
  const cur = getHiddenTips();
  if (!cur.includes(id)) save([...cur, id]);
}

export function showAllTips(): void {
  save([]);
}

/** Forgets the cached value so the next read comes from storage (a restored backup, or a test). */
export function resetHiddenTipsCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useHiddenTips(): string[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getHiddenTips,
    () => EMPTY,
  );
}
