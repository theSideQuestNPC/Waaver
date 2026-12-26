import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import { useReduceMotion } from '../motion/useReduceMotion';
import { mixHex } from '../../constants/expressivePalette';
import { useTheme } from '../../context/ThemeContext';

/** The height of the sea, with the far lighthouse behind it. The pull to refresh draws the same one. */
export const SEA_HEIGHT = 68; // design-exception: ship above, water below
const SEA = 31; // design-exception: waterline
/** How far the water runs past the strip's foot: across its margin, down to the tear line, so no bare paper is left. */
const SKIRT = 4; // design-exception: water floor
/**
 * The sea seen head on: rows from the horizon to your feet. The nearer a row is, the longer and taller its waves and the
 * deeper its colour. The ship rides the middle one, which laps over the bottom of its hull.
 */
const BACK = { y: 24, swell: 2.5, length: 54, tint: 0.14, way: -1, foam: 1.2 }; // design-exception: far row
const MID = { y: SEA, swell: 2.5, length: 88, tint: 0.28, way: 1, foam: 0 }; // design-exception: the ship's row
const FRONT = { y: 50, swell: 4.5, length: 132, tint: 0.45, way: -1, foam: 2.4 }; // design-exception: near row
/** How deep the hull sits under the middle row. */
const DRAFT = 4; // design-exception: hull in the water
const SHIP = 40; // design-exception: ship size
const EDGE = 22; // design-exception: same inset as the ticket's content
const STEP = 4; // design-exception: px between points on the line
/** Open water past the ship's last berth, where the lighthouse stands. */
const BEYOND = 24; // design-exception: sea past the ship
/** Clear water the ship holds back until everything has arrived. */
const GAP = 38; // design-exception: ship to lighthouse
// Where the ship touches the water, in its 24-unit box.
const KEEL = 18.4;
/** The part of the arrival before the lighthouse flares. */
const FALL = 0.5;

/** Waaver's ferry, always seen from the front so it looks out at you. Never draw it from the side. */
const HULL = 'M9 1H15V4H18C19.1 4 20 4.9 20 6V10.6L21.3 11C21.9 11.2 22.2 11.8 22 12.4L20 19C18.4 19 17 18.1 16 17C15 18.1 13.6 19 12 19C10.4 19 9 18.1 8 17C7 18.1 5.6 19 4 19L2 12.4C1.8 11.8 2.1 11.2 2.7 11L4 10.6V6C4 4.9 4.9 4 6 4H9Z';
const SHIP_D = `${HULL}M6 6V9.9L12 8L18 9.9V6Z`;
/** The lighthouse, far off: a rock, a tapering tower with its band cut out, the gallery, the lamp room and its cap. */
const ROCK = 'M1 32C3 27 8 26 12 26S21 27 23 32Z';
const TOWER = 'M7.6 27L9.4 12H14.6L16.4 27ZM9 17L8.6 20.4H15.4L15 17ZM7.8 10.2H16.2V12H7.8ZM8.2 7L12 3L15.8 7ZM9 7H10.4V10.2H9ZM13.6 7H15V10.2H13.6Z';
const HOUSE = 28; // design-exception: lighthouse width
const RISE = 8; // design-exception: how far its cap stands above the strip
const BEAM = 62; // design-exception: beam length
/** A small fish, head to the right. */
const FISH = 'M16 5C13 0 7 0 5 5C7 10 13 10 16 5ZM6 5L1 1V9Z';
const LEAP_EVERY = 5200; // design-exception: ms between jumps
const LEAP_SHARE = 0.18; // design-exception: share of that spent in the air

type Live = { readonly value: number };

type Sea = typeof MID;

function waterAt(x: number, phase: number): number {
  'worklet';
  return MID.y - MID.swell * Math.sin(((Math.PI * 2) / MID.length) * x - phase);
}

/** The colour of the near water, which the ticket's stub carries on below the tear line. */
export function nearWater(paper: string, ink: string): string {
  return mixHex(paper, ink, FRONT.tint);
}

