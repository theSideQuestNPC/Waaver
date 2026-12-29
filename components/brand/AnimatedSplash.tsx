import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { useReduceMotion } from '../motion/useReduceMotion';
import { getMotionPrefs } from '../../utils/prefs/motionPrefs';
import { useTheme } from '../../context/ThemeContext';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { ensureContrast } from '../../utils/color';
import { MARK_ARROW, MARK_ARROW_W, MARK_SEA, MARK_TIDE, useMarkColors } from './WaaverMark';

/** The ring that spreads under the mark when the arrow lands (Classic). */
const RIPPLE = 'M140 408C185 440 220 458 256 458C292 458 327 440 372 408';
/** The native splash screen's background (Void), so the hand-over from it is seamless. */
const VOID = '#05070A';
const SIZE = 160; // design-exception: same width the native splash draws the mark at (app.json imageWidth)
const BOX = 512;
let played = false;

/**
 * The Classic splash: the arrow drops into the sea, the sea squashes and ripples spread below it,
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
    // Only a splash that ran to its end counts: a saved Classic look arrives a moment after the first frame and takes over.
    const end = () => {
      played = true;
      onDone();
    };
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
      if (finished) end();
    });
    // Never let a stalled animation keep the app covered.
    const guard = setTimeout(end, 3500); // design-exception: splash safety net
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
        {layer(<><Path d={MARK_SEA} fill={mark.wave} /><Path d={MARK_TIDE} fill={mark.ripple} /></>, { transform: [{ scaleY: waveScaleY }] })}
        <Animated.View style={[styles.layer, { opacity: arrowOpacity, transform: [{ translateY: arrowY }] }]}>
          <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${BOX} ${BOX}`}>
            <Path d={MARK_ARROW} fill={mark.arrow} stroke={mark.arrow} strokeWidth={MARK_ARROW_W} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** Starts `anim` after `ms`, without blocking the animations beside it. */
const at = (ms: number, anim: Animated.CompositeAnimation) => Animated.sequence([Animated.delay(ms), anim]);

const CREST = 44; // design-exception: height of the flood's wavy edge
const SPARE = 0.3; // how much taller than the screen the flood is, so it hides the whole screen for a moment
const LAND = 430; // design-exception: when the arrow hits the water
const CREST_TOP = 'M0 22C60 0 140 0 200 22S340 44 400 22V45H0Z';
const CREST_END = 'M0 -1H400V22C340 44 260 44 200 22S60 0 0 22Z';
/** Where each drop flies when the arrow lands: how far out, how high, and its size. */
const DROPS = [[-124, 88, 14], [-86, 136, 10], [-44, 108, 8], [-16, 152, 6], [20, 144, 7], [46, 120, 9], [90, 142, 13], [128, 82, 10]] as const; // design-exception: splash drops

/** The water taking the arrow: down fast, then a loose spring that bounces past rest a few times. */
const splashDown = (v: Animated.Value) =>
  Animated.sequence([
    Animated.timing(v, { toValue: 1, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }), // design-exception: splash choreography timing
    Animated.spring(v, { toValue: 0, damping: 4.5, stiffness: 230, mass: 0.7, useNativeDriver: true }),
  ]);

/**
 * The Expressive splash. It opens as the native splash leaves off (the still mark on Void), so nothing jumps. The arrow
 * lifts, dives into the sea and throws up drops, then a flood in the theme's three colours rolls up the screen: while it
 * covers everything the Void behind it goes, and its tail uncovers the app. Reduce motion gets a still hold and a fade.
 */
