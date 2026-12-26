import type { PixelIconName } from '../components/PixelIcon';

export interface Announcement {
  /** Never reuse one: a phone remembers which ids it has shown. */
  id: string;
  /** The app version it came with. */
  version: string;
  title: string;
  body: string;
  icon: PixelIconName;
  /** Where a tap goes. */
  route: string;
}

/** News shown under the horn in Settings, newest first. Add one here and everyone who gets the update sees the dot. */
export const ANNOUNCEMENTS: readonly Announcement[] = [
  {
    id: 'quick-controls',
    version: '0.9.0',
    title: 'Quick controls are yours now',
    body: 'Tap the pencil beside the search box in Settings. Take out what you never use and add what you do.',
    icon: 'pencil',
    route: '/settings',
  },
  {
    id: 'sound-packs',
    version: '0.9.0',
    title: 'Give Waaver a voice',
    body: 'Pick a sound pack, or a different sound for every event.',
    icon: 'alarm',
    route: '/settings/sounds',
  },
  {
    id: 'palettes',
    version: '0.9.0',
    title: 'Nine palettes, or your own',
    body: 'Start from Ocean, mix three colours yourself, or take them from your wallpaper on Android 12 and later.',
    icon: 'sun',
    route: '/settings/interface',
  },
];
