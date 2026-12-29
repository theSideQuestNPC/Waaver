import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View, type AccessibilityActionEvent } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { haptic } from '../../constants/haptics';
import { alpha, touch, type, type ThemeColors } from '../../constants/theme';
import { useMotion } from './useMotion';
import { composeAvailable, composeSlider } from './ComposeButton';

export interface StepSliderProps {
  /** How many stops the track has (at least 2). */
  steps: number;
  /** Stop index of the thumb. A fraction rests the thumb between two stops, for a saved value that is not a stop. */
  index: number;
  /** The stop named as current (lit label, screen reader value) when `index` is a fraction. Defaults to the rounded index. */
  nearestIndex?: number;
  onChange: (index: number) => void;
  /** Screen reader name and spoken value. */
  label: string;
  valueText: (index: number) => string;
  /**
   * Short words printed under each stop ("Off", "5 min"). Give one per stop when there are few stops; leave it out for
   * a long track, which then has no labels.
   */
  stopLabels?: readonly string[];
}

const TRACK_H = 4;
const THUMB = 20;
/** Expressive: Material 3's thick track, bar handle, the gap around the handle and a dot at every stop. */
const X_TRACK_H = 14; // design-exception: M3 slider track
const BAR_W = 5; // design-exception: M3 slider bar handle
const BAR_H = 24; // design-exception: M3 slider bar handle
const BAR_GAP = 6; // design-exception: space between handle and track
const DOT = 4; // design-exception: stop indicator

/**
 * One thumb on one track, snapping firmly to evenly spaced stops, drawn like RangeSlider: the part of the track up to
 * the thumb is lime. A light tick buzzes on every stop change (it follows the Vibration setting) and the thumb glides
 * between stops and grows a little while a finger is down. With `stopLabels` each stop is
 * named under the track. The whole 44 dp strip is the grab area, not just the thumb; stop labels sit inside it. Meant to sit under a label.
 */
