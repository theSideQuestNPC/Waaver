import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { alpha, spacing } from '../constants/theme';
import { Chip } from './ui';
import { FilterSegment, FilterSegmentRow } from './transfers/FilterSegment';
import { FILTERS, TransferFilter } from './transfers/model';
import type { WaaverIconName } from './WaaverIcon';

export interface FilterPillsProps {
  value: TransferFilter;
  counts: Record<TransferFilter, number>;
  onChange: (f: TransferFilter) => void;
  /** The colour behind the row, so the edge fade melts into it. Defaults to the theme background. */
  fadeColor?: string;
}

/** Opacity of the cover strips on the right edge, left to right (no gradient library): an eased ramp, so no strip shows as a block. */
const FADE_STEPS = [0.04, 0.1, 0.18, 0.3, 0.45, 0.62, 0.78, 0.9, 0.97, 1] as const;

/** One small icon per filter, so the chips read at a glance. */
const FILTER_ICONS: Record<string, WaaverIconName> = { all: 'grid', downloading: 'download', seeding: 'upload', paused: 'pause', done: 'check', errors: 'warning' };

export function FilterPills({ value, counts, onChange, fadeColor }: FilterPillsProps) {
  const { colors, expressive } = useTheme();
  // Which button is held down (-1 for none): its neighbours give way a little. A shared value, so no re-render.
  const held = useSharedValue(-1);
  // Expressive: one connected button group (the chosen button grows into a pill); Classic keeps its chips.
  const chips = useMemo(
    () =>
      expressive ? (
        <FilterSegmentRow>
          {FILTERS.map((f, i) => (
            <FilterSegment key={f.id} label={f.label} icon={FILTER_ICONS[f.id]} count={counts[f.id]} selected={value === f.id} first={i === 0} last={i === FILTERS.length - 1} index={i} held={held} onPress={() => onChange(f.id)} />
          ))}
        </FilterSegmentRow>
      ) : (
        FILTERS.map((f) => <Chip key={f.id} label={f.label} icon={FILTER_ICONS[f.id]} count={counts[f.id]} selected={value === f.id} onPress={() => onChange(f.id)} />)
      ),
    [value, counts, onChange, expressive, held],
  );
  // A fade on the right edge says there are more pills until the row is scrolled to its end.
  const [atEnd, setAtEnd] = useState(false);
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
          const end = contentOffset.x + layoutMeasurement.width >= contentSize.width - 8;
          if (end !== atEnd) setAtEnd(end);
        }}
      >
        {chips}
      </ScrollView>
      {atEnd ? null : (
        <View pointerEvents="none" style={styles.fade}>
          {FADE_STEPS.map((a) => (
            <View key={a} style={{ flex: 1, backgroundColor: alpha(fadeColor ?? colors.bg, a) }} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  fade: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 40, flexDirection: 'row' },
  row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
});
