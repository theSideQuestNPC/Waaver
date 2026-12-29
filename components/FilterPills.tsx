import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { spacing } from '../constants/theme';
import { Chip } from './ui';
import { FILTERS, KIND_FILTERS, type KindFilter, TransferFilter } from './transfers/model';
import type { WaaverIconName } from './WaaverIcon';

export interface FilterPillsProps {
  value: TransferFilter;
  counts: Record<TransferFilter, number>;
  onChange: (f: TransferFilter) => void;
  /** The colour behind the row, so the edge fade melts into it. Defaults to the theme background. */
  fadeColor?: string;
  /** How many of each file kind are in the list; a kind with none gets no chip. */
  kindCounts?: Record<KindFilter, number>;
  kind?: KindFilter | null;
  onKind?: (k: KindFilter | null) => void;
}

/** One small icon per filter, so the chips read at a glance. */
const FILTER_ICONS: Record<string, WaaverIconName> = { all: 'grid', downloading: 'download', seeding: 'upload', paused: 'pause', done: 'check', errors: 'warning' };

const KIND_ICONS: Record<KindFilter, WaaverIconName> = { torrent: 'magnet', video: 'video', audio: 'file-audio', doc: 'file-doc', app: 'file-app' };

export function FilterPills({ value, counts, onChange, fadeColor, kindCounts, kind, onKind }: FilterPillsProps) {
  const { colors } = useTheme();
  const chips = useMemo(
    () => [
      ...FILTERS.map((f) => <Chip key={f.id} tertiary label={f.label} icon={FILTER_ICONS[f.id]} count={counts[f.id]} selected={value === f.id} onPress={() => onChange(f.id)} />),
      // A second tap on the chosen kind clears it.
      ...KIND_FILTERS.filter((k) => kindCounts && kindCounts[k.id] > 0).map((k) => (
        <Chip key={`kind-${k.id}`} label={k.label} icon={KIND_ICONS[k.id]} count={kindCounts![k.id]} selected={kind === k.id} onPress={() => onKind?.(kind === k.id ? null : k.id)} />
      )),
    ],
    [value, counts, onChange, kindCounts, kind, onKind],
  );
  // A fade on a side says there are more chips that way.
  const [more, setMore] = useState({ left: false, right: true });
  const fade = fadeColor ?? colors.bg;
  return (
    <View>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
        horizontal
        // The row gives at either end and springs back, like a stretchy band, instead of stopping dead.
        bounces
        overScrollMode="always"
        alwaysBounceHorizontal
        decelerationRate="fast"
        contentContainerStyle={styles.row}
        style={styles.scroll}
        scrollEventThrottle={64}
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          const left = contentOffset.x > 8;
          const right = contentOffset.x + layoutMeasurement.width < contentSize.width - 8;
          if (left !== more.left || right !== more.right) setMore({ left, right });
        }}
      >
        {chips}
      </ScrollView>
      {more.left ? <EdgeFade color={fade} side="left" /> : null}
      {more.right ? <EdgeFade color={fade} side="right" /> : null}
    </View>
  );
}

/** A real gradient from the page colour to nothing, so the edge melts instead of stepping. */
function EdgeFade({ color, side }: { color: string; side: 'left' | 'right' }) {
  const id = `fade-${side}`;
  return (
    <View pointerEvents="none" style={[styles.fade, side === 'left' ? styles.fadeLeft : styles.fadeRight]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color} stopOpacity={side === 'left' ? 1 : 0} />
            <Stop offset="1" stopColor={color} stopOpacity={side === 'left' ? 0 : 1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  fade: { position: 'absolute', top: 0, bottom: 0, width: 32 }, // design-exception: edge fade 32 wide
  fadeLeft: { left: 0 },
  fadeRight: { right: 0 },
  row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
});