export function StepSlider({ steps, index, nearestIndex, onChange, label, valueText, stopLabels }: StepSliderProps) {
  const { colors, expressive, dark } = useTheme();
  const motion = useMotion();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [width, setWidth] = useState(0);
  const last = Math.max(steps - 1, 1);
  // The track starts half a thumb in, so a thumb at either end sits flush with the page edge, level with the first and last label.
  const inset = THUMB / 2;
  const trackW = Math.max(width - inset * 2, 0);
  const labelled = !!stopLabels && stopLabels.length === steps;
  // The track sits high enough in the 44 dp strip that the stop labels fit under it inside the same strip, so
  // naming the stops adds no height.
  const trackCy = labelled ? 16 : touch.min / 2;
  const height = touch.min;

  // Gesture callbacks run on the JS thread and read the latest values through a ref.
  const live = useRef({ index, nearest: Math.round(index), last, trackW, inset, onChange });
  live.current.last = last;
  live.current.trackW = trackW;
  live.current.onChange = onChange;
  live.current.index = index;
  const nearest = nearestIndex ?? Math.round(index);
  live.current.nearest = nearest;

  // The thumb's centre in dp, and how pressed the slider is (0 to 1). Both drive animated styles only.
  const pos = useSharedValue(inset + (index / last) * trackW);
  const active = useSharedValue(0);
  useEffect(() => {
    const target = inset + (index / last) * trackW;
    pos.value = motion.disabled || trackW === 0 ? target : withTiming(target, { duration: motion.fast, easing: motion.easing });
  }, [index, last, trackW, inset, motion, pos]);

  const setActive = useCallback(
    (on: boolean) => {
      active.value = motion.disabled ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: on ? motion.press : motion.fast, easing: motion.easing });
    },
    [active, motion],
  );

  // `stepping` is a screen reader increment or decrement: it always lands on the next stop, even from a value resting
  // between two stops, so the guard below (meant for a touch on the thumb) must not swallow it.
  const move = useCallback((idx: number, stepping = false) => {
    const l = live.current;
    const next = Math.max(0, Math.min(idx, l.last));
    if (next === l.index) return;
    // A thumb resting between two stops stands for a saved value that is not a stop. Touching the thumb (or a drag that
    // has not left its nearest stop) must not snap that value onto the stop.
    if (!stepping && !Number.isInteger(l.index) && next === l.nearest) return;
    haptic('select');
    l.index = next;
    l.onChange(next);
  }, []);

  const indexAt = (x: number) => {
    const l = live.current;
    if (l.trackW <= 0) return 0;
    return Math.round(Math.min(Math.max((x - l.inset) / l.trackW, 0), 1) * l.last);
  };

  // A horizontal drag from the first 8 dp moves the thumb; a vertical move of 12 dp fails it so the page scrolls.
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onBegin: () => setActive(true),
    onActivate: (e) => move(indexAt(e.x)),
    onUpdate: (e) => move(indexAt(e.x)),
    onFinalize: () => setActive(false),
  });
  // No begin/finalize here: when the pan takes over a touch, the tap fails and its finalize would release the thumb
  // while the finger is still down. The pan's own begin and finalize cover both a tap and a drag.
  const tap = useTapGesture({ runOnJS: true, onActivate: (e) => move(indexAt(e.x)) });
  const gesture = useExclusiveGestures(pan, tap);

  const onAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'increment') move(Math.floor(live.current.index) + 1, true);
    if (e.nativeEvent.actionName === 'decrement') move(Math.ceil(live.current.index) - 1, true);
  };

  const fillStyle = useAnimatedStyle(() => ({ width: Math.max(pos.value - inset, 0) }));
  // Expressive: two pieces of track with a gap for the handle. The end stops sit inside the track's rounded ends.
  const leftStyle = useAnimatedStyle(() => ({ width: Math.max(pos.value - BAR_W / 2 - BAR_GAP, 0) }));
  const rightStyle = useAnimatedStyle(() => ({ left: Math.min(pos.value + BAR_W / 2 + BAR_GAP, width) }));
  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - 0.4 * active.value }] }));
  const hitStyle = useAnimatedStyle(() => ({ left: pos.value - touch.min / 2 }));
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.2 * active.value }] }));

  const x = (i: number) => inset + (i / last) * trackW;
  const trackTop = trackCy - TRACK_H / 2;
  const spacingPx = trackW / last;
  const labelW = Math.max(Math.min(spacingPx, 72), touch.min);
  // Expressive on Android: the real Material 3 slider from Jetpack Compose. The stops and their words stay ours.
  const native = expressive && composeAvailable ? composeSlider({ index, last, colors, dark, onChange: (stop) => move(stop) }) : null;
  if (native) {
    return (
      <View style={[styles.root, { height: labelled ? height + 18 : height }]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} accessibilityLabel={label} accessibilityValue={{ min: 0, max: last, now: nearest, text: valueText(nearest) }}>
        {native}
        {labelled
          ? stopLabels!.map((text, i) => (
              <Text
                key={i}
                importantForAccessibility="no"
                numberOfLines={1}
                style={[
                  styles.stopLabel,
                  { top: height + 2, width: labelW },
                  i === 0 ? { left: 0, textAlign: 'left' } : i === last ? { right: 0, textAlign: 'right' } : { left: x(i) - labelW / 2 },
                  i === nearest && styles.stopLabelOn,
                ]}
              >
                {text}
              </Text>
            ))
          : null}
      </View>
    );
  }
  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.root, { height }]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {expressive && width > 0 ? (
          <>
            <Animated.View style={[styles.xSelected, { top: trackCy - X_TRACK_H / 2 }, leftStyle]} />
            <Animated.View style={[styles.xTrack, { top: trackCy - X_TRACK_H / 2 }, rightStyle]} />
            {steps <= 24
              ? Array.from({ length: steps }, (_, i) =>
                  Math.abs(i - index) < 0.5 ? null : <View key={i} style={[styles.dot, i < index && styles.dotOn, { left: x(i) - DOT / 2, top: trackCy - DOT / 2 }]} />,
                )
              : null}
          </>
        ) : (
          <>
            <View style={[styles.track, { top: trackTop, left: inset, width: trackW }]} />
            <Animated.View style={[styles.selected, { top: trackTop, left: inset }, fillStyle]} />
          </>
        )}
        <Animated.View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min: 0, max: last, now: nearest, text: valueText(nearest) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onAction}
          style={[styles.hit, { top: trackCy - touch.min / 2 }, hitStyle]}
        >
          <Animated.View style={expressive ? [styles.bar, barStyle] : [styles.thumb, thumbStyle]} />
        </Animated.View>
        {labelled
          ? stopLabels!.map((text, i) => (
              <Text
                key={i}
                importantForAccessibility="no"
                numberOfLines={1}
                style={[
                  styles.stopLabel,
                  { top: trackCy + THUMB / 2 + 2, width: labelW },
                  // The first label starts where the track's end cap does and the last ends there; the others centre under their stop.
                  i === 0 ? { left: 0, textAlign: 'left' } : i === last ? { right: 0, textAlign: 'right' } : { left: x(i) - labelW / 2 },
                  i === nearest && styles.stopLabelOn,
                ]}
              >
                {text}
              </Text>
            ))
          : null}
      </View>
    </GestureDetector>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { justifyContent: 'flex-start', overflow: 'visible' },
    track: { position: 'absolute', height: TRACK_H, borderRadius: TRACK_H / 2, backgroundColor: c.border === 'transparent' ? alpha(c.textMuted, 0.28) : c.border },
    selected: { position: 'absolute', height: TRACK_H, borderRadius: TRACK_H / 2, backgroundColor: c.accent },
    hit: { position: 'absolute', width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
    thumb: { width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: c.accent, borderWidth: 2, borderColor: c.bg },
    xSelected: { position: 'absolute', left: 0, height: X_TRACK_H, borderTopLeftRadius: X_TRACK_H / 2, borderBottomLeftRadius: X_TRACK_H / 2, borderTopRightRadius: 2, borderBottomRightRadius: 2, backgroundColor: c.accent },
    xTrack: { position: 'absolute', right: 0, height: X_TRACK_H, borderTopRightRadius: X_TRACK_H / 2, borderBottomRightRadius: X_TRACK_H / 2, borderTopLeftRadius: 2, borderBottomLeftRadius: 2, backgroundColor: alpha(c.accent, 0.22) },
    dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: c.accent },
    dotOn: { backgroundColor: c.onAccent },
    bar: { width: BAR_W, height: BAR_H, borderRadius: BAR_W / 2, backgroundColor: c.accent },
    stopLabel: { position: 'absolute', textAlign: 'center', ...type.mono, fontSize: type.size.xs, color: c.textMuted },
    stopLabelOn: { color: c.text },
  });
