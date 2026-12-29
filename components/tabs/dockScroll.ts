import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/**
 * Whether the dock is small. It shrinks a little once the user has scrolled down, goes back to full size at the first
 * scroll up (or at the top), and shrinks again on the next scroll down. Screens only report where they are scrolled to.
 */
let compact = false;
let last = 0;
const listeners = new Set<() => void>();

function setCompact(next: boolean) {
  if (compact === next) return;
  compact = next;
  listeners.forEach((l) => l());
}

const START = 40; // design-exception: scroll distance before the dock first shrinks
const STEP = 6; // design-exception: smallest scroll movement that counts as a direction

export function reportDockScroll(y: number) {
  const dy = y - last;
  last = y;
  if (y <= START / 2) setCompact(false);
  else if (dy > STEP && y > START) setCompact(true);
  else if (dy < -STEP) setCompact(false);
}

export function resetDockScroll() {
  last = 0;
  setCompact(false);
}

export function useDockCompact(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => compact,
    () => false,
  );
}

/** For a scrolling list in a tab: pass the returned handler to `onScroll`. The dock is full size again when the list goes away. */
export function useDockScroll(): (e: NativeSyntheticEvent<NativeScrollEvent>) => void {
  useEffect(() => resetDockScroll, []);
  return useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => reportDockScroll(e.nativeEvent.contentOffset.y), []);
}

/** The phone dock and the + button stand aside while a screen shows a toolbar of its own in their place. */
let hidden = false;

export function setDockHidden(next: boolean) {
  if (hidden === next) return;
  hidden = next;
  listeners.forEach((l) => l());
}

export function useDockHidden(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => hidden,
    () => false,
  );
}