/** One row of water. It is drawn once, a wavelength wider on each side, and only slid. */
function Row({ row, width, bleed, ink, paper, phase, deep }: { row: Sea; width: number; bleed: number; ink: string; paper: string; phase: Live; deep: number }) {
  const total = width + bleed * 2 + row.length * 2;
  let line = '';
  for (let x = 0; x <= total + STEP; x += STEP) {
    const y = row.y - row.swell * Math.sin(((Math.PI * 2) / row.length) * (x - row.length - bleed));
    line += `${x ? ' L' : 'M'}${x} ${y.toFixed(2)}`;
  }
  const slide = useAnimatedStyle(() => {
    const turn = phase.value / (Math.PI * 2);
    return { transform: [{ translateX: row.way * (turn - Math.floor(turn)) * row.length }] };
  });
  return (
    <View style={[styles.water, { left: -bleed, width: width + bleed * 2, height: deep }]} pointerEvents="none">
      <Animated.View style={[styles.layer, { left: -row.length }, slide]}>
        <Svg width={total} height={deep}>
          <Path d={`${line} L${total + STEP} ${deep} L0 ${deep}Z`} fill={mixHex(paper, ink, row.tint)} />
          {row.foam ? <Path d={line} stroke={paper} strokeOpacity={0.55} strokeWidth={row.foam} fill="none" /> : null}
        </Svg>
      </Animated.View>
    </View>
  );
}

/** How far the ship may sail before everything has arrived: it stops short of the lighthouse. */
export function offshore(width: number): number {
  return Math.max(0, 1 - GAP / Math.max(1, width - SHIP - BEYOND));
}

/**
 * The voyage: the ship sails over the water towards a lighthouse far off (`sail` 0 to 1). Once everything is in, the
 * lamp flares (`lit` 0 to 1). `paper` is the colour behind the drawing, `bleed` how far the water runs past `width` on
 * each side, and `leap` (0 to 1, over and over) makes a fish jump.
 */
