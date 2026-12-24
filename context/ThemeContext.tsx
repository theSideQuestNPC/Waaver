import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from './SettingsContext';
import { ThemeM3Context } from './ThemeM3Provider';
import { FontStyleName, resolveFontStyle } from '../constants/fontStyles';
import { ExpressiveRoles, EXPRESSIVE_SCRIM, buildExpressiveRoles, liftHex, mixHex } from '../constants/expressivePalette';
import { ensureContrast } from '../utils/color';
import { PURE_BLACK, SETTINGS_BLACK, SETTINGS_MATTE, SETTINGS_MATTE_RAISED, SETTINGS_MATTE_SURFACE, SETTINGS_WHITE } from '../constants/settingsAccents';
import { boldnessFactor, useBoldness } from '../utils/prefs/boldness';
import { minContrastRatio, useContrastLevel } from '../utils/prefs/contrast';
import { EXPRESSIVE_FONT_STYLE } from '../constants/typographyM3';
import {
  AccentName,
  DEFAULT_ACCENT,
  DEFAULT_MODE,
  Radius,
  Spacing,
  ThemeColors,
  ThemeMode,
  Type,
  accents,
  alpha,
  setActiveFontStyle,
  buildColors,
  isDarkMode,
  radius,
  spacing,
  touch,
  type,
} from '../constants/theme';

export interface Theme {
  colors: ThemeColors;
  mode: ThemeMode;
  accent: AccentName;
  fontStyle: FontStyleName;
  dark: boolean;
  /** True while the Material 3 Expressive theme system is active; primitives switch to M3 shapes/surfaces. */
  expressive: boolean;
  /** The Waaver component-sheet roles (primary, secondary, tertiary, surfaces, pill, hero). Null in Classic. */
  roles: ExpressiveRoles | null;
  spacing: Spacing;
  radius: Radius;
  type: Type;
  touch: typeof touch;
}

/**
 * Appearance fields the settings schema does not carry yet. Until the engine
 * types gain them, they are read defensively and fall back to oled + lime.
 */
interface ExtendedAppearance {
  mode?: ThemeMode | 'system';
  accent?: AccentName;
  fontStyle?: FontStyleName;
}

