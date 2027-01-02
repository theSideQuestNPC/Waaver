import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import { useReduceMotion } from '../motion/useReduceMotion';
import { useResponsive } from '../../hooks/useResponsive';
import { mixHex, SUN } from '../../constants/expressivePalette';
import { sceneColors } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { ALOFT, BoatArt, boatPose, Craft } from './Craft';
import { Dressing, Falling, FALLS, groundInk, PalArt, PropArt, Sky, Surroundings, useScene, type sceneOf } from './Scene';
import type { PalId } from '../../utils/stats/gear';
import { SoftShape } from './SoftShape';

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
/** How long the burst lasts when the ship gets in. */
const BURST_MS = 1100; // design-exception: docking burst
const BITS = 11;
/** How much bigger the ticket's sea is drawn on a tablet. */
const TABLET_SCALE = 1.5; // design-exception: tablet sea scale
/** How deep the hull sits under the middle row. */
const DRAFT = 4; // design-exception: hull in the water
/** How far down the submarine goes. */
const HOVER = 8; // design-exception: how far the helicopter lifts off the water
const SHIP = 46; // design-exception: ship size
const EDGE = 22; // design-exception: same inset as the ticket's content
const STEP = 4; // design-exception: px between points on the line
/** Open water past the ship's last berth, where the lighthouse stands. */
const BEYOND = 36; // design-exception: sea past the ship
/** Clear water the ship holds back until everything has arrived. */
const GAP = 38; // design-exception: ship to lighthouse
// Where the ship touches the water, in its 24-unit box.
const KEEL = 18.4;
/** The part of the arrival before the lighthouse flares. */
const FALL = 0.5;

/** Still ground: flat ice, rolling dunes and gentle meadows, each in the same three rows. */
const LAND = {
  snow: { back: { ...BACK, swell: 0, tint: 0.18, foam: 0.8 }, mid: { ...MID, swell: 0, tint: 0.24, foam: 1.4 }, front: { ...FRONT, y: 47, swell: 0, tint: 0.3, foam: 0 } }, // design-exception: flat ice
  sand: { back: { ...BACK, y: 23, swell: 6, length: 170, foam: 0 }, mid: { ...MID, swell: 3, length: 140, foam: 1 }, front: { ...FRONT, swell: 7, length: 230 } }, // design-exception: dunes
  deep: { back: { ...BACK, y: 34, swell: 5, length: 160, foam: 0 }, mid: { ...MID, swell: 3, length: 130, foam: 0 }, front: { ...FRONT, y: 54, swell: 4, length: 200 } }, // design-exception: sea floor
  cloud: { back: { ...BACK, y: 30, swell: 8, length: 44, tint: 0.3, foam: 0 }, mid: { ...MID, y: 45, swell: 7, length: 36, tint: 0.6, foam: 0 }, front: { ...FRONT, y: 58, swell: 9, length: 56, foam: 0 } }, // design-exception: cloud tops
  city: { back: { ...BACK, y: 36, swell: 0, tint: 0.3, foam: 0.8 }, mid: { ...MID, y: 42, swell: 0, tint: 0.45, foam: 1 }, front: { ...FRONT, y: 49, swell: 0, tint: 0.62, foam: 1.2 } }, // design-exception: flat road
  space: { back: { ...BACK, y: 36, swell: 4, length: 120, tint: 0.3, foam: 0.8 }, mid: { ...MID, y: 44, swell: 3, length: 90, tint: 0.45, foam: 1 }, front: { ...FRONT, y: 53, swell: 5, length: 160, tint: 0.6 } }, // design-exception: moon
  grass: { back: { ...BACK, y: 24, swell: 4, length: 150, tint: 0.22, foam: 0 }, mid: { ...MID, swell: 2, length: 120, tint: 0.4, foam: 0 }, front: { ...FRONT, swell: 3, length: 180, tint: 0.55, foam: 0 } }, // design-exception: meadow
};
/** How far below the far ridge a landmark's foot is planted. */
const FOOT = { snow: 3, sand: 6, grass: 5, deep: 5, cloud: 5, city: 3, space: 5 }; // design-exception: landmark foot

