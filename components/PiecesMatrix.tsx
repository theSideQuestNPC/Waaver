import React, { memo, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors, alpha, radius, spacing, type } from '../constants/theme';
import { boldenHex } from '../utils/color';
import { SoftShape } from './expressive/SoftShape';

interface PiecesMatrixProps {
  /** 256 cells, as the engine reports them: 0 missing, 1 have, 2 partial. */
  cells: ArrayLike<number> | null;
  totalPieces: number;
}

const SIDE = 16;
const ROWS = Array.from({ length: SIDE }, (_, r) => r);

function PiecesMatrixBase({ cells, totalPieces }: PiecesMatrixProps) {
  const { colors, expressive, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);

  // Stars and flowers grow with the card: 17 on a phone, about 22 in a tablet pane.
  const [width, setWidth] = useState(0);
  const size = Math.max(17, Math.round((width / SIDE) * 0.8));

  const counts = useMemo(() => {
    let have = 0;
    let partial = 0;
    if (cells) {
      for (let i = 0; i < SIDE * SIDE; i++) {
        if (cells[i] === 1) have++;
        else if (cells[i] === 2) partial++;
      }
    }
    return { have, partial, missing: SIDE * SIDE - have - partial };
  }, [cells]);

  // Expressive: round dots like the sheet's piece map. Have is tertiary, partial is secondary, missing is the quiet surface.
  const have = expressive && roles ? roles.c : colors.accent;
  const partial = expressive && roles ? boldenHex(roles.b, 1.9) : alpha(colors.accent, 0.5); // design-exception: a livelier secondary
  const missing = colors.surfaceRaised;
  const fillFor = (v: number) => (v === 1 ? have : v === 2 ? partial : missing);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Pieces</Text>
        <Text style={styles.meta}>{cells === null ? 'Loading…' : totalPieces > 0 ? `${totalPieces} total` : '—'}</Text>
      </View>

      <View
        style={styles.grid}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityLabel={`Pieces: ${counts.have} complete, ${counts.partial} partial, ${counts.missing} missing, shown as a 16 by 16 grid`}
      >
        {ROWS.map((r) => (
          <View key={r} style={styles.row}>
            {ROWS.map((c) => {
              const v = cells ? cells[r * SIDE + c] : 0;
              // Expressive: a piece you have is a star-like burst, a half-done one a rounder flower, a missing one a quiet dot.
              if (expressive && v === 1) return <View key={c} style={styles.cell}><SoftShape kind="burst" size={size} fill={have} /></View>;
              if (expressive && v === 2) return <View key={c} style={styles.cell}><SoftShape kind="c9" size={size} fill={partial} /></View>;
              return <View key={c} style={[styles.cell, { backgroundColor: fillFor(v) }]} />;
            })}
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        <LegendItem fill={have} label={`Have ${counts.have}`} styles={styles} kind="burst" />
        <LegendItem fill={partial} label={`Partial ${counts.partial}`} styles={styles} kind="c9" />
        <LegendItem fill={missing} label={`Missing ${counts.missing}`} styles={styles} />
      </View>
    </View>
  );
}

function LegendItem({ fill, label, styles, kind }: { fill: string; label: string; styles: ReturnType<typeof makeStyles>; kind?: 'burst' | 'c9' }) {
  const { expressive } = useTheme();
  return (
    <View style={styles.legendItem}>
      {expressive && kind ? <SoftShape kind={kind} size={16} fill={fill} /> : <View style={[styles.swatch, { backgroundColor: fill }]} />}
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

export const PiecesMatrix = memo(PiecesMatrixBase);

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      borderRadius: expressive ? 32 : radius.lg, // design-exception: sheet piece-map card radius 32
      padding: spacing.lg,
    },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
    title: { ...type.bodyStrong, fontSize: type.size.md, color: c.text },
    meta: { ...type.mono, fontSize: type.size.sm, color: c.textMuted },
    grid: { gap: expressive ? 4 : 2, padding: spacing.xs, backgroundColor: expressive ? 'transparent' : c.bg, borderRadius: radius.md }, // design-exception: dot gap
    row: { flexDirection: 'row', gap: expressive ? 4 : 2 }, // design-exception: dot gap
    cell: { flex: 1, aspectRatio: 1, borderRadius: expressive ? 99 : 1, alignItems: 'center', justifyContent: 'center' }, // design-exception: round dots
    legend: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.lg,
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: expressive ? 0 : 1,
      borderTopColor: c.border,
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    swatch: { width: 10, height: 10, borderRadius: expressive ? 5 : 2, borderWidth: expressive ? 0 : 1, borderColor: c.border },
    legendText: { ...type.mono, fontSize: type.size.xs, color: c.textMuted },
  });
