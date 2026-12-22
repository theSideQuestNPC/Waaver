import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { SoftShape } from '../expressive/SoftShape';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { useReduceMotion } from '../motion/useReduceMotion';
import { useTheme } from '../../context/ThemeContext';
import { MARK_ARROW, MARK_RIPPLE, MARK_WAVE, useMarkColors } from './WaaverMark';

const WAVE = MARK_WAVE;
const RIPPLE = MARK_RIPPLE;
/** The native splash screen's background (Void), so the hand-over from it is seamless. */
const VOID = '#05070A';
const SIZE = 160; // design-exception: same width the native splash draws the mark at (app.json imageWidth)
const BOX = 512;
let played = false;

/**
 * The Waaver splash (waaver-splash.svg): the arrow drops onto the wave, the wave squashes and ripples spread below it,
 * then the splash fades out. It plays once per launch, over the app, and is skipped (a short still hold) with reduce motion.
 */
function ClassicSplash({ onDone }: { onDone: () => void }) {
  const reduce = useReduceMotion();
  const { expressive, colors } = useTheme();
  const mark = useMarkColors();
  const bg = expressive ? colors.bg : VOID;
  const drop = useRef(new Animated.Value(0)).current;
  const squash = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (played) {
      onDone();
      return undefined;
    }
    played = true;
    const scale = SIZE / BOX;
    void scale;
    const sequence = reduce
      ? Animated.sequence([Animated.delay(500), Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true })]) // design-exception: splash choreography timing
      : Animated.sequence([
          Animated.spring(drop, { toValue: 1, damping: 11, stiffness: 190, mass: 0.8, useNativeDriver: true }),
          Animated.parallel([
            Animated.sequence([
              Animated.timing(squash, { toValue: 1, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true }), // design-exception: splash choreography timing
              Animated.spring(squash, { toValue: 0, damping: 7, stiffness: 240, mass: 0.7, useNativeDriver: true }),
            ]),
            Animated.timing(ripple, { toValue: 1, duration: 760, easing: Easing.out(Easing.cubic), useNativeDriver: true }), // design-exception: splash choreography timing
          ]),
          Animated.delay(120), // design-exception: splash choreography timing
          Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }), // design-exception: splash choreography timing
        ]);
    sequence.start(({ finished }) => {
      if (finished) onDone();
    });
    // Never let a stalled animation keep the app covered.
    const guard = setTimeout(onDone, 3500); // design-exception: splash safety net
    return () => {
      clearTimeout(guard);
      sequence.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const k = SIZE / BOX;
  const arrowY = drop.interpolate({ inputRange: [0, 1], outputRange: [-230 * k, 0] });
  const arrowOpacity = drop.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] });
  const waveScaleY = squash.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] });
  const ripples = [0, 1, 2].map((i) => ({
    opacity: ripple.interpolate({ inputRange: [0, 0.08, 1], outputRange: [0, 0.8 - i * 0.2, 0] }),
    translateY: ripple.interpolate({ inputRange: [0, 1], outputRange: [0, (110 + i * 40) * k] }),
    scaleX: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35 + i * 0.2] }),
  }));

  const layer = (children: React.ReactNode, style?: object) => (
    <Animated.View style={[styles.layer, style]} pointerEvents="none">
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${BOX} ${BOX}`}>{children}</Svg>
    </Animated.View>
  );

  return (
    <Animated.View style={[styles.root, { backgroundColor: bg, opacity: fade }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.stage}>
        {ripples.map((rp, i) => (
          <Animated.View key={i} style={[styles.layer, { opacity: rp.opacity, transform: [{ translateY: rp.translateY }, { scaleX: rp.scaleX }] }]}>
            <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${BOX} ${BOX}`}>
              <Path d={RIPPLE} stroke={mark.wave} strokeWidth={8 - i * 2} strokeLinecap="round" fill="none" />
            </Svg>
          </Animated.View>
        ))}
        {layer(<Path d={WAVE} stroke={mark.wave} strokeWidth={60} strokeLinecap="round" strokeLinejoin="round" fill="none" />, { transform: [{ scaleY: waveScaleY }] })}
        {layer(<Path d={RIPPLE} stroke={mark.wave} strokeWidth={2.5} strokeLinecap="round" fill="none" />)}
        <Animated.View style={[styles.layer, { opacity: arrowOpacity, transform: [{ translateY: arrowY }] }]}>
          <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${BOX} ${BOX}`}>
            <Path d={MARK_ARROW} transform="rotate(5 256 190)" fill={mark.arrow} stroke={mark.arrow} strokeWidth={36} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** Starts `anim` after `ms`, without blocking the animations beside it. */
const at = (ms: number, anim: Animated.CompositeAnimation) => Animated.sequence([Animated.delay(ms), anim]);

const BURST = 208; // design-exception: splash burst size
const MARK = 112; // design-exception: logo size inside the burst

/**
 * The Expressive splash: a soft burst springs in turning, the Waaver mark drops into it and rings spread out, then the
 * burst swells until its colour fills the screen and the splash fades away over the app. Skipped to a still hold with
 * reduce motion.
 */
function ExpressiveSplash({ onDone, r }: { onDone: () => void; r: ExpressiveRoles }) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(0)).current;
  const turn = useRef(new Animated.Value(0)).current;
  const drop = useRef(new Animated.Value(0)).current;
  const waveIn = useRef(new Animated.Value(0)).current;
  const rings = useRef(new Animated.Value(0)).current;
  const bloom = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (played) {
      onDone();
      return undefined;
    }
    played = true;
    const sequence = reduce
      ? Animated.sequence([Animated.timing(pop, { toValue: 1, duration: 1, useNativeDriver: true }), Animated.timing(drop, { toValue: 1, duration: 1, useNativeDriver: true }), Animated.timing(waveIn, { toValue: 1, duration: 1, useNativeDriver: true }), Animated.delay(500), Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true })]) // design-exception: splash choreography timing
      : // One continuous run: every piece starts on its own offset while the one before it is still moving, so the burst,
        // the wave, the arrow, the rings and the bloom overlap and nothing waits for a gap.
        Animated.parallel([
          Animated.spring(pop, { toValue: 1, damping: 9, stiffness: 190, mass: 0.8, useNativeDriver: true }),
          Animated.timing(turn, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true }), // design-exception: splash choreography timing
          at(110, Animated.timing(waveIn, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true })), // design-exception: splash choreography timing
          at(190, Animated.spring(drop, { toValue: 1, damping: 10, stiffness: 240, mass: 0.7, useNativeDriver: true })), // design-exception: splash choreography timing
          at(330, Animated.timing(rings, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true })), // design-exception: splash choreography timing
          at(500, Animated.timing(bloom, { toValue: 1, duration: 360, easing: Easing.in(Easing.cubic), useNativeDriver: true })), // design-exception: splash choreography timing
          at(850, Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true })), // design-exception: splash choreography timing
        ]);
    sequence.start(({ finished }) => {
      if (finished) onDone();
    });
    const guard = setTimeout(onDone, 2200); // design-exception: splash safety net
    return () => {
      clearTimeout(guard);
      sequence.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const swell = bloom.interpolate({ inputRange: [0, 1], outputRange: [1, 11] });
  const scale = Animated.multiply(pop, swell);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['-120deg', '0deg'] });
  const k = MARK / BOX;
  const arrowY = drop.interpolate({ inputRange: [0, 1], outputRange: [-150 * k, 0] });
  const fadeMark = bloom.interpolate({ inputRange: [0, 0.35], outputRange: [1, 0], extrapolate: 'clamp' });
  const arrowOpacity = Animated.multiply(drop.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }), fadeMark);
  const waveOpacity = Animated.multiply(waveIn, fadeMark);
  const waveY = waveIn.interpolate({ inputRange: [0, 1], outputRange: [10 * k, 0] });
  const ring = (i: number) => ({
    opacity: rings.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.55 - i * 0.18, 0] }),
    transform: [{ scale: rings.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.5 + i * 0.35] }) }],
  });
  return (
    <Animated.View style={[styles.root, { backgroundColor: r.bg, opacity: fade }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1].map((i) => (
        <Animated.View key={i} style={[styles.ringLayer, ring(i)]}>
          <Svg width={BURST} height={BURST} viewBox="0 0 100 100">
            <Circle cx={50} cy={50} r={46} stroke={r.a} strokeWidth={2.5 - i * 0.8} fill="none" />
          </Svg>
        </Animated.View>
      ))}
      <Animated.View style={{ transform: [{ scale }, { rotate }] }}>
        <SoftShape kind="burst" size={BURST} fill={r.a} />
      </Animated.View>
      <View style={styles.markLayer}>
        <Animated.View style={{ opacity: waveOpacity, transform: [{ translateY: waveY }] }}>
          <Svg width={MARK} height={MARK} viewBox={`0 0 ${BOX} ${BOX}`} style={styles.markStack}>
            <Path d={WAVE} stroke={r.aon} strokeWidth={60} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.markStack, { opacity: arrowOpacity, transform: [{ translateY: arrowY }] }]}>
          <Svg width={MARK} height={MARK} viewBox={`0 0 ${BOX} ${BOX}`}>
            <Path d={MARK_ARROW} transform="rotate(5 256 190)" fill={r.aon} stroke={r.aon} strokeWidth={36} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** The splash over the app: the Expressive one in the Expressive theme, the original pixel-era drop in Classic. */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const { expressive, roles } = useTheme();
  if (expressive && roles) return <ExpressiveSplash onDone={onDone} r={roles as ExpressiveRoles} />;
  return <ClassicSplash onDone={onDone} />;
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: VOID, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  stage: { width: SIZE, height: SIZE },
  layer: { position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE },
  ringLayer: { position: 'absolute' },
  markLayer: { position: 'absolute', width: MARK, height: MARK },
  markStack: { position: 'absolute', left: 0, top: 0 },
});
