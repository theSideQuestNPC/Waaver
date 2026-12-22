import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../motion';
import { ensureContrast } from '../../utils/color';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TWO_PI = Math.PI * 2;
/** One full tour of the shapes, in ms. */
const TOUR_MS = 3000; // design-exception: half a second a shape
const POINTS = 56; // design-exception: points on the morphing outline
/** [lobes, base radius, lobe depth, turn] in a 100-unit box: the same formula as SoftShape and the refresh loader. */
const SHAPES = [
  [1, 38, 0, 0], // circle
  [8, 37, 5, 0], // soft burst
  [4, 39.4, 3.4, Math.PI], // squircle: 36 at the sides, 42.8 at the corners
  [5, 34, 8, Math.PI / 2], // five-petal flower, kept inside the box so it never clips
  [2, 36, 6, 0], // oval
  [5, 37, 5, 0], // cookie
] as const; // design-exception: button shape set

function radiusAt(pos: number, th: number): number {
  'worklet';
  const n = SHAPES.length;
  const i = Math.floor(pos) % n;
  const t0 = pos - Math.floor(pos);
  const t = t0 * t0 * (3 - 2 * t0);
  const a = SHAPES[i];
  const b = SHAPES[(i + 1) % n];
  const ra = a[1] + a[2] * Math.cos(a[0] * th + a[3]);
  const rb = b[1] + b[2] * Math.cos(b[0] * th + b[3]);
  return ra + (rb - ra) * t;
}

/**
 * A filled shape that keeps morphing from one shape to the next (circle, burst, squircle, flower, oval, cookie), for a
 * button's face. It turns steadily while it morphs, with no swing, swell or overshoot. It stands still when reduce
 * motion is on. The children sit centred on it and stay still.
 */
export function MorphShape({
  size,
  fill,
  ink,
  children,
}: {
  size: number;
  fill: string;
  /** The colour the content should use on this shape. If it would be hard to see on `fill`, a readable one is used instead. */
  ink: string;
  /** Drawn on top of the shape, in the colour it is handed. */
  children?: (ink: string) => React.ReactNode;
}) {
  const readable = ensureContrast(ink, fill, 4.5);
  const reduce = useReduceMotion();
  const phase = useSharedValue(0);
  useEffect(() => {
    if (reduce) {
      cancelAnimation(phase);
      phase.value = 0;
      return;
    }
    phase.value = 0;
    phase.value = withRepeat(withTiming(SHAPES.length, { duration: TOUR_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [reduce, phase]);
  const shape = useAnimatedProps(() => {
    let d = '';
    for (let i = 0; i < POINTS; i++) {
      const th = (i * TWO_PI) / POINTS;
      const rad = radiusAt(phase.value, th);
      d += `${i === 0 ? 'M' : 'L'}${(50 + rad * Math.cos(th)).toFixed(1)} ${(50 + rad * Math.sin(th)).toFixed(1)} `;
    }
    return { d: d + 'Z' };
  });
  // Two steady turns through the whole tour (one every 1.5 s); the shape never swings back.
  const morph = useAnimatedStyle(() => ({ transform: [{ rotate: `${(phase.value / SHAPES.length) * 720}deg` }] }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[StyleSheet.absoluteFill, morph]}>
        <Svg width={size} height={size} viewBox="5 5 90 90" style={StyleSheet.absoluteFill}>
          <AnimatedPath animatedProps={shape} fill={fill} stroke={fill} strokeWidth={3} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      <View style={styles.content} pointerEvents="none">{children?.(readable)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Above the drawn shape on every platform.
  content: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
});
