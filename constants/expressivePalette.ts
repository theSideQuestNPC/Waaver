/**
 * Expressive role palette. The nine built-in palettes are Material 3 tonal palettes, three families of three (ocean,
 * botanical, atmospheric), with their own light and dark tones; "custom" is derived from the three seed colours through
 * the Material 3 scheme. Hex lives here so screens read roles only.
 */
import { boldenHex, contrastRatio, ensureContrast, hexToHsv, hsvToHex } from '../utils/color';
import type { ColorSeeds, ContrastLevel, ExpressivePreset, M3ColorScheme } from './themeM3';

/** The roles a palette is written as; the container and error roles are derived from them (see `withContainers`). */
export interface ExpressiveBaseRoles {
  bg: string;
  /** Cards and sheets. */
  s1: string;
  /** Chips, tabs, quiet fills. */
  s2: string;
  ink: string;
  ink2: string;
  line: string;
  /** Primary + its on-colour. */
  a: string;
  aon: string;
  /** Secondary + its on-colour. */
  b: string;
  bon: string;
  /** Tertiary (selection and highlight) + its on-colour. */
  c: string;
  con: string;
  hero: string;
  heron: string;
  heroAcc: string;
  /** The black pill: dock, round buttons. */
  pill: string;
  pillOn: string;
  /** The navigation dock surface: a soft toned gray, never black. */
  dock: string;
  dockOn: string;
}

/**
 * Four roles for each colour, as in Material 3: the colour (a, b, c), its on-colour (aon, bon, con), its container
 * (aC, bC, cC) and the on-colour for the container (aCon, bCon, cCon). The container is the lighter wash in light mode and
 * the deeper tone in dark mode, with its own ink; the error colour has the same four. All pairs read at 4.5:1 or better.
 */
export interface ExpressiveRoles extends ExpressiveBaseRoles {
  aC: string;
  aCon: string;
  bC: string;
  bCon: string;
  cC: string;
  cCon: string;
  err: string;
  errOn: string;
  errC: string;
  errCon: string;
}

type PresetKey = 'ocean' | 'lagoon' | 'fern' | 'rose' | 'plum' | 'coral' | 'abyss' | 'seaglass' | 'pearl';

/**
 * Written out from Material's HCT tonal palettes, so light and dark each have their own tones: by day primary 42,
 * secondary 79, accent 74 on a tone-95 page; at night 80, 78, 80 on a tone-7 page that is deep but not black, with cards
 * (13), chips (19) and the dock (17) stepping up from it. The keys are what is saved on the phone, so they keep their
 * first names; the names on screen are in themeM3. Order: ocean, botanical, atmospheric.
 */
