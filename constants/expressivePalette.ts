/**
 * Expressive role palette, taken from the Waaver component sheet (assets/brand/waaver-components.html).
 * Ocean is pinned from that sheet and the other eight follow its recipe; "custom" is derived from the three
 * seed colours through the Material 3 scheme. Hex lives here so screens read roles only.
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

const OCEAN: { light: ExpressiveBaseRoles; dark: ExpressiveBaseRoles } = {
    light: { bg: '#EAF4FB', s1: '#FFFFFF', s2: '#D6E8F5', ink: '#0F1A22', ink2: '#4A5E6E', line: '#BCD3E3', a: '#146E9F', aon: '#FFFFFF', b: '#FF9F57', bon: '#4A2500', c: '#FFD83D', con: '#3A3000', hero: '#146E9F', heron: '#FFFFFF', heroAcc: '#FFD83D', pill: '#1F2D38', pillOn: '#EAF4FB', dock: '#FFFFFF', dockOn: '#4A5E6E' },
    dark: { bg: '#10171D', s1: '#19222B', s2: '#243039', ink: '#EAF1F7', ink2: '#A6B6C4', line: '#33404D', a: '#8FD3FF', aon: '#00344F', b: '#FFB784', bon: '#4A2500', c: '#F2E06A', con: '#3A3000', hero: '#F2E06A', heron: '#3A3000', heroAcc: '#4A3F00', pill: '#1C2630', pillOn: '#EAF1F7', dock: '#2C3A46', dockOn: '#BFCDD9' },
};

/** Every other palette is Ocean's recipe with its own colours: a strong primary under white ink, a soft secondary, a pale tertiary. Surfaces come from the primary's hue. */
function likeOcean(a: string, b: string, bon: string, c: string, con: string) {
  return { light: { ...OCEAN.light, a, aon: '#FFFFFF', b, bon, c, con, hero: a, heron: '#FFFFFF', heroAcc: c }, dark: OCEAN.dark };
}

const ALL: Record<PresetKey, { light: ExpressiveBaseRoles; dark: ExpressiveBaseRoles }> = {
  ocean: OCEAN,
  lagoon: likeOcean('#00756A', '#FF8F7A', '#43180D', '#FFD83D', '#383000'),
  fern: likeOcean('#34773A', '#FFB052', '#432806', '#F6DE38', '#353000'),
  rose: likeOcean('#AD2F6C', '#5FD6AC', '#063629', '#FFCB42', '#382D04'),
  plum: likeOcean('#7A3AA8', '#FF9F57', '#432605', '#FFD83D', '#383000'),
  // One dried-coral hue from dark to pale, in place of the old Mono.
  coral: likeOcean('#9C4A38', '#E98E73', '#3A1B13', '#F7C0A8', '#3A1B13'),
  abyss: likeOcean('#1F5773', '#45C2D0', '#08262B', '#F0D348', '#2E2A12'),
  seaglass: likeOcean('#12737F', '#A78FF5', '#1C1442', '#FFCB45', '#352B0C'),
  pearl: likeOcean('#6B5588', '#EE97C2', '#2F1F2A', '#F9D46F', '#332A14'),
};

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

/**
 * The three card tones in order for stacked cards and tips: primary, secondary, then a lighter primary. Index 3 is
 * primary again.
 */
export function roleCycle(r: Pick<ExpressiveBaseRoles, 'a' | 'aon' | 'b' | 'bon' | 'ink'>, index: number): { bg: string; fg: string } {
  const t = ((index % 3) + 3) % 3;
  if (t === 0) {
    // A bolder step of the primary where its ink is light, so a card stands off the primary-toned page.
    const bold = contrastRatio(r.aon, '#000000') > contrastRatio(r.aon, '#FFFFFF') ? mixHex(r.a, '#000000', 0.22) : r.a;
    return { bg: bold, fg: r.aon };
  }
  if (t === 1) return { bg: r.b, fg: r.bon };
  // The third is a lighter tone of the primary, not the tertiary, so no card looks like the dock's yellow Add button.
  const bg = mixHex(r.a, '#FFFFFF', 0.35);
  return { bg, fg: ensureContrast(r.ink, bg, 4.5) };
}

/** The roles the Waves hero tiles wear: a secondary-colour tile with dark ink and accents. The rest of the app keeps its own hero. */
export function heroTileRoles(r: ExpressiveRoles): ExpressiveRoles {
  // The secondary at full strength: any white mixed in reads as washed out.
  const hero = r.b;
  return { ...r, hero, heron: ensureContrast(r.bon, hero, 4.5), heroAcc: r.pill };
}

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
  const { h } = hexToHsv(primary);
  const warm = h >= 8 && h <= 105;
  const tone = (s: number, v: number) => hsvToHex({ h, s, v });
  if (dark) {
    const s = warm ? 0.07 : 0.16;
    return { bg: tone(s, 0.105), s1: tone(s, 0.155), s2: tone(s, 0.21), line: tone(s, 0.28), dock: tone(s, 0.25), pill: tone(s, 0.18) };
  }
  const s = warm ? 0.04 : 0.055;
  return { bg: tone(s, 0.975), s1: '#FFFFFF', s2: tone(s * 1.8, 0.93), line: tone(s * 2.4, 0.86), dock: '#FFFFFF', pill: tone(warm ? 0.12 : 0.28, 0.18) };
}

