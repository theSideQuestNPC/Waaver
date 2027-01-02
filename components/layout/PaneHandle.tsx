import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { haptic } from '../../constants/haptics';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { setPaneWidth } from '../../utils/prefs/paneWidth';

const STEP = 40;

/** The small grip in the middle of the side panel's left edge. Drag left to widen the panel, right to narrow it. */
export function PaneHandle({ live, width, min, max }: { live: SharedValue<number>; width: number; min: number; max: number }) {
  const { colors } = useTheme();
  const from = useSharedValue(width);
  const atLimit = useSharedValue(false);
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .onStart(() => {
          from.value = live.value;
          atLimit.value = false;
          runOnJS(haptic)('select');
        })
        .onUpdate((e) => {
          const wanted = from.value - e.translationX;
          const next = Math.min(max, Math.max(min, wanted));
          live.value = next;
          // One buzz on reaching either end, not one per frame spent there.
          if (next !== wanted && !atLimit.value) runOnJS(haptic)('tap');
          atLimit.value = next !== wanted;
        })
        .onEnd((e) => {
          const next = Math.min(max, Math.max(min, live.value - e.velocityX * 0.04));
          live.value = withSpring(next, { damping: 24, stiffness: 240 });
          runOnJS(setPaneWidth)(next);
        }),
    [live, from, atLimit, min, max],
  );
  const step = (by: number) => setPaneWidth(Math.min(max, Math.max(min, width + by)));
  return (
    <GestureDetector gesture={pan}>
      <View
        style={styles.hit}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Resize side panel"
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? STEP : -STEP)}
      >
        <View style={[styles.grip, { backgroundColor: colors.borderStrong }]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  // A strip to grab, centred in the gap: the panel's page starts `spacing.md` in from the panel's edge.
  hit: { position: 'absolute', left: (spacing.md - spacing.xl) / 2, top: '50%', marginTop: -spacing.huge, width: spacing.xl, height: 2 * spacing.huge, alignItems: 'center', justifyContent: 'center' },
  grip: { width: 5, height: spacing.huge, borderRadius: 3 }, // design-exception: a 5 x 40 grip
});
