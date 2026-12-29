/**
 * One medal drawn as a sea crest: the outline says the rarity (scallop, octagon, hexagon, shield, sunburst, burst), the
 * emblem says what it is for. Earned Epic medals breathe a glow; Legendary and Mythic ones also bob and catch the light. No four-pointed stars.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Stop } from 'react-native-svg';
import { SeaIcon, type SeaIconName } from '../WaaverIcon';
import { useTheme } from '../../context/ThemeContext';
import { alpha, medalColors } from '../../constants/theme';
import { useReduceMotion } from '../motion/useReduceMotion';
import { pointsFor } from '../expressive/SoftShape';
import type { Metric, Rarity } from '../../utils/stats/medals';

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

const SHIELD = 'M50 3L91 17V47C91 73 73 89 50 97C27 89 9 73 9 47V17Z';
const HEX = '50,2 91.5,26 91.5,74 50,98 8.5,74 8.5,26';

const SHAPE = { common: 'p12', uncommon: 'p8', legendary: 'sunny', mythic: 'burst' } as const;

function Outline({ rarity, fill }: { rarity: Rarity; fill: string }) {
  if (rarity === 'epic') return <Path d={SHIELD} fill={fill} />;
  if (rarity === 'rare') return <Polygon points={HEX} fill={fill} stroke={fill} strokeWidth={4} strokeLinejoin="round" />;
  return <Polygon points={pointsFor(SHAPE[rarity])} fill={fill} stroke={fill} strokeWidth={4} strokeLinejoin="round" />;
}

export function MedalArt({ rarity, metric, earned, size, id, animate = true }: { rarity: Rarity; metric: Metric; earned: boolean; size: number; id: string; animate?: boolean }) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const top = rarity === 'legendary' || rarity === 'mythic';
  const moving = earned && animate && !reduce && (top || rarity === 'epic');
  const beat = useSharedValue(0);
  const sheen = useSharedValue(0);
  useEffect(() => {
    if (!moving) return undefined;
    beat.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true); // design-exception: slow idle motion
    if (top) sheen.value = withRepeat(withSequence(withDelay(1400, withTiming(1, { duration: 900 })), withTiming(0, { duration: 0 })), -1); // design-exception: sheen sweep
    return () => {
      beat.value = 0;
      sheen.value = 0;
    };
  }, [moving, top, beat, sheen]);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: top ? (beat.value - 0.5) * size * 0.06 : 0 }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.25 + beat.value * 0.45, transform: [{ scale: 0.92 + beat.value * 0.16 }] }));
  const light = useAnimatedStyle(() => ({ transform: [{ translateX: -size + sheen.value * size * 2 }, { rotate: '24deg' }] }));
  const metal = medalColors[rarity];
  const off = alpha(colors.text, 0.1);
  const face = size * 0.62;
  const grad = `medal-${id}-${size}`;
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {moving ? <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: alpha(metal.lo, 0.55) }, glow]} /> : null}
      <Animated.View style={[{ width: size, height: size }, bob]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={metal.hi} />
              <Stop offset="0.5" stopColor={metal.mid} />
              <Stop offset="1" stopColor={metal.lo} />
            </LinearGradient>
          </Defs>
          <Outline rarity={rarity} fill={earned ? `url(#${grad})` : off} />
          <Circle cx={50} cy={50} r={31} fill={earned ? metal.face : alpha(colors.text, 0.06)} />
          {/* rope ring and two waves under the emblem */}
          <Circle cx={50} cy={50} r={35.5} fill="none" stroke={earned ? metal.face : alpha(colors.text, 0.18)} strokeWidth={3.4} strokeDasharray="5 3.2" strokeLinecap="round" />
          <G stroke={earned ? alpha(metal.ink, 0.5) : alpha(colors.text, 0.14)} strokeWidth={2.4} fill="none" strokeLinecap="round">
            <Path d="M33 69q4.25-4 8.5 0t8.5 0t8.5 0t8.5 0" />
          </G>
        </Svg>
        <View style={[styles.centre, { paddingBottom: size * 0.07 }]} pointerEvents="none">
          <SeaIcon name={METRIC_ICON[metric]} size={size * 0.32} color={earned ? metal.ink : alpha(colors.text, 0.32)} />
        </View>
        {moving && top ? (
          <View style={[styles.window, { width: face, height: face, borderRadius: face / 2, left: (size - face) / 2, top: (size - face) / 2 }]} pointerEvents="none">
            <Animated.View style={[{ width: size * 0.14, height: size, marginTop: -size * 0.2, backgroundColor: alpha(metal.ink, 0.45) }, light]} />
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  window: { position: 'absolute', overflow: 'hidden', alignItems: 'center' },
});
