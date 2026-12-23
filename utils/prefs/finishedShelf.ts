/** Whether the Waves home shows the "Recently finished" carousel. On by default. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export const FINISHED_SHELF_KEY = 'waaver.finishedShelf.v1';

const listeners = new Set<() => void>();
let cache: boolean | null = null;

export function getFinishedShelf(): boolean {
  if (cache === null) {
    try {
      cache = kvGet(FINISHED_SHELF_KEY) !== '0';
    } catch {
      cache = true;
    }
  }
  return cache;
}

export function setFinishedShelf(on: boolean): void {
  cache = on;
  try {
    kvSet(FINISHED_SHELF_KEY, on ? '1' : '0');
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function useFinishedShelf(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getFinishedShelf,
    () => true,
  );
}
