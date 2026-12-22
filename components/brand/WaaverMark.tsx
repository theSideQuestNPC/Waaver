import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { mixHex, type ExpressiveRoles } from '../../constants/expressivePalette';
import { ensureContrast, luminance } from '../../utils/color';
import Svg, { G, Path, Rect } from 'react-native-svg';

export interface WaaverMarkProps {
  size?: number;
  /** Draw only the wave and arrow, without the dark rounded tile behind them. */
  bare?: boolean;
  /** Draw the arrow and wave in these colours, for a mark that sits on a coloured block. */
  arrow?: string;
  wave?: string;
  /** The tile behind the strokes, and the thin ripple under the wave. */
  tile?: string;
  ripple?: string;
}

/** The mark's strokes, drawn in a 512 box: the wave, a faint ripple under it, and the down arrow. */
export const MARK_WAVE = 'M96 316C150 352 200 400 256 400C312 400 362 352 416 316';
export const MARK_RIPPLE = 'M140 408C185 440 220 458 256 458C292 458 327 440 372 408';
export const MARK_ARROW = 'M224 78H288V196H364L256 300L148 196H224Z';

/** The Waaver icon (waaver-icon.svg): a wave under a down arrow on a dark tile. */
/** The two colours of the mark: its own violets, or in the Expressive look the theme's primary (arrow) and a softer primary (wave). */
export function useMarkColors(): { wave: string; arrow: string; tile: string; ripple: string } {
  const { roles, expressive } = useTheme();
  // Expressive: the mark wears the palette's three colours, one per stroke: primary arrow, secondary wave, tertiary ripple.
  if (expressive && roles) return { arrow: roles.a, wave: roles.b, ripple: roles.c, tile: roles.s2 };
  return { wave: '#B68CFF', arrow: '#4C14BE', tile: '#1E1E1E', ripple: '#B68CFF' };
}

/**
 * The mark on a hero block, drawn bare. The strokes are white on a dark block and a soft black on a light one, each
 * lightly tinted with one of the palette's three colours (arrow a, wave b, ripple c) so the mark still belongs to the
 * theme. The tint is pushed back toward the ink until it reads against the block.
 */
const MARK_INK_LIGHT = '#FFFFFF';
const MARK_INK_DARK = '#1B1820';
export function heroMarkColors(r: ExpressiveRoles): { arrow: string; wave: string; ripple: string } {
  const ink = luminance(r.hero) > 0.3 ? MARK_INK_DARK : MARK_INK_LIGHT;
  const tint = (c: string) => ensureContrast(mixHex(ink, c, 0.3), r.hero, 4.5);
  return { arrow: tint(r.a), wave: tint(r.b), ripple: tint(r.c) };
}

export function WaaverMark({ size = 40, bare = false, arrow, wave, tile, ripple }: WaaverMarkProps) {
  const base = useMarkColors();
  const c = { ...base, arrow: arrow ?? base.arrow, wave: wave ?? base.wave, tile: tile ?? base.tile, ripple: ripple ?? (wave ?? base.ripple) };
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      {bare ? null : <Rect width={512} height={512} rx={112} fill={c.tile} />}
      <G transform={`translate(256 256) scale(${bare ? 0.98 : 0.6}) translate(-256 -259)`}>
        <Path d={MARK_WAVE} fill="none" stroke={c.wave} strokeWidth={60} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={MARK_RIPPLE} fill="none" stroke={c.ripple} strokeWidth={2.5} strokeLinecap="round" />
        <Path d={MARK_ARROW} transform="rotate(5 256 190)" fill={c.arrow} stroke={c.arrow} strokeWidth={36} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}
