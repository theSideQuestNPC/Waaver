import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { alpha, spacing, type } from '../../constants/theme';
import { useReduceMotion } from '../motion/useReduceMotion';

/** A list subheader: the group name and how many waves are in it. It pops in with a quick, swingy spring. */
export function WaveSectionHeader({ title, count, color, animate }: { title: string; count: number; color: string; animate: boolean }) {
  const reduce = useReduceMotion();
  const { roles } = useTheme();
  const s = useMemo(() => makeStyles(), []);
  return (
    <Animated.View
      accessibilityRole="header"
      style={s.row}
      entering={animate && !reduce ? ZoomIn.springify().damping(8).stiffness(420).mass(0.6) : undefined}
    >
      <Text style={[s.title, { color }]} numberOfLines={1}>{title}</Text>
      <View style={[s.badge, { backgroundColor: roles?.c ?? alpha(color, 0.18) }]}>
        <Text style={[s.count, { color: roles?.con ?? color }]}>{count}</Text>
      </View>
    </Animated.View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl, paddingTop: spacing.xs, paddingBottom: spacing.xs },
    title: { ...type.bodyStrong, fontSize: 19, letterSpacing: 0.2 }, // design-exception: subheader 19
    badge: { minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center' }, // design-exception: count badge, fully round
    count: { ...type.mono, fontSize: 13 }, // design-exception: count 13
  });
