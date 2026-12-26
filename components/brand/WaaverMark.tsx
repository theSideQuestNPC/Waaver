import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import Svg, { G, Path, Rect } from 'react-native-svg';

export interface WaaverMarkProps {
  size?: number;
  /** Draw only the sea and arrow, without the dark rounded tile behind them. */
  bare?: boolean;
  /** Draw the arrow and sea in these colours, for a mark that sits on a coloured block. */
  arrow?: string;
  wave?: string;
  /** The tile behind the mark, and the tide at the bottom of the sea. */
  tile?: string;
  ripple?: string;
}

/**
 * The mark, drawn in a 512 box: a water drop over a chevron (together the download arrow; MARK_DROP is filled, MARK_ARROW
 * is one round stroke, MARK_ARROW_W wide), the sea that opens around them with an even gap, and the tide, the lower part
 * of that sea. The drop falls in and the water parts.
 */
export const MARK_ARROW = 'M130 190L256 316L382 190';
export const MARK_DROP = 'M256 22C277.7 71.5 318 85.5 318 132A62 62 0 0 1 194 132C194 85.5 234.3 71.5 256 22Z';
export const MARK_ARROW_W = 74;
export const MARK_SEA =
  'M414.4 243.87A26 26 0 0 1 455.4 249.42A66 66 0 0 1 429.3 340.11A20 20 0 0 0 419.63 363.46A66 66 0 0 1 337.46 445.63A20 20 0 0 0 314.11 455.3A66 66 0 0 1 197.89 455.3A20 20 0 0 0 174.54 445.63A66 66 0 0 1 92.37 363.46A20 20 0 0 0 82.7 340.11A66 66 0 0 1 56.6 249.42A26 26 0 0 1 97.6 243.87L212.87 359.13A61 61 0 0 0 299.13 359.13Z';
export const MARK_TIDE =
  'M89.69 377.38C136.63 371.96 183.87 379.96 232 396C284.99 413.66 345.57 424.83 414.52 413.54A66 66 0 0 1 337.46 445.63A20 20 0 0 0 314.11 455.3A66 66 0 0 1 197.89 455.3A20 20 0 0 0 174.54 445.63A66 66 0 0 1 89.69 377.38Z';
/** The small cut (32 and under): a wider gap and no tide, so the shapes stay apart. */
const SMALL_MAX = 32;
const SEA_SMALL =
  'M418.94 256.3A26 26 0 0 1 462.89 269.93A66 66 0 0 1 429.3 340.11A20 20 0 0 0 419.63 363.46A66 66 0 0 1 337.46 445.63A20 20 0 0 0 314.11 455.3A66 66 0 0 1 197.89 455.3A20 20 0 0 0 174.54 445.63A66 66 0 0 1 92.37 363.46A20 20 0 0 0 82.7 340.11A66 66 0 0 1 49.11 269.93A26 26 0 0 1 93.06 256.3L204.38 367.62A73 73 0 0 0 307.62 367.62Z';

/** The two colours of the mark: its own violets, or in the Expressive look the theme's primary (arrow) and a softer primary (wave). */
export function useMarkColors(): { wave: string; arrow: string; tile: string; ripple: string } {
  const { roles, expressive, dark } = useTheme();
  const { seeds } = useThemeM3().expressiveTheme;
  // Expressive: the mark wears the palette's three colours, one per part: primary arrow, secondary sea, tertiary tide.
  // At night the primary is deep, so the mark takes the palette's own light tones instead.
  if (expressive && roles && dark) return { arrow: seeds.primary, wave: seeds.secondary, ripple: seeds.tertiary, tile: roles.s2 };
  if (expressive && roles) return { arrow: roles.a, wave: roles.b, ripple: roles.c, tile: roles.s2 };
  return { wave: '#B68CFF', arrow: '#4C14BE', tile: '#1E1E1E', ripple: '#9A6BF0' };
}

/** The Waaver logo. It wears the theme's colours unless it is given its own. */
export function WaaverMark({ size = 40, bare = false, arrow, wave, tile, ripple }: WaaverMarkProps) {
  const base = useMarkColors();
  const c = { ...base, arrow: arrow ?? base.arrow, wave: wave ?? base.wave, tile: tile ?? base.tile, ripple: ripple ?? (wave ?? base.ripple) };
  const small = size <= SMALL_MAX;
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      {bare ? null : <Rect width={512} height={512} rx={112} fill={c.tile} />}
      <G transform={`translate(256 256) scale(${bare ? 0.98 : 0.68}) translate(-256 -260)`}>
        <Path d={small ? SEA_SMALL : MARK_SEA} fill={c.wave} />
        {small ? null : <Path d={MARK_TIDE} fill={c.ripple} />}
        <Path d={MARK_DROP} fill={c.arrow} />
        <Path d={MARK_ARROW} fill="none" stroke={c.arrow} strokeWidth={MARK_ARROW_W} strokeLinecap="round" strokeLinejoin="round" />
      </G>
    </Svg>
  );
}
