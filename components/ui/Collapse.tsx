import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useReduceMotion } from '../motion/useReduceMotion';

const SPRING = { damping: 20, stiffness: 220 };

/** Folds its children away (height, fade and a small lift) instead of cutting them out. */
export function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const [height, setHeight] = useState(0);
  const p = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    p.value = reduce ? (open ? 1 : 0) : withSpring(open ? 1 : 0, SPRING);
  }, [open, reduce, p]);
  const style = useAnimatedStyle(() => ({
    // Until measured, an open one takes its natural height.
    height: height ? Math.max(0, height * p.value) : p.value ? undefined : 0,
    opacity: Math.max(0, Math.min(1, p.value)),
    transform: [{ translateY: (p.value - 1) * 16 }],
  }));
  return (
    <Animated.View style={[{ overflow: 'hidden' }, style]} pointerEvents={open ? 'auto' : 'none'} aria-hidden={!open} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
      <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  );
}