const ALL: Record<PresetKey, { light: ExpressiveBaseRoles; dark: ExpressiveBaseRoles }> = {
  ocean: {
    light: { bg: '#E5F3F9', s1: '#FFFFFF', s2: '#CEE7F1', ink: '#111D22', ink2: '#384F57', line: '#B7D0DA', a: '#286798', aon: '#FFFFFF', b: '#8CCEDD', bon: '#00242A', c: '#7CC695', con: '#00210F', hero: '#286798', heron: '#FFFFFF', heroAcc: '#8CD7A5', pill: '#212E33', pillOn: '#E5F3F9', dock: '#FFFFFF', dockOn: '#384F57' },
    dark: { bg: '#0A171C', s1: '#172328', s2: '#233035', ink: '#DAE8EE', ink2: '#ACC5CF', line: '#2F454E', a: '#96CCFF', aon: '#003353', b: '#89CBDB', bon: '#003139', c: '#8CD7A5', con: '#00391E', hero: '#004A76', heron: '#D8EAFF', heroAcc: '#8CD7A5', pill: '#2C393E', pillOn: '#DCEAF1', dock: '#1F2C31', dockOn: '#B2CAD4' },
  },
  lagoon: {
    light: { bg: '#E4F4F6', s1: '#FFFFFF', s2: '#CCE8EC', ink: '#101E20', ink2: '#365053', line: '#B6D1D5', a: '#006F69', aon: '#FFFFFF', b: '#91CDDB', bon: '#00242A', c: '#78C693', con: '#00210F', hero: '#006F69', heron: '#FFFFFF', heroAcc: '#88D7A3', pill: '#202E31', pillOn: '#E4F4F6', dock: '#FFFFFF', dockOn: '#365053' },
    dark: { bg: '#09181A', s1: '#162426', s2: '#223133', ink: '#D8E8EB', ink2: '#ABC6CA', line: '#2D464A', a: '#7AD6CE', aon: '#003734', b: '#8ECAD9', bon: '#003139', c: '#88D7A3', con: '#00391E', hero: '#00504B', heron: '#9CF8EF', heroAcc: '#88D7A3', pill: '#2B393C', pillOn: '#DBEBEE', dock: '#1E2C2E', dockOn: '#B0CBD0' },
  },
  abyss: {
    light: { bg: '#EDF0FF', s1: '#FFFFFF', s2: '#D9E2FF', ink: '#161B28', ink2: '#424B63', line: '#C2CCE8', a: '#4560AA', aon: '#FFFFFF', b: '#8FCBF2', bon: '#002233', c: '#CAAAE3', con: '#280E3F', hero: '#4560AA', heron: '#FFFFFF', heroAcc: '#DBBAF5', pill: '#272C39', pillOn: '#EDF0FF', dock: '#FFFFFF', dockOn: '#424B63' },
    dark: { bg: '#101522', s1: '#1C212E', s2: '#292E3B', ink: '#E0E5F7', ink2: '#B7C0DD', line: '#394259', a: '#B4C5FF', aon: '#052B74', b: '#8DC8F0', bon: '#003045', c: '#DBBAF5', con: '#3E2555', hero: '#26428B', heron: '#E3E7FF', heroAcc: '#DBBAF5', pill: '#323745', pillOn: '#E3E8FA', dock: '#252A37', dockOn: '#BDC6E2' },
  },
  fern: {
    light: { bg: '#ECF3E6', s1: '#FFFFFF', s2: '#DAE6D4', ink: '#171D16', ink2: '#434E41', line: '#C3D0BE', a: '#586A2E', aon: '#FFFFFF', b: '#A8CDA8', bon: '#05250D', c: '#D9B14C', con: '#251A00', hero: '#586A2E', heron: '#FFFFFF', heroAcc: '#EBC15B', pill: '#282E26', pillOn: '#ECF3E6', dock: '#FFFFFF', dockOn: '#434E41' },
    dark: { bg: '#111710', s1: '#1D231C', s2: '#2A3028', ink: '#E1E7DB', ink2: '#B8C5B3', line: '#3A4538', a: '#BACF88', aon: '#263500', b: '#A6CAA5', bon: '#133218', c: '#EBC15B', con: '#3F2E00', hero: '#3C4C14', heron: '#DBF1A6', heroAcc: '#EBC15B', pill: '#323930', pillOn: '#E4EADE', dock: '#252C24', dockOn: '#BECAB8' },
  },
  seaglass: {
    light: { bg: '#E7F4EE', s1: '#FFFFFF', s2: '#D2E7DF', ink: '#131E1A', ink2: '#3C4F49', line: '#BBD1C9', a: '#2A6D6E', aon: '#FFFFFF', b: '#A4CCBE', bon: '#00251C', c: '#F3A286', con: '#380D00', hero: '#2A6D6E', heron: '#FFFFFF', heroAcc: '#FFB59B', pill: '#232E2B', pillOn: '#E7F4EE', dock: '#FFFFFF', dockOn: '#3C4F49' },
    dark: { bg: '#0D1815', s1: '#192420', s2: '#26302D', ink: '#DCE8E3', ink2: '#B0C6BE', line: '#334640', a: '#91D2D2', aon: '#003737', b: '#A1CABB', bon: '#093229', c: '#FFB59B', con: '#54210D', hero: '#004F50', heron: '#B3F4F4', heroAcc: '#FFB59B', pill: '#2E3936', pillOn: '#DFEBE5', dock: '#212C29', dockOn: '#B6CBC3' },
  },
  rose: {
    light: { bg: '#EEF3E2', s1: '#FFFFFF', s2: '#DCE6CE', ink: '#181D13', ink2: '#454E3C', line: '#C5D0B8', a: '#1A7148', aon: '#FFFFFF', b: '#B8CC89', bon: '#182300', c: '#F2A649', con: '#2B1700', hero: '#1A7148', heron: '#FFFFFF', heroAcc: '#FFB866', pill: '#282E23', pillOn: '#EEF3E2', dock: '#FFFFFF', dockOn: '#454E3C' },
    dark: { bg: '#12170E', s1: '#1E2319', s2: '#2B3025', ink: '#E2E7D7', ink2: '#BAC5AD', line: '#3C4533', a: '#85D8A6', aon: '#003920', b: '#B5C986', bon: '#233100', c: '#FFB866', con: '#482900', hero: '#005230', heron: '#A7FAC6', heroAcc: '#FFB866', pill: '#33392E', pillOn: '#E5EADA', dock: '#262C21', dockOn: '#C0CAB2' },
  },
  plum: {
    light: { bg: '#F6EEFE', s1: '#FFFFFF', s2: '#E8DEF9', ink: '#1D1A25', ink2: '#4F485D', line: '#D2C8E2', a: '#715698', aon: '#FFFFFF', b: '#B8C1F7', bon: '#121C48', c: '#F49DB5', con: '#3B051B', hero: '#715698', heron: '#FFFFFF', heroAcc: '#FFB1C5', pill: '#2E2A36', pillOn: '#F6EEFE', dock: '#FFFFFF', dockOn: '#4F485D' },
    dark: { bg: '#17141F', s1: '#23202C', s2: '#302C39', ink: '#EAE2F3', ink2: '#C6BDD6', line: '#453F54', a: '#D7BAFF', aon: '#3C2261', b: '#B6BEF4', bon: '#202955', c: '#FFB1C5', con: '#561B30', hero: '#543A79', heron: '#F1E3FF', heroAcc: '#FFB1C5', pill: '#393542', pillOn: '#EDE5F6', dock: '#2C2834', dockOn: '#CCC2DC' },
  },
  pearl: {
    light: { bg: '#EEF0FF', s1: '#FFFFFF', s2: '#DDE1FA', ink: '#181B26', ink2: '#454B5F', line: '#C6CBE3', a: '#545BAE', aon: '#FFFFFF', b: '#99C7FF', bon: '#00213D', c: '#D8B152', con: '#251A00', hero: '#545BAE', heron: '#FFFFFF', heroAcc: '#EAC261', pill: '#292C37', pillOn: '#EEF0FF', dock: '#FFFFFF', dockOn: '#454B5F' },
    dark: { bg: '#121520', s1: '#1E212C', s2: '#2B2E39', ink: '#E3E4F4', ink2: '#BBC0D8', line: '#3C4255', a: '#BEC2FF', aon: '#1E2578', b: '#94C4FF', bon: '#002E51', c: '#EAC261', con: '#3F2E00', hero: '#373E90', heron: '#E7E6FF', heroAcc: '#EAC261', pill: '#343742', pillOn: '#E6E7F7', dock: '#272A35', dockOn: '#C1C6DD' },
  },
  coral: {
    light: { bg: '#E7F2F9', s1: '#FFFFFF', s2: '#D1E6F1', ink: '#131D22', ink2: '#3B4E57', line: '#BBCFDA', a: '#2A6B80', aon: '#FFFFFF', b: '#94CECD', bon: '#002424', c: '#FBA06B', con: '#331200', hero: '#2A6B80', heron: '#FFFFFF', heroAcc: '#FFB68E', pill: '#232E33', pillOn: '#E7F2F9', dock: '#FFFFFF', dockOn: '#3B4E57' },
    dark: { bg: '#0C171C', s1: '#192328', s2: '#253035', ink: '#DCE7EE', ink2: '#B0C4CF', line: '#32454E', a: '#93CFE7', aon: '#003544', b: '#91CBCA', bon: '#003232', c: '#FFB68E', con: '#532200', hero: '#004D61', heron: '#C7EEFF', heroAcc: '#FFB68E', pill: '#2E383E', pillOn: '#DFEAF1', dock: '#212B31', dockOn: '#B5CAD4' },
  },
};

