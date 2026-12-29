/** A card with a front and a back that turns over on a vertical axis. The front sets the height; the back fills it. */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '../motion/useReduceMotion';

const TURN_MS = 520;

export function FlipCard({ front, back, flipped }: { front: React.ReactNode; back: React.ReactNode; flipped: boolean }) {
  const reduce = useReduceMotion();
  // 0 shows the front, 1 the back. Each face swaps at the halfway point, edge-on, where it cannot be seen.
  const turn = useSharedValue(flipped ? 1 : 0);
  useEffect(() => {
    const target = flipped ? 1 : 0;
    turn.value = reduce ? target : withTiming(target, { duration: TURN_MS, easing: Easing.inOut(Easing.cubic) }); // design-exception: a flip spans the whole card, longer than motion.duration.max
  }, [flipped, reduce, turn]);
  const frontStyle = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${turn.value * 180}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 0 : 1,
    transform: [{ perspective: 1200 }, { rotateY: `${180 + turn.value * 180}deg` }],
  }));
  return (
    <View>
      <Animated.View style={frontStyle} pointerEvents={flipped ? 'none' : 'auto'} accessibilityElementsHidden={flipped} importantForAccessibility={flipped ? 'no-hide-descendants' : 'auto'}>
        {front}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, backStyle]} accessibilityElementsHidden={!flipped} importantForAccessibility={flipped ? 'auto' : 'no-hide-descendants'} pointerEvents={flipped ? 'auto' : 'none'}>
        {back}
      </Animated.View>
    </View>
  );
}
