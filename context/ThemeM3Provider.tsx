/**
 * Material 3 Expressive Theme Provider for Waaver
 * 
 * Manages theme state and provides theme values to all components
 * - Manages Classic vs Expressive theme system
 * - Manages color seeds and presets
 * - Manages theme mode (light/dark/system)
 * - Manages contrast level
 * - Manages OLED mode
 * - Persists preferences to kv-store
 * - Supports live theme switching with animation
 */

import { maglevEngine } from 'maglev-engine';
import { iconForPreset } from '../constants/appIcons';
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useMemo } from 'react';
import { useColorScheme, Platform } from 'react-native';
import { kvGet, kvSet } from '../utils/prefs/kv';
import {
  ThemeSystem,
  ExpressiveTheme,
  ColorSeeds,
  ExpressivePreset,
  ThemeMode,
  ContrastLevel,
  M3_PREF_KEYS,
  presetSeeds,
  defaultExpressiveTheme,
  generateColorScheme,
  classicToM3,
  M3ColorScheme,
} from '../constants/themeM3';
import { getM3Typography, scaleTypography, getFontScale, EXPRESSIVE_FONT_STYLE } from '../constants/typographyM3';
import { buildExpressiveRoles } from '../constants/expressivePalette';
import { boldnessFactor, useBoldness } from '../utils/prefs/boldness';
import { widgetTheme } from '../utils/widgetTheme';
import { BOATS } from '../components/expressive/boats';
import { PROP_ART } from '../components/expressive/sceneArt';
import { envById, envOf, propOf } from '../utils/stats/gear';
import { useBoat } from '../utils/prefs/extras';
import { useLoadout } from '../utils/prefs/profile';
import { minContrastRatio, useContrastLevel } from '../utils/prefs/contrast';
import { M3Radius, getShapeStyle, M3ShapeUsage } from '../constants/shapesM3';
import { M3Duration, M3Easing, M3Spring, getMotionPattern, getSpringConfig } from '../constants/motionM3';
import { M3Spacing, M3EdgeToEdge, getSpacingForWindow, getEdgeToEdgePadding, M3Navigation, M3Touch } from '../constants/layoutM3';
import { ThemeMode as ClassicThemeMode, buildColors, DEFAULT_MODE as DEFAULT_CLASSIC_MODE, type, setActiveFontStyle } from '../constants/theme';

interface ThemeM3ContextValue {
  // Theme system
  themeSystem: ThemeSystem;
  setThemeSystem: (system: ThemeSystem) => void;
  
  // Expressive theme config
  expressiveTheme: ExpressiveTheme;
  setExpressiveTheme: (theme: Partial<ExpressiveTheme>) => void;
  
  // Classic theme (preserved)
  classicMode: ClassicThemeMode;
  setClassicMode: (mode: ClassicThemeMode) => void;
  
  // Current color scheme, always expressed as M3 roles (classic colors are mapped)
  colors: M3ColorScheme;
  typography: typeof type;
  shapes: typeof M3Radius;
  motion: Record<string, unknown>;
  spacing: typeof M3Spacing;
  layout: typeof M3EdgeToEdge & typeof M3Navigation & typeof M3Touch;
  
  // Computed
  isDark: boolean;
  windowSize: 'compact' | 'medium' | 'expanded';
  setWindowSize: (size: 'compact' | 'medium' | 'expanded') => void;
}

export const ThemeM3Context = createContext<ThemeM3ContextValue | undefined>(undefined);

interface ThemeM3ProviderProps {
  children: ReactNode;
}