const HOUSE = 50; // design-exception: landmark width
const WATER_FOOT = 34; // design-exception: where a landmark stands in the water
/** One lap of the water while downloads run. */
const LAP_MS = 18000; // design-exception: cruise pace
/** Pals that fly across the sky, those that breach the water, and those that float: the rest walk the far ridge. */
const PAL_AIR: readonly PalId[] = ['gull', 'owl', 'butterfly', 'ufo', 'dragon', 'skydrift', 'breezeling', 'luminmoth', 'ashwing'];
const PAL_BREACH: readonly PalId[] = ['whale', 'shark', 'dolphin'];
const PAL_FLOAT: readonly PalId[] = ['jelly', 'angler', 'cloudfox', 'glimmerkin'];
/** A pal's height at its natural 22px width, in its 24 by 18 box. */
const PAL_H = (22 * 18) / 24;
/** Open water in its own three rows, for every world sailed on. */
const SEA_ROWS = { back: BACK, mid: MID, front: FRONT };
/** Room above the sea for what rises out of it. */
const HEAD = 20; // design-exception: clip headroom
/** The ride has not set out yet: it sits where the progress puts it. */
const UNSET = -9999;
const BEAM = 62; // design-exception: beam length
const LEAP_EVERY = 16000; // design-exception: ms for a pal to cross, and between jumps
const LEAP_SHARE = 0.09; // design-exception: share of that spent in the air, about a second and a half

type Live = { readonly value: number };

type Sea = typeof MID;

function surfaceAt(row: Sea, x: number, phase: number): number {
  'worklet';
  return row.y - row.swell * Math.sin(((Math.PI * 2) / row.length) * x - phase);
}

/** A row's height at `x`: rolling water or ground, or the round tops of clouds. */
function crest(row: Sea, x: number, phase: number, puffs?: boolean): number {
  'worklet';
  if (puffs) return row.y - row.swell * Math.abs(Math.sin((Math.PI * x) / row.length));
  return surfaceAt(row, x, phase);
}

/** The colour of the near water, which the ticket's stub carries on below the tear line. */
export function nearWater(paper: string, ink: string): string {
  return mixHex(paper, ink, FRONT.tint);
}

/** One row of ground. It is drawn once, a wavelength wider on each side; water slides, snow and sand hold still. */
const Row = memo(function Row({ row, width, bleed, ink, paper, phase, deep, still, frost, puffs }: { puffs?: boolean; row: Sea; width: number; bleed: number; ink: string; paper: string; phase: Live; deep: number; still?: boolean; frost?: boolean }) {
  const total = width + bleed * 2 + row.length * 2;
  let line = '';
  for (let x = 0; x <= total + STEP; x += STEP) {
    const y = crest(row, x - row.length - bleed, 0, puffs);
    line += `${x ? ' L' : 'M'}${x} ${y.toFixed(2)}`;
  }
  const slide = useAnimatedStyle(() => {
    const turn = still ? 0 : phase.value / (Math.PI * 2);
    return { transform: [{ translateX: row.way * (turn - Math.floor(turn)) * row.length }] };
  });
  return (
    <View style={[styles.water, { left: -bleed, width: width + bleed * 2, height: deep }]} pointerEvents="none">
      <Animated.View style={[styles.layer, { left: -row.length }, slide]}>
        <Svg width={total} height={deep}>
          <Path d={`${line} L${total + STEP} ${deep} L0 ${deep}Z`} fill={frost ? mixHex(mixHex(paper, ink, row.tint), sceneColors.snow, 0.3) : mixHex(paper, ink, row.tint)} />
          {row.foam ? <Path d={line} stroke={frost ? sceneColors.snow : paper} strokeOpacity={frost ? 0.95 : 0.55} strokeWidth={row.foam} fill="none" /> : null}
        </Svg>
      </Animated.View>
    </View>
  );
});

/** How far the ship may sail before everything has arrived: it stops short of the lighthouse. */
export function offshore(width: number): number {
  return Math.max(0, 1 - GAP / Math.max(1, width - SHIP - BEYOND));
}

/** Where the ship rests for a `sail` of 0 to 1. */
function berth(width: number, sail: number): number {
  'worklet';
  const start = SHIP / 2;
  return start + (Math.max(start, width - SHIP / 2 - BEYOND) - start) * sail;
}

