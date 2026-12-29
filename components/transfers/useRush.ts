import { useCallback, useEffect, useMemo } from 'react';
import { useSyncExternalStore } from 'react';
import { maglevEngine } from 'maglev-engine';
import type { DownloadSnapshot, TorrentTelemetry } from 'maglev-engine';
import { kvGet, kvSet } from '../../utils/prefs/kv';
import { canRushState, planRush, rushIsGoing, rushStep, type Rush, type RushRow } from '../../utils/rush';

export const RUSH_KEY = 'waaver.rush.v1';

const listeners = new Set<() => void>();
let cache: Rush | null | undefined;

function now(): Rush | null {
  if (cache === undefined) {
    try {
      const kept = JSON.parse(kvGet(RUSH_KEY) || 'null') as Rush | null;
      cache = Array.isArray(kept?.keys) && Array.isArray(kept?.held) ? kept : null;
    } catch {
      cache = null;
    }
  }
  return cache;
}

function save(next: Rush | null) {
  cache = next;
  try {
    kvSet(RUSH_KEY, JSON.stringify(next));
  } catch {
    // The rush still holds for this run of the app.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

const torrentState = (t: TorrentTelemetry): RushRow['state'] =>
  t.finished || t.state === 'SEEDING' ? 'done' : t.state === 'PAUSED' ? 'paused' : t.state === 'ERROR' ? 'failed' : t.state === 'DOWNLOADING' ? 'running' : 'waiting';

const downloadState = (d: DownloadSnapshot): RushRow['state'] =>
  d.state === 'finished' ? 'done' : d.state === 'paused' ? 'paused' : d.state === 'queued' ? 'waiting' : d.state === 'downloading' || d.state === 'resolving' || d.state === 'verifying' ? 'running' : 'failed';

const pause = (key: string) => (key.startsWith('t:') ? maglevEngine.pause(key.slice(2)) : maglevEngine.pauseDownload(key.slice(2)));
const resume = (key: string) => (key.startsWith('t:') ? maglevEngine.resume(key.slice(2)) : maglevEngine.resumeDownload(key.slice(2)));

/** "Rush". The others start again when the rushed ones finish, for as long as the app is open (or at its next opening). */
export function useRush(torrents: readonly TorrentTelemetry[], downloads: readonly DownloadSnapshot[]) {
  const rush = useSyncExternalStore(subscribe, now, () => null);
  const rows = useMemo<RushRow[]>(
    () => [...torrents.map((t) => ({ key: `t:${t.id}`, state: torrentState(t) })), ...downloads.map((d) => ({ key: `d:${d.id}`, state: downloadState(d) }))],
    [torrents, downloads],
  );
  useEffect(() => {
    // An empty list is a cold start that has not loaded yet, not a removed download.
    if (!rush || !rows.length) return;
    if (!rush.live && rushIsGoing(rush, rows)) return save({ ...rush, live: true });
    const again = rushStep(rush, rows);
    if (!again) return;
    save(null);
    again.forEach((key) => void resume(key));
  }, [rush, rows]);

  const canRush = useCallback((key: string) => rows.some((r) => r.key === key && canRushState(r.state)), [rows]);
  const start = useCallback(
    async (keys: readonly string[]) => {
      const todo = keys.filter(canRush);
      if (!todo.length) return;
      const next = planRush(todo, rows);
      // A rush on top of a rush still owes the first one's rows.
      next.held = [...new Set([...next.held, ...(now()?.held ?? [])])].filter((k) => !todo.includes(k));
      await Promise.all(next.held.map(pause));
      for (const key of todo) {
        const state = rows.find((r) => r.key === key)?.state;
        if (state === 'waiting') await maglevEngine.startNext(key.slice(2));
        else if (state !== 'running') await resume(key);
      }
      save(next);
    },
    [rows, canRush],
  );
  return { canRush, start };
}
