/**
 * Every pack's files. Static `require`s, so only Metro loads this file; `utils/sounds` loads it on first use.
 * Rendered by `scripts/render-sounds.js` from the synth in `assets/sounds/Waaver-sounds.html` (do not edit by hand).
 * Finish, start, pause, delete and dismiss (the same sound), error, a tap and a switch have a file; Resume plays the pack's start sound.
 * An event a pack leaves out is silent for that pack.
 */
import type { SoundEvent, SoundPackId } from './registry';

/** Sounds that are the same in every pack. */
export const SHARED_FILES: Partial<Record<SoundEvent, number>> = {
  tear: require('../../assets/sounds/tear.wav'),
};

export const PACK_FILES: Record<SoundPackId, Partial<Record<SoundEvent, number>>> = {
  ripple: {
    touch: require('../../assets/sounds/ripple/touch.wav'),
    toggle: require('../../assets/sounds/ripple/toggle.wav'),
    finished: require('../../assets/sounds/ripple/finished.wav'),
    start: require('../../assets/sounds/ripple/start.wav'),
    pause: require('../../assets/sounds/ripple/pause.wav'),
    removed: require('../../assets/sounds/ripple/removed.wav'),
    error: require('../../assets/sounds/ripple/error.wav'),
    resume: require('../../assets/sounds/ripple/start.wav'),
  },
  glass: {
    touch: require('../../assets/sounds/glass/touch.wav'),
    toggle: require('../../assets/sounds/glass/toggle.wav'),
    finished: require('../../assets/sounds/glass/finished.wav'),
    start: require('../../assets/sounds/glass/start.wav'),
    pause: require('../../assets/sounds/glass/pause.wav'),
    removed: require('../../assets/sounds/glass/removed.wav'),
    error: require('../../assets/sounds/glass/error.wav'),
    resume: require('../../assets/sounds/glass/start.wav'),
  },
  bubble: {
    touch: require('../../assets/sounds/bubble/touch.wav'),
    toggle: require('../../assets/sounds/bubble/toggle.wav'),
    finished: require('../../assets/sounds/bubble/finished.wav'),
    start: require('../../assets/sounds/bubble/start.wav'),
    pause: require('../../assets/sounds/bubble/pause.wav'),
    removed: require('../../assets/sounds/bubble/removed.wav'),
    error: require('../../assets/sounds/bubble/error.wav'),
    resume: require('../../assets/sounds/bubble/start.wav'),
  },
  pulse: {
    touch: require('../../assets/sounds/pulse/touch.wav'),
    toggle: require('../../assets/sounds/pulse/toggle.wav'),
    finished: require('../../assets/sounds/pulse/finished.wav'),
    start: require('../../assets/sounds/pulse/start.wav'),
    pause: require('../../assets/sounds/pulse/pause.wav'),
    removed: require('../../assets/sounds/pulse/removed.wav'),
    error: require('../../assets/sounds/pulse/error.wav'),
    resume: require('../../assets/sounds/pulse/start.wav'),
  },
  bell: {
    touch: require('../../assets/sounds/bell/touch.wav'),
    toggle: require('../../assets/sounds/bell/toggle.wav'),
    finished: require('../../assets/sounds/bell/finished.wav'),
    start: require('../../assets/sounds/bell/start.wav'),
    pause: require('../../assets/sounds/bell/pause.wav'),
    removed: require('../../assets/sounds/bell/removed.wav'),
    error: require('../../assets/sounds/bell/error.wav'),
    resume: require('../../assets/sounds/bell/start.wav'),
  },
  kalimba: {
    touch: require('../../assets/sounds/kalimba/touch.wav'),
    toggle: require('../../assets/sounds/kalimba/toggle.wav'),
    finished: require('../../assets/sounds/kalimba/finished.wav'),
    start: require('../../assets/sounds/kalimba/start.wav'),
    pause: require('../../assets/sounds/kalimba/pause.wav'),
    removed: require('../../assets/sounds/kalimba/removed.wav'),
    error: require('../../assets/sounds/kalimba/error.wav'),
    resume: require('../../assets/sounds/kalimba/start.wav'),
  },
  spark: {
    touch: require('../../assets/sounds/spark/touch.wav'),
    toggle: require('../../assets/sounds/spark/toggle.wav'),
    finished: require('../../assets/sounds/spark/finished.wav'),
    start: require('../../assets/sounds/spark/start.wav'),
    pause: require('../../assets/sounds/spark/pause.wav'),
    removed: require('../../assets/sounds/spark/removed.wav'),
    error: require('../../assets/sounds/spark/error.wav'),
    resume: require('../../assets/sounds/spark/start.wav'),
  },
};