const ThemeContext = createContext<Theme | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useSettings();
  const system = useColorScheme();
  // Material 3 Expressive sits above this provider; when it is off (or absent) this stays Classic.
  const m3 = useContext(ThemeM3Context);
  const expressive = m3?.themeSystem === 'expressive' ? m3 : null;
  // Depend on the scheme, not the whole context object: windowSize or setter
  // changes must not rebuild every screen's colours.
  const expressiveColors = expressive?.colors;
  const expressiveDark = expressive?.isDark;
  const expressiveConfig = expressive?.expressiveTheme;
  const boldness = useBoldness();
  const contrastLevel = useContrastLevel(expressiveConfig?.preset ?? 'ocean');
  const appearance = settings.appearance as typeof settings.appearance & ExtendedAppearance;
  const legacyTheme = appearance.theme;
  const rawMode = appearance.mode;
  const rawAccent = appearance.accent;
  // Expressive always uses Plus Jakarta Sans + Roboto Mono, so the two providers never fight over the font.
  const fontStyle = expressiveColors ? EXPRESSIVE_FONT_STYLE : resolveFontStyle(appearance.fontStyle);

  const value = useMemo<Theme>(() => {
    const mode: ThemeMode =
      rawMode === 'system'
        ? system === 'light'
          ? 'light'
          : DEFAULT_MODE
        : rawMode && rawMode in { oled: 1, dim: 1, light: 1 }
          ? rawMode
          : DEFAULT_MODE;
    const accent: AccentName = rawAccent && Object.prototype.hasOwnProperty.call(accents, rawAccent) ? rawAccent : DEFAULT_ACCENT;
    // Fonts are live tokens (constants/theme.ts). Set them before any child reads `type`; the new
    // `colors` object below makes every memoised makeStyles(colors) run again with the new fonts.
    setActiveFontStyle(fontStyle);
    // PURE_OLED keeps its true-black backdrop; TACTICAL_DARK is the standard oled palette.
    const pureBlack = !rawMode && legacyTheme === 'PURE_OLED';
    // Semantic colours (danger, warning...) follow the expressive light/dark choice, not the classic mode.
    const baseMode: ThemeMode = expressiveColors ? (expressiveDark ? (mode === 'light' ? DEFAULT_MODE : mode) : 'light') : mode;
    const colors = buildColors(baseMode, accent, pureBlack);
    let roles: ExpressiveRoles | null = null;
    // Expressive recolours the shared palette from the M3 scheme while keeping every role name,
    // so the 70 screens get the new look without a file-by-file rewrite. Semantic colours
    // (download/upload/success/warning/danger/groups) keep their proven contrast values.
    if (expressiveColors && expressiveConfig) {
      const r = buildExpressiveRoles({
        preset: expressiveConfig.preset,
        dark: expressiveDark === true,
        contrast: expressiveConfig.contrast,
        pureBlack: expressiveConfig.oledMode,
        scheme: expressiveColors,
        seeds: expressiveConfig.seeds,
        boldness: boldnessFactor(boldness),
        minContrast: minContrastRatio(contrastLevel),
      });
      roles = r;
      colors.bg = r.bg;
      colors.surface = r.s1;
      colors.surfaceRaised = r.s2;
      // The Expressive look has no outlines: depth comes from surface tone. Strong borders stay only for controls that
      // need a visible edge (checkbox, radio), which read colors.borderStrong.
      colors.border = 'transparent';
      colors.borderStrong = r.ink2;
      colors.outline = 'transparent';
      colors.text = r.ink;
      colors.textMuted = r.ink2;
      colors.textFaint = mixHex(r.ink2, r.bg, 0.3);
      // Primary is the action fill and the text/icon accent, so the palette's main colour (violet by default) carries the
      // app's buttons and selected states. Tertiary stays for highlights that name it (the Add button, refresh).
      // At night the surfaces are shades of the primary too, so the accent is a step lighter to stand out from them.
      colors.accent = expressiveDark ? liftHex(r.a) : r.a;
      colors.onAccent = expressiveDark ? ensureContrast(r.aon, colors.accent, 4.5) : r.aon;
      // The accent colour stays the same in both modes. As text on a surface it is lifted only as far as it must be to read.
      colors.accentText = ensureContrast(r.a, r.bg, 4.5);
      colors.download = r.a;
      colors.upload = r.a;
      colors.overlay = EXPRESSIVE_SCRIM;
      colors.focus = r.a;
      colors.firstBg = alpha(r.a, 0.1);
      colors.firstFg = r.a;
      colors.firstBorder = r.a;
      colors.selBg = alpha(r.a, 0.1);
      colors.selBorder = r.a;
    }
    return {
      colors,
      mode: baseMode,
      accent,
      fontStyle,
      dark: expressiveColors ? expressiveDark === true : isDarkMode(mode),
      expressive: expressiveColors !== undefined,
      roles,
      spacing,
      radius,
      type,
      touch,
    };
  }, [rawMode, rawAccent, legacyTheme, system, fontStyle, expressiveColors, expressiveDark, expressiveConfig, boldness, contrastLevel]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

/** Detail pages and Waves fill their main buttons with the tertiary, so it shows up on the home pages. */
export function PageTint({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const value = useMemo<Theme>(() => {
    const r = theme.roles;
    if (!theme.expressive || !r) return theme;
    return { ...theme, colors: { ...theme.colors, accent: r.c, onAccent: r.con } };
  }, [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** The app's own theme, for a preview that must show the palette as it is while inside a settings group's colours. */
const BaseThemeContext = createContext<Theme | null>(null);

export function useBaseTheme(): Theme {
  const theme = useTheme();
  return useContext(BaseThemeContext) ?? theme;
}

export function OwnColors({ children }: { children: React.ReactNode }) {
  return <ThemeContext.Provider value={useBaseTheme()}>{children}</ThemeContext.Provider>;
}

/**
 * A settings page wears its group's colour (`accent`) on its switches, chips, buttons and sliders. At night, unless Pure
 * black is on, it also takes a neutral matte black look. The main list passes no accent and takes only the black.
 */
export function SettingsTheme({ accent, children }: { accent: string | null; children: React.ReactNode }) {
  const theme = useTheme();
  const value = useMemo<Theme>(() => {
    const r = theme.roles;
    if (!theme.expressive || !r) return theme;
    const colors = { ...theme.colors };
    const roles = { ...r };
    if (theme.dark && colors.bg !== PURE_BLACK) {
      colors.bg = roles.bg = SETTINGS_MATTE;
      colors.surface = roles.s1 = SETTINGS_MATTE_SURFACE;
      colors.surfaceRaised = roles.s2 = SETTINGS_MATTE_RAISED;
    }
    if (accent) {
      // By day the colour is deepened until white words read on it; at night it is lifted off the black.
      const fill = theme.dark ? liftHex(accent) : ensureContrast(accent, SETTINGS_WHITE, 4.5);
      const on = ensureContrast(SETTINGS_WHITE, fill, 4.5);
      const soft = mixHex(accent, theme.dark ? SETTINGS_BLACK : SETTINGS_WHITE, theme.dark ? 0.55 : 0.8);
      roles.a = roles.c = roles.pill = fill;
      roles.aon = roles.con = roles.pillOn = on;
      roles.b = soft;
      roles.bon = ensureContrast(accent, soft, 4.5);
      colors.accent = colors.focus = colors.selBorder = colors.firstBorder = fill;
      colors.onAccent = on;
      colors.accentText = colors.firstFg = ensureContrast(accent, colors.surface, 4.5);
      colors.selBg = colors.firstBg = alpha(fill, 0.1);
    }
    return { ...theme, colors, roles };
  }, [theme, accent]);
  return (
    <BaseThemeContext.Provider value={theme}>
      <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    </BaseThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
