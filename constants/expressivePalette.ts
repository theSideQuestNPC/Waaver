/**
 * Expressive role palette, taken from the Waaver component sheet (assets/brand/waaver-components.html).
 * Violet, Mono and Ocean are pinned values from that sheet; "custom" is derived from the three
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

type PresetKey = 'violet' | 'mono' | 'ocean' | 'lime' | 'sunset' | 'rose' | 'mint' | 'amber' | 'berry';

const PINNED: Record<'violet' | 'mono' | 'ocean', { light: ExpressiveBaseRoles; dark: ExpressiveBaseRoles }> = {
  violet: {
    light: { bg: '#F4EAFE', s1: '#FFFFFF', s2: '#E8D8FA', ink: '#17131F', ink2: '#5E5670', line: '#CDBFEA', a: '#6A2BE0', aon: '#FFFFFF', b: '#CFA9FF', bon: '#1E0A5C', c: '#DDF03C', con: '#1F2400', hero: '#6A2BE0', heron: '#FFFFFF', heroAcc: '#DDF03C', pill: '#2A2536', pillOn: '#F5F2F8', dock: '#FFFFFF', dockOn: '#5E5670' },
    dark: { bg: '#16151B', s1: '#211F28', s2: '#2D2B36', ink: '#F5F2F8', ink2: '#B0AABC', line: '#3A3945', a: '#D2B0FF', aon: '#1C0B4D', b: '#9D6BFF', bon: '#14024A', c: '#E4F24B', con: '#1E2400', hero: '#E4F24B', heron: '#1E2400', heroAcc: '#2B3100', pill: '#25232D', pillOn: '#F5F2F8', dock: '#34323F', dockOn: '#C9C3D6' },
  },
  mono: {
    light: { bg: '#F2F2F2', s1: '#FFFFFF', s2: '#E2E2E2', ink: '#111111', ink2: '#5A5A5A', line: '#CFCFCF', a: '#1A1A1A', aon: '#FFFFFF', b: '#9A9A9A', bon: '#0D0D0D', c: '#D4D4D4', con: '#111111', hero: '#1A1A1A', heron: '#FFFFFF', heroAcc: '#D4D4D4', pill: '#2A2A2A', pillOn: '#F2F2F2', dock: '#FFFFFF', dockOn: '#5A5A5A' },
    dark: { bg: '#151515', s1: '#1F1F1F', s2: '#2B2B2B', ink: '#F2F2F2', ink2: '#B0B0B0', line: '#3A3A3A', a: '#D9D9D9', aon: '#111111', b: '#8C8C8C', bon: '#0D0D0D', c: '#FFFFFF', con: '#0D0D0D', hero: '#FFFFFF', heron: '#0D0D0D', heroAcc: '#3A3A3A', pill: '#222222', pillOn: '#F2F2F2', dock: '#363636', dockOn: '#C8C8C8' },
  },
  ocean: {
    light: { bg: '#EAF4FB', s1: '#FFFFFF', s2: '#D6E8F5', ink: '#0F1A22', ink2: '#4A5E6E', line: '#BCD3E3', a: '#0B6FA8', aon: '#FFFFFF', b: '#FFB784', bon: '#4A2500', c: '#F2E06A', con: '#3A3000', hero: '#0B6FA8', heron: '#FFFFFF', heroAcc: '#F2E06A', pill: '#1F2D38', pillOn: '#EAF4FB', dock: '#FFFFFF', dockOn: '#4A5E6E' },
    dark: { bg: '#10171D', s1: '#19222B', s2: '#243039', ink: '#EAF1F7', ink2: '#A6B6C4', line: '#33404D', a: '#8FD3FF', aon: '#00344F', b: '#FFB784', bon: '#4A2500', c: '#F2E06A', con: '#3A3000', hero: '#F2E06A', heron: '#3A3000', heroAcc: '#4A3F00', pill: '#1C2630', pillOn: '#EAF1F7', dock: '#2C3A46', dockOn: '#BFCDD9' },
  },
};

/** Six more palettes. Mint is a teal, Amber a deep gold, Berry a magenta-purple. Lime is a bright yellow-green (chartreuse), never a dark forest or olive green. */
const MORE: Record<'lime' | 'sunset' | 'rose' | 'mint' | 'amber' | 'berry', { light: ExpressiveBaseRoles; dark: ExpressiveBaseRoles }> = {
  lime: { light: { bg: '#F6F9E4', s1: '#FFFFFF', s2: '#E8F0C2', ink: '#1B2108', ink2: '#566038', line: '#D4E0A0', a: '#A6E000', aon: '#1E2D00', b: '#FFB4A2', bon: '#4A1409', c: '#34C3A1', con: '#00382C', hero: '#A6E000', heron: '#1E2D00', heroAcc: '#1E2D00', pill: '#25301A', pillOn: '#F6F9E4', dock: '#FFFFFF', dockOn: '#566038' }, dark: { bg: '#14170E', s1: '#1D2214', s2: '#282F1C', ink: '#F3F8E2', ink2: '#B3BC95', line: '#3A4326', a: '#C6F135', aon: '#1E2D00', b: '#FFB4A2', bon: '#4A1409', c: '#5FE0C0', con: '#00382C', hero: '#C6F135', heron: '#1E2D00', heroAcc: '#3C5200', pill: '#232A18', pillOn: '#F3F8E2', dock: '#323A24', dockOn: '#C9D2AA' } },
  sunset: { light: { bg: '#FFF1E8', s1: '#FFFFFF', s2: '#FFE0CE', ink: '#2A150C', ink2: '#7A5546', line: '#F2C8B0', a: '#D2400F', aon: '#FFFFFF', b: '#FFC24D', bon: '#4A3000', c: '#C8A2FF', con: '#2B0F5C', hero: '#D2400F', heron: '#FFFFFF', heroAcc: '#FFC24D', pill: '#3A1F14', pillOn: '#FFF1E8', dock: '#FFFFFF', dockOn: '#7A5546' }, dark: { bg: '#1A1210', s1: '#261A16', s2: '#33241E', ink: '#FFF1E8', ink2: '#C9A898', line: '#4A352C', a: '#FFB59A', aon: '#5A1500', b: '#FFC24D', bon: '#4A3000', c: '#D9B8FF', con: '#2B0F5C', hero: '#FFC24D', heron: '#4A3000', heroAcc: '#6A4A00', pill: '#2A1D18', pillOn: '#FFF1E8', dock: '#3D2C25', dockOn: '#E0C4B6' } },
  rose: { light: { bg: '#FFEFF4', s1: '#FFFFFF', s2: '#FFD9E5', ink: '#25101A', ink2: '#7B4A5E', line: '#F0BCD0', a: '#D6246E', aon: '#FFFFFF', b: '#8FE3C8', bon: '#00382A', c: '#FFD04D', con: '#3A2A00', hero: '#D6246E', heron: '#FFFFFF', heroAcc: '#FFD04D', pill: '#3A1424', pillOn: '#FFEFF4', dock: '#FFFFFF', dockOn: '#7B4A5E' }, dark: { bg: '#1A1015', s1: '#26171E', s2: '#33202A', ink: '#FFEFF4', ink2: '#CBA3B5', line: '#4A2F3B', a: '#FFB0CE', aon: '#5C0030', b: '#8FE3C8', bon: '#00382A', c: '#FFD04D', con: '#3A2A00', hero: '#FFD04D', heron: '#3A2A00', heroAcc: '#5A4400', pill: '#2A1820', pillOn: '#FFEFF4', dock: '#3D2A33', dockOn: '#E0BFCD' } },
  mint: { light: { bg: '#EAF7F4', s1: '#FFFFFF', s2: '#D2EEE8', ink: '#0F1F1C', ink2: '#47605A', line: '#B5DDD5', a: '#0E7F6C', aon: '#FFFFFF', b: '#FFB38A', bon: '#4A2200', c: '#C9B6FF', con: '#2A1060', hero: '#0E7F6C', heron: '#FFFFFF', heroAcc: '#C9B6FF', pill: '#1B2E2A', pillOn: '#EAF7F4', dock: '#FFFFFF', dockOn: '#47605A' }, dark: { bg: '#0F1716', s1: '#17211F', s2: '#22302D', ink: '#E6F6F2', ink2: '#A5BDB7', line: '#33453F', a: '#6FE3CC', aon: '#00382E', b: '#FFB38A', bon: '#4A2200', c: '#C9B6FF', con: '#2A1060', hero: '#FFB38A', heron: '#4A2200', heroAcc: '#6A3A10', pill: '#1B2624', pillOn: '#E6F6F2', dock: '#2B3B37', dockOn: '#BCD3CD' } },
  amber: { light: { bg: '#FFF6E0', s1: '#FFFFFF', s2: '#FFE9B8', ink: '#231600', ink2: '#6B5430', line: '#F0D79A', a: '#A85F00', aon: '#FFFFFF', b: '#7FD0E8', bon: '#002E3D', c: '#FF9FB8', con: '#4A0C22', hero: '#A85F00', heron: '#FFFFFF', heroAcc: '#FFC857', pill: '#33260F', pillOn: '#FFF6E0', dock: '#FFFFFF', dockOn: '#6B5430' }, dark: { bg: '#171209', s1: '#221B0F', s2: '#2F2615', ink: '#FFF3DC', ink2: '#CDB98F', line: '#46391F', a: '#FFC857', aon: '#442B00', b: '#7FD0E8', bon: '#002E3D', c: '#FF9FB8', con: '#4A0C22', hero: '#FFC857', heron: '#442B00', heroAcc: '#6A4A00', pill: '#281F10', pillOn: '#FFF3DC', dock: '#3A3020', dockOn: '#E2D0A6' } },
  berry: { light: { bg: '#FBEEFC', s1: '#FFFFFF', s2: '#F2D8F5', ink: '#22101F', ink2: '#6B4A68', line: '#E3BCE8', a: '#8E24AA', aon: '#FFFFFF', b: '#9FE6C0', bon: '#00391E', c: '#FFD76A', con: '#3A2A00', hero: '#8E24AA', heron: '#FFFFFF', heroAcc: '#FFD76A', pill: '#321633', pillOn: '#FBEEFC', dock: '#FFFFFF', dockOn: '#6B4A68' }, dark: { bg: '#171018', s1: '#221823', s2: '#2F2230', ink: '#FBEFFC', ink2: '#C9A9CC', line: '#473049', a: '#F0B2FF', aon: '#4A0057', b: '#9FE6C0', bon: '#00391E', c: '#FFD76A', con: '#3A2A00', hero: '#FFD76A', heron: '#3A2A00', heroAcc: '#5E4A00', pill: '#271A28', pillOn: '#FBEFFC', dock: '#3A2B3C', dockOn: '#DDBFE0' } },
};
const ALL: Record<PresetKey, { light: ExpressiveBaseRoles; dark: ExpressiveBaseRoles }> = { ...PINNED, ...MORE };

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
 * The three main roles in order for stacked cards and tips: primary, secondary, tertiary. Index 3 is primary again, so
 * the third card is tertiary and the fourth is primary.
 */
