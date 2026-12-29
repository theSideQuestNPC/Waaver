import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { formatSpeed } from '../../constants/format';
import { type } from '../../constants/theme';
import type { SpeedPoint } from '../../utils/speedBars';
import { graphPaths } from '../../utils/speedGraph';
import { useReduceMotion } from '../motion/useReduceMotion';

const WINDOW_MS = 60_000;

/** The last minute as two smooth lines: download solid with a fill, upload dashed. Press it for the exact speeds. */
export function SpeedGraph({ points, now, height, line, up, tipInk }: { points: readonly SpeedPoint[]; now: number; height: number; line: string; up: string; /** The words on the tooltip, which is painted in `line`. */ tipInk: string }) {
  const [width, setWidth] = useState(0);
  const [held, setHeld] = useState<SpeedPoint | null>(null);
  const reduce = useReduceMotion();
  const slide = useSharedValue(0);
  const last = points[points.length - 1]?.at ?? 0;
  // A new reading arrives a step to the right and glides in.
  useEffect(() => {
    if (!width || reduce) return;
    slide.value = width / 60;
    slide.value = withTiming(0, { duration: 1000, easing: Easing.linear }); // design-exception: one reading a second
  }, [last, width, reduce, slide]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value }] }));
  const g = graphPaths(points, now, WINDOW_MS, width, height);
  const nearest = (x: number) => {
    const at = now - WINDOW_MS + (x / width) * WINDOW_MS;
    return points.reduce<SpeedPoint | null>((best, p) => (!best || Math.abs(p.at - at) < Math.abs(best.at - at) ? p : best), null);
  };
  return (
    <Pressable
      onPressIn={(e) => setHeld(nearest(e.nativeEvent.locationX ?? width))}
      onPressOut={() => setHeld(null)}
      onHoverIn={() => setHeld(points[points.length - 1] ?? null)}
      onHoverOut={() => setHeld(null)}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={[styles.box, { height }]}
    >
      {width > 0 ? (
        <Animated.View style={style} pointerEvents="none">
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={line} stopOpacity={0.3} />
                <Stop offset="1" stopColor={line} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={g.area} fill="url(#speedFill)" />
            <Path d={g.upload} stroke={up} strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
            <Path d={g.download} stroke={line} strokeWidth={2} strokeLinecap="round" fill="none" />
            {g.tip ? <Circle cx={g.tip.x} cy={g.tip.y} r={4} fill={line} /> : null}
          </Svg>
        </Animated.View>
      ) : null}
      {held ? (
        <View style={[styles.tip, { backgroundColor: line }]} pointerEvents="none">
          <Text style={[type.bodyStrong, { fontSize: type.size.sm, color: tipInk }]}>{`↓ ${formatSpeed(held.value)}  ↑ ${formatSpeed(held.up ?? 0)}`}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', justifyContent: 'flex-end' },
  tip: { position: 'absolute', top: 0, alignSelf: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }, // design-exception: tooltip corner
});
