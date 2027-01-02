import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, TextStyle } from 'react-native';
import { useLoop, wave } from '../motion/useLoop';
import { motion } from '../../constants/theme';
import { useReduceMotion } from '../motion';

export interface ShimmerProps {
  text: string;
  style?: StyleProp<TextStyle>;
  /** Animate only while true. Reduce motion always shows still text. */
  active?: boolean;
}

/** Text that slowly brightens and dims while something is happening. A text effect, not a spinner or a dot. */
export function Shimmer({ text, style, active = true }: ShimmerProps) {
  const reduce = useReduceMotion();
  const on = active && !reduce;
  const clock = useLoop(motion.loop.shimmer * 2, on);
  const v = on ? wave(clock, 1, 0.35) : 1;
  return <Animated.Text style={[style, { opacity: v }]}>{text}</Animated.Text>;
}