/**
 * The ride going round while downloads run: across the water, right out of sight and back in from the other side. It
 * never jumps in view: paused it stays where it is, and once everything is in it carries on round to the lighthouse.
 */
export function useCruise({ width, bleed, sail, running, arrived = false, active }: { width: number; bleed: number; sail: Live; running: boolean; arrived?: boolean; active: boolean }) {
  const at = useSharedValue(UNSET);
  const clock = useFrameCallback((frame) => {
    'worklet';
    if (width <= 0) return;
    if (at.value === UNSET) {
      if (!running) return;
      at.value = berth(width, sail.value);
    }
    const out = bleed + SHIP / 2;
    const lap = width + out * 2;
    const step = (Math.min(64, frame.timeSincePreviousFrame ?? 16) * lap) / LAP_MS;
    const goal = berth(width, 1);
    const x = at.value;
    let next = x;
    if (running) next = x + step;
    // Home: faster, forwards, stopping on the berth the first time it gets there.
    else if (arrived && x !== goal) next = x < goal && x + step * 2.5 >= goal ? goal : x + step * 2.5;
    // Paused while out of sight: bring it back into view.
    else if (!arrived && (x < SHIP / 2 || x > width - SHIP / 2)) next = x + step;
    if (next > width + out) next -= lap;
    at.value = next;
  }, false);
  useEffect(() => {
    clock.setActive(active);
    // With motion off it is back to showing the progress.
    if (!active) at.value = UNSET;
  }, [active, clock, at]);
  return at;
}

/**
 * The voyage: the ship sails over the water towards a lighthouse far off (`sail` 0 to 1). Once everything is in, the
 * lamp flares (`lit` 0 to 1). `paper` is the colour behind the drawing, `bleed` how far the water runs past `width` on
 * each side, and `leap` (0 to 1, over and over) makes a fish jump.
 */
