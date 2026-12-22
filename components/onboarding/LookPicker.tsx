import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale, SegmentedControl } from '../ui';
import { WaaverIcon } from '../WaaverIcon';
import { useTheme } from '../../context/ThemeContext';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { presetSeeds, type ExpressivePreset } from '../../constants/themeM3';
import { onboarding as copy } from '../../constants/copy';
import { ensureContrast } from '../../utils/color';
import { SETTINGS_WHITE } from '../../constants/settingsAccents';
import { haptic } from '../../constants/haptics';
import { spacing, type } from '../../constants/theme';

const MODES = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
] as const;

const PRESETS: readonly { id: Exclude<ExpressivePreset, 'custom'>; label: string }[] = [
  { id: 'violet', label: 'Violet' },
  { id: 'mono', label: 'Mono' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'lime', label: 'Lime' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'rose', label: 'Rose' },
  { id: 'mint', label: 'Mint' },
  { id: 'amber', label: 'Amber' },
  { id: 'berry', label: 'Berry' },
];

/** The first-start look step: light, dark or system, and one of the ready-made palettes. Everything else stays in Settings. */
export function LookPicker() {
  const { colors } = useTheme();
  const m3 = useThemeM3();
  const styles = useMemo(() => makeStyles(colors.textMuted), [colors.textMuted]);
  return (
    <View style={styles.wrap}>
      <SegmentedControl
        options={MODES}
        value={m3.expressiveTheme.mode as (typeof MODES)[number]['value']}
        onChange={(mode) => m3.setExpressiveTheme({ mode })}
        accessibilityLabel={copy.look.modeLabel}
      />
      <View style={styles.dots} accessibilityRole="radiogroup" accessibilityLabel={copy.look.paletteLabel}>
        {PRESETS.map((p) => {
          const on = m3.expressiveTheme.preset === p.id;
          const seeds = presetSeeds[p.id];
          const fill = seeds.primary;
          return (
            <View key={p.id} style={styles.dotCell}>
              <PressableScale
                onPress={() => {
                  haptic('select');
                  m3.setExpressiveTheme({ preset: p.id, seeds: { ...presetSeeds[p.id] } });
                }}
                accessibilityRole="radio"
                accessibilityLabel={p.label}
                accessibilityState={{ selected: on, checked: on }}
                style={[styles.dot, on && styles.dotOn]}
              >
                {/* All three of the palette's colours: the primary on the left, secondary over tertiary on the right. */}
                <View style={styles.dotFace}>
                  <View style={[styles.dotHalf, { backgroundColor: fill }]} />
                  <View style={styles.dotHalf}>
                    <View style={[styles.dotHalf, { backgroundColor: seeds.secondary }]} />
                    <View style={[styles.dotHalf, { backgroundColor: seeds.tertiary }]} />
                  </View>
                </View>
                {on ? (
                  <View style={styles.dotCheck} pointerEvents="none">
                    <WaaverIcon name="check" size={26} color={ensureContrast(SETTINGS_WHITE, fill, 4.5)} />
                  </View>
                ) : null}
              </PressableScale>
              <Text style={styles.dotLabel}>{p.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (muted: string) =>
  StyleSheet.create({
    wrap: { alignSelf: 'stretch', gap: spacing.xl, paddingTop: spacing.lg },
    dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: spacing.lg, columnGap: spacing.md },
    dotCell: { alignItems: 'center', gap: 6, width: 84 }, // design-exception: three palettes to a row
    dot: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden' }, // design-exception: palette dot is a circle
    dotOn: { width: 64, height: 64, borderRadius: 32 }, // design-exception: the chosen dot grows
    dotFace: { flex: 1, flexDirection: 'row' },
    dotHalf: { flex: 1 },
    dotCheck: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
    dotLabel: { ...type.body, fontSize: type.size.sm, color: muted },
  });
