import type { WaaverIconName } from '../components/WaaverIcon';

/** One thing the guide explains. `route` makes the card a shortcut to the screen it talks about. */
export interface GuideItem {
  icon: WaaverIconName;
  title: string;
  body: string;
  route?: string;
}

export interface GuideCategory {
  id: string;
  label: string;
  icon: WaaverIconName;
  heading: string;
  intro: string;
  items: readonly GuideItem[];
}

/** Waaver Guide (Settings): what Waaver is, what it does and how to make it yours. Every shortcut points at a real screen. */
export const guideCopy = {
  title: 'Waaver Guide',
  rowValue: 'Learn what Waaver can do',
  tabsLabel: 'Guide sections',
} as const;

export const GUIDE: readonly GuideCategory[] = [
  {
    id: 'what',
    label: 'What is Waaver?',
    icon: 'waves',
    heading: 'Meet Waaver',
    intro: 'Waaver is a download manager for your phone. You add a link, a magnet link or a torrent file, and Waaver brings it to your device.',
    items: [
      { icon: 'waves', title: 'A download is a wave', body: 'Each download on the home screen is a wave. Waves move while data arrives and settle when they finish.' },
      { icon: 'download', title: 'Links, magnets and torrents', body: 'Add a web link, a magnet link or a .torrent file. Waaver works out which kind it is.' },
      { icon: 'video', title: 'Videos from websites', body: 'Waaver can download videos from many websites when you open the page in its browser or paste the link.' },
      { icon: 'heart', title: 'Free and open source', body: 'Waaver is open source and is released under the GPL-3.0 licence. Its licences are listed in About.' },
    ],
  },
  {
    id: 'features',
    label: 'Features',
    icon: 'guide',
    heading: 'What is inside',
    intro: 'Waaver has a few main places. Each one is a tab at the bottom, and the Add button sits next to them.',
    items: [
      { icon: 'waves', title: 'Waves', body: 'Your downloads, with speed, progress and the time left. Swipe a card for quick actions.' },
      { icon: 'search', title: 'Search', body: 'Look for files across the sources you turn on.', route: '/search' },
      { icon: 'feeds', title: 'Feeds', body: 'Follow feeds and see new items as they arrive.', route: '/feeds' },
      { icon: 'browser', title: 'Browser', body: 'Open a page and Waaver finds the files and videos on it.' },
      { icon: 'settings', title: 'Settings', body: 'Everything you can change, with a search box at the top.' },
    ],
  },
  {
    id: 'tips',
    label: 'Tips & tricks',
    icon: 'tips',
    heading: 'Small things that help',
    intro: 'A few things that are easy to miss.',
    items: [
      { icon: 'forward', title: 'Swipe a wave', body: 'Swipe a card to the right to pause or resume it (a finished card is removed instead), and to the left to remove it. You choose the swipe actions in Settings.' },
      { icon: 'more', title: 'Hold a card', body: 'Press and hold a card for a menu of actions for that download.' },
      { icon: 'search', title: 'Search your settings', body: 'Type a word at the top of Settings, such as wifi or dark, and jump straight to it.' },
      { icon: 'clipboard', title: 'Copied a link?', body: 'Waaver notices a link on your clipboard and offers to add it.' },
      { icon: 'tips', title: 'How-to cards', body: 'The older tip cards, one tip at a time, are still here.', route: '/settings/tips' },
    ],
  },
  {
    id: 'quick',
    label: 'Quick actions',
    icon: 'bolt',
    heading: 'The Add menu',
    intro: 'Tap the round Add button to open it. The two actions nearest your thumb are the ones you use most.',
    items: [
      { icon: 'clipboard', title: 'Paste link', body: 'Adds the link you copied. It is greyed out when there is nothing to paste.' },
      { icon: 'link', title: 'Type a link', body: 'Type or paste any web link or magnet link.' },
      { icon: 'queue', title: 'Many links', body: 'Add a whole list of links at once.' },
      { icon: 'file', title: '.torrent file', body: 'Pick a torrent file from your phone.' },
      { icon: 'qr', title: 'Scan a QR code', body: 'Read a download link from a QR code. You review it before anything is added.' },
      { icon: 'surprise', title: 'Surprise me', body: 'Shows one thing Waaver can do that you may not have tried yet.' },
    ],
  },
  {
    id: 'custom',
    label: 'Customise',
    icon: 'interface',
    heading: 'Make it yours',
    intro: 'Waaver follows your colours. Most of this is in Settings, under Appearance.',
    items: [
      { icon: 'interface', title: 'Palettes', body: 'Pick a ready-made palette, or mix your own three colours with the colour wheel and save them as a preset.', route: '/settings/interface' },
      { icon: 'moon', title: 'Light and dark', body: 'Follow your phone, or choose light or dark yourself.', route: '/settings/interface' },
      { icon: 'sun', title: 'Boldness and contrast', body: 'Make colours softer or stronger, and make text stand out more.', route: '/settings/interface' },
      { icon: 'grid', title: 'Wave tiles', body: 'On the home screen, swipe the top card to see more tiles. You choose which ones appear and in what order.' },
      { icon: 'text-size', title: 'Tabs and fonts', body: 'Choose which tabs show at the bottom and how text looks.', route: '/settings/interface' },
      { icon: 'bell', title: 'Sounds and haptics', body: 'Pick a sound pack, set a sound for each event and turn vibration on or off.', route: '/settings/sounds' },
    ],
  },
  {
    id: 'downloads',
    label: 'Downloads',
    icon: 'download',
    heading: 'Managing downloads',
    intro: 'Add something, and Waaver shows how it is going.',
    items: [
      { icon: 'queue', title: 'Queues', body: 'Put downloads in a queue and Waaver runs them in the order you set.', route: '/queue-profiles' },
      { icon: 'rule', title: 'Presets', body: 'Save a set of options once and reuse it.', route: '/download-presets' },
      { icon: 'calendar', title: 'Scheduling', body: 'Choose times to pause or slow downloads.', route: '/settings/scheduling' },
      { icon: 'clock', title: 'Time left', body: 'Each active card shows an estimate worked out from the data still to come and the speed right now.' },
      { icon: 'folder', title: 'Where files go', body: 'New installs save to a Waaver folder inside your Download folder, unless you pick another place. A phone that already has a Maglev folder keeps using it.', route: '/settings/storage' },
    ],
  },
  {
    id: 'torrents',
    label: 'Torrents',
    icon: 'magnet',
    heading: 'Torrents in detail',
    intro: 'Open a torrent to see what it holds and who it is connected to.',
    items: [
      { icon: 'file', title: 'Choose your files', body: 'Pick which files to download. Skipped files are marked, and you can change your mind later.' },
      { icon: 'priority-first', title: 'File priority', body: 'Give a file High, Normal or Low priority, or skip it.' },
      { icon: 'tracker', title: 'Trackers', body: 'See the trackers a torrent uses, add one, remove one, or refresh the list.' },
      { icon: 'peers', title: 'Peers', body: 'See who you are connected to and how much each one sends.' },
      { icon: 'pieces', title: 'Pieces', body: 'A map of the torrent: pieces you have, pieces half done and pieces still missing.' },
    ],
  },
  {
    id: 'more',
    label: 'More',
    icon: 'compass',
    heading: 'Everything else',
    intro: 'A few more places worth knowing.',
    items: [
      { icon: 'browser', title: 'The browser', body: 'Waaver has its own browser that spots files and videos on the pages you visit.' },
      { icon: 'bell', title: 'Notifications', body: 'Choose which alerts Waaver sends.', route: '/settings/notifications' },
      { icon: 'ratio', title: 'Stats', body: 'See your downloads by day.', route: '/stats' },
      { icon: 'storage', title: 'Backup', body: 'Save your settings to a file and bring them back later.', route: '/settings/backup' },
      { icon: 'about', title: 'About', body: 'Version, licence and credits.', route: '/settings/about' },
    ],
  },
];
