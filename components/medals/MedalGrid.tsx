/** Every medal as a medal, filtered by rarity. */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { spacing } from '../../constants/theme';
import { medalCopy as C } from '../../constants/copy';
import { Chip } from '../ui';
import { MedalCell } from './MedalBadge';
import { RARITIES, type MedalState, type Rarity } from '../../utils/stats/medals';

export function MedalGrid({ states, onPick }: { states: readonly MedalState[]; onPick: (m: MedalState) => void }) {
  const [only, setOnly] = useState<Rarity | null>(null);
  const [width, setWidth] = useState(0);
  // Three to a phone row; a wider screen fits more, and bigger ones.
  const columns = Math.max(3, Math.floor(width / 150)); // design-exception: narrowest medal cell on a wide screen
  const size = width / columns >= 140 ? 96 : 76; // design-exception: medal size, larger where there is room
  // Earned first, then the closest to being earned.
  const list = states.filter((s) => !only || s.rarity === only).sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress);
  return (
    <View style={styles.root}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.filters}>
        <Chip label={C.all} compact selected={only === null} onPress={() => setOnly(null)} role="radio" />
        {RARITIES.map((r) => (
          <Chip key={r} label={C.rarity[r]} compact selected={only === r} onPress={() => setOnly(r)} role="radio" />
        ))}
      </ScrollView>
      <View style={styles.grid} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        {list.map((m) => (
          <View key={m.id} style={[styles.cell, { width: `${100 / columns}%` }]}>
            <MedalCell medal={m} onPress={() => onPick(m)} size={size} fill />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  bleed: { marginHorizontal: -spacing.lg },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  cell: { paddingHorizontal: spacing.xs, alignItems: 'center' }, // no gap, so the widths add up
});
