/**
 * Material 3 Expressive Color System for Waaver
 *
 * Implements a dual theme system:
 * - Classic themes (preserved from theme.ts): oled, dim, light
 * - Expressive themes (new 3-seed system): tonal palettes from Primary/Secondary/Tertiary seeds
 *
 * Uses official @material/material-color-utilities DynamicScheme with the
 * EXPRESSIVE variant and spec version 2025 (Material 3 Expressive), so all five
 * tonal palettes (Primary, Secondary, Tertiary, Neutral, Neutral Variant) and
 * the standard/medium/high contrast levels come from Google's own HCT pipeline.
 * This file works alongside the existing theme.ts, not replacing it.
 */

import * as material from '@material/material-color-utilities';

export type ThemeSystem = 'classic' | 'expressive';
export type ExpressivePreset = 'ocean' | 'lagoon' | 'fern' | 'rose' | 'plum' | 'coral' | 'abyss' | 'seaglass' | 'pearl' | 'custom';

/** The nine built-in palettes, in the order every picker shows them. Ocean is the default. */
export const PALETTE_PRESETS: readonly { id: Exclude<ExpressivePreset, 'custom'>; label: string }[] = [
  { id: 'ocean', label: 'Ocean' },
  { id: 'lagoon', label: 'Lagoon' },
  { id: 'fern', label: 'Fern' },
  { id: 'rose', label: 'Rose' },
  { id: 'plum', label: 'Plum' },
  { id: 'coral', label: 'Dried coral' },
  { id: 'abyss', label: 'Abyss' },
  { id: 'seaglass', label: 'Sea glass' },
  { id: 'pearl', label: 'Pearl' },
];
export type ThemeMode = 'light' | 'dark' | 'system';
export type ContrastLevel = 'standard' | 'medium' | 'high';

/** Seed colors for Expressive theme generation */
export interface ColorSeeds {
  primary: string;
  secondary: string;
  tertiary: string;
}

/** Preset seed configurations */
export const presetSeeds: Record<ExpressivePreset, ColorSeeds> = {
  ocean: { primary: '#8FD3FF', secondary: '#FF9F57', tertiary: '#FFD83D' },
  lagoon: { primary: '#7FD0C6', secondary: '#FF8F7A', tertiary: '#FFD83D' },
  fern: { primary: '#9FD6A2', secondary: '#FFB052', tertiary: '#F6DE38' },
  rose: { primary: '#FFA8CB', secondary: '#5FD6AC', tertiary: '#FFCB42' },
  plum: { primary: '#D5A6F5', secondary: '#FF9F57', tertiary: '#FFD83D' },
  coral: { primary: '#F0A28E', secondary: '#E98E73', tertiary: '#F7C0A8' },
  abyss: { primary: '#7FBBDD', secondary: '#45C2D0', tertiary: '#F0D348' },
  seaglass: { primary: '#7FD6DD', secondary: '#A78FF5', tertiary: '#FFCB45' },
  pearl: { primary: '#C5ADEA', secondary: '#EE97C2', tertiary: '#F9D46F' },
  custom: { primary: '#C8B7FF', secondary: '#FFB3DA', tertiary: '#E4F24B' }, // Default custom
};

/** Material 3 color scheme (roles shared by DynamicScheme getters) */
export interface M3ColorScheme {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  shadow: string;
  scrim: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
}

/** Expressive theme configuration */
export interface ExpressiveTheme {
  seeds: ColorSeeds;
  preset: ExpressivePreset;
  mode: ThemeMode;
  contrast: ContrastLevel;
  oledMode: boolean;
  // TODO: dynamicColor is reserved for future Android 12+ dynamic color support.
  // This will extract theme colors from the user's wallpaper.
  // Not yet implemented - currently always false.
  dynamicColor: boolean;
}

const NEUTRAL_SEED = '#1F1B1E'; // Neutral tonal palette seed (Material 3 neutral)
const NEUTRAL_VARIANT_SEED = '#49454F'; // Neutral Variant tonal palette seed
const CONTRAST_LEVEL: Record<ContrastLevel, number> = { standard: 0, medium: 0.5, high: 1 };

/**
 * Build a Material 3 DynamicScheme from the three seed colors.
 * The DynamicScheme derives Neutral and Neutral Variant palettes from the
 * primary seed's hue, and honours contrastLevel (-1..1: standard/medium/high).
 */
function buildScheme(seeds: ColorSeeds, isDark: boolean, contrast: ContrastLevel): material.DynamicScheme {
  const primaryArgb = hexToArgb(seeds.primary);
  return new material.DynamicScheme({
    sourceColorHct: material.Hct.fromInt(primaryArgb),
    variant: material.Variant.EXPRESSIVE,
    isDark,
    contrastLevel: CONTRAST_LEVEL[contrast],
    platform: 'phone',
    specVersion: '2025',
    primaryPalette: material.TonalPalette.fromInt(primaryArgb),
    secondaryPalette: material.TonalPalette.fromInt(hexToArgb(seeds.secondary)),
    tertiaryPalette: material.TonalPalette.fromInt(hexToArgb(seeds.tertiary)),
    neutralPalette: material.TonalPalette.fromInt(hexToArgb(NEUTRAL_SEED)),
    neutralVariantPalette: material.TonalPalette.fromInt(hexToArgb(NEUTRAL_VARIANT_SEED)),
  });
}

/**
 * Generate a Material 3 color scheme from seed colors using the official
 * Material Color Utilities (HCT / CAM16 pipeline).
 */
