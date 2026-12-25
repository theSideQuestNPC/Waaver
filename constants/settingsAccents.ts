/**
 * The colour each settings screen's icon wears, so a row is told apart at a glance (Appearance is blue, Storage amber,
 * and so on). Fixed hues: they are lightened in dark mode and dropped for the palette's own pill colour wherever they
 * would not stand out from the tile they sit on.
 */
export const SETTINGS_ACCENTS: Record<string, string> = {
  interface: '#2F7BFF',
  notifications: '#FF5C7A',
  sounds: '#B455F0',
  downloads: '#17A673',
  speed: '#F5A524',
  storage: '#E8833A',
  'video-sites': '#E5484D',
  debrid: '#3FA7D6',
  scheduling: '#6E5BE6',
  watch: '#12A594',
  browser: '#3E63DD',
  feeds: '#F76B15',
  assistant: '#8E4EC6',
  'search-providers': '#2BA3C4',
  subtitles: '#C2A100',
  network: '#1FA5A0',
  power: '#46A758',
  backup: '#5E7CE2',
  updates: '#30A46C',
  about: '#8E4EC6',
  tips: '#E93D82',
  guide: '#E93D82',
  '/stats': '#0091FF',
};

/** Each settings screen's own shape, for its big badge and the soft shape in its top corner. */
export const SETTINGS_SHAPES = {
  interface: 'p8',
  notifications: 'p9',
  sounds: 'p6',
  downloads: 'p7',
  speed: 'p5',
  storage: 'p10',
  'video-sites': 'flower',
  debrid: 'p6',
  scheduling: 'circle',
  watch: 'p7',
  browser: 'p12',
  feeds: 'p9',
  assistant: 'flower',
  'search-providers': 'circle',
  subtitles: 'oval',
  network: 'p10',
  power: 'p5',
  backup: 'p8',
  updates: 'p12',
  about: 'circle',
  tips: 'p9',
  guide: 'p6',
} as const;

/** One colour for each category's own icon. */
export const CATEGORY_ACCENTS: Record<string, string> = {
  Waves: '#2F7BFF',
  General: '#8E4EC6',
  'Finding things': '#12A594',
  'Network and power': '#F5A524',
  App: '#E93D82',
};

/** The ink a badge starts from before it is checked against its fill. */
export const SETTINGS_WHITE = '#FFFFFF';
/** What a badge's fill is mixed toward in dark mode. */
export const SETTINGS_BLACK = '#000000';
/** The Settings pages' background at night: a neutral matte black, not the palette's colour. */
export const SETTINGS_MATTE = '#121212';
export const PURE_BLACK = '#000000';
/** The cards and raised controls on the matte black: neutral, like the Pure black look a step lighter. */
export const SETTINGS_MATTE_SURFACE = '#1B1D20';
export const SETTINGS_MATTE_RAISED = '#2A2D32';
