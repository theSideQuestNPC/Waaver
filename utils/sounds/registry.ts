/**
 * The sound events and the sound packs. A pack is one sound for every event. The person picks a pack for the app, and
 * can pick a different pack for any single event (the finish sound from one, the pause sound from another).
 * The files themselves are listed in `packFiles.ts`, which only Metro can load (it holds static `require`s).
 * The seven packs are rendered from `assets/sounds/Waaver-sounds.html` by `scripts/render-sounds.js`. To add a pack: add its
 * synth settings there, render, list the files in `packFiles.ts`, and add the pack to SOUND_PACKS here.
 * `tear` is torn paper: the same recording-like sound in every pack.
 */
export const SOUND_EVENTS = ['touch', 'toggle', 'start', 'finished', 'removed', 'error', 'pause', 'resume', 'tear'] as const;
export type SoundEvent = (typeof SOUND_EVENTS)[number];

export const SOUND_PACKS = [
  { id: 'ripple', name: 'Ripple', blurb: 'Soft water-drop notes' },
  { id: 'glass', name: 'Glass', blurb: 'A clean glassy ping' },
  { id: 'bubble', name: 'Bubble', blurb: 'A small rounded pop' },
  { id: 'pulse', name: 'Pulse', blurb: 'Minimal, soft synth pips' },
  { id: 'bell', name: 'Bell', blurb: 'A gentle single bell' },
  { id: 'kalimba', name: 'Kalimba', blurb: 'A warm thumb-piano pluck' },
  { id: 'spark', name: 'Spark', blurb: 'A tiny, crisp double chime' },
] as const;
export type SoundPackId = (typeof SOUND_PACKS)[number]['id'];
export const DEFAULT_SOUND_PACK: SoundPackId = 'ripple';

export function isSoundPack(id: unknown): id is SoundPackId {
  return SOUND_PACKS.some((p) => p.id === id);
}

export function soundPackName(id: SoundPackId): string {
  return SOUND_PACKS.find((p) => p.id === id)?.name ?? id;
}

/** The file name every pack uses for an event, shown to anyone adding a pack. */
export const SOUND_FILE_HINT: Record<SoundEvent, string> = {
  touch: 'touch.wav',
  toggle: 'toggle.wav',
  start: 'start.wav',
  finished: 'finished.wav',
  removed: 'removed.wav',
  error: 'error.wav',
  pause: 'pause.wav',
  resume: 'resume.wav',
  tear: 'tear.wav',
};
