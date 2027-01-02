/** How wide the person dragged a wide tablet's side panel. UI only. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';
import { paneLimits, tabletPaneWidth } from '../../constants/layoutM3';

export const PANE_WIDTH_KEY = 'waaver.paneWidth.v1';
const listeners = new Set<() => void>();
let cache: number | null | undefined;

function get(): number | null {
  if (cache === undefined) {
    let saved = NaN;
    try { saved = Number(kvGet(PANE_WIDTH_KEY) ?? NaN); } catch { /* nothing saved yet */ }
    cache = saved > 0 ? saved : null;
  }
  return cache;
}

export function setPaneWidth(width: number): void {
  cache = Math.round(width);
  kvSet(PANE_WIDTH_KEY, String(cache));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

/** The panel's width on a screen this wide: the dragged one, held inside the limits, else the default. */
export function usePaneWidth(screenWidth: number): number {
  const saved = useSyncExternalStore(subscribe, get, () => null);
  const { min, max } = paneLimits(screenWidth);
  return Math.min(max, Math.max(min, saved ?? tabletPaneWidth(screenWidth)));
}
