/** Small Waaver extras kept in kv: the boat, pinned cards, card pictures, the mobile data question and screen-on. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';
import type { Vessel } from '../stats/medals.ts';
import { WATER_EXTRAS, type LandRide, type WaterExtra } from '../stats/gear.ts';

export type BoatId = 'ferry' | 'sail' | 'ball' | 'tankwa' | 'heli' | 'speed' | 'steam' | 'duck' | Vessel | WaterExtra | LandRide;
export const BOAT_IDS: readonly BoatId[] = ['ferry', 'sail', 'ball'];
/** Vessels that a medal unlocks, smallest first. */
export const VESSEL_IDS: readonly Vessel[] = ['skiff', 'trawler', 'clipper', 'icebreaker', 'dreadnought'];
/** Craft that were swapped out, so a saved choice moves to what took its place. */
const OLD_BOATS: Readonly<Record<string, BoatId>> = { row: 'heli', tug: 'ball', sub: 'tankwa' };

export const EXTRA_KEYS = {
  boat: 'waaver.boat.v1',
  pins: 'waaver.pins.v1',
  cardPictures: 'waaver.cardPictures.v1',
  pictures: 'waaver.pictures.v1',
  mobileAsk: 'waaver.mobileAsk.v1',
  screenOn: 'waaver.screenOn.v1',
} as const;

/** The newest pictures and pins kept; older ones are dropped so the store cannot grow for ever. */
const KEEP = 200;

const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Parsed once, then the same value until it is written, so React sees a stable snapshot. */
function read<T>(key: string, parse: (raw: string | null) => T): T {
  if (!cache.has(key)) {
    let raw: string | null = null;
    try {
      raw = kvGet(key);
    } catch {
      // Unreadable: the default.
    }
    cache.set(key, parse(raw));
  }
  return cache.get(key) as T;
}

function write(key: string, value: unknown, raw: string) {
  cache.set(key, value);
  try {
    kvSet(key, raw);
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

function json<T>(raw: string | null, fallback: T): T {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const flag = (key: string, fallback: boolean) => {
  const get = () => read(key, (raw) => (raw === null ? fallback : raw === '1'));
  return {
    get,
    set: (on: boolean) => write(key, on, on ? '1' : '0'),
    use: () => useSyncExternalStore(subscribe, get, () => fallback),
  };
};

export const cardPictures = flag(EXTRA_KEYS.cardPictures, false);
export const mobileAsk = flag(EXTRA_KEYS.mobileAsk, true);
export const screenOn = flag(EXTRA_KEYS.screenOn, false);

// The rowboat became the water helicopter; anyone who picked it gets that.
const boatNow = () => read<BoatId>(EXTRA_KEYS.boat, (raw) => (([...BOAT_IDS, ...VESSEL_IDS, ...WATER_EXTRAS] as readonly string[]).includes(raw as BoatId) ? (raw as BoatId) : (OLD_BOATS[raw ?? ''] ?? 'ferry')));
export const setBoat = (id: BoatId) => write(EXTRA_KEYS.boat, id, id);
export const useBoat = () => useSyncExternalStore(subscribe, boatNow, () => 'ferry' as BoatId);

const NO_PINS: readonly string[] = [];
export const getPins = () => read<readonly string[]>(EXTRA_KEYS.pins, (raw) => json(raw, NO_PINS));
export function togglePin(key: string) {
  const now = getPins();
  const next = now.includes(key) ? now.filter((k) => k !== key) : [key, ...now].slice(0, KEEP);
  write(EXTRA_KEYS.pins, next, JSON.stringify(next));
}
export const usePins = () => useSyncExternalStore(subscribe, getPins, () => NO_PINS);
export const usePinned = (key: string | undefined) => usePins().includes(key ?? '');

const NO_PICTURES: Record<string, string> = {};
const picturesNow = () => read<Record<string, string>>(EXTRA_KEYS.pictures, (raw) => json(raw, NO_PICTURES));
/** Remembers the picture a video site gave for a download, by the card's key (`d:<id>`). */
export function rememberPicture(key: string, url: string | null | undefined) {
  if (!url || !/^https:\/\//i.test(url)) return;
  const next = Object.fromEntries([[key, url], ...Object.entries(picturesNow()).filter(([k]) => k !== key)].slice(0, KEEP));
  write(EXTRA_KEYS.pictures, next, JSON.stringify(next));
}
export const usePicture = (key: string | undefined): string | null => {
  const all = useSyncExternalStore(subscribe, picturesNow, () => NO_PICTURES);
  const on = cardPictures.use();
  return on && key ? (all[key] ?? null) : null;
};
