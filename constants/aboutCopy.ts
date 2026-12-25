import { REPO_URL } from '../components/settings/StarTicket';

export const LICENCE_URL = `${REPO_URL}/blob/main/LICENSE`;

export const aboutExtrasCopy = {
  tagline: 'Downloads almost any link: videos, files, magnets and torrents.',
  licence: { title: 'Open-source license', value: 'GPL-3.0', hint: 'Opens the license page' },
  basedOn: { title: 'Based on Maglev', subtitle: 'Original project by Kaos, GPL-3.0' },
  privacy: { title: 'Privacy policy', hint: 'Opens the privacy policy in your browser' },
  sections: { help: 'Help', community: 'Community', legal: 'Legal' },
  developer: {
    title: 'Who is theSideQuestNPC',
    bio: [
      "I'm a self-taught developer from Addis Ababa, Ethiopia. I make free, useful apps for people, and I don't make any money from them right now.",
      'I use AI the way it is meant to be used, as a tool I direct and check. I do not type "make me a cool app" and ship whatever comes back.',
      'I maintain WatchWave, and I am building Waaver.',
    ],
    watchwave: {
      title: 'WatchWave',
      subtitle: 'watchwave.pro: a free streaming site with no ads, built with React',
      url: 'https://watchwave.pro',
      hint: 'Opens watchwave.pro in your browser',
    },
  },
  help: {
    title: 'Help and guides',
    subtitle: 'The user guide, every setting and error messages',
    hint: 'Opens the Waaver docs in your browser',
  },
  releaseNotes: 'Release notes',
  openFailed: "Couldn't open that link. Try again in a browser.",
  releaseNotesFor: (version: string) => `Release notes for ${version}`,
  licences: {
    title: 'Licenses',
    intro: 'Waaver is free software under the GNU General Public License v3.0.',
    read: 'Read the license',
    readHint: 'Opens the license text on GitHub',
    builtWith: 'Built with',
    rowHint: 'Opens the project page',
  },
  debugLog: {
    title: 'Export debug log',
    subtitle: 'For bug reports',
    dialogTitle: 'Share debug log?',
    dialogBody: 'The log can include file names and website addresses. Send it only to someone you trust.',
    share: 'Share',
    cancel: 'Cancel',
    failed: "Couldn't make the debug log.",
  },
  notes: {
    title: "What's new",
    noneTitle: 'No release notes',
    none: 'There are no notes for this version.',
  },
} as const;

