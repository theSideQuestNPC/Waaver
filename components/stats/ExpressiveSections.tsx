/**
 * Stats in the Expressive look: Google icons on soft shapes, thick rounded bars and tonal tiles in place of the pixel art.
 * Each view draws what its section has already worked out; Classic keeps the pictures.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { alpha, spacing, type } from '../../constants/theme';
import { GoogleIcon } from '../WaaverIcon';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { PressableScale } from '../ui/PressableScale';

export type GIcon = React.ComponentProps<typeof GoogleIcon>['name'];

/** The three accent pairs a row or tile cycles through, so neighbours never match. */
export function useTones() {
  const { colors, roles } = useTheme();
  const plain = { bg: colors.surfaceRaised, fg: colors.text, strong: colors.accent };
  if (!roles) return [plain, plain, plain];
  return [
    { bg: roles.aC, fg: roles.aCon, strong: roles.a },
    { bg: roles.bC, fg: roles.bCon, strong: roles.b },
    { bg: roles.cC, fg: roles.cCon, strong: roles.c },
  ];
}

export function IconShape({ icon, tone = 0, size = 44, kind = 'c9' }: { icon: GIcon; tone?: number; size?: number; kind?: SoftShapeKind }) {
  const t = useTones()[tone % 3];
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SoftShape kind={kind} size={size} fill={t.bg} />
      <View style={styles.centre}>
        <GoogleIcon name={icon} size={size * 0.52} color={t.fg} />
      </View>
    </View>
  );
}

/** A thick rounded bar, `fraction` of the way along. */
export function Bar({ fraction, color, height = 14 }: { fraction: number; color: string; height?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: alpha(colors.text, 0.08), overflow: 'hidden' }}>
      <View style={{ height, borderRadius: height / 2, width: `${Math.max(4, Math.min(100, fraction * 100))}%`, backgroundColor: color }} />
    </View>
  );
}

export interface Row {
  key: string;
  icon: GIcon;
  name: string;
  value: string;
  fraction: number;
  note?: string;
}

