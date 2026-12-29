// "Rush": hold the other running and waiting downloads, then let them go again once the rushed ones are in.
// Plain node can import this file.

export interface RushRow {
  /** "t:<id>" for a torrent, "d:<id>" for a link download. */
  key: string;
  state: 'running' | 'waiting' | 'paused' | 'done' | 'failed';
}

export interface Rush {
  keys: string[];
  /** The rows the rush paused, to resume afterwards. */
  held: string[];
  /** A rushed row has been seen going. Until then "paused" may only be an old reading. */
  live?: boolean;
}

export const canRushState = (state: RushRow['state']): boolean => state !== 'done' && state !== 'failed';

export const rushIsGoing = (rush: Rush, rows: readonly RushRow[]): boolean =>
  rows.some((r) => rush.keys.includes(r.key) && (r.state === 'running' || r.state === 'waiting'));

export function planRush(keys: readonly string[], rows: readonly RushRow[]): Rush {
  return { keys: [...keys], held: rows.filter((r) => !keys.includes(r.key) && (r.state === 'running' || r.state === 'waiting')).map((r) => r.key) };
}

/**
 * What to do now: `null` to keep waiting, else the keys to resume (and the rush is over). Pausing every rushed one
 * yourself ends the rush and resumes nothing: the list is yours again.
 */
export function rushStep(rush: Rush, rows: readonly RushRow[]): string[] | null {
  if (rushIsGoing(rush, rows)) return null;
  const mine = rows.filter((r) => rush.keys.includes(r.key));
  if (mine.length && mine.every((r) => r.state === 'paused')) return rush.live ? [] : null;
  return rush.held.filter((k) => rows.some((r) => r.key === k && r.state === 'paused'));
}
