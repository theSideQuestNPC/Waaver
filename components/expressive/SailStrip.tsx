import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import { useReduceMotion } from '../motion/useReduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const HEIGHT = 62; // design-exception: the sea on the ticket, with room for the anchor under water
const SEA = 34; // design-exception: waterline
const SWELL = 2; // design-exception: wave height
const LENGTH = 76; // design-exception: one swell is wider than the ship, so it rides it
const SHIP = 40; // design-exception: ship size
const ANCHOR = 28; // design-exception: anchor size, a match for the ship
const SINK = 20; // design-exception: how far the anchor goes down
const EDGE = 22; // design-exception: same inset as the ticket's content
const STEP = 4; // design-exception: px between points on the line
// Where each drawing touches the water, in its 24-unit box.
const KEEL = 18.4;
const FLUKE = 21;

/** A ferry from the side, bow to the right so it sails at the anchor: hull, cabin with windows cut out, and a funnel. */
export const FERRY =
  'M1.5 13.5H23L19.4 18.6C19 19.1 18.4 19.4 17.8 19.4H4.6C3.6 19.4 2.8 18.7 2.6 17.8ZM4 8.5H14.5L18.5 13.5H4ZM6 10.2V11.9H8.2V10.2ZM9.6 10.2V11.9H11.8V10.2ZM13.2 10.2V11.9H15.6L14.3 10.2ZM6.5 4.5H10V8.5H6.5Z';

/** The anchor's shank, stock, arms and barbs, under a ring at (12, 5). */
export const ANCHOR_D = 'M12 7.6V21M8.5 11H15.5M4 13.5C4 18 7.6 21 12 21C16.4 21 20 18 20 13.5M2.6 15.6L4 13.4L6.3 15M21.4 15.6L20 13.4L17.7 15';

function waterAt(x: number, phase: number): number {
  'worklet';
  return SEA - SWELL * Math.sin(((Math.PI * 2) / LENGTH) * x - phase);
}

function sea(from: number, to: number, phase: number): string {
  'worklet';
  let d = `M${from.toFixed(1)} ${waterAt(from, phase).toFixed(2)}`;
  for (let x = from + STEP; x < to; x += STEP) d += ` L${x.toFixed(1)} ${waterAt(x, phase).toFixed(2)}`;
  return `${d} L${to.toFixed(1)} ${waterAt(to, phase).toFixed(2)}`;
}

/**
 * The ship ticket's voyage: a ferry riding the water toward the anchor. How far it has sailed is the real progress of
 * the downloads. When everything has arrived it throws a line to the anchor, which goes down.
 */
export function SailStrip({ progress, ink, running, arrived }: { progress: number; ink: string; running: boolean; arrived: boolean }) {
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  const inner = Math.max(0, width - EDGE * 2);
  const amount = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const phase = useSharedValue(0);
  const at = useSharedValue(0);
  /** 0: the anchor waits on the water. Up to 0.5 the line flies to it, then it sinks. */
  const moor = useSharedValue(0);
  const pace = running ? 2600 : 4200; // design-exception: rolls quicker while downloading

  const clock = useFrameCallback((frame) => {
    'worklet';
    phase.value = ((frame.timestamp % pace) / pace) * Math.PI * 2;
  }, false);
  useEffect(() => {
    clock.setActive(focused && !reduce);
  }, [focused, reduce, clock]);
  const anchorX = Math.max(0, inner - ANCHOR);
  useEffect(() => {
    const to = amount * Math.max(0, anchorX - SHIP - 16);
    at.value = reduce ? to : withTiming(to, { duration: 900 }); // design-exception: eases to each progress reading
  }, [amount, anchorX, reduce, at]);
  useEffect(() => {
    moor.value = !arrived ? 0 : reduce ? 1 : withDelay(900, withTiming(1, { duration: 1200 })); // design-exception: after it docks
  }, [arrived, reduce, moor]);

  // The water stops where the anchor floats.
  const ahead = useAnimatedProps(() => ({ d: sea(0, anchorX + ANCHOR / 2, phase.value) }));
  const wake = useAnimatedProps(() => ({ d: sea(0, at.value + SHIP / 2, phase.value) }));
  const rope = useAnimatedProps(() => {
    const m = moor.value;
    if (m <= 0.01) return { d: 'M0 0' };
    const fx = at.value + SHIP * 0.86;
    const fy = waterAt(at.value + SHIP / 2, phase.value) - SHIP * 0.3;
    const down = Math.max(0, m - 0.5) * 2;
    const ringX = anchorX + ANCHOR / 2;
    const ringY = waterAt(ringX, phase.value) * (1 - down) + SEA * down - (ANCHOR * (FLUKE - 4)) / 24 + down * SINK;
    const s = Math.min(1, m * 2);
    const tx = fx + (ringX - fx) * s;
    const ty = fy + (ringY - fy) * s;
    // Thrown in an arc; it pulls straight as the anchor takes its weight.
    const cy = (fy + ty) / 2 - 22 * (1 - down);
    return { d: `M${fx.toFixed(1)} ${fy.toFixed(1)} Q${((fx + tx) / 2).toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}` };
  });
  const ship = useAnimatedStyle(() => {
    const x = at.value + SHIP / 2;
    const slope = Math.cos(((Math.PI * 2) / LENGTH) * x - phase.value);
    return { transform: [{ translateX: at.value }, { translateY: waterAt(x, phase.value) - (SHIP * KEEL) / 24 + 1 }, { rotateZ: `${-slope * 4}deg` }] };
  });
  const anchor = useAnimatedStyle(() => {
    const down = Math.max(0, moor.value - 0.5) * 2;
    const x = anchorX + ANCHOR / 2;
    const rest = waterAt(x, phase.value) * (1 - down) + SEA * down;
    return { transform: [{ translateX: anchorX }, { translateY: rest - (ANCHOR * FLUKE) / 24 + down * SINK }] };
  });

  return (
    <View style={styles.strip} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {inner > 0 ? (
        <View style={styles.water}>
          <Svg width={inner} height={HEIGHT} style={styles.layer}>
            <AnimatedPath animatedProps={ahead} stroke={ink} strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" fill="none" />
            <AnimatedPath animatedProps={wake} stroke={ink} strokeWidth={3} strokeLinecap="round" fill="none" />
            <AnimatedPath animatedProps={rope} stroke={ink} strokeWidth={2} strokeLinecap="round" fill="none" />
          </Svg>
          <Animated.View style={[styles.layer, styles.ship, ship]}>
            <Svg width={SHIP} height={SHIP} viewBox="0 0 24 24">
              <Path d={FERRY} fill={ink} fillRule="evenodd" />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.layer, anchor]}>
            <Svg width={ANCHOR} height={ANCHOR} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx={12} cy={5} r={2.6} />
              <Path d={ANCHOR_D} />
            </Svg>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { height: HEIGHT, marginBottom: 2 }, // design-exception: clear of the perforation
  water: { marginHorizontal: EDGE, height: HEIGHT },
  layer: { position: 'absolute', left: 0, top: 0 },
  ship: { transformOrigin: 'bottom' },
});
