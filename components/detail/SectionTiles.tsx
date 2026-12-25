import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { spacing, type } from '../../constants/theme';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { PressableScale } from '../ui';

export interface SectionTile<T extends string> {
  value: T;
  label: string;
  icon: WaaverIconName;
  /** The real number this section holds. */
  count: number;
}

/** The detail page's section picker (Expressive): a tile per section with its icon and count; the open one rounds off. */
export function SectionTiles<T extends string>({ options, value, onChange, accessibilityLabel }: {
  options: SectionTile<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}) {
  const { colors, roles } = useTheme();
  const r = roles as ExpressiveRoles;
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {/* High, low, high, low: the row is a wave. */}
      {options.map((o, i) => {
        const on = o.value === value;
        const ink = on ? r.con : colors.text;
        return (
          <View key={o.value} style={[styles.slot, { marginTop: i % 2 ? 0 : CREST, marginBottom: i % 2 ? CREST : 0 }]}>
          <PressableScale
            onPress={() => { if (!on) onChange(o.value); }}
            haptic={on ? false : 'select'}
            accessibilityRole="radio"
            accessibilityLabel={`${o.label}, ${o.count}`}
            accessibilityState={{ selected: on, checked: on }}
            style={[styles.tile, on && styles.tileOn, { backgroundColor: on ? r.c : colors.surfaceRaised }]}
          >
            <WaaverIcon name={o.icon} size={22} color={ink} selected={on} />
            <Text style={[type.heading, styles.count, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>{o.count}</Text>
            <Text style={[type.body, styles.label, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>{o.label}</Text>
          </PressableScale>
          </View>
        );
      })}
    </View>
  );
}

const CREST = 14; // design-exception: how far the low tiles sit under the high ones

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  slot: { flex: 1 },
  tile: { minHeight: 92, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: spacing.xs, borderRadius: 16 }, // design-exception: section tile 92 / 16
  tileOn: { borderRadius: 32 }, // design-exception: the open section rounds off
  count: { fontSize: 22, lineHeight: 28 }, // design-exception: tile numeral
  label: { fontSize: 12 }, // design-exception: tile label 12
});
