import { useSyncExternalStore } from 'react';

/**
 * Whether the Add menu is open. The dock's Add button lives in the tab layout and the menu's handlers live on
 * Transfers, so the open flag is shared here instead of being passed down.
 */
let open = false;
const listeners = new Set<() => void>();

export function setAddMenuOpen(next: boolean): void {
  if (open === next) return;
  open = next;
  listeners.forEach((l) => l());
}

export function useAddMenuOpen(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => open,
    () => false,
  );
}
