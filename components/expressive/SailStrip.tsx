import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import { useReduceMotion } from '../motion/useReduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The height of the sea, with room under the ship for the anchor. The pull to refresh draws the same one. */
export const SEA_HEIGHT = 68; // design-exception: ship above, anchor below
const SEA = 31; // design-exception: waterline
const SWELL = 2; // design-exception: wave height
const LENGTH = 76; // design-exception: one swell is wider than the ship, so it rides it
const SHIP = 40; // design-exception: ship size
const ANCHOR = 25; // design-exception: anchor size, a match for the ship
const BED = 2; // design-exception: the anchor's rest above the bottom edge
const EDGE = 22; // design-exception: same inset as the ticket's content
const STEP = 4; // design-exception: px between points on the line
/** Open water past the anchor, so the splash has room. */
const BEYOND = 12; // design-exception: sea past the ship
/** Clear water between the ship and the anchor until everything has arrived. */
const GAP = 38; // design-exception: ship to anchor
// Where each drawing touches the water, in its 24-unit box, and where the anchor's ring starts.
const KEEL = 18.4;
const FLUKE = 22;
const RING = 1;
/** The part of the drop that is the fall; the rest is the ship taking the weight. */
const FALL = 0.5;

/** Waaver's ferry, always seen from the front so it looks out at you. Never draw it from the side. */
const HULL = 'M9 1H15V4H18C19.1 4 20 4.9 20 6V10.6L21.3 11C21.9 11.2 22.2 11.8 22 12.4L20 19C18.4 19 17 18.1 16 17C15 18.1 13.6 19 12 19C10.4 19 9 18.1 8 17C7 18.1 5.6 19 4 19L2 12.4C1.8 11.8 2.1 11.2 2.7 11L4 10.6V6C4 4.9 4.9 4 6 4H9Z';
const SHIP_D = `${HULL}M6 6V9.9L12 8L18 9.9V6Z`;
/** The anchor, as heavy as the ship: a ring at (12, 4.5), the shank and stock, and one solid sweep for the arms. */
const SHANK = 'M12 7.4V20.4M8.2 10.4H15.8';
const ARMS = 'M2.4 12.2L7.6 15.4L6.3 16.4C7.6 18 9.6 19 12 19C14.4 19 16.4 18 17.7 16.4L16.4 15.4L21.6 12.2C21.8 18 17.4 22 12 22C6.6 22 2.2 18 2.4 12.2Z';

type Live = { readonly value: number };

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

/** How far the ship may sail before everything has arrived: it stops short of the anchor. */
export function offshore(width: number): number {
  return Math.max(0, 1 - GAP / Math.max(1, width - SHIP - BEYOND));
}

/**
 * The voyage: the ship sails over the water to the anchor (`sail` 0 to 1). Once it is over it, the anchor drops from under
 * the hull on its chain (`drop` 0 to 1): it falls faster and faster, throws up a few drops, and the ship dips as the chain
 * takes the weight. `paper` is the colour behind the drawing, so the anchor passes behind the ship and not through it.
 */
