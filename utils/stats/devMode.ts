/**
 * Hidden test switch: typing 1221 in the browser's address bar turns it on or off. While it is on, the stats screens read
 * made-up numbers (utils/stats/mock.ts). Nothing is written, so history and backups stay real, and a restart turns it off.
 */
let on = false;
const listeners = new Set<() => void>();

export const DEV_CODE = '1221';
export const isDevMode = (): boolean => on;

/** Flips the switch, tells whoever draws stats, and returns the new state. */
export function toggleDevMode(): boolean {
  on = !on;
  listeners.forEach((l) => l());
  return on;
}

/** What dev mode can pretend, each with its own switch on the Developer page. All start on. */
export const DEV_FLAGS = ['downloads', 'speed', 'storage', 'stats', 'medals'] as const;
export type DevFlag = (typeof DEV_FLAGS)[number];
const off = new Set<DevFlag>();

/** Dev mode is on and this part of it is too. */
export const devFlag = (f: DevFlag): boolean => on && !off.has(f);
/** Dev mode is on and this part was switched off. */
export const devOff = (f: DevFlag): boolean => on && off.has(f);

export function setDevFlag(f: DevFlag, value: boolean): void {
  if (value) off.delete(f);
  else off.add(f);
  listeners.forEach((l) => l());
}

export function subscribeDevMode(l: () => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
