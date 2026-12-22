import type { WaaverIconName } from '../components/WaaverIcon';

/**
 * Things Waaver really does, each with the screen that opens it. Surprise me shows one of these. Every route here is a
 * real screen in the app; nothing starts a download and nothing opens a website.
 */
export interface Surprise {
  id: string;
  icon: WaaverIconName;
  title: string;
  body: string;
  /** Where Try it goes. */
  route: string;
}

export const SURPRISES: readonly Surprise[] = [
  { id: 'schedule', icon: 'calendar', title: 'Set times for your downloads', body: 'Pause or slow downloads at the times you choose, with a rule for each time.', route: '/settings/scheduling' },
  { id: 'queues', icon: 'queue', title: 'Line downloads up in queues', body: 'Make a queue and add downloads to it. Waaver runs them in the order you set.', route: '/queue-profiles' },
  { id: 'presets', icon: 'rule', title: 'Save your favourite options as a preset', body: 'Keep a folder, a speed limit and other options together, then use them again with one tap.', route: '/download-presets' },
  { id: 'site-rules', icon: 'shield', title: 'Give a website its own rules', body: 'Choose a folder or options that apply every time you download from one site.', route: '/site-download-rules' },
  { id: 'clipboard', icon: 'clipboard', title: 'Links you copied, remembered', body: 'Waaver keeps the links you copied so you can add one later without copying it again.', route: '/clipboard-history' },
  { id: 'inspector', icon: 'search', title: 'Look inside a link first', body: 'The link inspector shows where a link goes and what it holds before you add it.', route: '/link-inspector' },
  { id: 'stats', icon: 'ratio', title: 'See how much you have downloaded', body: 'Stats shows your downloads by day, from the downloads Waaver has finished.', route: '/stats' },
  { id: 'look', icon: 'interface', title: 'Make Waaver yours', body: 'Pick a palette, mix your own colours, change how bold they are, or take them from your wallpaper.', route: '/settings/interface' },
  { id: 'sounds', icon: 'bell', title: 'Choose how Waaver sounds and feels', body: 'Pick a sound pack, set a sound for each event, and turn haptic feedback on or off.', route: '/settings/sounds' },
  { id: 'notifications', icon: 'bell', title: 'Decide what Waaver tells you', body: 'Choose which alerts Waaver sends you, and which ones stay quiet.', route: '/settings/notifications' },
  { id: 'backup', icon: 'storage', title: 'Back up your settings', body: 'Save your settings to a file and bring them back whenever you need them.', route: '/settings/backup' },
  { id: 'quick-actions', icon: 'bolt', title: 'Quick actions you choose', body: 'Choose which shortcuts Waaver offers you.', route: '/quick-actions' },
  { id: 'free-space', icon: 'storage', title: 'Find out what is using your space', body: 'See how much free space your phone has before you add something big.', route: '/free-space' },
  { id: 'filenames', icon: 'pencil', title: 'Name files your way', body: 'Build a template so downloads are named the same tidy way every time.', route: '/filename-templates' },
  { id: 'up-next', icon: 'forward', title: 'See what is up next', body: 'The up next list shows the downloads that are waiting to start.', route: '/up-next' },
];

/** A random surprise that is not `exceptId` (so Another one never repeats the card you are looking at). */
export function pickSurprise(exceptId?: string, random: () => number = Math.random): Surprise {
  const pool = SURPRISES.filter((s) => s.id !== exceptId);
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}
