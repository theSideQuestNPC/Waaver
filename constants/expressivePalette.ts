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
    light: { bg: '#EAF4FB', s1: '#FFFFFF', s2: '#D6E8F5', ink: '#0F1A22', ink2: '#4A5E6E', line: '#BCD3E3', a: '#0B5C8A', aon: '#FFFFFF', b: '#4FCACB', bon: '#032B2C', c: '#FFB877', con: '#3D2100', hero: '#0B5C8A', heron: '#FFFFFF', heroAcc: '#FFB877', pill: '#1F2D38', pillOn: '#EAF4FB', dock: '#FFFFFF', dockOn: '#4A5E6E' },
    dark: { bg: '#10171D', s1: '#19222B', s2: '#243039', ink: '#EAF1F7', ink2: '#A6B6C4', line: '#33404D', a: '#8FD3FF', aon: '#00344F', b: '#FFB784', bon: '#4A2500', c: '#F2E06A', con: '#3A3000', hero: '#F2E06A', heron: '#3A3000', heroAcc: '#4A3F00', pill: '#1C2630', pillOn: '#EAF1F7', dock: '#2C3A46', dockOn: '#BFCDD9' },
};

/**
 * Night accents, as a Material 3 dark scheme has them: the palette's own hues as soft, light tones with a deep ink of the
 * same hue. The daytime colours are too strong on a dark page. `hues` overrides where the daytime hue looks wrong at night.
 */
function atNight(light: ExpressiveBaseRoles, hues?: { a?: number; b?: number; c?: number }): ExpressiveBaseRoles {
  const tone = (hex: string, s: number, v: number, hue?: number) => {
    const own = hexToHsv(hex);
    const grey = own.s < 0.08;
    const h = hue ?? own.h;
    return { bg: hsvToHex({ h, s: grey ? 0 : s, v }), fg: hsvToHex({ h, s: grey ? 0 : 0.7, v: 0.2 }) };
  };
  const a = tone(light.a, 0.34, 0.93, hues?.a);
  const b = tone(light.b, 0.4, 0.76, hues?.b);
  const c = tone(light.c, 0.48, 0.95, hues?.c);
  return { ...OCEAN.dark, a: a.bg, aon: a.fg, b: b.bg, bon: b.fg, c: c.bg, con: c.fg, hero: a.bg, heron: a.fg, heroAcc: c.fg };
}

/**
 * Each palette is one colour family: a deep primary under white ink, a secondary that is its neighbour on the wheel (a different
 * hue, not the primary made lighter; scripts/test-color-presets.js keeps them 20 to 60 degrees apart), and
 * one warm (or, for Abyss, cool) accent used sparingly. Surfaces come from the primary's hue.
 */
function likeOcean(a: string, b: string, bon: string, c: string, con: string, night?: { b?: number; c?: number }) {
  const light = { ...OCEAN.light, a, aon: '#FFFFFF', b, bon, c, con, hero: a, heron: '#FFFFFF', heroAcc: c };
  return { light, dark: atNight(light, night) };
}

const ALL: Record<PresetKey, { light: ExpressiveBaseRoles; dark: ExpressiveBaseRoles }> = {
  // Night Ocean is a calm blue with a slate second colour and sand, not the daytime teal.
  ocean: { light: OCEAN.light, dark: atNight(OCEAN.light, { a: 222, b: 200, c: 34 }) },
  lagoon: likeOcean('#0E6A5C', '#6ACB86', '#04290F', '#F5C766', '#382800'),
  fern: likeOcean('#336A34', '#B9CD55', '#232B04', '#E8A45F', '#3A1F05', { b: 78, c: 14 }),
  rose: likeOcean('#9C3259', '#E693CB', '#3D0A2E', '#F3C280', '#3A2405', { b: 310 }),
  plum: likeOcean('#5C3A8A', '#D89ADF', '#340A3D', '#F5BB6D', '#3A2405', { b: 298 }),
  coral: likeOcean('#A2452F', '#EE8EA6', '#400A18', '#F1CD8D', '#392600'),
  abyss: likeOcean('#2C4791', '#6CC2E8', '#042536', '#5ED99E', '#02301F'),
  seaglass: likeOcean('#2E6C70', '#A2D4B4', '#0A2A16', '#EFA98C', '#3E1D11'),
  pearl: likeOcean('#575672', '#D8B3D2', '#331C2E', '#EDB868', '#38280F'),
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

/** A colour washed towards white: 0 is the colour, 1 is white. */
export function washHex(hex: string, t: number): string {
  return mixHex(hex, '#FFFFFF', t);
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
  const night = contrastRatio(r.ink, '#000000') > contrastRatio(r.ink, '#FFFFFF');
  const bg = night ? mixHex(r.a, '#000000', 0.55) : mixHex(r.a, '#FFFFFF', 0.35);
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

function calm(hex: string): string {
  const { h, s, v } = hexToHsv(hex);
  return hsvToHex({ h, s: s * 0.68, v });
}

export function buildExpressiveRoles({ preset, dark, contrast, pureBlack, scheme, boldness = 1, minContrast }: BuildRolesInput): ExpressiveRoles {
  const base = preset === 'custom' ? fromScheme(scheme, dark) : ALL[preset][dark ? 'dark' : 'light'];
  const r: ExpressiveBaseRoles = { ...base };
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
  // The page is the lightest tint of the primary; at night a matte near-black of its hue (Pure black keeps its own).
  if (!dark) {
    // Big blocks of full-strength colour glare on a light screen, so the accents give up some of theirs.
    r.a = calm(r.a);
    r.b = calm(r.b);
    r.hero = calm(r.hero);
    // A clear step between the page and its cards, or the cards all but vanish.
    r.bg = washHex(r.a, 0.9);
    r.s1 = '#FFFFFF';
    r.s2 = washHex(r.a, 0.66);
    r.ink2 = ensureContrast(r.ink2, r.s2, 4.5);
  } else if (!pureBlack) {
    // Matte: the primary's hue at low strength for the page, a clearer step for cards and chips so they keep colour.
    // Warm hues take less, or they turn brown.
    const { h } = hexToHsv(r.a);
    const warm = h >= 8 && h <= 105;
    const tone = (s: number, v: number) => hsvToHex({ h, s: warm ? s * 0.6 : s, v });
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

/** The dock's fill: the secondary colour made a touch bolder, so the dock stands out from the page. */
export function dockSurface(r: ExpressiveRoles): string {
  return boldenHex(r.b, 1.1);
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