export const Voyage = memo(function Voyage({ width, ink, paper, sail, lit, phase, lean, leap, bleed = 0, running = true, scene, at }: { /** The ride's place from `useCruise`, in place of `sail`. */ at?: Live; scene?: ReturnType<typeof sceneOf>; width: number; ink: string; paper: string; sail: Live; lit: Live; phase: Live; lean?: Live; leap?: Live; bleed?: number; running?: boolean }) {
  const mine = useScene();
  const { env, terrain, pal, ride, prop } = scene ?? mine;
  const reduce = useReduceMotion();
  const land = terrain === 'water' ? null : LAND[terrain];
  const rows = land ?? SEA_ROWS;
  const mid = rows.mid;
  // The helicopter lifts a little while the downloads run, and settles on the water when they stop.
  const up = ALOFT.includes(ride) || (ride === 'heli' && running) ? 1 : 0;
  const lift = useSharedValue(up);
  useEffect(() => {
    lift.value = reduce ? up : withTiming(up, { duration: 900 }); // design-exception: a soft take-off and landing
  }, [up, reduce, lift]);
  const { roles, colors, dark } = useTheme();
  const moon = roles?.c ?? colors.accent;
  const ground = groundInk(env, ink);
  const lamp = dark || env === 'night' || env === 'storm' || env === 'galaxy' || env === 'volcano' || env === 'abyss' || env === 'neon';
  const glow = lamp ? moon : undefined;
  const start = SHIP / 2;
  const goal = Math.max(start, width - SHIP / 2 - BEYOND);
  // The landmark is drawn strong, not faded like the far scenery, so it reads at once.
  const far = mixHex(paper, ground, 1);
  const house = Math.max(0, width - HOUSE);
  const tall = (HOUSE * 32) / 24;
  // On land the landmark's foot is planted on the far ridge; on water the far waves hide it.
  const foot = terrain === 'water' ? WATER_FOOT : surfaceAt(rows.back, house + HOUSE / 2, 0) + FOOT[terrain];
  // The landmark's own place, kept the same object from render to render so its scene is not redrawn on every tick.
  const clearFar = useMemo((): [number, number] => [house + bleed - 2, house + bleed + HOUSE - 4], [house, bleed]);
  const ship = useAnimatedStyle(() => {
    const x = at && at.value !== UNSET ? at.value : start + (goal - start) * sail.value;
    const turn = land ? 0 : phase.value;
    const slope = Math.cos(((Math.PI * 2) / mid.length) * x - turn);
    const pose = boatPose(ride, phase.value, running);
    // In the air it holds level above the water instead of riding the swell.
    const air = lift.value;
    const y = surfaceAt(mid, x, turn) * (1 - air) + (mid.y - HOVER) * air;
    return { transform: [{ translateX: x - SHIP / 2 }, { translateY: y + (land ? 1 : DRAFT) - (SHIP * KEEL) / 24 + pose.dy }, { rotateZ: `${(lean ? lean.value : 0) - slope * (land ? (mid.swell ? 7 : 0) : 4) * (1 - air) + (land ? 0 : pose.rot)}deg` }] };
  }, [ride, running, width, goal, land, mid, at]);
  const craft = <Craft id={ride} size={SHIP} ink={ink} paper={paper} phase={phase} running={running && !reduce} />;
  const beam = useAnimatedStyle(() => ({ opacity: 0.15 + 0.35 * Math.max(0, Math.sin(phase.value)) + 0.45 * Math.max(0, lit.value - FALL) * 2 }));
  // What the pal does: fly, swim at the surface, breach the water, or walk the far ridge. Only fish leave the water.
  // The shark never leaves the water: only its back and fin show above the near row.
  const mode: 'air' | 'breach' | 'float' | 'fin' | 'walk' =
    env === 'skyisle' || PAL_AIR.includes(pal) ? 'air' : pal === 'shark' ? 'fin' : PAL_BREACH.includes(pal) ? 'breach' : PAL_FLOAT.includes(pal) ? 'float' : 'walk';
  const ridge = terrain === 'water' ? rows.back.y + 2 : rows.back.y + FOOT[terrain];
  const friend = useAnimatedStyle(() => {
    const t = leap ? leap.value : 0;
    // Life in them comes from three things at once: where they go, how they tilt and how their body squashes.
    const beat = t * Math.PI * 2;
    if (mode === 'air') {
      const x = width * (-0.08 + 1.16 * t);
      const y = (env === 'skyisle' ? 10 : 8) + 4 * Math.sin(beat * 3) + 1.5 * Math.sin(beat * 11);
      // Wings: a few quick beats, then a glide.
      const gliding = Math.sin(beat * 5) > 0.4;
      const wings = gliding ? 1 : 1 - 0.22 * Math.abs(Math.sin(beat * 40));
      const rot = Math.cos(beat * 3) * (pal === 'butterfly' ? 10 : 6);
      return { opacity: 1, transform: [{ translateX: x }, { translateY: y }, { rotateZ: `${rot}deg` }, { scaleX: 1 }, { scaleY: wings }] };
    }
    if (mode === 'float') {
      const x = width * (0.08 + 0.84 * t);
      const y = (pal === 'jelly' ? FRONT.y - 24 : FRONT.y - 16) + 4 * Math.sin(beat * 4);
      const pulse = 0.08 * Math.sin(beat * 14);
      return { opacity: 1, transform: [{ translateX: x }, { translateY: y }, { rotateZ: `${5 * Math.sin(beat * 7)}deg` }, { scaleX: 1 - pulse }, { scaleY: 1 + pulse }] };
    }
    if (mode === 'fin') {
      const x = width * (0.08 + 0.84 * t);
      const y = FRONT.y - PAL_H * 0.5 + 1.5 * Math.sin(beat * 9);
      return { opacity: 1, transform: [{ translateX: x }, { translateY: y }, { rotateZ: `${3 * Math.sin(beat * 12)}deg` }, { scaleX: 1 }, { scaleY: 1 }] };
    }
    if (mode === 'breach') {
      // Up out of the water and back in: nose up on the way out, down on the way in.
      const u = t / LEAP_SHARE;
      const x = width * (sail.value > 0.5 ? 0.22 : 0.62) + 46 * u;
      const y = FRONT.y - PAL_H + 8 - 30 * 4 * u * (1 - u);
      return { opacity: u > 0 && u < 1 ? 1 : 0, transform: [{ translateX: x }, { translateY: y }, { rotateZ: `${(0.5 - u) * 90}deg` }, { scaleX: 1 }, { scaleY: 1 }] };
    }
    // On the ground: out along the far ridge and back in four legs, stopping after each to look about and breathe.
    const leg = (t * 4) % 4;
    const n = Math.floor(leg);
    const u = Math.min(1, (leg - n) / 0.7);
    const gone = (n % 2) + (n % 2 ? -1 : 1) * u * u * (3 - 2 * u);
    const walking = leg - n < 0.7;
    const x = width * (0.08 + 0.8 * gone);
    const hop = pal === 'frog' || pal === 'rabbit' ? 3.2 : 1.2;
    const step = walking ? Math.abs(Math.sin(u * Math.PI * (pal === 'frog' ? 4 : 9))) : 0;
    const breath = walking ? 0 : 0.06 * Math.sin(beat * 28);
    const y = ridge - PAL_H - step * hop;
    return { opacity: 1, transform: [{ translateX: x }, { translateY: y }, { rotateZ: '0deg' }, { scaleX: n % 2 ? -1 : 1 }, { scaleY: 1 + breath }] };
  }, [pal, mode, width, ridge, env]);
  const breeze = useAnimatedStyle(() => ({ transform: [{ translateX: 6 * Math.sin(phase.value) }] }));
  // The back rows stop just under the front one, which covers the rest.
  const under = FRONT.y + 8;
  const ice = terrain === 'snow';
  const puffs = terrain === 'cloud';
  // Water and clouds slide by; ground holds still.
  const still = !!land && !puffs;
  const across = width + bleed * 2;
  return (
    <View style={{ width, height: SEA_HEIGHT }}>
      <View style={[styles.layer, { left: -bleed }]} pointerEvents="none">
        <Sky env={env} width={width + bleed * 2} ink={ink} moon={moon} phase={phase} lit={lit} />
      </View>
      <Row row={rows.back} width={width} bleed={bleed} ink={ground} paper={paper} phase={phase} deep={under} still={still} frost={ice} puffs={puffs} />
      <View style={[styles.water, { left: -bleed, width: across, height: SEA_HEIGHT }]} pointerEvents="none">
        <Surroundings env={env} layer="far" width={across} height={SEA_HEIGHT} ground={ground} paper={paper} clear={clearFar} />
      </View>
      {/* After the far scenery, so nothing is ever drawn in front of it. */}
      {lamp && prop === 'lighthouse' ? (
        <Animated.View style={[styles.layer, { left: house + HOUSE / 2 - BEAM, top: foot - tall + (HOUSE * 8.6) / 24 - 9 }, beam]}>
          {/* Light thins out with distance: bright at the lamp, gone at the far end. */}
          <Svg width={BEAM} height={18}>
            <Defs>
              <LinearGradient id="wvBeam" x1="1" y1="0" x2="0" y2="0">
                <Stop offset="0" stopColor={moon} stopOpacity={0.9} />
                <Stop offset="1" stopColor={moon} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={`M${BEAM} 7.6Q${BEAM / 2} 4 0 0Q8 9 0 18Q${BEAM / 2} 14 ${BEAM} 10.4Z`} fill="url(#wvBeam)" />
          </Svg>
        </Animated.View>
      ) : null}
      <View style={[styles.layer, { left: house, top: foot - tall }]}>
        <Svg width={HOUSE} height={tall} viewBox="0 0 24 32">
          {/* A halo in two steps: a landmark reads as the goal, not as background. */}
          <Circle cx={12} cy={18} r={16} fill={glow ?? SUN} fillOpacity={0.16} />
          <Circle cx={12} cy={18} r={11} fill={glow ?? SUN} fillOpacity={0.2} />
          <PropArt id={prop} far={far} paper={paper} glow={glow} />
        </Svg>
      </View>
      {/* Clipped at the water's ends, so a lap ends out of sight. */}
      <View style={[styles.water, { left: -bleed, top: -HEAD, width: across, height: SEA_HEIGHT + HEAD }]} pointerEvents="none">
        <View style={[styles.layer, { left: bleed, top: HEAD }]}>
          <Animated.View style={[styles.layer, styles.ship, ship]}>
            {/* Crystal and reef skies are nearly the ride's own colour: a pale glow keeps it clear. */}
            {terrain === 'space' || terrain === 'deep' ? (
              <Svg width={SHIP} height={SHIP} style={styles.layer}>
                <Circle cx={SHIP / 2} cy={SHIP / 2} r={SHIP / 2} fill={sceneColors.snow} fillOpacity={0.3} />
                <Circle cx={SHIP / 2} cy={SHIP / 2} r={SHIP * 0.38} fill={sceneColors.snow} fillOpacity={0.6} />
              </Svg>
            ) : null}
            {craft}
          </Animated.View>
        </View>
      </View>
      <Row row={rows.mid} width={width} bleed={bleed} ink={ground} paper={paper} phase={phase} deep={under} still={still} frost={ice} puffs={puffs} />
      <Row row={rows.front} width={width} bleed={bleed} ink={ground} paper={paper} phase={phase} deep={SEA_HEIGHT + SKIRT} still={still} frost={ice} puffs={puffs} />
      <View style={[styles.water, { left: -bleed, width: across, height: SEA_HEIGHT + SKIRT }]} pointerEvents="none">
        <Dressing env={env} width={across} bleed={bleed} height={SEA_HEIGHT + SKIRT} front={rows.front} mid={mid} color={mixHex(paper, ground, rows.front.tint + 0.18)} paper={paper} phase={phase} />
      </View>
      {ice ? (
        // The ride's own reflection in the ice.
        <View style={[styles.water, { left: -bleed, width: across, height: SEA_HEIGHT }]} pointerEvents="none">
          <View style={[styles.layer, { left: bleed }]}>
            <Animated.View style={[styles.layer, styles.ship, styles.mirror, ship]}>
              <View style={styles.flipped}>
                <Svg width={SHIP} height={SHIP} viewBox="0 0 24 24">
                  <BoatArt id={ride} ink={ink} paper={paper} />
                </Svg>
              </View>
            </Animated.View>
          </View>
        </View>
      ) : null}
      <View style={[styles.water, { left: -bleed, width: across, height: SEA_HEIGHT + SKIRT }]} pointerEvents="none">
        <Surroundings env={env} layer="near" width={across} height={SEA_HEIGHT + SKIRT} ground={ground} paper={paper} />
      </View>
      <Animated.View style={[styles.layer, { left: -bleed }, breeze]} pointerEvents="none">
        <Surroundings env={env} layer="sky" width={across} height={32} ground={ground} paper={paper} />
      </Animated.View>
      {leap ? (
        <View style={[styles.water, { left: 0, width, height: FRONT.y + 2 }]} pointerEvents="none">
          <Animated.View style={[styles.layer, friend]}>
            <PalArt id={pal} color={pal === 'jelly' ? moon : ink} paper={paper} />
          </Animated.View>
        </View>
      ) : null}
      {FALLS[env] && !reduce ? (
        <View style={[styles.water, { left: -bleed, width: across, height: SEA_HEIGHT }]} pointerEvents="none">
          <Falling env={env} width={across} phase={phase} />
        </View>
      ) : null}
    </View>
  );
});