/** The default boldness is a factor of 1.22; the designed palettes are exactly right there, and the slider moves round it. */
const DEFAULT_FACTOR = 1.224; // design-exception: boldnessFactor(DEFAULT_BOLDNESS)

/** The day sky's sun over the Waves sea: warm in every palette. */
export const SUN = '#FFB627';

export const isNight = (ink: string) => contrastRatio(ink, '#000000') > contrastRatio(ink, '#FFFFFF');

function parse(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Blend `from` toward `to` by t (0..1), both #RRGGBB. */
export function mixHex(from: string, to: string, t: number): string {
  const a = parse(from);
  const b = parse(to);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** A colour washed towards white: 0 is the colour, 1 is white. */
export function washHex(hex: string, t: number): string {
  return mixHex(hex, '#FFFFFF', t);
}

/**
 * The three card tones in order for stacked cards and tips: primary, secondary, then a lighter primary. Index 3 is
 * primary again.
 */
export function roleCycle(r: Pick<ExpressiveRoles, 'a' | 'aon' | 'b' | 'bon' | 'ink' | 'aC' | 'aCon' | 'bC' | 'bCon'>, index: number): { bg: string; fg: string } {
  const t = ((index % 3) + 3) % 3;
  // At night a card is a big area, so it takes the deep container and its soft ink.
  if (isNight(r.ink) && t < 2) return t === 0 ? { bg: r.aC, fg: r.aCon } : { bg: r.bC, fg: r.bCon };
  if (t === 0) {
    // A bolder step of the primary where its ink is light, so a card stands off the primary-toned page.
    const bold = contrastRatio(r.aon, '#000000') > contrastRatio(r.aon, '#FFFFFF') ? mixHex(r.a, '#000000', 0.22) : r.a;
    return { bg: bold, fg: r.aon };
  }
  if (t === 1) return { bg: r.b, fg: r.bon };
  // The third is a lighter tone of the primary, not the tertiary, so no card looks like the dock's yellow Add button.
  const night = isNight(r.ink);
  const bg = night ? mixHex(r.a, '#000000', 0.55) : mixHex(r.a, '#FFFFFF', 0.35);
  return { bg, fg: ensureContrast(r.ink, bg, 4.5) };
}

/** The roles the Waves hero tiles wear: a secondary-colour tile with dark ink and accents. The rest of the app keeps its own hero. */
export function heroTileRoles(r: ExpressiveRoles): ExpressiveRoles {
  // By day the secondary at full strength (any white mixed in reads as washed out); at night its deep container.
  if (isNight(r.ink)) return { ...r, hero: r.bC, heron: r.bCon, heroAcc: r.c };
  return { ...r, hero: r.b, heron: ensureContrast(r.bon, r.b, 4.5), heroAcc: r.pill };
}

/** Below this HSV saturation a colour counts as grey. */
const GREY = 0.1;

const CONTRAST_MIX: Record<ContrastLevel, number> = { standard: 0, medium: 0.35, high: 0.7 };

/** Role values for a custom preset: the M3 scheme from the three seeds, mapped onto the sheet's roles. */
function fromScheme(s: M3ColorScheme, dark: boolean): ExpressiveBaseRoles {
  return {
    bg: s.background,
    s1: dark ? s.surfaceContainerLow : '#FFFFFF',
    s2: s.surfaceContainerHigh,
    ink: s.onSurface,
    ink2: s.onSurfaceVariant,
    line: s.outlineVariant,
    a: s.primary,
    aon: s.onPrimary,
    b: s.secondary,
    bon: s.onSecondary,
    c: s.tertiary,
    con: s.onTertiary,
    hero: dark ? s.tertiary : s.primary,
    heron: dark ? s.onTertiary : s.onPrimary,
    heroAcc: dark ? s.onTertiary : s.tertiary,
    pill: dark ? s.surfaceContainerHighest : s.inverseSurface,
    pillOn: dark ? s.onSurface : s.inverseOnSurface,
    dock: dark ? s.surfaceContainerHighest : '#FFFFFF',
    dockOn: s.onSurfaceVariant,
  };
}

export interface BuildRolesInput {
  preset: ExpressivePreset;
  dark: boolean;
  contrast: ContrastLevel;
  pureBlack: boolean;
  /** The M3 scheme for the current seeds; used for the custom preset only. */
  scheme: M3ColorScheme;
  seeds: ColorSeeds;
  /** Saturation multiplier for the chromatic roles (primary, secondary, tertiary, hero). 1 leaves the palette as defined. */
  boldness?: number;
  /** The lowest contrast ratio text may have on its colour. Left out, text keeps the palette's own colours. */
  minContrast?: number;
}

/**
 * Page and surface tones for a preset: the preset's own hue at a whisper of saturation, so a violet app has violet-grey
 * surfaces and an ocean app blue-grey ones, in step with Material 3's tonal surfaces. Dark mode is charcoal with clear steps
 * between the page, cards and chips. Warm hues (orange to lime) take less tint, because a dark orange or lime tint reads
 * as brown or olive mud rather than as that colour. The chromatic roles (primary, secondary, tertiary) are not touched.
 */
function tonalSurfaces(primary: string, dark: boolean): Pick<ExpressiveBaseRoles, 'bg' | 's1' | 's2' | 'line' | 'dock' | 'pill'> {
  const { h, s: chroma } = hexToHsv(primary);
  const warm = h >= 8 && h <= 105;
  // A grey has no hue of its own (it reads as 0, red), so its surfaces stay grey.
  const tone = (s: number, v: number) => hsvToHex({ h, s: chroma < GREY ? 0 : s, v });
  if (dark) {
    const s = warm ? 0.07 : 0.16;
    return { bg: tone(s, 0.105), s1: tone(s, 0.155), s2: tone(s, 0.21), line: tone(s, 0.28), dock: tone(s, 0.25), pill: tone(s, 0.18) };
  }
  const s = warm ? 0.04 : 0.055;
  return { bg: tone(s, 0.975), s1: '#FFFFFF', s2: tone(s * 1.8, 0.93), line: tone(s * 2.4, 0.86), dock: '#FFFFFF', pill: tone(warm ? 0.12 : 0.28, 0.18) };
}

function calm(hex: string): string {
  const { h, s, v } = hexToHsv(hex);
  return hsvToHex({ h, s: s * 0.68, v });
}

export function buildExpressiveRoles({ preset, dark, contrast, pureBlack, scheme, boldness = 1, minContrast }: BuildRolesInput): ExpressiveRoles {
  const custom = preset === 'custom';
  const r: ExpressiveBaseRoles = { ...(custom ? fromScheme(scheme, dark) : ALL[preset][dark ? 'dark' : 'light']) };
  if (custom) Object.assign(r, tonalSurfaces(r.a, dark));
  const strength = custom || boldness === 1 ? boldness : boldness / DEFAULT_FACTOR;
  if (strength !== 1) {
    r.a = boldenHex(r.a, strength);
    r.b = boldenHex(r.b, strength);
    r.c = boldenHex(r.c, strength);
    r.hero = boldenHex(r.hero, strength);
  }
  const k = CONTRAST_MIX[contrast];
  if (k > 0) {
    r.ink2 = mixHex(r.ink2, r.ink, k);
    r.line = mixHex(r.line, r.ink, k * 0.6);
  }
  if (pureBlack && dark) {
    r.bg = '#000000';
    r.s1 = mixHex('#000000', r.s1, 0.55);
    r.s2 = mixHex('#000000', r.s2, 0.7);
    r.dock = mixHex('#000000', r.dock, 0.75);
  }
  // The page is the lightest tint of the primary; at night a matte near-black of its hue (Pure black keeps its own).
  if (custom && !dark) {
    // Big blocks of full-strength colour glare on a light screen, so the accents give up some of theirs.
    r.a = calm(r.a);
    r.b = calm(r.b);
    r.hero = calm(r.hero);
    // A clear step between the page and its cards, or the cards all but vanish.
    r.bg = washHex(r.a, 0.9);
    r.s1 = '#FFFFFF';
    r.s2 = washHex(r.a, 0.66);
    r.ink2 = ensureContrast(r.ink2, r.s2, 4.5);
  } else if (custom && !pureBlack) {
    // Matte: the primary's hue at low strength for the page, a clearer step for cards and chips so they keep colour.
    // Warm hues take less, or they turn brown.
    const { h, s: chroma } = hexToHsv(r.a);
    const warm = h >= 8 && h <= 105;
    const tone = (s: number, v: number) => hsvToHex({ h, s: chroma < GREY ? 0 : warm ? s * 0.6 : s, v });
    r.bg = tone(0.22, 0.095);
    r.s1 = tone(0.34, 0.17);
    r.s2 = tone(0.42, 0.25);
    r.line = tone(0.34, 0.32);
    r.ink = ensureContrast(r.ink, r.s2, 7);
    r.ink2 = ensureContrast(r.ink2, r.s2, 4.5);
  }
  if (minContrast) {
    // A bolder colour can leave its text too faint, so each text colour is pushed only as far as it needs to read.
    r.aon = ensureContrast(r.aon, r.a, minContrast);
    r.bon = ensureContrast(r.bon, r.b, minContrast);
    r.con = ensureContrast(r.con, r.c, minContrast);
    r.heron = ensureContrast(r.heron, r.hero, minContrast);
    r.pillOn = ensureContrast(r.pillOn, r.pill, minContrast);
    r.dockOn = ensureContrast(r.dockOn, r.dock, minContrast * 0.8);
    r.ink = ensureContrast(r.ink, r.bg, minContrast);
    r.ink2 = ensureContrast(ensureContrast(r.ink2, r.bg, minContrast * 0.75), r.s1, minContrast * 0.7);
  }
  return withContainers(r, dark);
}

/** Adds the container roles (and the error set) for the mode, from the final colours, so a bolder or custom palette gets them too. */
function withContainers(r: ExpressiveBaseRoles, dark: boolean): ExpressiveRoles {
  const a = tonalTile(r, 'a', dark);
  const b = tonalTile(r, 'b', dark);
  const c = tonalTile(r, 'c', dark);
  return {
    ...r,
    aC: a.bg, aCon: a.fg,
    bC: b.bg, bCon: b.fg,
    cC: c.bg, cCon: c.fg,
    err: dark ? '#FFB4AB' : '#BA1A1A',
    errOn: dark ? '#690005' : '#FFFFFF',
    errC: dark ? '#93000A' : '#FFDAD6',
    errCon: dark ? '#FFDAD6' : '#410002',
  };
}

/**
 * A tonal container for a tile: a pale wash by day, a deep tone of the same hue at night (Material's container tones),
 * with its own readable ink. Greys (Mono) stay grey. `hueShift` turns the hue round the wheel for a tile that sits
 * between two roles.
 */
export function tonalTile(r: Pick<ExpressiveBaseRoles, 'a' | 'b' | 'c'>, which: 'a' | 'b' | 'c', dark: boolean, hueShift = 0): { bg: string; fg: string } {
  const hsv = hexToHsv(r[which]);
  const grey = hsv.s < 0.08;
  if (dark) {
    const hue = (((hsv.h + hueShift) % 360) + 360) % 360;
    const deep = hsvToHex({ h: hue, s: grey ? 0 : Math.max(0.45, Math.min(0.68, hsv.s * 1.5)), v: 0.34 });
    return { bg: deep, fg: ensureContrast(hsvToHex({ h: hue, s: grey ? 0 : 0.14, v: 0.95 }), deep, 7) };
  }
  const h = (((hsv.h + hueShift) % 360) + 360) % 360;
  const bg = hsvToHex({ h, s: grey ? 0 : 0.17, v: 0.97 });
  const fg = ensureContrast(hsvToHex({ h, s: grey ? 0 : 0.7, v: 0.2 }), bg, 7);
  return { bg, fg };
}

/** The dock's fill: the secondary colour, a touch bolder by day and its deep container at night. */
export function dockSurface(r: ExpressiveRoles): string {
  return isNight(r.ink) ? r.bC : boldenHex(r.b, 1.1);
}

/** The ink of the dock's unselected items. */
export function dockInk(r: ExpressiveRoles): string {
  return isNight(r.ink) ? r.bCon : r.bon;
}

/** The selected item in the dock: a lighter tone of the dock's own colour, with its ink checked. */
export function dockSelected(r: ExpressiveRoles): { bg: string; fg: string } {
  const bg = isNight(r.ink) ? r.b : mixHex(r.b, '#FFFFFF', 0.5);
  return { bg, fg: ensureContrast(r.bon, bg, 7) };
}

/** Scrim behind sheets, from the sheet (black at 62%). */
export const EXPRESSIVE_SCRIM = 'rgba(0, 0, 0, 0.62)';

/** A colour one step lighter, for the accent at night. */
export function liftHex(hex: string): string {
  return mixHex(hex, '#FFFFFF', 0.14);
}

/** The soft drop shadow under the dock and its Add button. */
export const DOCK_SHADOW = '0px 7px 18px 0px rgba(0, 0, 0, 0.28)';
/** The same lift for the Add shape: it follows the outline, where a box shadow would draw a disc around it. */
export const DOCK_DROP = 'drop-shadow(0px 6px 8px rgba(0, 0, 0, 0.3))';
