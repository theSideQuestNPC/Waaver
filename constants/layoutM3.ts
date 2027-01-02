/**
 * Material 3 Expressive Layout Tokens for Waaver
 * 
 * Extends existing spacing with adaptive spacing for different screen sizes
 * Edge-to-edge padding constants
 */

/** Spacing tokens (extended from existing theme.ts) */
export const M3Spacing = {
  // Existing tokens (preserved)
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  
  // Additional M3 tokens
  xxxxl: 48,
  xxxxx: 56,
  xxxxxx: 64,
  xxxxxxx: 72,
  xxxxxxxx: 80,
  xxxxxxxxx: 96,
} as const;

/** Edge-to-edge padding constants */
export const M3EdgeToEdge = {
  // Status bar padding (safe area top)
  statusBar: 0, // Handled by SafeAreaProvider
  
  // Navigation bar padding (safe area bottom)
  navigationBar: 0, // Handled by SafeAreaProvider
  
  // Side padding for different screen sizes
  sideCompact: 16, // Phone
  sideMedium: 24, // Tablet portrait
  sideExpanded: 32, // Tablet landscape / desktop
  
  // Navigation dock/rail padding
  dockPadding: 8,
  railPadding: 12,
  
  // Content padding from edges
  contentCompact: 16,
  contentMedium: 24,
  contentExpanded: 32,
  
  // Card margin
  cardMarginCompact: 12,
  cardMarginMedium: 16,
  cardMarginExpanded: 20,
} as const;

/** Get spacing based on window size class */
export function getSpacingForWindow(
  windowSize: 'compact' | 'medium' | 'expanded',
  value: keyof typeof M3Spacing
): number {
  // For now, return the same value regardless of window size
  // Can be enhanced to scale spacing for larger screens
  return M3Spacing[value];
}

/** Get edge-to-edge padding based on window size class */
export function getEdgeToEdgePadding(
  windowSize: 'compact' | 'medium' | 'expanded'
): {
  side: number;
  content: number;
  cardMargin: number;
} {
  switch (windowSize) {
    case 'compact':
      return {
        side: M3EdgeToEdge.sideCompact,
        content: M3EdgeToEdge.contentCompact,
        cardMargin: M3EdgeToEdge.cardMarginCompact,
      };
    case 'medium':
      return {
        side: M3EdgeToEdge.sideMedium,
        content: M3EdgeToEdge.contentMedium,
        cardMargin: M3EdgeToEdge.cardMarginMedium,
      };
    case 'expanded':
      return {
        side: M3EdgeToEdge.sideExpanded,
        content: M3EdgeToEdge.contentExpanded,
        cardMargin: M3EdgeToEdge.cardMarginExpanded,
      };
  }
}

/** Navigation dock/rail dimensions */
export const M3Navigation = {
  dock: {
    height: 56,
    itemHeight: 56,
    iconSize: 24,
    padding: 8,
  },
  rail: {
    width: 80,
    itemHeight: 56,
    iconSize: 24,
    padding: 12,
  },
  railExpanded: {
    width: 256,
    itemHeight: 56,
    iconSize: 24,
    padding: 16,
  },
} as const;

/** Touch target size (Material 3 minimum is 48dp) */
export const M3Touch = {
  min: 48, // 48dp minimum per Material 3 guidelines
} as const;

/**
 * What the current window allows. Everything is read from the window itself, never from a device name:
 * `tablet` is the shortest side reaching 600 dp (Android's sw600dp), so a phone turned sideways never gets the tablet rail,
 * and a 10-inch tablet held upright (about 800 dp wide) does.
 * The 375 x 812 phone is the reference and counts as neither narrow nor short.
 */
export const RESPONSIVE = {
  tabletShortSide: 600,
  narrowWidth: 360,
  shortHeight: 700,
  /** Widest the content column grows on a tablet. */
  contentMax: 960,
  dockHeight: 64,
  dockHeightShort: 56,
  /** A tablet's dock, bigger again on a 10 inch screen. */
  dockHeightTablet: 66,
  dockHeightTabletLarge: 70,
  largeTabletShortSide: 720,
} as const;

/** A snackbar never grows past this, so it does not stretch across a tablet. */
export const SNACK_MAX_WIDTH = 560;

/** From this width a tablet's Waves page keeps the details panel beside the list. */
export const SPLIT_MIN_WIDTH = 900;

/** How wide that panel is. The dock and its Add menu centre over what is left. */
export function tabletPaneWidth(width: number): number {
  return Math.min(680, Math.max(440, width - 700));
}

/** How far the panel's handle can be dragged: the list always keeps 420. */
export function paneLimits(width: number): { min: number; max: number } {
  const min = 360;
  return { min, max: Math.max(min, Math.min(760, width - 420)) };
}

export interface WindowMetrics {
  width: number;
  height: number;
  tablet: boolean;
  landscape: boolean;
  narrow: boolean;
  short: boolean;
  /** Narrow and short together: the smallest phones. */
  tiny: boolean;
  dockHeight: number;
  /** Width of the column that holds a screen: the rail is not part of it. */
  contentMax: number;
}

export function windowMetrics(width: number, height: number): WindowMetrics {
  const tablet = Math.min(width, height) >= RESPONSIVE.tabletShortSide;
  const narrow = !tablet && width < RESPONSIVE.narrowWidth;
  const short = !tablet && height < RESPONSIVE.shortHeight;
  return {
    width,
    height,
    tablet,
    landscape: width > height,
    narrow,
    short,
    tiny: narrow && short,
    dockHeight: tablet ? (Math.min(width, height) >= RESPONSIVE.largeTabletShortSide ? RESPONSIVE.dockHeightTabletLarge : RESPONSIVE.dockHeightTablet) : short ? RESPONSIVE.dockHeightShort : RESPONSIVE.dockHeight,
    contentMax: RESPONSIVE.contentMax,
  };
}