export function buildExpressiveRoles({ preset, dark, contrast, pureBlack, scheme, boldness = 1, minContrast }: BuildRolesInput): ExpressiveRoles {
  const lightBase = preset === 'custom' ? undefined : ALL[preset].light;
  const base = preset === 'custom' ? fromScheme(scheme, dark) : ALL[preset][dark ? 'dark' : 'light'];
  const r: ExpressiveBaseRoles = { ...base };
  // A preset keeps its colours in both modes: only the surfaces, ink and contrast change in dark mode. Custom already
  // comes from the mode's own M3 scheme.
  if (dark && lightBase) {
    r.a = lightBase.a;
    r.aon = lightBase.aon;
    r.b = lightBase.b;
    r.bon = lightBase.bon;
    r.c = lightBase.c;
    r.con = lightBase.con;
    r.hero = lightBase.hero;
    r.heron = lightBase.heron;
    r.heroAcc = lightBase.heroAcc;
    // A little deeper at night. Text is re-checked below.
    r.a = mixHex(r.a, '#000000', 0.18);
    r.b = mixHex(r.b, '#000000', 0.08);
    r.c = mixHex(r.c, '#000000', 0.05);
    r.hero = mixHex(r.hero, '#000000', 0.18);
  }
  // Ocean keeps its pinned charcoal in dark; every other preset takes surfaces derived from its hue (see above).
  if (preset !== 'custom' && !(dark && preset === 'ocean')) {
    Object.assign(r, tonalSurfaces(r.a, dark));
  }
  if (boldness !== 1) {
    r.a = boldenHex(r.a, boldness);
    r.b = boldenHex(r.b, boldness);
    r.c = boldenHex(r.c, boldness);
    r.hero = boldenHex(r.hero, boldness);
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
  // The page is the lightest tint of the primary; at night a deep shade of it, never plain black (Pure black keeps its own).
  if (!dark) {
    r.bg = mixHex(r.a, '#FFFFFF', 0.85);
    r.s1 = '#FFFFFF';
    r.s2 = mixHex(r.a, '#FFFFFF', 0.76);
  } else if (!pureBlack) {
    r.bg = mixHex(r.a, '#000000', 0.48);
    r.s1 = mixHex(r.a, '#000000', 0.34);
    r.s2 = mixHex(r.a, '#000000', 0.2);
    r.line = mixHex(r.a, '#000000', 0.06);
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
 * A quiet tonal container for a tile: the role's hue as the same pale wash in light and dark mode, with its own readable
 * ink. Dark mode does not deepen or shift it; only the ink is checked for contrast. Greys (Mono) stay grey. `hueShift`
 * turns the hue round the wheel for a tile that sits between two roles.
 */
export function tonalTile(r: Pick<ExpressiveBaseRoles, 'a' | 'b' | 'c'>, which: 'a' | 'b' | 'c', dark: boolean, hueShift = 0): { bg: string; fg: string } {
  void dark;
  const hsv = hexToHsv(r[which]);
  const grey = hsv.s < 0.08;
  const h = (((hsv.h + hueShift) % 360) + 360) % 360;
  const bg = hsvToHex({ h, s: grey ? 0 : 0.17, v: 0.97 });
  const fg = ensureContrast(hsvToHex({ h, s: grey ? 0 : 0.7, v: 0.2 }), bg, 7);
  return { bg, fg };
}

/** The dock's fill: the secondary colour made a little bolder, so the dock stands out from the page. */
export function dockSurface(r: ExpressiveRoles): string {
  return boldenHex(r.b, 1.35);
}

/** The selected item in the dock: a lighter tone of the dock's own colour, with its ink checked. */
export function dockSelected(r: ExpressiveRoles): { bg: string; fg: string } {
  const bg = mixHex(r.b, '#FFFFFF', 0.5);
  return { bg, fg: ensureContrast(r.bon, bg, 7) };
}

/** Scrim behind sheets, from the sheet (black at 62%). */
export const EXPRESSIVE_SCRIM = 'rgba(0, 0, 0, 0.62)';

/** A colour one step lighter, for the accent at night. */
export function liftHex(hex: string): string {
  return mixHex(hex, '#FFFFFF', 0.14);
}
