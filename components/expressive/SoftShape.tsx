import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { useReduceMotion } from '../motion/useReduceMotion';
import { useMotionPrefs } from '../../utils/prefs/motionPrefs';

/** [lobes, base radius, lobe depth] in a 100-unit box: the SoftBurst and Cookie badges of the component sheet. */
const SHAPES = {
  // Few, wide lobes: a simple flower, not a many-pointed star.
  burst: [8, 40, 8],
  c9: [6, 42, 6],
  c8: [7, 42, 5],
  c7: [5, 42, 6],
  // More of the Material shape family: a twelve-lobed sunny, a four-leaf clover, a fat five-petal flower, a puffy nine-lobed cookie and a rounded triangle.
  sunny: [12, 41, 4],
  clover: [4, 36, 12],
  flower: [5, 33, 14],
  puffy: [9, 39, 5],
  tri: [3, 36, 13],
  // Resting: a plain circle, for something that is waiting.
  circle: [1, 46, 0],
} as const;

export type SoftShapeKind = keyof typeof SHAPES;

const cache = new Map<SoftShapeKind, string>();

function pointsFor(kind: SoftShapeKind): string {
  const hit = cache.get(kind);
  if (hit) return hit;
  const [lobes, base, depth] = SHAPES[kind];
  const out: string[] = [];
  for (let i = 0; i < 144; i++) {
    const a = (i * Math.PI * 2) / 144;
    const r = base + depth * Math.cos(lobes * a);
    out.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  const joined = out.join(' ');
  cache.set(kind, joined);
  return joined;
}

export interface SoftShapeProps {
  kind?: SoftShapeKind;
  size: number;
  fill: string;
  /** Turn slowly. Off by default; the person can switch every turning shape off in Appearance. */
  spin?: boolean;
  /** Centered content, usually an icon at half the badge size. */
  children?: React.ReactNode;
}

/** A soft, many-lobed badge with no sharp points. Decorative: the content carries the meaning. */
export function SoftShape({ kind = 'burst', size, fill, spin = false, children }: SoftShapeProps) {
  const points = useMemo(() => pointsFor(kind), [kind]);
  const reduce = useReduceMotion();
  const prefs = useMotionPrefs();
  const turn = useRef(new Animated.Value(0)).current;
  const turning = spin && prefs.spin && !reduce;
  useEffect(() => {
    if (!turning) {
      turn.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: true })); // design-exception: a slow constant turn
    loop.start();
    return () => loop.stop();
  }, [turning, turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Polygon points={points} fill={fill} stroke={fill} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      {children ? <View style={styles.center}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
