import { useEffect } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { screenOn } from '../utils/prefs/extras';

/** Holds the screen on while `watching` is true and the setting is on. */
export function useKeepScreenOn(watching: boolean, tag: string) {
  const on = screenOn.use() && watching;
  useEffect(() => {
    if (!on) return undefined;
    // A browser can refuse the wake lock; the download does not care.
    activateKeepAwakeAsync(tag).catch(() => {});
    return () => {
      deactivateKeepAwake(tag).catch(() => {});
    };
  }, [on, tag]);
}
