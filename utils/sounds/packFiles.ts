/**
 * Every pack's files. Static `require`s, so only Metro loads this file; `utils/sounds` loads it on first use.
 * Rendered by `scripts/render-sounds.js` from the synth in `assets/sounds/Waaver-sounds.html` (do not edit by hand).
 * Finish, start, pause, delete and dismiss (the same sound) and error have a file; Resume plays the pack's start sound,
 * and a plain tap stays silent. An event a pack leaves out is silent for that pack.
 */
import type { SoundEvent, SoundPackId } from './registry';

export const PACK_FILES: Record<SoundPackId, Partial<Record<SoundEvent, number>>> = {
  ripple: {
    finished: require('../../assets/sounds/ripple/finished.wav'),
    start: require('../../assets/sounds/ripple/start.wav'),
    pause: require('../../assets/sounds/ripple/pause.wav'),
    removed: require('../../assets/sounds/ripple/removed.wav'),
    error: require('../../assets/sounds/ripple/error.wav'),
    resume: require('../../assets/sounds/ripple/start.wav'),
  },
  glass: {
    finished: require('../../assets/sounds/glass/finished.wav'),
    start: require('../../assets/sounds/glass/start.wav'),
    pause: require('../../assets/sounds/glass/pause.wav'),
    removed: require('../../assets/sounds/glass/removed.wav'),
    error: require('../../assets/sounds/glass/error.wav'),
    resume: require('../../assets/sounds/glass/start.wav'),
  },
  bubble: {
    finished: require('../../assets/sounds/bubble/finished.wav'),
    start: require('../../assets/sounds/bubble/start.wav'),
    pause: require('../../assets/sounds/bubble/pause.wav'),
    removed: require('../../assets/sounds/bubble/removed.wav'),
    error: require('../../assets/sounds/bubble/error.wav'),
    resume: require('../../assets/sounds/bubble/start.wav'),
  },
  pulse: {
    finished: require('../../assets/sounds/pulse/finished.wav'),
    start: require('../../assets/sounds/pulse/start.wav'),
    pause: require('../../assets/sounds/pulse/pause.wav'),
    removed: require('../../assets/sounds/pulse/removed.wav'),
    error: require('../../assets/sounds/pulse/error.wav'),
    resume: require('../../assets/sounds/pulse/start.wav'),
  },
  bell: {
    finished: require('../../assets/sounds/bell/finished.wav'),
    start: require('../../assets/sounds/bell/start.wav'),
    pause: require('../../assets/sounds/bell/pause.wav'),
    removed: require('../../assets/sounds/bell/removed.wav'),
    error: require('../../assets/sounds/bell/error.wav'),
    resume: require('../../assets/sounds/bell/start.wav'),
  },
  kalimba: {
    finished: require('../../assets/sounds/kalimba/finished.wav'),
    start: require('../../assets/sounds/kalimba/start.wav'),
    pause: require('../../assets/sounds/kalimba/pause.wav'),
    removed: require('../../assets/sounds/kalimba/removed.wav'),
    error: require('../../assets/sounds/kalimba/error.wav'),
    resume: require('../../assets/sounds/kalimba/start.wav'),
  },
  spark: {
    finished: require('../../assets/sounds/spark/finished.wav'),
    start: require('../../assets/sounds/spark/start.wav'),
    pause: require('../../assets/sounds/spark/pause.wav'),
    removed: require('../../assets/sounds/spark/removed.wav'),
    error: require('../../assets/sounds/spark/error.wav'),
    resume: require('../../assets/sounds/spark/start.wav'),
  },
};