export function Voyage({ width, ink, paper, sail, lit, phase, lean, leap, bleed = 0 }: { width: number; ink: string; paper: string; sail: Live; lit: Live; phase: Live; lean?: Live; leap?: Live; bleed?: number }) {
  const { roles, colors } = useTheme();
  const glow = roles?.c ?? colors.accent;
  const start = SHIP / 2;
  const goal = Math.max(start, width - SHIP / 2 - BEYOND);
  const far = mixHex(paper, ink, 0.72);
  const house = width - HOUSE + 6;
  const ship = useAnimatedStyle(() => {
    const x = start + (goal - start) * sail.value;
    const slope = Math.cos(((Math.PI * 2) / MID.length) * x - phase.value);
    return { transform: [{ translateX: x - SHIP / 2 }, { translateY: waterAt(x, phase.value) + DRAFT - (SHIP * KEEL) / 24 }, { rotateZ: `${(lean ? lean.value : 0) - slope * 4}deg` }] };
  });
  const beam = useAnimatedStyle(() => ({ opacity: 0.15 + 0.35 * Math.max(0, Math.sin(phase.value)) + 0.45 * Math.max(0, lit.value - FALL) * 2 }));
  // A fish jumps in the near water, on whichever side the ship is not.
  const fish = useAnimatedStyle(() => {
    const u = leap ? leap.value / LEAP_SHARE : 0;
    const x = width * (sail.value > 0.5 ? 0.14 : 0.62) + 34 * u;
    return { opacity: u > 0 && u < 1 ? 1 : 0, transform: [{ translateX: x }, { translateY: FRONT.y + 3 - 34 * 4 * u * (1 - u) }, { rotateZ: `${(u - 0.5) * 120}deg` }] };
  });
  // The back rows stop just under the front one, which covers the rest.
  const under = FRONT.y + 8;
  return (
    <View style={{ width, height: SEA_HEIGHT }}>
      <Animated.View style={[styles.layer, { left: house + HOUSE / 2 - BEAM, top: (HOUSE * 8.6) / 24 - RISE - 8 }, beam]}>
        <Svg width={BEAM} height={18}>
          <Path d={`M${BEAM} 8L0 1V16Z`} fill={glow} />
        </Svg>
      </Animated.View>
      <View style={[styles.layer, { left: house, top: -RISE }]}>
        <Svg width={HOUSE} height={(HOUSE * 32) / 24} viewBox="0 0 24 32">
          <Path d={ROCK} fill={far} />
          <Path d={TOWER} fill={far} />
          <Circle cx={12} cy={8.6} r={2} fill={glow} />
        </Svg>
      </View>
      <Row row={BACK} width={width} bleed={bleed} ink={ink} paper={paper} phase={phase} deep={under} />
      <Animated.View style={[styles.layer, styles.ship, ship]}>
        <Svg width={SHIP} height={SHIP} viewBox="0 0 24 24">
          <Path d={HULL} fill={paper} stroke={paper} strokeWidth={2.4} strokeLinejoin="round" />
          <Path d={SHIP_D} fill={ink} fillRule="evenodd" />
        </Svg>
      </Animated.View>
      <Row row={MID} width={width} bleed={bleed} ink={ink} paper={paper} phase={phase} deep={under} />
      <Row row={FRONT} width={width} bleed={bleed} ink={ink} paper={paper} phase={phase} deep={SEA_HEIGHT + SKIRT} />
      {leap ? (
        <View style={[styles.water, { left: 0, width, height: FRONT.y + 2 }]} pointerEvents="none">
          <Animated.View style={[styles.layer, fish]}>
            <Svg width={18} height={10}>
              <Path d={FISH} fill={ink} />
            </Svg>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

/**
 * The ship ticket's voyage. How far the ship has sailed is the real progress of the downloads. When everything has arrived
 * it comes in to the lighthouse and the lamp flares.
 */
export function SailStrip({ progress, ink, paper, running, arrived }: { progress: number; ink: string; paper: string; running: boolean; arrived: boolean }) {
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  const inner = Math.max(0, width - EDGE * 2);
  const amount = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const phase = useSharedValue(0);
  const sail = useSharedValue(0);
  const lit = useSharedValue(0);
  const leap = useSharedValue(0);
  const pace = running ? 2600 : 4200; // design-exception: rolls quicker while downloading

  const clock = useFrameCallback((frame) => {
    'worklet';
    phase.value = ((frame.timestamp % pace) / pace) * Math.PI * 2;
    leap.value = (frame.timestamp % LEAP_EVERY) / LEAP_EVERY;
  }, false);
  useEffect(() => {
    clock.setActive(focused && !reduce);
  }, [focused, reduce, clock]);
  useEffect(() => {
    const to = arrived ? 1 : amount * offshore(inner);
    sail.value = reduce ? to : withTiming(to, { duration: 900 }); // design-exception: eases to each progress reading
  }, [amount, arrived, inner, reduce, sail]);
  useEffect(() => {
    if (reduce) lit.value = arrived ? 1 : 0;
    else lit.value = arrived ? withDelay(820, withTiming(1, { duration: 900, easing: Easing.linear })) : withTiming(0, { duration: 260 }); // design-exception: once the ship is in
  }, [arrived, reduce, lit]);

  return (
    <View style={styles.strip} pointerEvents="none" onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {inner > 0 ? <Voyage width={inner} bleed={EDGE} ink={ink} paper={paper} sail={sail} lit={lit} phase={phase} leap={running && !reduce ? leap : undefined} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { height: SEA_HEIGHT, paddingHorizontal: EDGE, marginBottom: 4 }, // design-exception: clear of the perforation
  layer: { position: 'absolute', left: 0, top: 0 },
  ship: { transformOrigin: 'bottom' },
  water: { position: 'absolute', top: 0, overflow: 'hidden' },
});
