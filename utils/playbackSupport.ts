// What this phone can decode, asked once per app run. The quality lists use it to take a picture the phone plays
// (utils/videoSites.ts `buildVideoSiteInfo`). Kotlin caches the probe too, so a second ask is free either way.
import { useEffect, useState } from 'react';
import { maglevEngine, type PlaybackSupport } from 'maglev-engine';

let asked: Promise<PlaybackSupport | null> | null = null;
let known: PlaybackSupport | null = null;

/** The probe's answer, started on the first call. Null when it can't be read: every format then counts as playable. */
export function loadPlaybackSupport(): Promise<PlaybackSupport | null> {
  if (!asked) {
    asked = maglevEngine.getPlaybackSupport().then(
      (s) => (known = s ?? null),
      () => null,
    );
  }
  return asked;
}

