/** The overall density of the app: Classic (the look as it is, and the default) or Compact (tighter rows, tiles and gaps). */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export type UiLayout = 'classic' | 'compact';

export const UI_LAYOUT_KEY = 'waaver.uiLayout.v1';

const listeners = new Set<() => void>();
let cache: UiLayout | null = null;

export function getUiLayout(): UiLayout {
  if (cache === null) {
    try {
      const saved = kvGet(UI_LAYOUT_KEY);
      cache = saved === 'compact' || saved === 'modern' ? 'compact' : 'classic';
    } catch {
      cache = 'classic';
    }
  }
  return cache;
}

export function setUiLayout(next: UiLayout): void {
  cache = next;
  try {
    kvSet(UI_LAYOUT_KEY, next);
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function useUiLayout(): UiLayout {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getUiLayout,
    () => 'classic',
  );
}
