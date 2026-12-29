/** The captain's profile and the dates medals were earned. Both stay on this phone (and in the person's own backup). */
import { useSyncExternalStore } from 'react';
import { kvGet, kvRemove, kvSet } from './kv.ts';
import { EMBLEMS, type Emblem } from '../stats/medals.ts';
import { DEFAULT_LOADOUT, readLoadout, type Loadout } from '../stats/gear.ts';

export interface Profile {
  name: string;
  emblem: Emblem;
  /** The medals shown on the front of the captain's card, in order. Null lets the app pick the rarest earned ones. */
  showcase: string[] | null;
}

/** How many medals the front of the captain's card shows. */
export const SHOWCASE_MAX = 3;

const PROFILE_KEY = 'waaver.profile.v1';
const STAMPS_KEY = 'waaver.medals.v1';
const LOADOUT_KEY = 'waaver.loadout.v1';
const DEFAULT: Profile = { name: '', emblem: 'anchor', showcase: null };

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

function load(key: string): Record<string, unknown> {
  try {
    const v = JSON.parse(kvGet(key) ?? 'null');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

function save(key: string, value: unknown) {
  try {
    kvSet(key, JSON.stringify(value));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

let profile: Profile | null = null;
let stamps: Record<string, number> | null = null;

export function getProfile(): Profile {
  if (profile) return profile;
  const o = load(PROFILE_KEY);
  profile = {
    name: typeof o.name === 'string' ? o.name.slice(0, 32) : DEFAULT.name,
    emblem: (EMBLEMS as readonly unknown[]).includes(o.emblem) ? (o.emblem as Emblem) : DEFAULT.emblem,
    showcase: Array.isArray(o.showcase) ? o.showcase.filter((x): x is string => typeof x === 'string').slice(0, SHOWCASE_MAX) : null,
  };
  return profile;
}

export function setProfile(next: Partial<Profile>) {
  profile = { ...getProfile(), ...next };
  save(PROFILE_KEY, profile);
}

let loadout: Loadout | null = null;

/** The environment, land rides and landmarks chosen. The water boat is kept in extras.ts. */
export const getLoadout = (): Loadout => (loadout ??= readLoadout(load(LOADOUT_KEY)));
export function setLoadout(next: Partial<Loadout>) {
  loadout = { ...getLoadout(), ...next };
  save(LOADOUT_KEY, loadout);
}
export const useLoadout = () => useSyncExternalStore(subscribe, getLoadout, () => DEFAULT_LOADOUT);

export function getStamps(): Record<string, number> {
  if (stamps) return stamps;
  stamps = Object.fromEntries(Object.entries(load(STAMPS_KEY)).filter(([, v]) => typeof v === 'number')) as Record<string, number>;
  return stamps;
}

/** Writes the date of each medal not stamped yet. */
export function stampMedals(ids: readonly string[], nowSec: number) {
  const fresh = ids.filter((id) => !(id in getStamps()));
  if (fresh.length === 0) return;
  stamps = { ...getStamps(), ...Object.fromEntries(fresh.map((id) => [id, nowSec])) };
  save(STAMPS_KEY, stamps);
}

/** Forgetting the history forgets the medals earned from it. */
export function clearStamps() {
  stamps = {};
  try {
    kvRemove(STAMPS_KEY);
  } catch {
    // Gone for this session.
  }
  listeners.forEach((l) => l());
}

export const useProfile = () => useSyncExternalStore(subscribe, getProfile, () => DEFAULT);
const NONE: Record<string, number> = {};
export const useStamps = () => useSyncExternalStore(subscribe, getStamps, () => NONE);