/** One thing per row: its icon, name and value, and a bar under them. The name is never cut to fit a column. */
export function BarRows({ rows, ranked }: { rows: readonly Row[]; ranked?: boolean }) {
  const { colors } = useTheme();
  const tones = useTones();
  return (
    <View style={styles.rows}>
      {rows.map((r, i) => (
        <View key={r.key} style={styles.row} accessible accessibilityLabel={`${r.name}, ${r.value}`}>
          {ranked ? (
            <View style={[styles.rank, { backgroundColor: tones[i % 3].bg }, i === 0 && styles.rankFirst]}>
              <Text style={[type.heading, styles.rankN, { color: tones[i % 3].fg }]}>{i + 1}</Text>
            </View>
          ) : (
            <IconShape icon={r.icon} tone={i} size={44} />
          )}
          <View style={styles.rowBody}>
            <View style={styles.rowHead}>
              <Text style={[type.bodyStrong, styles.rowName, { color: colors.text }]} numberOfLines={1}>
                {r.name}
              </Text>
              <Text style={[type.bodyStrong, styles.num, { color: colors.text }]}>{r.value}</Text>
            </View>
            <Bar fraction={r.fraction} color={tones[i % 3].strong} height={12} />
            {r.note ? <Text style={[type.body, styles.note, { color: colors.textMuted }]}>{r.note}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/** The shares of a whole as one thick bar of segments, then a row for each. Tapping either picks it. */
export function ShareBar({ parts, selected, onSelect }: { parts: readonly { key: string; icon: GIcon; name: string; pct: number; value: string }[]; selected: number; onSelect: (i: number) => void }) {
  const { colors } = useTheme();
  const tones = useTones();
  const fill = (i: number) => (i < 3 ? tones[i].strong : alpha(colors.text, 0.55 - (i - 3) * 0.12));
  return (
    <View style={styles.rows}>
      <View style={styles.share}>
        {parts.map((p, i) => (
          <PressableScale key={p.key} containerStyle={{ flex: Math.max(p.pct, 4) }} haptic="select" onPress={() => onSelect(i)} accessibilityRole="button" accessibilityLabel={`${p.name} ${p.pct}%`}>
            <View style={[styles.segment, { backgroundColor: fill(i), opacity: selected < 0 || selected === i ? 1 : 0.35 }]} />
          </PressableScale>
        ))}
      </View>
      {parts.map((p, i) => (
        <PressableScale key={p.key} haptic="select" scaleTo={0.98} onPress={() => onSelect(i)} accessibilityRole="button" accessibilityState={{ selected: selected === i }} accessibilityLabel={`${p.name}, ${p.pct}%, ${p.value}`}>
          <View style={[styles.part, { backgroundColor: selected === i ? tones[i % 3].bg : colors.surfaceRaised }, selected === i && styles.partOn]}>
            <IconShape icon={p.icon} tone={i} size={40} />
            <View style={styles.rowBody}>
              <Text style={[type.bodyStrong, { color: selected === i ? tones[i % 3].fg : colors.text }]} numberOfLines={1}>{p.name}</Text>
              <Text style={[type.body, styles.note, { color: selected === i ? tones[i % 3].fg : colors.textMuted }]}>{p.value}</Text>
            </View>
            <Text style={[type.heading, styles.pct, { color: selected === i ? tones[i % 3].fg : colors.text }]}>{`${p.pct}%`}</Text>
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

/** A big figure beside its icon on a tonal block. */
export function HeroFigure({ icon, value, label, caption, tone = 0, kind = 'sunny' }: { icon: GIcon; value: string; label: string; caption?: string; tone?: number; kind?: SoftShapeKind }) {
  const t = useTones()[tone % 3];
  return (
    <View style={[styles.hero, { backgroundColor: t.bg }]} accessible accessibilityLabel={`${label} ${value}${caption ? `, ${caption}` : ''}`}>
      <View style={styles.rowBody}>
        <Text style={[type.bodyStrong, { color: t.fg }]}>{label}</Text>
        <Text style={[type.heading, styles.big, { color: t.fg }]} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        {caption ? <Text style={[type.body, styles.note, { color: t.fg }]}>{caption}</Text> : null}
      </View>
      <View style={{ width: 72, height: 72 }}>
        <SoftShape kind={kind} size={72} fill={t.fg} />
        <View style={styles.centre}>
          <GoogleIcon name={icon} size={36} color={t.bg} />
        </View>
      </View>
    </View>
  );
}

/** Weekday by hour as soft dots: the darker the dot, the more finished then. */
export function DotHeat({ cells, days, selected, onSelect }: { cells: readonly (readonly number[])[]; days: readonly string[]; selected: { d: number; h: number } | null; onSelect: (c: { d: number; h: number }) => void }) {
  const { colors, roles } = useTheme();
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...cells.map((row) => Math.max(...row)));
  const label = 30;
  const cell = width > 0 ? (width - label) / 24 : 0;
  const at = (x: number, y: number) => {
    if (!cell) return;
    const h = Math.max(0, Math.min(23, Math.floor((x - label) / cell)));
    const d = Math.max(0, Math.min(6, Math.floor(y / (cell + 4))));
    onSelect({ d, h });
  };
  const ink = roles?.a ?? colors.accent;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View
        onStartShouldSetResponder={() => true}
        onResponderRelease={(e) => at(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        accessible
        accessibilityLabel="Finished downloads by day and hour"
      >
        <View pointerEvents="none">
          {cells.map((row, d) => (
            <View key={days[d]} style={{ flexDirection: 'row', alignItems: 'center', height: cell + 4 }}>
              <Text style={[type.body, styles.axis, { width: label, color: colors.textMuted }]}>{days[d]}</Text>
              {row.map((v, h) => (
                <View key={h} style={{ width: cell, alignItems: 'center' }}>
                  <View style={{ width: cell - 2, height: cell + 2, borderRadius: cell / 2, backgroundColor: v ? alpha(ink, 0.3 + 0.7 * (v / max)) : alpha(colors.text, 0.07), borderWidth: selected?.d === d && selected.h === h ? 2 : 0, borderColor: colors.text }} />
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginLeft: label }}>
        {['00', '06', '12', '18', '23'].map((x) => (
          <Text key={x} style={[type.body, styles.axis, { color: colors.textMuted }]}>{x}</Text>
        ))}
      </View>
    </View>
  );
}

/** Rounded columns with their labels; the tapped one, or the tallest, is the strong colour. */
export function Columns({ values, labels, selected, onSelect }: { values: readonly number[]; labels: readonly string[]; selected: number; onSelect: (i: number) => void }) {
  const { colors } = useTheme();
  const tones = useTones();
  const max = Math.max(1, ...values);
  const lit = selected >= 0 ? selected : values.indexOf(Math.max(...values));
  return (
    <View style={styles.columns}>
      {values.map((v, i) => (
        <PressableScale key={labels[i]} containerStyle={styles.column} haptic="select" onPress={() => onSelect(i)} accessibilityRole="button" accessibilityLabel={`${labels[i]} MB/s, ${v} downloads`}>
          <View style={styles.columnTrack}>
            <View style={{ height: Math.max(10, 96 * (v / max)), borderRadius: 12, backgroundColor: i === lit ? tones[0].strong : tones[0].bg }} />
          </View>
          <Text style={[type.body, styles.axis, { color: colors.textMuted }]} numberOfLines={1}>{labels[i]}</Text>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  rows: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
  rowBody: { flex: 1, minWidth: 0, gap: spacing.xs },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  rowName: { flex: 1 },
  num: { fontVariant: ['tabular-nums'] },
  note: { fontSize: 12, lineHeight: 16 }, // design-exception: small note
  rank: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, // design-exception: rank badge
  rankFirst: { borderRadius: 14, borderTopRightRadius: 22 }, // design-exception: first place takes its own shape
  rankN: { fontSize: 18, lineHeight: 22 }, // design-exception: rank number
  share: { flexDirection: 'row', gap: 3, marginBottom: spacing.xs },
  segment: { height: 40, borderRadius: 12 }, // design-exception: thick share segment
  part: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 16, padding: spacing.md }, // design-exception: source row
  partOn: { borderRadius: 28 }, // design-exception: chosen row rounds off
  pct: { fontSize: 22, lineHeight: 26, fontVariant: ['tabular-nums'] }, // design-exception: share figure
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 28, borderTopLeftRadius: 8, padding: spacing.lg }, // design-exception: stat block
  big: { fontSize: 40, lineHeight: 46, fontVariant: ['tabular-nums'] }, // design-exception: hero figure
  axis: { fontSize: 10, lineHeight: 14, textAlign: 'center' }, // design-exception: chart label
  columns: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 }, // design-exception: column gap
  column: { flex: 1 },
  columnTrack: { height: 96, justifyContent: 'flex-end', marginBottom: spacing.xs },
});
