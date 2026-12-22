import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';
import { mixHex } from '../../constants/expressivePalette';
import { ensureContrast } from '../../utils/color';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';

import { ThemeColors, radius, spacing, type } from '../../constants/theme';

export interface Stat {
  label: string;
  value: string;
  tint?: string;
  /** A short line under the value, in small muted text that wraps, for a detail too long to fit beside it. */
  note?: string;
}

// Rough character widths as a share of the font size, with a margin for wider fonts (Space Mono).
const LABEL_CHAR_EM = 0.65;
const VALUE_CHAR_EM = 0.7;
// A cell's side padding plus its hairline border, both sides.
const CELL_CHROME = 2 * spacing.md + 2;

/** Label/value cells, 3 to a row (2 rows of 3 on the torrent page) or 2 to a row (`columns={2}`). Unknown values arrive as "—". */
/**
 * How each Expressive cell looks, by place: widths alternate wide and narrow, heights and corners differ, and the
 * numeral grows on the wide ones, so the grid reads as a family of different cards, not six copies of one.
 */
const CELL_LOOK = [
  { basis: '57%', minHeight: 116, corners: [32, 32, 32, 10], size: 28 }, // design-exception: wide, tall, big numeral
  { basis: '39%', minHeight: 116, corners: [32, 14, 32, 32], size: 22 }, // design-exception: narrow, tall
  { basis: '39%', minHeight: 92, corners: [14, 32, 10, 32], size: 22 }, // design-exception: narrow, short
  { basis: '57%', minHeight: 92, corners: [32, 32, 10, 32], size: 26 }, // design-exception: wide, short
  { basis: '57%', minHeight: 104, corners: [10, 32, 32, 32], size: 26 }, // design-exception: wide, middle
  { basis: '39%', minHeight: 104, corners: [32, 10, 32, 32], size: 22 }, // design-exception: narrow, middle
] as const;

/** The badge each known stat wears in the Expressive look, with a shape of its own. An unknown label gets none. */
const STAT_BADGE: Record<string, { icon: WaaverIconName; shape: SoftShapeKind }> = {
  Download: { icon: 'download', shape: 'burst' },
  Upload: { icon: 'upload', shape: 'c9' },
  ETA: { icon: 'clock', shape: 'c8' },
  Ratio: { icon: 'refresh', shape: 'c7' },
  Peers: { icon: 'peers', shape: 'c9' },
  Size: { icon: 'folder', shape: 'burst' },
};

export function StatGrid({ stats, columns = 3 }: { stats: Stat[]; columns?: 2 | 3 }) {
  const { colors, expressive, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  // Sheet stat tiles: tertiary, secondary, then a quiet surface, each with its own on-colour.
  const tile = (i: number) => {
    if (!roles) return null;
    const set = [{ bg: roles.c, on: roles.con }, { bg: roles.b, on: roles.bon }, { bg: mixHex(roles.a, roles.b, 0.5), on: ensureContrast(roles.ink, mixHex(roles.a, roles.b, 0.5), 7) }][i % 3];
    return set;
  };
  // An odd last cell takes the whole row; otherwise the look follows the cell's place.
  const look = (i: number, n: number) => (i === n - 1 && n % 2 === 1 ? { ...CELL_LOOK[i % CELL_LOOK.length], basis: '100%' as const } : CELL_LOOK[i % CELL_LOOK.length]);
  const { fontScale } = useWindowDimensions();
  const [gridWidth, setGridWidth] = useState(0);
  // At the default scale (or smaller) the caller's column count is used as is. Above it, three cells to a row stay only when
  // the longest label and value, at this font size, fit the measured cell; otherwise the grid drops to two.
  const large = fontScale > 1;
  let cols: 2 | 3 = columns;
  if (large && columns === 3) {
    const room = (gridWidth - 2 * spacing.sm) / 3 - CELL_CHROME;
    const longest = (pick: (x: Stat) => string) => Math.max(1, ...stats.map((x) => pick(x).length));
    const needLabel = longest((x) => x.label) * LABEL_CHAR_EM * type.size.xs * fontScale;
    const needValue = longest((x) => x.value) * VALUE_CHAR_EM * type.size.md * fontScale;
    cols = gridWidth > 0 && Math.max(needLabel, needValue) <= room ? 3 : 2;
  }
  return (
    <View style={styles.grid} onLayout={large ? (e) => setGridWidth(e.nativeEvent.layout.width) : undefined}>
      {stats.map((s, i) => (
        <View
          key={s.label}
          style={[
            styles.cell,
            cols === 2 && styles.cellHalf,
            expressive && look(i, stats.length) && {
              flexBasis: look(i, stats.length)!.basis,
              minHeight: look(i, stats.length)!.minHeight,
              borderTopLeftRadius: look(i, stats.length)!.corners[0],
              borderTopRightRadius: look(i, stats.length)!.corners[1],
              borderBottomRightRadius: look(i, stats.length)!.corners[2],
              borderBottomLeftRadius: look(i, stats.length)!.corners[3],
            },
            tile(i) && { backgroundColor: tile(i)!.bg },
          ]} accessible accessibilityLabel={`${s.label} ${s.value}${s.note ? ` ${s.note}` : ''}`}>
          {/* A label never breaks inside a word: at a large scale it shrinks a little instead (never below 70%). */}
          <View style={styles.labelRow}>
            <Text style={[styles.label, styles.labelFlex, tile(i) && { color: tile(i)!.on }]} numberOfLines={large ? 1 : undefined} adjustsFontSizeToFit={large} minimumFontScale={0.7}>
              {s.label}
            </Text>
            {expressive && tile(i) && STAT_BADGE[s.label] ? (
              <SoftShape kind={STAT_BADGE[s.label].shape} size={34} fill={tile(i)!.on}>
                <WaaverIcon name={STAT_BADGE[s.label].icon} size={16} color={tile(i)!.bg} />
              </SoftShape>
            ) : null}
          </View>
          <Text style={[styles.value, expressive && look(i, stats.length) && { fontSize: look(i, stats.length)!.size, lineHeight: look(i, stats.length)!.size + 6 }, tile(i) ? { color: tile(i)!.on } : s.tint ? { color: s.tint } : null]} numberOfLines={large ? 2 : 1}>
            {s.value}
          </Text>
          {s.note ? <Text style={styles.note}>{s.note}</Text> : null}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    cell: {
      flexBasis: '31%',
      flexGrow: 1,
      backgroundColor: expressive ? c.surface : c.surfaceRaised,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      borderRadius: expressive ? 28 : radius.md, // design-exception: sheet stat tile 28
      borderBottomLeftRadius: expressive ? 10 : radius.md, // design-exception: sheet tile one corner 10
      paddingVertical: expressive ? spacing.lg : spacing.md,
      paddingHorizontal: expressive ? spacing.lg : spacing.md,
      minHeight: expressive ? 84 : undefined,
      overflow: 'hidden',
    },
    cellHalf: { flexBasis: '47%' },
    labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.xs },
    labelFlex: { flex: 1, marginBottom: 0 },
    label: { ...type.body, fontSize: type.size.xs, color: c.textMuted, marginBottom: spacing.xs, textTransform: 'none', letterSpacing: 0 },
    value: { ...(expressive ? type.heading : type.monoBold), fontSize: expressive ? 22 : type.size.md, color: c.text }, // design-exception: sheet tile numeral
    note: { ...type.body, fontSize: type.size.xs, color: c.textMuted, marginTop: 2 },
  });