export function Voyage({ width, ink, paper, sail, drop, phase, lean }: { width: number; ink: string; paper: string; sail: Live; drop: Live; phase: Live; lean?: Live }) {
  const start = SHIP / 2;
  const goal = Math.max(start, width - SHIP / 2 - BEYOND);
  const ahead = useAnimatedProps(() => ({ d: sea(0, width, phase.value) }));
  const wake = useAnimatedProps(() => {
    const x = start + (goal - start) * sail.value;
    return { d: sea(0, x + (width - x) * Math.min(1, drop.value / FALL), phase.value) };
  });
  const ship = useAnimatedStyle(() => {
    const x = start + (goal - start) * sail.value;
    const slope = Math.cos(((Math.PI * 2) / LENGTH) * x - phase.value);
    const weight = Math.max(0, (drop.value - FALL + 0.08) / (1.08 - FALL));
    const dip = 4 * Math.sin(Math.PI * Math.min(1, weight * 1.4)) * (1 - weight);
    return { transform: [{ translateX: x - SHIP / 2 }, { translateY: waterAt(x, phase.value) - (SHIP * KEEL) / 24 + 1 + dip }, { rotateZ: `${(lean ? lean.value : 0) - slope * 4}deg` }] };
  });
  const depth = (m: number) => {
    'worklet';
    const f = Math.min(1, m / FALL);
    return f * f;
  };
  const anchorTop = (down: number) => {
    'worklet';
    const floating = waterAt(goal, phase.value) - (ANCHOR * FLUKE) / 24 + 1;
    return floating * (1 - down) + (SEA_HEIGHT - BED - (ANCHOR * FLUKE) / 24) * down;
  };
  const anchor = useAnimatedStyle(() => ({ transform: [{ translateX: goal - ANCHOR / 2 }, { translateY: anchorTop(depth(drop.value)) }] }));
  const chain = useAnimatedProps(() => {
    const from = waterAt(goal, phase.value) + 4;
    const to = anchorTop(depth(drop.value)) + (ANCHOR * RING) / 24;
    return { d: drop.value > 0 && to > from ? `M${goal} ${to.toFixed(1)}L${goal} ${from.toFixed(1)}` : 'M0 0' };
  });
  const drops = useAnimatedProps(() => {
    const u = (drop.value - 0.14) / 0.6;
    if (u <= 0 || u >= 1) return { d: 'M0 0' };
    let d = '';
    for (let k = 0; k < 4; k++) {
      const side = k < 2 ? -1 : 1;
      const far = k % 2;
      const y = SEA - 2 - (9 + 7 * (1 - far)) * 4 * u * (1 - u);
      d += `M${(goal + side * (SHIP * 0.4 + (3 + 6 * far) * (0.4 + u))).toFixed(1)} ${y.toFixed(1)}h0.01`;
    }
    return { d };
  });
  return (
    <View style={{ width, height: SEA_HEIGHT }}>
      <Animated.View style={[styles.layer, anchor]}>
        <Svg width={ANCHOR} height={ANCHOR} viewBox="0 0 24 24">
          <Circle cx={12} cy={4.5} r={2.5} stroke={ink} strokeWidth={2} fill="none" />
          <Path d={SHANK} stroke={ink} strokeWidth={2.8} strokeLinecap="round" />
          <Path d={ARMS} fill={ink} stroke={ink} strokeWidth={1} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.layer, styles.ship, ship]}>
        <Svg width={SHIP} height={SHIP} viewBox="0 0 24 24">
          <Path d={HULL} fill={paper} stroke={paper} strokeWidth={2.4} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      <Svg width={width} height={SEA_HEIGHT} style={styles.layer}>
        <AnimatedPath animatedProps={ahead} stroke={ink} strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" fill="none" />
        <AnimatedPath animatedProps={wake} stroke={ink} strokeWidth={3} strokeLinecap="round" fill="none" />
        <AnimatedPath animatedProps={chain} stroke={ink} strokeWidth={3.4} strokeLinecap="round" strokeDasharray="0.1 4.6" fill="none" />
        <AnimatedPath animatedProps={drops} stroke={ink} strokeWidth={4} strokeLinecap="round" fill="none" />
      </Svg>
      <Animated.View style={[styles.layer, styles.ship, ship]}>
        <Svg width={SHIP} height={SHIP} viewBox="0 0 24 24">
          <Path d={SHIP_D} fill={ink} fillRule="evenodd" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/**
 * The ship ticket's voyage. How far the ship has sailed is the real progress of the downloads. When everything has arrived
 * it comes in over the anchor and drops it.
 */
export function SailStrip({ progress, ink, paper, running, arrived }: { progress: number; ink: string; paper: string; running: boolean; arrived: boolean }) {
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  const inner = Math.max(0, width - EDGE * 2);
  const amount = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const phase = useSharedValue(0);
  const sail = useSharedValue(0);
  const drop = useSharedValue(0);
  const pace = running ? 2600 : 4200; // design-exception: rolls quicker while downloading

  const clock = useFrameCallback((frame) => {
    'worklet';
    phase.value = ((frame.timestamp % pace) / pace) * Math.PI * 2;
  }, false);
  useEffect(() => {
    clock.setActive(focused && !reduce);
  }, [focused, reduce, clock]);
  useEffect(() => {
    const to = arrived ? 1 : amount * offshore(inner);
    sail.value = reduce ? to : withTiming(to, { duration: 900 }); // design-exception: eases to each progress reading
  }, [amount, arrived, inner, reduce, sail]);
  useEffect(() => {
    if (reduce) drop.value = arrived ? 1 : 0;
    else drop.value = arrived ? withDelay(820, withTiming(1, { duration: 900, easing: Easing.linear })) : withTiming(0, { duration: 260 }); // design-exception: once the ship is over it
  }, [arrived, reduce, drop]);

  return (
    <View style={styles.strip} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {inner > 0 ? <Voyage width={inner} ink={ink} paper={paper} sail={sail} drop={drop} phase={phase} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { height: SEA_HEIGHT, paddingHorizontal: EDGE, marginBottom: 4 }, // design-exception: clear of the perforation
  layer: { position: 'absolute', left: 0, top: 0 },
  ship: { transformOrigin: 'bottom' },
});
