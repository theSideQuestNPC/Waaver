import type { WaaverIconName } from '../components/WaaverIcon';

/** The headings the "Add more" list is sorted under, in the order they show. */
export const QUICK_GROUPS = ['Do it now', 'Downloads', 'Look and feel', 'Browser and more'] as const;
export type QuickGroup = (typeof QUICK_GROUPS)[number];

interface QuickControlInfo {
  title: string;
  icon: WaaverIconName;
  group: QuickGroup;
}

/** Every quick control Settings can show. Each one flips a real setting or does a real job; components/settings/QuickControls.tsx wires them. */
export const QUICK_CONTROLS = {
  pause: { title: 'Pause all', icon: 'pause', group: 'Do it now' },
  paste: { title: 'Paste link', icon: 'clipboard', group: 'Do it now' },
  scan: { title: 'Scan QR', icon: 'qr', group: 'Do it now' },
  speedtest: { title: 'Speed test', icon: 'bandwidth', group: 'Do it now' },
  shuffle: { title: 'New colours', icon: 'refresh', group: 'Do it now' },
  space: { title: 'Free space', icon: 'storage', group: 'Do it now' },
  inspect: { title: 'Link inspector', icon: 'link', group: 'Do it now' },
  upnext: { title: 'Up next', icon: 'queue', group: 'Do it now' },
  stats: { title: 'Stats', icon: 'grid', group: 'Do it now' },
  surprise: { title: 'Surprise me', icon: 'surprise', group: 'Do it now' },

  limit: { title: 'Speed limit', icon: 'speed-limit', group: 'Downloads' },
  parallel: { title: 'At a time', icon: 'sort', group: 'Downloads' },
  quality: { title: 'Video quality', icon: 'file-video', group: 'Downloads' },
  music: { title: 'Audio only', icon: 'file-audio', group: 'Downloads' },
  wifi: { title: 'Wi-Fi only', icon: 'wifi', group: 'Downloads' },
  vpn: { title: 'VPN only', icon: 'network', group: 'Downloads' },
  boost: { title: 'Boost', icon: 'boost', group: 'Downloads' },
  seed: { title: 'Mobile sharing', icon: 'upload', group: 'Downloads' },
  charging: { title: 'Charging only', icon: 'power', group: 'Downloads' },
  stopDone: { title: 'Stop when done', icon: 'stop', group: 'Downloads' },
  closeDone: { title: 'Close when done', icon: 'power-off', group: 'Downloads' },
  restart: { title: 'Resume after restart', icon: 'play', group: 'Downloads' },
  instant: { title: 'Add instantly', icon: 'share', group: 'Downloads' },
  gallery: { title: 'Hide from gallery', icon: 'file-image', group: 'Downloads' },
  catch: { title: 'Catch links', icon: 'magnet', group: 'Downloads' },
  schedule: { title: 'Schedule', icon: 'schedule', group: 'Downloads' },
  feeds: { title: 'Auto-download', icon: 'feeds', group: 'Downloads' },

  dark: { title: 'Dark mode', icon: 'moon', group: 'Look and feel' },
  black: { title: 'Pure black', icon: 'sun', group: 'Look and feel' },
  sound: { title: 'Sounds', icon: 'alarm', group: 'Look and feel' },
  vibe: { title: 'Vibration', icon: 'bell', group: 'Look and feel' },
  anim: { title: 'Animations', icon: 'interface', group: 'Look and feel' },
  dock: { title: 'Dock shrink', icon: 'select', group: 'Look and feel' },
  shelf: { title: 'Recently finished', icon: 'check', group: 'Look and feel' },

  ads: { title: 'Ad blocking', icon: 'shield', group: 'Browser and more' },
  private: { title: 'Private browsing', icon: 'lock', group: 'Browser and more' },
  darkPages: { title: 'Dark web pages', icon: 'moon', group: 'Browser and more' },
  desktop: { title: 'Desktop sites', icon: 'globe', group: 'Browser and more' },
  update: { title: 'Update checks', icon: 'download', group: 'Browser and more' },
  assistant: { title: 'Assistant', icon: 'assistant', group: 'Browser and more' },
} as const satisfies Record<string, QuickControlInfo>;

export type QuickControlId = keyof typeof QUICK_CONTROLS;
export const QUICK_CONTROL_IDS = Object.keys(QUICK_CONTROLS) as QuickControlId[];

/** What a new install starts with. */
export const DEFAULT_QUICK_CONTROLS: readonly QuickControlId[] = ['pause', 'limit', 'paste', 'speedtest', 'wifi', 'dark', 'shuffle', 'sound'];
/** A landscape tablet has room for more, kept as its own list so the phone's stays short. */
export const DEFAULT_TABLET_QUICK_CONTROLS: readonly QuickControlId[] = [...DEFAULT_QUICK_CONTROLS, 'space', 'scan', 'ads', 'stats', 'upnext', 'quality', 'private', 'music', 'vpn', 'charging', 'instant', 'gallery', 'catch', 'darkPages', 'desktop', 'schedule'];