/**
 * The ship ticket's voyage. How far the ship has sailed is the real progress of the downloads. When everything has arrived
 * it comes in to the lighthouse and the lamp flares.
 */
export function SailStrip({ progress, ink, paper, running, arrived }: { progress: number; ink: string; paper: string; running: boolean; arrived: boolean }) {
  const reduce = useReduceMotion();
  const { roles, colors } = useTheme();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  // A tablet draws the same sea bigger, so waves, ride and landmark keep their shape instead of stretching thin.
  const k = useResponsive().tablet ? TABLET_SCALE : 1;
  const across = width / k;
  const inner = Math.max(0, across - EDGE * 2);
  const amount = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const phase = useSharedValue(0);
  const sail = useSharedValue(0);
  const lit = useSharedValue(0);
  const leap = useSharedValue(0);
  // The burst is for a voyage that was watched: not for opening the app on downloads that finished long ago.
  const burst = useSharedValue(0);
  const sailed = useRef(false);
  useEffect(() => {
    if (!arrived) {
      if (running) sailed.current = true;
      return;
    }
    if (!sailed.current) return;
    sailed.current = false;
    if (reduce) return;
    burst.value = 0;
    burst.value = withDelay(820, withTiming(1, { duration: BURST_MS, easing: Easing.out(Easing.quad) })); // design-exception: once the ship is in
  }, [arrived, running, reduce, burst]);
  const pace = running ? 2600 : 4200; // design-exception: rolls quicker while downloading

  const clock = useFrameCallback((frame) => {
    'worklet';
    phase.value = ((frame.timestamp % pace) / pace) * Math.PI * 2;
    leap.value = (frame.timestamp % LEAP_EVERY) / LEAP_EVERY;
  }, false);
  useEffect(() => {
    clock.setActive(focused && !reduce);
  }, [focused, reduce, clock]);
  // Progress is read to half a percent: each download tick used to restart the sail's ease, which showed as a stutter.
  const reading = Math.round(amount * 200) / 200;
  useEffect(() => {
    const to = arrived ? 1 : reading * offshore(inner);
    sail.value = reduce ? to : withTiming(to, { duration: 900 }); // design-exception: eases to each progress reading
  }, [reading, arrived, inner, reduce, sail]);
  useEffect(() => {
    if (reduce) lit.value = arrived ? 1 : 0;
    else lit.value = arrived ? withDelay(820, withTiming(1, { duration: 900, easing: Easing.linear })) : withTiming(0, { duration: 260 }); // design-exception: once the ship is in
  }, [arrived, reduce, lit]);

  const at = useCruise({ width: inner, bleed: EDGE, sail, running, arrived, active: focused && !reduce });

  return (
    <View style={[styles.room, { height: SEA_HEIGHT * k, marginBottom: 4 * k }]} pointerEvents="none" onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
    <View style={[styles.strip, k === 1 ? null : { width: across, transform: [{ scale: k }], transformOrigin: 'top left' }]}>
      {inner > 0 ? <Voyage at={at} width={inner} running={running} bleed={EDGE} ink={ink} paper={paper} sail={sail} lit={lit} phase={phase} leap={running && !reduce ? leap : undefined} /> : null}
      {inner > 0 && !reduce
        ? Array.from({ length: BITS }, (_, i) => (
            <Bit key={i} i={i} burst={burst} left={EDGE + inner - HOUSE / 2} fill={[roles?.a, roles?.b, roles?.c][i % 3] ?? colors.accent} />
          ))
        : null}
    </View>
    </View>
  );
}

