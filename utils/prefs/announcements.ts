/** Which announcements this phone has opened. The dot on the horn in Settings is on while any is left. */
import { useSyncExternalStore } from 'react';
import { ANNOUNCEMENTS } from '../../constants/announcements.ts';
import { kvGet, kvSet } from './kv.ts';

export const ANNOUNCEMENTS_KEY = 'waaver.announcements.seen.v1';
const KEEP = 60;

const listeners = new Set<() => void>();
let cache: readonly string[] | null = null;

/** Everything there is to announce now: the written news, the installed version's notes and a version waiting to be installed. */
export function announcementIds(installed: string, waiting?: string | null): string[] {
  return [...ANNOUNCEMENTS.map((a) => a.id), ...(installed ? [`notes:${installed}`] : []), ...(waiting ? [`update:${waiting}`] : [])];
}

export function getSeenAnnouncements(): readonly string[] {
  if (cache === null) {
    try {
      const raw = JSON.parse(String(kvGet(ANNOUNCEMENTS_KEY) ?? '[]'));
      cache = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      cache = [];
    }
  }
  return cache;
}

export function markAnnouncementsSeen(ids: readonly string[]): void {
  const seen = getSeenAnnouncements();
  if (ids.every((id) => seen.includes(id))) return;
  // Newest first, so the ones dropped at the cap are the oldest.
  cache = Array.from(new Set([...ids, ...seen])).slice(0, KEEP);
  try {
    kvSet(ANNOUNCEMENTS_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function resetAnnouncementsCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useSeenAnnouncements(): readonly string[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSeenAnnouncements,
    getSeenAnnouncements,
  );
}