export function ThemeM3Provider({ children }: ThemeM3ProviderProps) {
  const systemColorScheme = useColorScheme();
  
  // Theme system state
  const [themeSystem, setThemeSystemState] = useState<ThemeSystem>('expressive');
  
  // Expressive theme state
  const [expressiveTheme, setExpressiveThemeState] = useState<ExpressiveTheme>(defaultExpressiveTheme);
  
  // Classic theme state
  const [classicMode, setClassicModeState] = useState<ClassicThemeMode>(DEFAULT_CLASSIC_MODE);
  
  // Window size state
  const [windowSize, setWindowSizeState] = useState<'compact' | 'medium' | 'expanded'>('compact');
  
  // Memoize expressive theme to prevent save loops
  const memoizedExpressiveTheme = useMemo(() => expressiveTheme, [
    expressiveTheme.seeds.primary,
    expressiveTheme.seeds.secondary,
    expressiveTheme.seeds.tertiary,
    expressiveTheme.preset,
    expressiveTheme.mode,
    expressiveTheme.contrast,
    expressiveTheme.oledMode,
    expressiveTheme.dynamicColor,
  ]);
  
  // Load preferences on mount
  useEffect(() => {
    try {
      loadPreferences();
    } catch (error) {
      console.error('Failed to load theme preferences:', error);
      // Use defaults if loading fails
    }
  }, []);
  
  // Save preferences when they change (using memoized theme to prevent loops)
  useEffect(() => {
    try {
      savePreferences();
    } catch (error) {
      console.error('Failed to save theme preferences:', error);
    }
  }, [themeSystem, memoizedExpressiveTheme, classicMode]);
  
  const AETHER_DEFAULT_KEY = 'waaver.theme.aetherDefaultV1';

  function loadPreferences() {
    // Load theme system
    const savedSystem = kvGet(M3_PREF_KEYS.themeSystem);
    if (savedSystem === 'classic' || savedSystem === 'expressive') {
      setThemeSystemState(savedSystem);
    }
    
    // Load Expressive theme config
    const savedPreset = kvGet(M3_PREF_KEYS.expressivePreset);
    const savedPrimary = kvGet(M3_PREF_KEYS.expressivePrimary);
    const savedSecondary = kvGet(M3_PREF_KEYS.expressiveSecondary);
    const savedTertiary = kvGet(M3_PREF_KEYS.expressiveTertiary);
    const savedMode = kvGet(M3_PREF_KEYS.expressiveMode);
    const savedContrast = kvGet(M3_PREF_KEYS.expressiveContrast);
    const savedOled = kvGet(M3_PREF_KEYS.expressiveOled);
    const savedDynamic = kvGet(M3_PREF_KEYS.expressiveDynamic);
    
    // Validate and apply saved values with fallbacks
    // The default look is light + Aether: once, a look saved by an earlier default gives way to it.
    const adoptDefault = kvGet(AETHER_DEFAULT_KEY) !== '1';
    if (adoptDefault) kvSet(AETHER_DEFAULT_KEY, '1');
    // A palette that no longer exists (Violet, Mono and the others) gives way to the default, colours and all.
    const gone = !!savedPreset && !(savedPreset in presetSeeds) && savedPreset !== 'custom';
    const validPreset = (!adoptDefault && !gone && (savedPreset as ExpressivePreset)) || defaultExpressiveTheme.preset;
    const validMode = (!adoptDefault && (savedMode as ThemeMode)) || defaultExpressiveTheme.mode;
    const validContrast = (savedContrast as ContrastLevel) || 'standard';
    const base = presetSeeds[validPreset] ?? defaultExpressiveTheme.seeds;
    
    setExpressiveThemeState({
      seeds: {
        primary: (!adoptDefault && !gone && savedPrimary) || base.primary,
        secondary: (!adoptDefault && !gone && savedSecondary) || base.secondary,
        tertiary: (!adoptDefault && !gone && savedTertiary) || base.tertiary,
      },
      preset: validPreset,
      mode: validMode,
      contrast: validContrast,
      oledMode: savedOled === 'true',
      dynamicColor: savedDynamic === 'true',
    });
    
    // Load Classic theme mode
    const savedClassicMode = kvGet('waaver.theme.mode');
    if (savedClassicMode === 'oled' || savedClassicMode === 'dim' || savedClassicMode === 'light') {
      setClassicModeState(savedClassicMode);
    }
  }
  
  function savePreferences() {
    // Save theme system
    kvSet(M3_PREF_KEYS.themeSystem, themeSystem);
    
    // Save Expressive theme config
    kvSet(M3_PREF_KEYS.expressivePreset, expressiveTheme.preset);
    kvSet(M3_PREF_KEYS.expressivePrimary, expressiveTheme.seeds.primary);
    kvSet(M3_PREF_KEYS.expressiveSecondary, expressiveTheme.seeds.secondary);
    kvSet(M3_PREF_KEYS.expressiveTertiary, expressiveTheme.seeds.tertiary);
    kvSet(M3_PREF_KEYS.expressiveMode, expressiveTheme.mode);
    kvSet(M3_PREF_KEYS.expressiveContrast, expressiveTheme.contrast);
    kvSet(M3_PREF_KEYS.expressiveOled, expressiveTheme.oledMode ? 'true' : 'false');
    kvSet(M3_PREF_KEYS.expressiveDynamic, expressiveTheme.dynamicColor ? 'true' : 'false');
    
    // Save Classic theme mode
    kvSet('waaver.theme.mode', classicMode);
  }
  
  const setThemeSystem = useCallback((system: ThemeSystem) => {
    setThemeSystemState(system);
  }, []);
  
  const setExpressiveTheme = useCallback((theme: Partial<ExpressiveTheme>) => {
    setExpressiveThemeState((prev) => ({ ...prev, ...theme }));
    // A new palette takes the launcher icon with it. The phone applies it when the app is left.
    const preset = theme.preset;
    if (preset && Platform.OS === 'android') {
      maglevEngine
        .getAppIcon()
        .then((current) => {
          const next = iconForPreset(preset, current);
          return next ? maglevEngine.setAppIcon(next) : null;
        })
        .catch(() => {});
    }
  }, []);
  
  const setClassicMode = useCallback((mode: ClassicThemeMode) => {
    setClassicModeState(mode);
  }, []);
  
  const setWindowSize = useCallback((size: 'compact' | 'medium' | 'expanded') => {
    setWindowSizeState(size);
  }, []);
  
  // Compute current theme mode (respect system preference)
  const resolvedMode: 'light' | 'dark' = 
    expressiveTheme.mode === 'system' 
      ? (systemColorScheme === 'dark' ? 'dark' : 'light')
      : expressiveTheme.mode;
  
  const boldness = useBoldness();
  const contrastLevel = useContrastLevel(expressiveTheme.preset);
  const isDark = themeSystem === 'classic' 
    ? (classicMode === 'oled' || classicMode === 'dim')
    : resolvedMode === 'dark';
  
  // Generate colors based on theme system (always M3 roles). Memoised so the
  // context value keeps a stable identity between unrelated re-renders — every
  // useTheme()/useThemeM3() consumer memoises styles on these objects.
  const colors: M3ColorScheme = useMemo(() => {
    if (themeSystem === 'expressive') {
      const scheme = generateColorScheme(
        expressiveTheme.seeds,
        resolvedMode,
        expressiveTheme.contrast,
        expressiveTheme.oledMode
      );
      // M3 components read the same palette roles as the rest of the Expressive look, so a tonal card is the sheet's
      // surface and not a tint made from the seed colour.
      const r = buildExpressiveRoles({
        preset: expressiveTheme.preset,
        dark: resolvedMode === 'dark',
        contrast: expressiveTheme.contrast,
        pureBlack: expressiveTheme.oledMode,
        scheme,
        seeds: expressiveTheme.seeds,
        boldness: boldnessFactor(boldness),
        minContrast: minContrastRatio(contrastLevel),
      });
      return {
        ...scheme,
        background: r.bg, onBackground: r.ink,
        surface: r.s1, onSurface: r.ink,
        surfaceVariant: r.s2, onSurfaceVariant: r.ink2,
        surfaceContainerLow: r.s1, surfaceContainer: r.s1, surfaceContainerHigh: r.s2, surfaceContainerHighest: r.s2,
        primary: r.a, onPrimary: r.aon, secondary: r.b, onSecondary: r.bon, tertiary: r.c, onTertiary: r.con,
        // At night containers are the deep tones, as in Material 3's dark scheme.
        ...(resolvedMode === 'dark'
          ? { primaryContainer: r.aC, onPrimaryContainer: r.aCon, secondaryContainer: r.bC, onSecondaryContainer: r.bCon, tertiaryContainer: r.cC, onTertiaryContainer: r.cCon }
          : { primaryContainer: r.a, onPrimaryContainer: r.aon, secondaryContainer: r.b, onSecondaryContainer: r.bon, tertiaryContainer: r.c, onTertiaryContainer: r.con }),
        outline: r.ink2, outlineVariant: 'transparent',
      };
    }
    // Classic theme, mapped onto M3 roles for M3 components
    return classicToM3(buildColors(classicMode, 'lime', classicMode === 'oled'));
  }, [themeSystem, expressiveTheme, resolvedMode, classicMode, boldness, contrastLevel]);

  // The home-screen widgets wear the same palette, ride and landmark. Native keeps the last one, and ignores one it already has.
  const boat = useBoat();
  const loadout = useLoadout();
  useEffect(() => {
    const { seeds, contrast, oledMode, preset, mode } = expressiveTheme;
    void maglevEngine.setWidgetTheme(widgetTheme(mode, (dark) => ({
      preset, dark, contrast, seeds,
      pureBlack: oledMode,
      scheme: generateColorScheme(seeds, dark ? 'dark' : 'light', contrast, oledMode),
      boldness: boldnessFactor(boldness),
      minContrast: minContrastRatio(contrastLevel),
    }), (dark) => {
      const env = envOf(loadout, dark);
      const { terrain } = envById(env);
      return { ride: BOATS[terrain === 'water' ? boat : loadout[terrain]].art, prop: PROP_ART[propOf(loadout, env)] };
    }));
  }, [expressiveTheme, boldness, contrastLevel, boat, loadout]);

  // Set active font style for legacy components (render side effect, kept from
  // the previous implementation: `type` reads it lazily).
  if (themeSystem === 'expressive') {
    setActiveFontStyle(EXPRESSIVE_FONT_STYLE);
  }
  const typography: typeof type = type;

  const value: ThemeM3ContextValue = useMemo(() => ({
    themeSystem,
    setThemeSystem,
    expressiveTheme,
    setExpressiveTheme,
    classicMode,
    setClassicMode,
    colors,
    typography,
    shapes: M3Radius,
    motion: { ...M3Duration, ...M3Easing, ...M3Spring },
    spacing: M3Spacing,
    layout: {
      ...M3EdgeToEdge,
      ...M3Navigation,
      ...M3Touch,
      ...getEdgeToEdgePadding(windowSize),
    },
    isDark,
    windowSize,
    setWindowSize,
  }), [
    themeSystem, setThemeSystem, expressiveTheme, setExpressiveTheme,
    classicMode, setClassicMode, colors, isDark, windowSize, setWindowSize,
  ]);
  
  return (
    <ThemeM3Context.Provider value={value}>
      {children}
    </ThemeM3Context.Provider>
  );
}

export function useThemeM3(): ThemeM3ContextValue {
  const context = useContext(ThemeM3Context);
  if (!context) {
    throw new Error('useThemeM3 must be used within ThemeM3Provider');
  }
  return context;
}
