import { dueUpNext, loadUpNext, removeUpNext, setUpNextState, type UpNextItem } from './upNext';

/** The two engine calls that start a held transfer. Passed in so the rules can be tested without the engine. */
export interface UpNextEngine {
  resume(id: string): Promise<{ ok: boolean; code?: string; message?: string; held?: boolean }>;
  resumeDownload(id: string): Promise<{ ok: boolean; code?: string; message?: string; held?: boolean }>;
}

export type StartOutcome = 'started' | 'gone' | 'held' | 'failed';

/** The engine's own text is for the debug log only, so the screen says this whatever the code. */
const CANT_START = "It couldn't start. Try Start now.";

const inFlight = new Set<string>();

/**
 * Asks the engine to resume one held transfer, now. An id that is already being started is skipped, so a tap and a
 * timer can't both start it. A transfer that no longer exists (removed meanwhile) leaves the list quietly. A refusal
 * keeps the entry with its reason, so nothing is lost and nothing is claimed as started.
 */
export async function startUpNextItem(item: UpNextItem, engine: UpNextEngine): Promise<StartOutcome> {
  if (inFlight.has(item.id)) return 'failed';
  inFlight.add(item.id);
  setUpNextState(item.id, 'starting');
  try {
    const res = await (item.kind === 'torrent' ? engine.resume(item.id) : engine.resumeDownload(item.id));
    if (res.ok && !res.held) {
      removeUpNext(item.id);
      return 'started';
    }
    if (res.ok && res.held) {
      setUpNextState(item.id, 'failed', "There isn't enough free space to start it yet.");
      return 'held';
    }
    if (res.code === 'NOT_FOUND' || res.code === 'UNKNOWN_ID' || res.code === 'NO_SUCH_TORRENT' || res.code === 'NO_SUCH_DOWNLOAD') {
      removeUpNext(item.id);
      return 'gone';
    }
    setUpNextState(item.id, 'failed', CANT_START);
    return 'failed';
  } catch (e) {
    setUpNextState(item.id, 'failed', CANT_START);
    return 'failed';
  } finally {
    inFlight.delete(item.id);
  }
}

/** Starts every scheduled entry whose time has come, earliest first. Returns how many the engine started. */
export async function runDueUpNext(now: number, engine: UpNextEngine): Promise<number> {
  let started = 0;
  for (const item of dueUpNext(loadUpNext(), now)) {
    if ((await startUpNextItem(item, engine)) === 'started') started += 1;
  }
  return started;
}
