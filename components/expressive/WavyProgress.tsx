import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '../motion/useReduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface WavyProgressProps {
  /** 0..1. */
  progress: number;
  color: string;
  /** A travelling wave only while the transfer is really running; paused, queued and done settle to a flat line. */
  active?: boolean;
  amplitude?: number;
  wavelength?: number;
  stroke?: number;
  /** 0..1: how fast the transfer really runs. A faster one gets a taller, quicker wave; left out, the wave keeps its default. */
  energy?: number;
}

const STEP = 3; // design-exception: px between points on the line; small enough to read as a smooth curve
const RAMP = 14; // design-exception: the wave grows from nothing over its first 14 px, so the left end stays calm
const TWO_PI = Math.PI * 2;

/**
 * A wave, a vertical-bar thumb, then a quiet track: the progress bar of the component sheet.
 * The line is redrawn every frame on the UI thread from a phase that turns smoothly, so it flows instead of stepping.
 * The filled length and the wave height ease to their new values; a pause flattens the wave instead of freezing it mid-curve.
 */
export function WavyProgress({ progress, color, active = false, amplitude = 4, wavelength = 24, stroke = 3, energy }: WavyProgressProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const height = 2 * amplitude + stroke + 2;
  const base = amplitude + stroke / 2 + 1;
  const amount = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  // Full: the wave runs to the very end, with no stop mark and no track after it.
  const full = amount >= 1;
  const filled = Math.round(Math.max(0, width - (full ? 0 : 12)) * amount);
  const moving = active && !reduce && filled > 0;

  const phase = useSharedValue(0);
  const lift = useSharedValue(active && filled > 0 ? 1 : 0);
  const length = useSharedValue(filled);
  const placed = useRef(false);
  // Four steps, not a live value: the wave changes pace a few times, it does not restart on every speed reading.
  const level = energy === undefined ? undefined : Math.round(Math.max(0, Math.min(1, energy)) * 3) / 3;
  const periodMs = level === undefined ? 1500 : Math.round(2300 - 1400 * level); // design-exception: one wavelength every 0.9 to 2.3 s, by speed
  const ampScale = useSharedValue(level === undefined ? 1 : 0.7 + 0.6 * level);
  useEffect(() => {
    ampScale.value = withTiming(level === undefined ? 1 : 0.7 + 0.6 * level, { duration: 500 }); // design-exception: the wave height eases to its new size
  }, [level, ampScale]);

  // The filled length eases to each new reading. The first reading just sits there: a recycled row doesn't grow in from nothing.
  useEffect(() => {
    if (!placed.current || reduce || width === 0) length.value = filled;
    else length.value = withTiming(filled, { duration: 700, easing: Easing.out(Easing.cubic) }); // design-exception: smooths each progress reading
    if (width > 0) placed.current = true;
  }, [filled, reduce, width, length]);

  useEffect(() => {
    const target = active && filled > 0 ? 1 : 0;
    lift.value = reduce ? target : withTiming(target, { duration: 450, easing: Easing.out(Easing.cubic) }); // design-exception: wave settles to flat on pause
  }, [active, filled, reduce, lift]);

  useEffect(() => {
    if (!moving) {
      cancelAnimation(phase);
      return undefined;
    }
    phase.value = withRepeat(withTiming(phase.value + TWO_PI, { duration: periodMs, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [moving, phase, periodMs]);

  const lineProps = useAnimatedProps(() => {
    const w = length.value;
    if (w <= 0) return { d: `M0 ${base} L0 ${base}` };
    const k = TWO_PI / wavelength;
    const a = amplitude * ampScale.value * lift.value;
    let d = `M0 ${base}`;
    let x = STEP;
    for (; x < w; x += STEP) {
      const grow = x >= RAMP ? 1 : x / RAMP;
      d += ` L${x} ${(base - a * grow * Math.sin(k * x - phase.value)).toFixed(2)}`;
    }
    d += ` L${w} ${(base - a * Math.sin(k * w - phase.value)).toFixed(2)}`;
    return { d };
  });
  const thumbStyle = useAnimatedStyle(() => ({ left: length.value + 4 }));
  const trackStyle = useAnimatedStyle(() => ({ left: length.value + 16 }));

  return (
    <View
      style={[styles.row, { height }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {width > 0 ? (
        <Svg width={width} height={height} style={styles.svg}>
          <AnimatedPath animatedProps={lineProps} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      ) : null}
      {full ? null : (
        <>
          <Animated.View style={[styles.thumb, { top: -2, height: height + 4, backgroundColor: color }, thumbStyle]} />
          <Animated.View style={[styles.track, { top: (height - stroke) / 2, height: stroke, backgroundColor: color }, trackStyle]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%' },
  svg: { position: 'absolute', left: 0, top: 0 },
  thumb: { position: 'absolute', width: 4, borderRadius: 2 },
  track: { position: 'absolute', right: 0, borderRadius: 99, opacity: 0.25 },
});