export function roleCycle(r: Pick<ExpressiveBaseRoles, 'a' | 'aon' | 'b' | 'bon' | 'c' | 'con'>, index: number): { bg: string; fg: string } {
  const t = ((index % 3) + 3) % 3;
  if (t === 0) return { bg: r.a, fg: r.aon };
  if (t === 1) return { bg: r.b, fg: r.bon };
  return { bg: r.c, fg: r.con };
}

/** The Waves page colour: a soft tone of the primary, the same in light and dark mode. */
export function waveBackground(r: ExpressiveRoles): string {
  return mixHex(r.a, '#FFFFFF', 0.2);
}

/** True when the palette is the light-mode one: its primary is the deep colour (white reads on it). */
export function isLightMode(r: ExpressiveRoles): boolean {
  return contrastRatio(r.a, '#FFFFFF') >= 3;
}

/** White, for text that must read on a mid-tone page in either mode. */
export const PURE_WHITE = '#FFFFFF';

/** The roles the Waves hero tiles wear: a secondary-colour tile with dark ink and accents. The rest of the app keeps its own hero. */
export function heroTileRoles(r: ExpressiveRoles): ExpressiveRoles {
  // A lighter tone of the secondary than the palette's own, in both modes, so the card sits softer on the page. Ink is re-checked.
  const hero = mixHex(r.b, '#FFFFFF', 0.22);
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
  // A preset keeps its colours in both modes: only the surfaces, ink and contrast change in dark mode. Mono stays
  // greyscale and inverts for contrast. Custom already comes from the mode's own M3 scheme.
  if (dark && lightBase && preset !== 'mono') {
    r.a = lightBase.a;
    r.aon = lightBase.aon;
    r.b = lightBase.b;
    r.bon = lightBase.bon;
    r.c = lightBase.c;
    r.con = lightBase.con;
    r.hero = lightBase.hero;
    r.heron = lightBase.heron;
    r.heroAcc = lightBase.heroAcc;
  }
  // Violet and Ocean keep their pinned charcoal in dark; every other chromatic preset takes derived surfaces (see above).
  if (preset !== 'custom' && preset !== 'mono' && !(dark && (preset === 'violet' || preset === 'ocean'))) {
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
  // Light mode's page is white; dark mode's is a matte charcoal, not black (Pure black keeps its own). Cards stay a step apart.
  if (!dark) {
    r.bg = '#FFFFFF';
    r.s1 = mixHex(r.s2, '#FFFFFF', 0.6);
  } else if (!pureBlack) {
    r.bg = '#1C1C20';
    r.s1 = '#26262B';
    r.s2 = '#313137';
    r.line = '#44444B';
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

/**
 * Dark mode on a page painted in the primary colour: the containers (s1, s2) become lighter tints of that colour with dark
 * ink that is re-checked against them, so no charcoal block sits on the light page. Returns null where nothing changes.
 */
export function pageTintRoles(r: ExpressiveRoles, dark: boolean): { s1: string; s2: string; ink: string; ink2: string } | null {
  if (!dark) return null;
  const s1 = mixHex(r.a, '#FFFFFF', 0.55);
  const s2 = mixHex(r.a, '#FFFFFF', 0.35);
  const ink = ensureContrast(r.aon, s2, 7);
  const ink2 = ensureContrast(mixHex(ink, s2, 0.25), s2, 4.5);
  return { s1, s2, ink, ink2 };
}

/**
 * A soft tile for the middle of the wave stack: a lighter tint of the page colour where the page is light (dark mode),
 * the pale primary container where the page is deep (light mode). It replaces the black tile, with ink checked against it.
 */
export function softPageTile(r: ExpressiveRoles): { bg: string; fg: string } {
  if (!isLightMode(r)) {
    const bg = mixHex(r.a, '#FFFFFF', 0.55);
    return { bg, fg: ensureContrast(r.aon, bg, 7) };
  }
  return { bg: r.aC, fg: r.aCon };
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

/**
 * A tile in the secondary family that is never the dock's colour (the dock is the secondary), so a card sitting behind the
 * dock cannot swallow it: a lighter tone of the secondary with its ink checked.
 */
export function dockSafeTile(r: ExpressiveRoles): { bg: string; fg: string } {
  const bg = mixHex(r.b, '#FFFFFF', 0.5);
  return { bg, fg: ensureContrast(r.bCon, bg, 7) };
}

/** The Settings page colour. */
export function settingsPageColor(r: ExpressiveRoles, dark: boolean): string {
  // Light mode: a soft tint of the palette, so the near-white cards stand out. Dark mode: the matte charcoal page.
  return dark ? r.bg : mixHex(r.s2, '#FFFFFF', 0.35);
}

/** Scrim behind sheets, from the sheet (black at 62%). */
export const EXPRESSIVE_SCRIM = 'rgba(0, 0, 0, 0.62)';
