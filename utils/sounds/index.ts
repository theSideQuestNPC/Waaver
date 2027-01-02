/** App sounds: one switch, one switch per event, a volume, and a sound pack (app-wide, or chosen per event). */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from '../prefs/kv.ts';
import { DEFAULT_SOUND_PACK, SOUND_EVENTS, isSoundPack, type SoundEvent, type SoundPackId } from './registry.ts';
import type { HapticVerb } from '../../constants/haptics';

export interface SoundPrefs {
  enabled: boolean;
  /** 0..1. */
  volume: number;
  events: Record<SoundEvent, boolean>;
  /** The pack every event uses unless `packs` names another. */
  pack: SoundPackId;
  /** A different pack for one event. */
  packs: Partial<Record<SoundEvent, SoundPackId>>;
}

export const SOUND_PREFS_KEY = 'waaver.sounds.v1';

function defaults(): SoundPrefs {
  const events = {} as Record<SoundEvent, boolean>;
  for (const e of SOUND_EVENTS) events[e] = true;
  return { enabled: true, volume: 0.8, events, pack: DEFAULT_SOUND_PACK, packs: {} };
}

const listeners = new Set<() => void>();
let cache: SoundPrefs | null = null;

function read(): SoundPrefs {
  const base = defaults();
  let o: Record<string, unknown> = {};
  try {
    const raw = kvGet(SOUND_PREFS_KEY);
    o = typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    o = {};
  }
  const ev = (o.events && typeof o.events === 'object' ? o.events : {}) as Record<string, unknown>;
  for (const e of SOUND_EVENTS) if (ev[e] === false) base.events[e] = false;
  if (o.enabled === false) base.enabled = false;
  if (isSoundPack(o.pack)) base.pack = o.pack;
  const per = (o.packs && typeof o.packs === 'object' ? o.packs : {}) as Record<string, unknown>;
  for (const e of SOUND_EVENTS) if (isSoundPack(per[e])) base.packs[e] = per[e] as SoundPackId;
  if (typeof o.volume === 'number' && o.volume >= 0 && o.volume <= 1) base.volume = o.volume;
  return base;
}

export function getSoundPrefs(): SoundPrefs {
  if (cache === null) cache = read();
  return cache;
}

export function setSoundPrefs(patch: Partial<Omit<SoundPrefs, 'events' | 'packs'>> & { events?: Partial<Record<SoundEvent, boolean>>; packs?: Partial<Record<SoundEvent, SoundPackId | null>> }): void {
  const cur = getSoundPrefs();
  const packs = { ...cur.packs };
  for (const [e, id] of Object.entries(patch.packs ?? {})) {
    if (id === null || id === undefined) delete packs[e as SoundEvent];
    else if (isSoundPack(id)) packs[e as SoundEvent] = id;
  }
  cache = { ...cur, ...patch, events: { ...cur.events, ...(patch.events ?? {}) }, packs, pack: isSoundPack(patch.pack) ? patch.pack : cur.pack };
  try {
    kvSet(SOUND_PREFS_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function resetSoundPrefsCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useSoundPrefs(): SoundPrefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSoundPrefs,
    defaults,
  );
}

/** The pack an event plays from: its own choice, else the app-wide pack. */
export function packFor(event: SoundEvent, prefs: SoundPrefs = getSoundPrefs()): SoundPackId {
  return prefs.packs[event] ?? prefs.pack;
}

/** The pack files, loaded on first use: Metro resolves them, tests and a build without the audio module get none. */
function fileFor(event: SoundEvent, prefs: SoundPrefs): number | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PACK_FILES } = require('./packFiles') as typeof import('./packFiles');
    return PACK_FILES[packFor(event, prefs)]?.[event] ?? null;
  } catch {
    return null;
  }
}

/** True when this event has a sound file in the pack it plays from. */
export function hasSoundFile(event: SoundEvent): boolean {
  return fileFor(event, getSoundPrefs()) !== null;
}

interface Player {
  seekTo(seconds: number): unknown;
  play(): void;
  volume: number;
}
const players = new Map<number, Player>();
let asked = 0;
/** How many sounds were asked for: a press compares it so it never adds a second one. */
export const soundCount = (): number => asked;

/** The player for a sound file, made once. */
function playerFor(file: number): Player {
  let player = players.get(file);
  if (!player) {
    // Loaded on first use so tests, web and a build without the audio module stay quiet instead of failing.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const audio = require('expo-audio') as { createAudioPlayer: (source: number) => Player };
    player = audio.createAudioPlayer(file);
    players.set(file, player);
  }
  return player;
}

/** Loads the chosen sounds before they are asked for: a player made on the tap itself is heard late. */
export function preloadSounds(): void {
  const prefs = getSoundPrefs();
  if (!prefs.enabled) return;
  for (const event of SOUND_EVENTS) {
    const file = prefs.events[event] ? fileFor(event, prefs) : null;
    if (file === null) continue;
    try {
      playerFor(file);
    } catch {
      return; // No audio here.
    }
  }
}

/** Plays an event's sound if sounds are on, the event is on and its pack has a file. Never throws. */
export function playSound(event: SoundEvent): void {
  asked += 1;
  const prefs = getSoundPrefs();
  if (!prefs.enabled || !prefs.events[event]) return;
  const file = fileFor(event, prefs);
  if (file === null) return;
  try {
    const player = playerFor(file);
    player.volume = prefs.volume;
    void player.seekTo(0);
    player.play();
  } catch {
    // No audio here: stay silent.
  }
}

const FOR_VERB: Record<HapticVerb, SoundEvent> = {
  select: 'touch',
  tap: 'touch',
  commit: 'start',
  done: 'finished',
  warn: 'removed',
  fail: 'error',
};

let nextEvent: SoundEvent | null = null;
/** Makes the next haptic sound as `event` instead: a switch buzzes like a selection but has its own sound. */
export function soundNext(event: SoundEvent): void {
  nextEvent = event;
}

/** The sound that goes with a haptic verb: every place that already buzzes gets its sound with no extra call. */
export function playSoundForVerb(verb: HapticVerb): void {
  const event = nextEvent ?? FOR_VERB[verb];
  nextEvent = null;
  playSound(event);
}
