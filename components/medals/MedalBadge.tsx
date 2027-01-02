/** A medal as an expressive shape: the rarity picks the shape (more points for rarer), its metal colour and whether it turns. Locked ones are steel grey and still. */
import React, { memo, useEffect, useRef } from 'react';
import { useLoop, wave } from '../motion/useLoop';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { alpha, medalColors, spacing, type } from '../../constants/theme';
import { medalCopy as C } from '../../constants/copy';
import { SeaIcon, type SeaIconName } from '../WaaverIcon';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { PressableScale } from '../ui/PressableScale';
import type { MedalState, Metric, Rarity } from '../../utils/stats/medals';
import { useReduceMotion } from '../motion/useReduceMotion';

export const METRIC_ICON: Record<Metric, SeaIconName> = {
  hauled: 'anchor',
  finished: 'ship-wheel',
  day: 'sail-boat',
  batch: 'fish',
  speed: 'dolphin',
  streak: 'compass',
  clean: 'lifebuoy',
  biggest: 'shark-fin',
  shared: 'lighthouse',
};

/** The shape of each rarity, soft at the bottom and sharper as it goes up. */
const SHAPE: Record<Rarity, SoftShapeKind> = {
  common: 'p6',
  uncommon: 'p8',
  rare: 'puffy',
  epic: 'p12',
  legendary: 'c7',
  mythic: 'sunny',
};

/** How far an earned medal swells and how long one breath takes. Common ones keep still. */
const BREATHE: Record<Rarity, { amp: number; ms: number }> = {
  common: { amp: 0, ms: 0 },
  uncommon: { amp: 0.02, ms: 3200 },
  rare: { amp: 0.03, ms: 2800 },
  epic: { amp: 0.04, ms: 2400 },
  legendary: { amp: 0.05, ms: 2000 },
  mythic: { amp: 0.06, ms: 1800 },
};

/** Legendary and mythic also catch a sheen that slides in and out. */
const SHEEN: Partial<Record<Rarity, number>> = { legendary: 2600, mythic: 2000 };

/** Rare and above turn slowly; the common ones sit still. */
const TURNS: Record<Rarity, boolean> = { common: false, uncommon: false, rare: true, epic: true, legendary: true, mythic: true };

export const MedalBadge = memo(function MedalBadge({ medal, size = 72 }: { medal: MedalState; size?: number }) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const metal = medalColors[medal.earned ? medal.rarity : 'common'];
  const icon = Math.round(size * 0.36);
  const breath = BREATHE[medal.rarity];
  const breathing = medal.earned && breath.amp > 0 && !reduce;
  const sheenMs = medal.earned && !reduce ? SHEEN[medal.rarity] : undefined;
  // One breath in and out, and the sheen sliding across, only while the medal is earned and motion is on.
  const pulse = useLoop(breath.ms * 2, breathing);
  const sheen = useLoop(sheenMs ?? 1, !!sheenMs);
  const scale = wave(pulse, 1, 1 + breath.amp);
  return (
    <View style={[styles.box, { width: size, height: size, opacity: medal.earned ? 1 : 0.5 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.fillAll, { transform: [{ scale }] }]}>
        <SoftShape kind={SHAPE[medal.rarity]} size={size} fill={metal.mid} spin={medal.earned && TURNS[medal.rarity] && !reduce}>
          <SeaIcon name={METRIC_ICON[medal.metric]} size={icon} color={medal.earned ? metal.ink : colors.textMuted} />
        </SoftShape>
        {sheenMs ? <Animated.View pointerEvents="none" style={[styles.fillAll, { opacity: wave(sheen, 0, 0.3) }]}>
          <SoftShape kind={SHAPE[medal.rarity]} size={size} fill={metal.hi} /></Animated.View> : null}
      </Animated.View>
    </View>
  );
});

/** One medal in a grid: the shape, its name and its rarity. Tap for the sheet with its progress and rewards. */
export const MedalCell = memo(function MedalCell({ medal, onPress, size = 76, fill = false }: { medal: MedalState; onPress: () => void; size?: number; fill?: boolean }) {
  const { colors } = useTheme();
  return (
    <PressableScale haptic="select" scaleTo={0.95} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${medal.name}, ${C.rarity[medal.rarity]}, ${medal.earned ? C.maxed : C.locked}`} style={fill ? styles.fill : styles.cell}>
      <MedalBadge medal={medal} size={size} />
      <Text style={[type.bodyStrong, styles.name, { color: medal.earned ? colors.text : colors.textMuted }]} numberOfLines={2}>{medal.name}</Text>
      <Text style={[type.body, styles.rarity, { color: colors.textMuted }]} numberOfLines={1}>{C.rarity[medal.rarity]}</Text>
      <View style={[styles.track, { backgroundColor: alpha(colors.text, 0.12) }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[styles.bar, { width: `${Math.round((medal.earned ? 1 : medal.progress) * 100)}%`, backgroundColor: medal.earned ? medalColors[medal.rarity].mid : colors.accent }]} />
      </View>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  box: { alignSelf: 'center' },
  fillAll: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  cell: { alignItems: 'center', gap: spacing.xs, alignSelf: 'stretch' },
  fill: { alignItems: 'center', gap: spacing.xs, flexGrow: 1 },
  name: { textAlign: 'center', fontSize: 13, lineHeight: 17 }, // design-exception: medal name
  rarity: { textAlign: 'center', fontSize: 12, lineHeight: 16 }, // design-exception: medal rarity
  track: { alignSelf: 'stretch', height: 4, borderRadius: 2, overflow: 'hidden', marginTop: spacing.xs }, // design-exception: thin progress line
  bar: { height: '100%', borderRadius: 2 }, // design-exception: thin progress line
});
