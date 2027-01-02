import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useReduceMotion } from './useReduceMotion';

/**
 * A 0 to 1 clock on one native linear loop. A looped sequence or a delay goes back to the JS thread between legs and
 * stalls while it is busy; a single timing does not, so anything read off this clock never pauses.
 */
export function useLoop(ms: number, on: boolean): Animated.Value {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();
  useEffect(() => {
    if (!on || reduce) {
      v.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [ms, on, reduce, v]);
  return v;
}

const STEPS = Array.from({ length: 25 }, (_, i) => i / 24);

/** `from` to `to` and back over one turn of the clock, eased at both ends. `shift` (0..1) offsets one from another. */
export const wave = (v: Animated.Value, from: number, to: number, shift = 0) =>
  v.interpolate({ inputRange: STEPS, outputRange: STEPS.map((s) => from + (to - from) * (0.5 - 0.5 * Math.cos(2 * Math.PI * (s + shift)))) });
