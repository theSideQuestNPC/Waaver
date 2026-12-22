/**
 * "Up next": downloads the user added on hold, to start later in an order they choose, or at a time they chose.
 * The transfer itself is an ordinary paused download or torrent in the engine. This list only remembers which paused
 * transfers are waiting for a turn and when. Starting one is the engine's own resume, so nothing is simulated.
 * Times are absolute (epoch ms), so a change of time zone or clock display never moves them.
 */
import { kvGet, kvSet } from './prefs/kv';

const KEY = 'waaver.upNext.v1';

export type UpNextKind = 'torrent' | 'download';
/** `waiting`: in the queue, started by hand. `scheduled`: starts at `startAt`. `starting`: the start was asked for and is in flight. `failed`: the engine refused. */
export type UpNextState = 'waiting' | 'scheduled' | 'starting' | 'failed';

export interface UpNextItem {
  /** The engine's id: a torrent's info hash or a download's id. */
  id: string;
  kind: UpNextKind;
  name: string;
  addedAt: number;
  /** Epoch ms for a scheduled start, null for a plain queue entry. */
  startAt: number | null;
  state: UpNextState;
  /** Plain words about why `failed`. */
  error?: string;
}

function read(): UpNextItem[] {
  try {
    const raw = kvGet(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter((x): x is UpNextItem => x && typeof x.id === 'string' && (x.kind === 'torrent' || x.kind === 'download') && typeof x.name === 'string');
  } catch {
    return [];
  }
}

let cache: UpNextItem[] | null = null;
const listeners = new Set<() => void>();

function write(list: UpNextItem[]): void {
  cache = list;
  try {
    kvSet(KEY, JSON.stringify(list));
  } catch {
    // The list stays in memory for this run.
  }
  listeners.forEach((l) => l());
}

export function loadUpNext(): UpNextItem[] {
  if (!cache) cache = read();
  return cache;
}

export function subscribeUpNext(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Puts a held transfer on the list, at the end. An id already there keeps its place and takes the new time. */
export function addUpNext(item: { id: string; kind: UpNextKind; name: string; startAt?: number | null }, now = Date.now()): UpNextItem[] {
  const list = loadUpNext();
  const startAt = item.startAt ?? null;
  const state: UpNextState = startAt != null ? 'scheduled' : 'waiting';
  const at = list.findIndex((x) => x.id === item.id);
  const next = at >= 0
    ? list.map((x, i) => (i === at ? { ...x, name: item.name, startAt, state, error: undefined } : x))
    : [...list, { id: item.id, kind: item.kind, name: item.name, addedAt: now, startAt, state }];
  write(next);
  return next;
}

export function removeUpNext(id: string): UpNextItem[] {
  const next = loadUpNext().filter((x) => x.id !== id);
  write(next);
  return next;
}

/** Moves one entry a step earlier (-1) or later (1). The ends stay put. */
export function moveUpNext(id: string, dir: -1 | 1): UpNextItem[] {
  const list = [...loadUpNext()];
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  [list[i], list[j]] = [list[j], list[i]];
  write(list);
  return list;
}

/** A new start time, or null to make it a plain queue entry again. */
export function setUpNextTime(id: string, startAt: number | null): UpNextItem[] {
  const next = loadUpNext().map((x) => (x.id === id ? { ...x, startAt, state: (startAt != null ? 'scheduled' : 'waiting') as UpNextState, error: undefined } : x));
  write(next);
  return next;
}

export function setUpNextState(id: string, state: UpNextState, error?: string): void {
  write(loadUpNext().map((x) => (x.id === id ? { ...x, state, error } : x)));
}

/** Scheduled entries whose time has come and that are not already starting, earliest first. A failed one is not retried by itself. */
export function dueUpNext(list: readonly UpNextItem[], now: number): UpNextItem[] {
  return list.filter((x) => x.state === 'scheduled' && x.startAt != null && x.startAt <= now).sort((a, b) => (a.startAt ?? 0) - (b.startAt ?? 0));
}

/** For tests: forget the in-memory copy so the next load reads storage again. */
export function resetUpNextCache(): void {
  cache = null;
}
