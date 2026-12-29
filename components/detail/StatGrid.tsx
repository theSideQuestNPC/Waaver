import React, { useMemo, useState } from 'react';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { groupShape } from '../../constants/shapesM3';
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

/** Label/value cells, 3 to a row or 2 (`columns={2}`) in Classic; a grouped list in Expressive. Unknown values arrive as "—". */
/** The badge each known stat wears in the Expressive look, with a shape of its own. An unknown label gets none. */
const STAT_BADGE: Record<string, { icon: WaaverIconName; shape: SoftShapeKind }> = {
  Download: { icon: 'download', shape: 'burst' },
  Upload: { icon: 'upload', shape: 'c9' },
  ETA: { icon: 'clock', shape: 'c8' },
  Ratio: { icon: 'refresh', shape: 'c7' },
  Peers: { icon: 'peers', shape: 'c9' },
  Connections: { icon: 'network', shape: 'c8' },
  Size: { icon: 'folder', shape: 'burst' },
};

export function StatGrid({ stats, columns = 3 }: { stats: Stat[]; columns?: 2 | 3 }) {
  const { colors, expressive, roles } = useTheme();
  const compact = useUiLayout() === 'compact';
  const styles = useMemo(() => makeStyles(colors, expressive, compact), [colors, expressive, compact]);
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
  // Expressive: one grouped list, a row per number, so a lone value is a row and never a big empty card.
  if (roles) {
    return (
      <View>
        {stats.map((x, i) => {
          const badge = STAT_BADGE[x.label] ?? { icon: 'about' as const, shape: 'c8' as const };
          return (
            <View key={x.label} style={[styles.row, groupShape(i, stats.length), i === stats.length - 1 && styles.rowLast]} accessible accessibilityLabel={`${x.label} ${x.value}${x.note ? ` ${x.note}` : ''}`}>
              <SoftShape kind={badge.shape} size={40} fill={roles.b}>
                <WaaverIcon name={badge.icon} size={20} color={roles.bon} />
              </SoftShape>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{x.label}</Text>
                {x.note ? <Text style={styles.note}>{x.note}</Text> : null}
              </View>
              <Text style={styles.rowValue} numberOfLines={large ? 2 : 1}>{x.value}</Text>
            </View>
          );
        })}
      </View>
    );
  }
  return (
    <View style={styles.grid} onLayout={large ? (e) => setGridWidth(e.nativeEvent.layout.width) : undefined}>
      {stats.map((s) => (
        <View key={s.label} style={[styles.cell, cols === 2 && styles.cellHalf]} accessible accessibilityLabel={`${s.label} ${s.value}${s.note ? ` ${s.note}` : ''}`}>
          {/* A label never breaks inside a word: at a large scale it shrinks a little instead (never below 70%). */}
          <Text style={styles.label} numberOfLines={large ? 1 : undefined} adjustsFontSizeToFit={large} minimumFontScale={0.7}>
            {s.label}
          </Text>
          <Text style={[styles.value, s.tint ? { color: s.tint } : null]} numberOfLines={large ? 2 : 1}>
            {s.value}
          </Text>
          {s.note ? <Text style={styles.note}>{s.note}</Text> : null}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean, compact: boolean) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    cell: {
      flexBasis: '31%',
      flexGrow: 1,
      backgroundColor: c.surfaceRaised,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      paddingVertical: compact ? spacing.sm : spacing.md,
      paddingHorizontal: spacing.md,
      overflow: 'hidden',
    },
    cellHalf: { flexBasis: '47%' },
    label: { ...type.body, fontSize: type.size.xs, color: c.textMuted, marginBottom: spacing.xs },
    value: { ...type.monoBold, fontSize: type.size.md, color: c.text },
    note: { ...type.body, fontSize: type.size.xs, color: c.textMuted, marginTop: 2 },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: compact ? 52 : 64, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: c.surfaceRaised },
    rowLast: { marginBottom: 0 },
    rowText: { flex: 1, minWidth: 0 },
    rowLabel: { ...type.body, fontSize: type.size.xl, color: c.textMuted },
    rowValue: { ...type.heading, fontSize: 28, color: c.text, flexShrink: 1, textAlign: 'right' }, // design-exception: stat numeral
  });
