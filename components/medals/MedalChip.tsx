/** One earned medal as a chip. Each rarity has its own fill and corners; the two top tiers glow and catch the light. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { alpha, medalColors, spacing, type } from '../../constants/theme';
import { medalCopy as C } from '../../constants/copy';
import { PressableScale } from '../ui/PressableScale';
import { useReduceMotion } from '../motion/useReduceMotion';
import { MedalArt } from './MedalArt';
import type { MedalState, Rarity } from '../../utils/stats/medals';

const LOOK: Record<Rarity, { stops: (m: (typeof medalColors)[Rarity]) => string[]; dark?: boolean; corners: object }> = {
  common: { stops: (m) => [m.face, m.face], corners: { borderRadius: 12 } },
  uncommon: { stops: (m) => [m.face, m.face], corners: { borderRadius: 999 } },
  rare: { stops: (m) => [m.lo, m.face], corners: { borderRadius: 22, borderTopLeftRadius: 6 } }, // design-exception: rarity corners
  epic: { stops: (m) => [m.lo, m.face], corners: { borderRadius: 24, borderTopLeftRadius: 6, borderBottomRightRadius: 6 } }, // design-exception: rarity corners
  legendary: { stops: (m) => [m.hi, m.mid], dark: true, corners: { borderRadius: 999 } },
  mythic: { stops: (m) => [m.mid, m.lo, m.face], corners: { borderRadius: 26, borderBottomLeftRadius: 6 } }, // design-exception: rarity corners
};

function Shimmer({ width, color }: { width: number; color: string }) {
  const at = useSharedValue(0);
  useEffect(() => {
    at.value = withRepeat(withSequence(withDelay(1600, withTiming(1, { duration: 900 })), withTiming(0, { duration: 0 })), -1); // design-exception: sheen sweep
  }, [at]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: -40 + at.value * (width + 80) }, { rotate: '18deg' }] }));
  return <Animated.View style={[styles.sheen, { backgroundColor: color }, sweep]} />;
}

export function MedalChip({ medal, onPress }: { medal: MedalState; onPress: () => void }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const metal = medalColors[medal.rarity];
  const look = LOOK[medal.rarity];
  const stops = look.stops(metal);
  const ink = look.dark ? metal.face : metal.ink;
  const top = medal.rarity === 'legendary' || medal.rarity === 'mythic';
  return (
    <PressableScale scaleTo={0.92} haptic="select" onPress={onPress} accessibilityRole="button" accessibilityLabel={`${medal.name}, ${C.rarity[medal.rarity]}, ${medal.earned ? C.maxed : C.locked}`}>
      <View style={[look.corners, top && medal.earned && { boxShadow: `0px 0px 12px ${alpha(metal.mid, 0.75)}` }, !medal.earned && styles.locked]}>
        <View style={[styles.chip, look.corners]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={`chip-fill-${medal.id}`} x1="0" y1="0" x2="1" y2="1">
                {stops.map((c, i) => <Stop key={i} offset={`${i / (stops.length - 1)}`} stopColor={c} />)}
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#chip-fill-${medal.id})`} />
          </Svg>
          <MedalArt id={`chip-${medal.id}`} rarity={medal.rarity} metric={medal.metric} earned size={36} animate={false} />
          <View>
            <Text style={[type.bodyStrong, { color: ink }]}>{medal.name}</Text>
            <Text style={[type.body, styles.tier, { color: ink }]}>{C.rarity[medal.rarity]}</Text>
          </View>
          {top && medal.earned && !reduce && width > 0 ? <Shimmer width={width} color={alpha(metal.ink, 0.35)} /> : null}
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.sm, paddingRight: spacing.lg, minHeight: 52, overflow: 'hidden' }, // design-exception: medal chip height
  tier: { fontSize: 11, lineHeight: 14 }, // design-exception: rarity caption
  sheen: { position: 'absolute', left: 0, top: -12, width: 16, height: 80 }, // design-exception: sheen strip
  locked: { opacity: 0.45 },
});
