import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, motion, radius, spacing } from '../../constants/theme';
import { useReduceMotion } from '../motion/useReduceMotion';

export interface ProgressSquaresProps {
  /** Zero-based index of the current step. */
  index: number;
  total: number;
}

const DOT = 10;
const PILL = 28;

function Dot({ state, style }: { state: 'done' | 'current' | 'todo'; style: object }) {
  const reduce = useReduceMotion();
  const clock = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (state !== 'current' || reduce) {
      clock.setValue(1);
      return;
    }
    clock.setValue(DOT / PILL);
    const anim = Animated.timing(clock, { toValue: 1, duration: motion.duration.release, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [state, reduce, clock]);
  return <Animated.View style={[style, { transform: [{ scaleX: clock }] }]} />;
}

/** Step indicator: one dot per step, the current one stretched to a pill. */
export function ProgressSquares({ index, total }: ProgressSquaresProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${index + 1} of ${total}`}
      accessibilityValue={{ min: 1, max: total, now: index + 1 }}
    >
      {Array.from({ length: total }, (_, i) => {
        const state = i < index ? 'done' : i === index ? 'current' : 'todo';
        return <Dot key={i} state={state} style={[styles.dot, styles[state]]} />;
      })}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
    dot: { width: DOT, height: DOT, borderRadius: radius.pill },
    current: { width: PILL, backgroundColor: c.accent },
    done: { backgroundColor: c.accent, opacity: 0.55 },
    // The muted text colour reads on every background; the border colour used before all but disappeared.
    todo: { backgroundColor: c.textMuted, opacity: 0.45 },
  });