/** One shape of the docking burst, flying out from the lighthouse and falling back. */
function Bit({ i, burst, left, fill }: { i: number; burst: Live; left: number; fill: string }) {
  // A fan upward and out to the left, where there is room.
  const angle = Math.PI * (0.45 + (0.65 * i) / (BITS - 1));
  const far = 70 + ((i * 37) % 60); // design-exception: uneven spread
  const fly = useAnimatedStyle(() => {
    const u = burst.value;
    return {
      opacity: u > 0 && u < 1 ? 1 - u * u : 0,
      transform: [{ translateX: Math.cos(angle) * far * u }, { translateY: -Math.sin(angle) * far * u + 50 * u * u }, { rotateZ: `${u * (i % 2 ? 220 : -220)}deg` }, { scale: 0.5 + u }],
    };
  });
  return (
    <Animated.View style={[styles.layer, { left, top: 4 }, fly]} pointerEvents="none">
      <SoftShape kind={(['burst', 'flower', 'circle'] as const)[i % 3]} size={12} fill={fill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  room: { alignSelf: 'stretch' }, // its margin keeps the sea clear of the perforation
  strip: { height: SEA_HEIGHT, paddingHorizontal: EDGE },
  layer: { position: 'absolute', left: 0, top: 0 },
  ship: { transformOrigin: 'bottom' },
  mirror: { opacity: 0.16 },
  flipped: { transform: [{ translateY: SHIP * ((2 * KEEL) / 24 - 1) }, { scaleY: -1 }] },
  water: { position: 'absolute', top: 0, overflow: 'hidden' },
});

/** The strip with its props compared by value, so a telemetry tick on the screen above does not re-render the whole voyage. */
export const SailStripMemo = memo(SailStrip);