function ExpressiveSplash({ onDone, r }: { onDone: () => void; r: ExpressiveRoles }) {
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const { seeds } = useThemeM3().expressiveTheme;
  const dive = useRef(new Animated.Value(0)).current;
  const squash = useRef(new Animated.Value(0)).current;
  const tide = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  const drops = useRef(new Animated.Value(0)).current;
  const flood = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (played) {
      onDone();
      return undefined;
    }
    // Only a splash that ran to its end counts: a saved Classic look arrives a moment after the first frame and takes over.
    const end = () => {
      played = true;
      onDone();
    };
    const sequence = reduce
      ? Animated.sequence([Animated.delay(500), Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true })]) // design-exception: splash choreography timing
      : Animated.parallel([
          at(60, Animated.sequence([
            Animated.timing(dive, { toValue: -1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }), // design-exception: splash choreography timing
            Animated.timing(dive, { toValue: 0.55, duration: 130, easing: Easing.in(Easing.cubic), useNativeDriver: true }), // design-exception: splash choreography timing
            Animated.spring(dive, { toValue: 0, damping: 7, stiffness: 280, mass: 0.8, useNativeDriver: true }),
          ])),
          at(LAND - 20, splashDown(squash)),
          // The nearer water answers a beat late, so the sea wobbles instead of moving as one block.
          at(LAND + 60, splashDown(tide)),
          at(LAND, Animated.timing(ripple, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true })), // design-exception: splash choreography timing
          at(LAND, Animated.timing(drops, { toValue: 1, duration: 640, easing: Easing.linear, useNativeDriver: true })), // design-exception: splash choreography timing
          at(1100, Animated.timing(flood, { toValue: 1, duration: 820, easing: Easing.inOut(Easing.quad), useNativeDriver: true })), // design-exception: splash choreography timing
        ]);
    sequence.start(({ finished }) => {
      if (finished) end();
    });
    const guard = setTimeout(end, 3000); // design-exception: splash safety net
    return () => {
      clearTimeout(guard);
      sequence.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const k = SIZE / BOX;
  const body = height * (1 + SPARE);
  const tall = body + CREST * 2;
  // The front layer hides the whole screen from `full` to `full + spare`, in the flood's own progress; the Void goes in between.
  const lag = 0.12; // design-exception: how far the front colour trails the first one
  const travel = height + tall;
  const covered = lag + (1 - lag) * ((height + CREST + (height * SPARE) / 2) / travel);
  const behind = flood.interpolate({ inputRange: [0, covered - 0.01, covered + 0.01, 1], outputRange: [1, 1, 0, 0] });
  const arrowY = dive.interpolate({ inputRange: [-1, 0, 1], outputRange: [-156 * k, 0, 110 * k] });
  // A hit flattens the water and pushes it down; the spring then stretches it the other way before it settles.
  const wobble = (v: Animated.Value) => ({
    transformOrigin: '50% 90%',
    transform: [
      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 30 * k] }) },
      { scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.26] }) },
      { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.64] }) },
    ],
  });
  // On Void whatever the theme, so each colour is lifted until it reads there.
  const on = (hex: string) => ensureContrast(hex, VOID, 4.5);
  const steps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <Animated.View style={[styles.flood, { opacity: fade }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.root, styles.under, { opacity: behind }]}>
        <View style={styles.stage}>
          {DROPS.map(([x, up, size], i) => (
            <Animated.View
              key={i}
              style={[
                styles.drop,
                { width: size, height: size, borderRadius: size / 2, backgroundColor: on(i % 2 ? seeds.tertiary : seeds.secondary) },
                {
                  opacity: drops.interpolate({ inputRange: [0, 0.02, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                  transform: [
                    { translateX: drops.interpolate({ inputRange: [0, 1], outputRange: [x * 0.35, x] }) },
                    // Up and back down: a thrown drop, sampled at five points.
                    { translateY: drops.interpolate({ inputRange: steps, outputRange: steps.map((p) => -up * 4 * p * (1.1 - p)) }) },
                  ],
                },
              ]}
            />
          ))}
          {[0, 1].map((i) => (
            <Animated.View
              key={`ring${i}`}
              style={[styles.layer, {
                opacity: ripple.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.9 - i * 0.3, 0] }),
                transform: [
                  { translateY: ripple.interpolate({ inputRange: [0, 1], outputRange: [0, (90 + i * 70) * k] }) },
                  { scaleX: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6 + i * 0.4] }) },
                ],
              }]}
            >
              <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${BOX} ${BOX}`} style={styles.spill}>
                <Path d={RIPPLE} stroke={on(seeds.secondary)} strokeWidth={14 - i * 5} strokeLinecap="round" fill="none" />
              </Svg>
            </Animated.View>
          ))}
          {([[MARK_SEA, seeds.secondary, squash], [MARK_TIDE, seeds.tertiary, tide]] as const).map(([d, seed, v]) => (
            <Animated.View key={seed} style={[styles.layer, wobble(v)]}>
              <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${BOX} ${BOX}`} style={styles.spill}>
                <Path d={d} fill={on(seed)} />
              </Svg>
            </Animated.View>
          ))}
          <Animated.View style={[styles.layer, { transform: [{ translateY: arrowY }] }]}>
            <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${BOX} ${BOX}`} style={styles.spill}>
              <Path d={MARK_ARROW} fill={on(seeds.primary)} stroke={on(seeds.primary)} strokeWidth={MARK_ARROW_W} strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
      {reduce ? null : [seeds.tertiary, seeds.secondary, r.a].map((color, i) => (
        <Animated.View
          key={i}
          style={[
            styles.sheet,
            { height: tall, transform: [{ translateY: flood.interpolate({ inputRange: [(lag * i) / 2, 1 - (lag * (2 - i)) / 2], outputRange: [height, -tall], extrapolate: 'clamp' }) }, { scaleX: i === 1 ? -1 : 1 }] },
          ]}
        >
          <Svg width={width} height={CREST} viewBox="0 0 400 44" preserveAspectRatio="none"><Path d={CREST_TOP} fill={color} /></Svg>
          <View style={[styles.body, { backgroundColor: color }]} />
          <Svg width={width} height={CREST} viewBox="0 0 400 44" preserveAspectRatio="none"><Path d={CREST_END} fill={color} /></Svg>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

/** The splash over the app: the Expressive one in the Expressive theme, the original pixel-era drop in Classic. */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const { expressive, roles } = useTheme();
  // Read once at launch: turning it on in Settings must not play it over the app.
  const [on] = useState(() => getMotionPrefs().splash);
  useEffect(() => {
    if (!on) onDone();
  }, [on, onDone]);
  if (!on) return null;
  if (expressive && roles) return <ExpressiveSplash onDone={onDone} r={roles as ExpressiveRoles} />;
  return <ClassicSplash onDone={onDone} />;
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: VOID, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  stage: { width: SIZE, height: SIZE },
  layer: { position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE },
  flood: { ...StyleSheet.absoluteFill, zIndex: 100, overflow: 'hidden' },
  under: { zIndex: 0 },
  sheet: { position: 'absolute', left: 0, right: 0, top: 0 },
  body: { flex: 1, marginVertical: -1 },
  drop: { position: 'absolute', left: SIZE / 2, top: SIZE / 2 },
  spill: { overflow: 'visible' },
});