export function generateColorScheme(
  seeds: ColorSeeds,
  mode: 'light' | 'dark',
  contrast: ContrastLevel = 'standard',
  oledMode = false,
): M3ColorScheme {
  const scheme = buildScheme(seeds, mode === 'dark', contrast);
  const s = scheme as unknown as Record<string, number>;
  const role = (name: keyof M3ColorScheme) => argbToHex(s[name]);

  const colors = {
    primary: role('primary'),
    onPrimary: role('onPrimary'),
    primaryContainer: role('primaryContainer'),
    onPrimaryContainer: role('onPrimaryContainer'),
    secondary: role('secondary'),
    onSecondary: role('onSecondary'),
    secondaryContainer: role('secondaryContainer'),
    onSecondaryContainer: role('onSecondaryContainer'),
    tertiary: role('tertiary'),
    onTertiary: role('onTertiary'),
    tertiaryContainer: role('tertiaryContainer'),
    onTertiaryContainer: role('onTertiaryContainer'),
    error: role('error'),
    onError: role('onError'),
    errorContainer: role('errorContainer'),
    onErrorContainer: role('onErrorContainer'),
    background: role('background'),
    onBackground: role('onBackground'),
    surface: role('surface'),
    onSurface: role('onSurface'),
    surfaceVariant: role('surfaceVariant'),
    onSurfaceVariant: role('onSurfaceVariant'),
    outline: role('outline'),
    outlineVariant: role('outlineVariant'),
    inverseSurface: role('inverseSurface'),
    inverseOnSurface: role('inverseOnSurface'),
    inversePrimary: role('inversePrimary'),
    shadow: role('shadow'),
    scrim: role('scrim'),
    surfaceContainerLow: role('surfaceContainerLow'),
    surfaceContainer: role('surfaceContainer'),
    surfaceContainerHigh: role('surfaceContainerHigh'),
    surfaceContainerHighest: role('surfaceContainerHighest'),
  } as M3ColorScheme;

  // OLED mode: pure-black surfaces like the classic oled theme.
  if (oledMode && mode === 'dark') {
    colors.background = '#000000';
    colors.surface = '#000000';
    colors.surfaceContainerLow = '#0A0A0A';
    colors.surfaceContainer = '#0D0D0D';
    colors.surfaceContainerHigh = '#141414';
    colors.surfaceContainerHighest = '#1C1C1C';
  }
  return colors;
}

/** Helper: Convert hex color to ARGB for Material Color Utilities */
function hexToArgb(hex: string): number {
  return material.argbFromHex(hex);
}

/** Helper: Convert ARGB to #RRGGBB hex */
function argbToHex(argb: number): string {
  return material.hexFromArgb(argb).toUpperCase();
}

/**
 * Map the Classic ThemeColors palette onto M3 roles so M3 components still render
 * sensibly when the user keeps the Classic theme system.
 */
export function classicToM3(c: {
  bg: string; surface: string; surfaceRaised: string; border: string; borderStrong: string;
  outline: string; text: string; textMuted: string; textFaint: string; accent: string;
  onAccent: string; accentText: string; download: string; upload: string; paused: string;
  success: string; warning: string; danger: string; onDanger: string; overlay: string;
  focus: string;
}): M3ColorScheme {
  return {
    primary: c.accent,
    onPrimary: c.onAccent,
    primaryContainer: c.surfaceRaised,
    onPrimaryContainer: c.text,
    secondary: c.textMuted,
    onSecondary: c.bg,
    secondaryContainer: c.surface,
    onSecondaryContainer: c.text,
    tertiary: c.success,
    onTertiary: c.bg,
    tertiaryContainer: c.surface,
    onTertiaryContainer: c.text,
    error: c.danger,
    onError: c.onDanger,
    errorContainer: c.surface,
    onErrorContainer: c.danger,
    background: c.bg,
    onBackground: c.text,
    surface: c.surface,
    onSurface: c.text,
    surfaceVariant: c.surfaceRaised,
    onSurfaceVariant: c.textMuted,
    outline: c.borderStrong,
    outlineVariant: c.border,
    inverseSurface: c.text,
    inverseOnSurface: c.bg,
    inversePrimary: c.accentText,
    shadow: '#000000',
    scrim: c.overlay,
    surfaceContainerLow: c.surface,
    surfaceContainer: c.surface,
    surfaceContainerHigh: c.surfaceRaised,
    surfaceContainerHighest: c.border,
  };
}

/** Default Expressive theme configuration */
export const defaultExpressiveTheme: ExpressiveTheme = {
  seeds: presetSeeds.ocean,
  preset: 'ocean',
  mode: 'light',
  contrast: 'standard',
  oledMode: false,
  dynamicColor: false,
};

/** Preference keys for persistence */
export const M3_PREF_KEYS = {
  themeSystem: 'waaver.theme.system', // 'classic' | 'expressive'
  expressivePreset: 'waaver.expressive.preset',
  expressivePrimary: 'waaver.expressive.primary',
  expressiveSecondary: 'waaver.expressive.secondary',
  expressiveTertiary: 'waaver.expressive.tertiary',
  expressiveMode: 'waaver.expressive.mode',
  expressiveContrast: 'waaver.expressive.contrast',
  expressiveOled: 'waaver.expressive.oled',
  expressiveDynamic: 'waaver.expressive.dynamic',
} as const;

/** Colours offered when picking a seed in Appearance (the sheet's swatch row). */
export const SEED_SWATCHES = ['#C8B7FF', '#FFB3DA', '#E4F24B', '#8FD3FF', '#FFB784', '#C6F135'] as const;

/** True for #RRGGBB. */
export function isHexColor(v: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}
