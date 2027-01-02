/** The drawings for each environment: its sky and weather, the landmark, the pal. What exists and what unlocks it is in utils/stats/gear.ts. */
import React, { memo, useId, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { mixHex, SUN } from '../../constants/expressivePalette';
import { groundTints, sceneColors as S } from '../../constants/theme';
import { envById, envOf, propOf, type EnvId, type Loadout, type PalId, type PropId } from '../../utils/stats/gear';
import { useBoat, type BoatId } from '../../utils/prefs/extras';
import { useLoadout } from '../../utils/prefs/profile';
import { PAL_ART, PROP_ART } from './sceneArt';
import { SCENERY, SHAPES, TILE, fitPath, type Item, type Line, type Shape, type Tone } from './sceneryArt';

type Live = { readonly value: number };

/** A world and everything that follows from it: its ground, its pal, the ride and landmark kept for it. */
export function sceneOf(loadout: Loadout, boat: BoatId, env: EnvId) {
  const { terrain, pal } = envById(env);
  const ride: BoatId = terrain === 'water' ? boat : loadout[terrain];
  return { env, terrain, pal, ride, prop: propOf(loadout, env) };
}

/** The scene in use. */
export function useScene() {
  const { dark } = useTheme();
  const boat = useBoat();
  const loadout = useLoadout();
  return sceneOf(loadout, boat, envOf(loadout, dark));
}

/** The colour of each world's sky, for pictures of it. */
export function skyOf(env: EnvId, base: string): string {
  if (env === 'day') return mixHex(base, SUN, 0.16);
  if (env === 'night') return mixHex(base, S.night, 0.45);
  if (env === 'sunset') return mixHex(base, S.sunset[1], 0.6);
  if (env === 'storm') return mixHex(base, S.storm[1], 0.65);
  if (env === 'sunny') return mixHex(base, S.sunny, 0.75);
  if (env === 'snow') return mixHex(base, S.ice, 0.55);
  if (env === 'grass') return mixHex(base, S.meadow, 0.6);
  if (env === 'autumn') return mixHex(base, S.autumn[0], 0.55);
  if (env === 'forest') return mixHex(base, S.woods, 0.5);
  if (env === 'swamp') return mixHex(base, S.swamp, 0.55);
  if (env === 'galaxy') return mixHex(base, S.violet, 0.78);
  if (env === 'volcano') return mixHex(mixHex(base, S.obsidian, 0.6), S.ember, 0.28);
  if (env === 'abyss') return mixHex(base, S.deep, 0.8);
  if (env === 'skyisle') return mixHex(base, S.glass, 0.62);
  if (env === 'neon') return mixHex(base, S.glass, 0.6);
  return mixHex(base, S.desert[0], 0.5);
}

/** The colour the ground is mixed from: the theme's ink, leaning towards the environment. */
export function groundInk(env: EnvId, ink: string): string {
  if (env === 'day') return ink;
  const [tint, much] = groundTints[env];
  return mixHex(ink, tint, much);
}
export const useGround = (ink: string): string => groundInk(useScene().env, ink);

export const SKY_H = 44; // design-exception: sky above the waterline
const MOON = 'M14 3A9 9 0 1 0 21 17A7.5 7.5 0 0 1 14 3Z';
const STARS: readonly [number, number, number][] = [[0.03, 16, 1.2], [0.08, 7, 0.9], [0.14, 21, 1], [0.2, 4, 1.6], [0.25, 12, 0.8], [0.31, 19, 1], [0.36, 9, 1.1], [0.41, 23, 0.8], [0.44, 8, 1.3], [0.5, 15, 0.9], [0.57, 17, 1], [0.61, 5, 1.2], [0.66, 3, 1.5], [0.71, 22, 0.9], [0.76, 14, 1.1], [0.81, 9, 0.8], [0.88, 6, 1], [0.93, 20, 1.3], [0.97, 11, 0.9]];
const RAIN: readonly [number, number][] = [[0.04, 19], [0.08, 20], [0.13, 24], [0.16, 26], [0.22, 17], [0.27, 18], [0.33, 23], [0.38, 28], [0.45, 20], [0.52, 21], [0.58, 25], [0.63, 27], [0.69, 18], [0.74, 19], [0.8, 26], [0.86, 25], [0.91, 16], [0.94, 17], [0.98, 22]];
const FLAKES: readonly [number, number, number][] = [[0.02, 6, 1.6], [0.06, 16, 1], [0.1, 30, 1.3], [0.13, 26, 1.1], [0.18, 4, 1.4], [0.22, 14, 1.4], [0.26, 38, 1], [0.31, 34, 1], [0.35, 20, 1.2], [0.4, 4, 1.3], [0.45, 28, 1.5], [0.49, 22, 1.7], [0.53, 9, 1], [0.57, 36, 1.1], [0.62, 18, 1.4], [0.66, 10, 1.5], [0.7, 26, 1.1], [0.75, 30, 1.2], [0.79, 14, 1.6], [0.83, 2, 1], [0.87, 22, 1.2], [0.9, 18, 1.6], [0.94, 8, 1.3], [0.97, 32, 1.2]];
const cloud = (x: number, y: number) => `M${x} ${y}a6 6 0 0 1 6-6a9 9 0 0 1 16-1a7 7 0 0 1 8 7Z`;

/** A sun that breathes slowly and swells when the ship gets in. */
function Sun({ x, y, r, color, phase, lit }: { x: number; y: number; r: number; color: string; phase: Live; lit?: Live }) {
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.05 * Math.sin(phase.value) + 0.25 * (lit?.value ?? 0) }] }));
  const d = r * 3.5;
  return (
    <Animated.View style={[styles.layer, { left: x - d / 2, top: y - d / 2, width: d, height: d }, pulse]}>
      <Svg width={d} height={d}>
        <Circle cx={d / 2} cy={d / 2} r={r * 1.65} fill={color} fillOpacity={0.28} />
        <Circle cx={d / 2} cy={d / 2} r={r} fill={color} />
      </Svg>
    </Animated.View>
  );
}

/** How far the colour of the sky reaches above everything else in it, so that it has room to fade in. */
const RISE_UP = 30; // design-exception: sky fade headroom
/** Each world's colour of sky, top to bottom, as colour and strength. */
const WASHES: Partial<Record<EnvId, readonly (readonly [string, number])[]>> = {
  night: [[S.night, 0], [S.night, 0.3]],
  sunset: [[S.sunset[0], 0], [S.sunset[0], 0.32], [S.sunset[1], 0.62]],
  sunny: [[S.sunny, 0.05], [S.sunny, 0.45]],
  snow: [[S.night, 0.1], [S.ice, 0.45]],
  grass: [[S.meadow, 0.08], [S.meadow, 0.45]],
  autumn: [[S.autumn[0], 0.05], [S.autumn[1], 0.4]],
  forest: [[S.woods, 0.05], [S.woods, 0.4]],
  swamp: [[S.swamp, 0.1], [S.swamp, 0.5]],
  galaxy: [[S.violet, 0.2], [S.nebula[0], 0.35], [S.crystal, 0.45]],
  volcano: [[S.obsidian, 0.45], [S.ember, 0.3], [S.warm, 0.38]],
  abyss: [[S.deep, 0.45], [S.glow, 0.16], [S.deep, 0.82]],
  skyisle: [[S.sunny, 0.16], [S.glass, 0.34], [S.dawn[1], 0.5]],
  neon: [[S.glass, 0.18], [S.sand, 0.34], [S.sunny, 0.5]],
  desert: [[S.desert[0], 0], [S.desert[0], 0.32], [S.desert[1], 0.4]],
};

/** The colour of the sky: from nothing, gently, so it never looks as if it stops somewhere. */
function Wash({ id, width, colors }: { id: string; width: number; colors: readonly (readonly [string, number])[] }) {
  const [first, strength] = colors[0];
  const stops = [[first, 0, 0] as const, [first, strength * 0.25, 0.35] as const, ...colors.map(([c, o], i) => [c, o, 0.6 + (0.4 * i) / (colors.length - 1)] as const)];
  return (
    <Svg width={width} height={SKY_H + RISE_UP} style={[styles.layer, { top: -RISE_UP }]}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([c, o, at], i) => (
            <Stop key={i} offset={`${at}`} stopColor={c} stopOpacity={o} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width={width} height={SKY_H + RISE_UP} fill={`url(#${id})`} />
    </Svg>
  );
}

/** Stars in two groups that take turns to shine. */
function Stars({ width, color, early, late }: { width: number; color: string; early: object; late: object }) {
  return (
    <>
      {[early, late].map((blink, group) => (
        <Animated.View key={group} style={[styles.layer, styles.stars, blink]}>
          <Svg width={width} height={24}>
            {STARS.filter((_, i) => i % 2 === group).map(([x, y, r]) => (
              <Circle key={x} cx={x * width} cy={y} r={r} fill={color} />
            ))}
          </Svg>
        </Animated.View>
      ))}
    </>
  );
}

/** Far pines along the horizon, every other one shorter. */
function treeline(width: number): string {
  let d = '';
  for (let x = -4, i = 0; x < width; x += 13, i++) {
    const tall = 9 + ((i * 7) % 11);
    d += `M${x} ${SKY_H}l6 ${-tall * 0.55}l-2 0l4 ${-tall * 0.45}l4 ${tall * 0.45}l-2 0l6 ${tall * 0.55}Z`;
  }
  return d;
}

/** A ribbon of northern light across the sky. */
const ribbon = (width: number, y: number, depth: number) =>
  `M0 ${y}C${width * 0.2} ${y - 12} ${width * 0.34} ${y + 10} ${width * 0.52} ${y}S${width * 0.82} ${y - 10} ${width} ${y - 2}v${depth}C${width * 0.82} ${y - 10 + depth} ${width * 0.7} ${y - 6 + depth} ${width * 0.52} ${y + depth}S${width * 0.2} ${y - 6 + depth} 0 ${y + depth}Z`;

/** What is behind the ground: the light, the sun or moon, the weather. It starts 10 above the scene. */
export const Sky = memo(function Sky({ env, width, ink, moon, phase, lit }: { env: EnvId; width: number; ink: string; moon: string; phase: Live; lit?: Live }) {
  const uid = `sky${useId().replace(/:/g, '')}`;
  const early = useAnimatedStyle(() => ({ opacity: 0.55 + 0.35 * Math.sin(phase.value) }));
  const late = useAnimatedStyle(() => ({ opacity: 0.55 - 0.35 * Math.sin(phase.value) }));
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: 5 * Math.sin(phase.value) }] }));
  // Lightning: a quick double blink once each turn of the swell.
  const flash = useAnimatedStyle(() => ({ opacity: Math.sin(phase.value) > 0.93 && Math.sin(phase.value * 14) > 0 ? 1 : 0 }));
  const wash = WASHES[env];
  return (
    <Animated.View style={[styles.layer, { width, height: SKY_H, top: -10 }]} pointerEvents="none">
      {wash ? <Wash id={uid} width={width} colors={wash} /> : null}
      {env === 'night' ? (
        <>
          <Stars width={width} color={ink} early={early} late={late} />
          <Svg width={22} height={22} viewBox="0 0 24 24" style={{ position: 'absolute', left: width * 0.1, top: 6 }}>
            <Path d={MOON} fill={moon} />
          </Svg>
        </>
      ) : null}
      {env === 'day' ? <Sun x={width * 0.13} y={18} r={8} color={SUN} phase={phase} lit={lit} /> : null}
      {env === 'sunset' ? (
        <>
          <Svg width={width} height={SKY_H}>
            <Circle cx={width * 0.66} cy={SKY_H - 8} r={18} fill={S.sunset[2]} />
            <Path d={`M${width * 0.66 - 19} ${SKY_H - 16}h38M${width * 0.66 - 19} ${SKY_H - 11}h38`} stroke={S.sunset[1]} strokeWidth={1.6} />
          </Svg>
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`${cloud(width * 0.08, 14)}${cloud(width * 0.4, 9)}${cloud(width * 0.74, 16)}${cloud(width * 0.9, 8)}`} fill={S.sunset[0]} fillOpacity={0.5} />
              <Path d={`M${width * 0.06} 24h${width * 0.2}M${width * 0.5} 30h${width * 0.24}M${width * 0.78} 13h${width * 0.16}`} stroke={S.sunset[1]} strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
            </Svg>
          </Animated.View>
        </>
      ) : null}
      {env === 'storm' ? (
        <>
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`${cloud(width * 0.08, 16)}${cloud(width * 0.44, 12)}${cloud(width * 0.68, 15)}`} fill={S.storm[0]} />
              <Path d={cloud(width * 0.13, 19)} fill={S.storm[1]} />
              <Path d={RAIN.map(([x, y]) => `M${x * width} ${y}l-3 7`).join('')} stroke={S.storm[1]} strokeWidth={1.4} strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.layer, flash]}>
            <Svg width={width} height={SKY_H}>
              <Path d={`M${width * 0.13 + 14} 17l-6 10h5l-4 11l11-14h-6l5-7Z`} fill={S.storm[2]} />
            </Svg>
          </Animated.View>
        </>
      ) : null}
      {env === 'sunny' ? (
        <>
          <Svg width={width} height={SKY_H} style={styles.layer}>
            {S.rainbow.map((c, i) => (
              <Path key={c} d={`M${width * 0.56 + i * 3} ${SKY_H}a${36 - i * 3} ${36 - i * 3} 0 0 1 ${72 - i * 6} 0`} stroke={c} strokeOpacity={0.5} strokeWidth={3} fill="none" />
            ))}
          </Svg>
          <Sun x={width * 0.13} y={16} r={9} color={SUN} phase={phase} lit={lit} />
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`${cloud(width * 0.3, 15)}${cloud(width * 0.62, 10)}${cloud(width * 0.86, 18)}`} fill={S.snow} fillOpacity={0.9} />
              <Path d={`${cloud(width * 0.18, 24)}`} fill={S.snow} fillOpacity={0.6} />
            </Svg>
          </Animated.View>
        </>
      ) : null}
      {env === 'snow' ? (
        <>
          <Stars width={width} color={S.snow} early={early} late={late} />
          <Animated.View style={[styles.layer, drift]}>
            <Svg width={width} height={SKY_H}>
              <Path d={ribbon(width, 14, 11)} fill={S.aurora[0]} fillOpacity={0.5} />
              <Path d={ribbon(width, 24, 8)} fill={S.aurora[1]} fillOpacity={0.4} />
            </Svg>
          </Animated.View>
          <Sun x={width * 0.13} y={18} r={6} color={S.snow} phase={phase} lit={lit} />
        </>
      ) : null}
      {env === 'grass' || env === 'autumn' ? (
        <>
          <Sun x={width * 0.13} y={env === 'autumn' ? 24 : 17} r={env === 'autumn' ? 10 : 8} color={env === 'autumn' ? S.autumn[0] : SUN} phase={phase} lit={lit} />
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`${cloud(width * 0.34, 17)}${cloud(width * 0.7, 13)}`} fill={S.snow} fillOpacity={env === 'autumn' ? 0.55 : 0.85} />
            </Svg>
          </Animated.View>
        </>
      ) : null}
      {env === 'forest' ? (
        <>
          <Sun x={width * 0.13} y={14} r={6} color={SUN} phase={phase} lit={lit} />
          <Svg width={width} height={SKY_H} style={styles.layer}>
            <Path d={treeline(width)} fill={groundInk('forest', ink)} fillOpacity={0.3} />
          </Svg>
        </>
      ) : null}
      {env === 'swamp' ? (
        <>
          <Sun x={width * 0.13} y={18} r={7} color={S.sand} phase={phase} lit={lit} />
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`M${width * 0.04} 28h${width * 0.3}M${width * 0.46} 33h${width * 0.36}M${width * 0.22} 39h${width * 0.34}`} stroke={S.snow} strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <Stars width={width} color={S.warm} early={early} late={late} />
        </>
      ) : null}
      {env === 'galaxy' ? (
        <>
          <Animated.View style={[styles.layer, drift]}>
            <Svg width={width} height={SKY_H}>
              <Path d={ribbon(width, 11, 10)} fill={S.violet} fillOpacity={0.42} />
              <Path d={ribbon(width, 20, 7)} fill={S.crystal} fillOpacity={0.32} />
            </Svg>
          </Animated.View>
          <Svg width={width} height={SKY_H} style={styles.layer}>
            {/* far crystal ridges and a faceted violet moon */}
            <Path d={`M0 ${SKY_H}L${width * 0.1} ${SKY_H - 9}L${width * 0.16} ${SKY_H - 4}L${width * 0.24} ${SKY_H - 13}L${width * 0.3} ${SKY_H}Z`} fill={S.violet} fillOpacity={0.4} />
            <Path d={`M${width * 0.72} ${SKY_H}L${width * 0.8} ${SKY_H - 12}L${width * 0.86} ${SKY_H - 5}L${width * 0.93} ${SKY_H - 10}L${width} ${SKY_H}Z`} fill={S.violet} fillOpacity={0.4} />
            <Path d={`M${width * 0.78} 13L${width * 0.8} 4L${width * 0.83} 10L${width * 0.81} 16ZM${width * 0.78} 13L${width * 0.81} 16L${width * 0.806} 22Z`} fill={S.crystal} fillOpacity={0.85} />
            <Path d={`M${width * 0.8} 4L${width * 0.83} 10L${width * 0.81} 8Z`} fill={S.snow} fillOpacity={0.6} />
            <Circle cx={width * 0.14} cy={11} r={4.4} fill={S.crystal} fillOpacity={0.8} />
            <Circle cx={width * 0.14} cy={11} r={2} fill={S.snow} fillOpacity={0.55} />
            <Path d={`M${width * 0.56} ${SKY_H - 2}l3-10l2.6 10ZM${width * 0.6} ${SKY_H - 2}l2-7l1.8 7Z`} fill={S.crystal} fillOpacity={0.5} />
          </Svg>
          <Stars width={width} color={S.snow} early={early} late={late} />
        </>
      ) : null}
      {env === 'volcano' ? (
        <>
          <Svg width={width} height={SKY_H} style={styles.layer}>
            <Path d={`M0 ${SKY_H}L${width * 0.08} ${SKY_H - 10}L${width * 0.15} ${SKY_H - 4}L${width * 0.24} ${SKY_H - 16}L${width * 0.32} ${SKY_H - 6}L${width * 0.4} ${SKY_H}Z`} fill={groundInk('volcano', ink)} fillOpacity={0.75} />
            <Path d={`M${width * 0.7} ${SKY_H}L${width * 0.78} ${SKY_H - 11}L${width * 0.84} ${SKY_H - 5}L${width * 0.93} ${SKY_H - 14}L${width} ${SKY_H}Z`} fill={groundInk('volcano', ink)} fillOpacity={0.7} />
            <Path d={`M${width * 0.78} ${SKY_H}l6-12l2 4l2-8l6 16Z`} fill={S.ember} fillOpacity={0.7} />
            <Path d={`M${width * 0.24} ${SKY_H - 16}l3 5l-2 1l3 10`} stroke={S.ember} strokeWidth={1.8} fill="none" strokeLinecap="round" />
            <Circle cx={width * 0.52} cy={SKY_H - 11} r={11} fill={S.ember} fillOpacity={0.7} />
            <Circle cx={width * 0.52} cy={SKY_H - 11} r={7} fill={S.warm} fillOpacity={0.75} />
          </Svg>
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`${cloud(width * 0.06, 12)}${cloud(width * 0.4, 8)}${cloud(width * 0.68, 9)}${cloud(width * 0.84, 14)}`} fill={S.obsidian} fillOpacity={0.72} />
              <Path d={`${cloud(width * 0.2, 16)}`} fill={S.ash} fillOpacity={0.4} />
              <Path d={[[0.12, 16], [0.2, 22], [0.33, 14], [0.45, 20], [0.58, 16], [0.66, 24], [0.78, 15], [0.9, 21]].map(([x, y]) => `M${x * width} ${y}l-1.6 4`).join('')} stroke={S.warm} strokeWidth={1.4} strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.layer, flash]}>
            <Svg width={width} height={SKY_H}>
              <Path d={`M${width * 0.3} ${SKY_H - 14}l-4 9h3.4l-2.4 9l8-11h-4.4l3.4-7Z`} fill={S.lava[1]} />
            </Svg>
          </Animated.View>
        </>
      ) : null}
      {env === 'abyss' ? (
        <>
          {/* light falling from the surface */}
          <Animated.View style={[styles.layer, drift]}>
            <Svg width={width} height={SKY_H}>
              <Defs>
                <LinearGradient id={`${uid}b`} x1="0" y1="0" x2="0" y2={SKY_H} gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor={S.crystal} stopOpacity={0.35} />
                  <Stop offset="1" stopColor={S.glow} stopOpacity={0.06} />
                </LinearGradient>
              </Defs>
              <Path d={[0.08, 0.26, 0.48, 0.7, 0.9].map((x, i) => `M${x * width} 0h${10 + i * 2}L${x * width - 22} ${SKY_H}h-${10 + i * 3}Z`).join('')} fill={`url(#${uid}b)`} />
            </Svg>
          </Animated.View>
          <Svg width={width} height={SKY_H} style={styles.layer}>
            <Path d={`M${width * 0.3} 0q4 6 0 12M${width * 0.6} 0q4 5 0 10M${width * 0.82} 0q4 6 0 12`} stroke={S.glow} strokeOpacity={0.5} strokeWidth={1.2} fill="none" />
            <Circle cx={width * 0.3} cy={13} r={2.4} fill={S.glow} fillOpacity={0.8} />
            <Circle cx={width * 0.6} cy={11} r={2} fill={S.crystal} fillOpacity={0.8} />
            <Circle cx={width * 0.82} cy={13.4} r={2.6} fill={S.glow} fillOpacity={0.8} />
          </Svg>
          <Stars width={width} color={S.glow} early={early} late={late} />
        </>
      ) : null}
      {env === 'skyisle' ? (
        <>
          <Svg width={width} height={SKY_H} style={styles.layer}>
            {S.rainbow.map((c, i) => (
              <Path key={c} d={`M${width * 0.24 + i * 3} ${SKY_H}a${52 - i * 3} ${38 - i * 3} 0 0 1 ${104 - i * 6} 0`} stroke={c} strokeOpacity={0.35} strokeWidth={3} fill="none" />
            ))}
            {/* far floating isles and their falls */}
            <Path d={`M${width * 0.66} 22q6-4 12-2l2-3l2 3q8-2 13 2l-6 3l-4 5l-4-3l-4 3l-3-3Z`} fill={S.violet} fillOpacity={0.38} />
            <Path d={`M${width * 0.72} 28q2 6 0 10M${width * 0.76} 28q2 5 0 9`} stroke={S.water} strokeOpacity={0.65} strokeWidth={1.6} fill="none" strokeLinecap="round" />
            <Path d={`M${width * 0.16} 26q5-3 10-1.4l1.6-2.4l1.6 2.4q7-1.6 11 1.6l-5 2.6l-3 4l-3-2.6l-3 2.6l-2.6-2.8Z`} fill={S.violet} fillOpacity={0.28} />
          </Svg>
          <Sun x={width * 0.88} y={15} r={8} color={SUN} phase={phase} lit={lit} />
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`${cloud(width * 0.04, 16)}${cloud(width * 0.32, 10)}${cloud(width * 0.5, 20)}${cloud(width * 0.72, 12)}`} fill={S.snow} fillOpacity={0.92} />
              <Path d={`${cloud(width * 0.2, 27)}${cloud(width * 0.6, 30)}`} fill={S.glass} fillOpacity={0.7} />
            </Svg>
          </Animated.View>
        </>
      ) : null}
      {env === 'neon' ? (
        <>
          <Svg width={width} height={SKY_H} style={styles.layer}>
            {/* a blinding prism sun over mirror flats */}
            <Circle cx={width * 0.62} cy={18} r={19} fill={S.warm} fillOpacity={0.28} />
            <Path d={`M${width * 0.62} 3L${width * 0.62 + 13} 18L${width * 0.62} 33L${width * 0.62 - 13} 18Z`} fill={S.glass} fillOpacity={0.8} />
            <Path d={`M${width * 0.62} 3L${width * 0.62 + 13} 18L${width * 0.62} 18Z`} fill={S.snow} fillOpacity={0.7} />
            <Path d={`M0 ${SKY_H - 2}h${width}`} stroke={S.ice} strokeOpacity={0.5} strokeWidth={1.2} />
            <Path d={`M${width * 0.14} ${SKY_H - 8}q8-3 16 0t16 0t16 0M${width * 0.44} ${SKY_H - 14}q8-3 16 0t16 0t16 0`} stroke={S.snow} strokeOpacity={0.6} strokeWidth={1.4} fill="none" strokeLinecap="round" />
          </Svg>
          <Stars width={width} color={S.crystal} early={early} late={late} />
        </>
      ) : null}
      {env === 'desert' ? (
        <>
          <Sun x={width * 0.16} y={20} r={11} color={S.desert[1]} phase={phase} lit={lit} />
          {/* heat haze */}
          <Animated.View style={drift}>
            <Svg width={width} height={SKY_H}>
              <Path d={`M${width * 0.3} 30q8-3 16 0t16 0t16 0M${width * 0.55} 24q8-3 16 0t16 0M${width * 0.08} 37q8-3 16 0t16 0`} stroke={S.desert[1]} strokeOpacity={0.45} strokeWidth={1.4} fill="none" strokeLinecap="round" />
            </Svg>
          </Animated.View>
        </>
      ) : null}
    </Animated.View>
  );
});

/** Which worlds have something coming down. */
export const FALLS: Partial<Record<EnvId, string>> = { snow: S.snow, autumn: S.orange, volcano: S.lava[1], abyss: S.glow, skyisle: S.pink, galaxy: S.crystal };

/** Flakes or leaves coming down, embers or bubbles going up. Three copies one above the other, so it never jumps. */
export const Falling = memo(function Falling({ env, width, phase }: { env: EnvId; width: number; phase: Live }) {
  const up = env === 'volcano' || env === 'abyss';
  const fall = useAnimatedStyle(() => ({ transform: [{ translateY: (phase.value / (Math.PI * 2)) * (up ? -40 : 40) }] }), [up]);
  const color = FALLS[env];
  if (!color) return null;
  // Snow falls thick; leaves and petals come one at a time.
  const bits = env === 'snow' || env === 'abyss' ? FLAKES : FLAKES.filter((_, i) => i % 2 === 0);
  return (
    <Animated.View style={[styles.layer, { top: up ? 0 : -40 }, fall]} pointerEvents="none">
      <Svg width={width} height={120}>
        {[0, 40, 80].flatMap((down) =>
          bits.map(([x, y, r], i) =>
            env === 'snow' || env === 'volcano' ? (
              <Circle key={`${down}-${x}`} cx={x * width} cy={y + down} r={r} fill={color} />
            ) : env === 'abyss' ? (
              <Circle key={`${down}-${x}`} cx={x * width} cy={y + down} r={r + 0.6} stroke={color} strokeWidth={0.8} fill="none" />
            ) : (
              <Path key={`${down}-${x}`} d={env === 'autumn' ? 'M-3 0Q0-3 4-1Q1 3-3 0ZM3-1l2-1' : 'M-2.4 0Q0-2.6 2.4-.8Q1.4 2.2-2.4 0Z'} fill={color} stroke={color} strokeWidth={0.5} transform={`translate(${x * width} ${y + down}) rotate(${i * 67}) scale(${0.7 + r * 0.3})`} />
            ),
          ),
        )}
      </Svg>
    </Animated.View>
  );
});

/** The row the dressing sits on, in the voyage's own numbers. */
interface Crest { y: number; swell: number; length: number }

/**
 * What lies on the ground itself: the shine and frost of ice, tufts and flowers on grass, lily pads on the swamp. `x` runs
 * from the left of the water, `bleed` before the voyage's own zero, so it lines up with the rows.
 */
export const Dressing = memo(function Dressing({ env, width, bleed, height, front, mid, color, paper, phase }: { env: EnvId; width: number; bleed: number; height: number; front: Crest; mid: Crest; color: string; paper: string; phase: Live }) {
  const uid = `ice${useId().replace(/:/g, '')}`;
  const early = useAnimatedStyle(() => ({ opacity: 0.5 + 0.5 * Math.sin(phase.value * 2) }));
  const late = useAnimatedStyle(() => ({ opacity: 0.5 - 0.5 * Math.sin(phase.value * 2) }));
  const at = (step: number, from = 0) => Array.from({ length: Math.max(0, Math.ceil((width - from) / step)) }, (_, i) => from + i * step);
  const surface = (x: number) => front.y - front.swell * Math.sin(((Math.PI * 2) / front.length) * (x - bleed));
  const terrain = envById(env).terrain;
  if (terrain === 'snow') {
    const top = mid.y + 1;
    return (
      <>
        <Svg width={width} height={height} style={styles.layer}>
          <Defs>
            <LinearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={S.snow} stopOpacity={0.55} />
              <Stop offset="0.45" stopColor={S.ice} stopOpacity={0.12} />
              <Stop offset="1" stopColor={S.snow} stopOpacity={0.35} />
            </LinearGradient>
          </Defs>
          <Rect y={top} width={width} height={height - top} fill={`url(#${uid})`} />
          {/* slanted glints, a wide one and a thin one beside it */}
          {at(64, 14).map((x) => (
            <Path key={x} d={`M${x + 16} ${top}h13l-22 ${height - top}h-13ZM${x + 36} ${top}h4l-22 ${height - top}h-4Z`} fill={S.snow} fillOpacity={0.3} />
          ))}
          {at(13, 6).map((x, i) => (
            <Circle key={x} cx={x} cy={top + 3 + ((i * 11) % 26)} r={0.8 + (i % 3) * 0.3} fill={S.snow} fillOpacity={0.8} />
          ))}
        </Svg>
        {[early, late].map((blink, group) => (
          <Animated.View key={group} style={[styles.layer, blink]}>
            <Svg width={width} height={height}>
              {at(74, 30 + group * 59).map((x, i) => (
                <Circle key={x} cx={x} cy={top + 8 + ((i * 13 + group * 9) % 22)} r={2} fill={S.snow} />
              ))}
            </Svg>
          </Animated.View>
        ))}
      </>
    );
  }
  if (terrain === 'grass') {
    const bloom = env === 'grass' ? [S.snow, S.warm] : env === 'autumn' ? [S.orange, S.warm] : [];
    return (
      <Svg width={width} height={height} style={styles.layer}>
        <Path d={at(13, 5).map((x, i) => `M${x} ${surface(x) + 2}l-3.4-${5 + (i % 3)}l3 3.4l.8-${6 + (i % 2) * 2}l1.4 6.4l3.2-4.4l-2 ${6 + (i % 3)}Z`).join('')} fill={color} />
        {(bloom.length ? at(19, 17) : []).map((x, i) => (
          <Circle key={x} cx={x} cy={surface(x) + 6 + ((i * 7) % 9)} r={env === 'forest' ? 1 : 1.7} fill={bloom[i % bloom.length]} />
        ))}
      </Svg>
    );
  }
  const wave = (y: number) => at(40).map((x) => `M${x} ${y}q10-4 20 0t20 0`).join('');
  if (env === 'galaxy' || env === 'abyss') {
    return (
      <>
        {env === 'galaxy' ? (
          <Svg width={width} height={height} style={styles.layer}>
            {at(36, 18).map((x, i) => (
              <Ellipse key={x} cx={x} cy={front.y + 6 + ((i * 9) % 20)} rx={5 + (i % 3) * 3} ry={2 + (i % 3)} fill={S.violet} fillOpacity={0.28} />
            ))}
          </Svg>
        ) : null}
        <Svg width={width} height={height} style={styles.layer}>
          {env === 'galaxy' ? (
            at(47, 12).map((x, i) => {
              const foot = front.y + 20 + ((i * 5) % 8);
              const h = 9 + ((i * 7) % 9);
              return (
                <G key={x}>
                  <Path d={`M${x} ${foot}l-3-${h * 0.55}l3-${h * 0.45}l3 ${h * 0.45}ZM${x + 6} ${foot}l-1.5-${h * 0.4}l4-${h * 0.25}l1 ${h * 0.65}Z`} fill={i % 3 ? S.crystal : S.pink} />
                  <Path d={`M${x} ${foot}v-${h}l3 ${h * 0.45}Z`} fill={S.violet} fillOpacity={0.75} />
                  <Path d={`M${x - 1.6} ${foot - h * 0.55}l1.6-${h * 0.35}v${h * 0.6}Z`} fill={S.snow} fillOpacity={0.7} />
                </G>
              );
            })
          ) : (
            <Path d={[10, 18].map((down, row) => at(52, row * 26).map((x) => `M${x} ${front.y + down}q6-3 13 0t13 0q4 3 10 1`).join('')).join('')} stroke={S.glow} strokeOpacity={0.35} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          )}
        </Svg>
        {[early, late].map((blink, group) => (
          <Animated.View key={group} style={[styles.layer, blink]}>
            <Svg width={width} height={height}>
              {at(17, 8 + group * 14).map((x, i) => (
                <Circle key={x} cx={x} cy={front.y + 4 + ((i * 11 + group * 7) % 24)} r={1 + (i % 3) * 0.5} fill={env === 'abyss' ? S.glow : (i + group) % 2 ? S.crystal : S.violet} />
              ))}
            </Svg>
          </Animated.View>
        ))}
      </>
    );
  }
  if (env === 'neon') {
    return (
      <>
        <Svg width={width} height={height} style={styles.layer}>
          {/* the glass pan: pale seams and flat shards that catch the light */}
          <Path d={`M0 ${front.y + 3}h${width}`} stroke={S.glass} strokeWidth={1.4} />
          <Path d={`M0 ${front.y + 27}h${width}`} stroke={S.ice} strokeOpacity={0.6} strokeWidth={1.2} />
          {at(58, 10).map((x, i) => (
            <Path key={x} d={`M${x} ${front.y + 8 + ((i * 7) % 15)}l14 3l-10 2.4Z`} fill={S.snow} fillOpacity={0.55} />
          ))}
        </Svg>
        <Animated.View style={[styles.layer, early]}>
          <Svg width={width} height={height}>
            <Path d={at(26, 6).map((x) => `M${x} ${front.y + 17}h22`).join('')} stroke={S.warm} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </>
    );
  }
  if (env === 'volcano') {
    const hot = env === 'volcano' ? S.lava : S.neon;
    return (
      <>
        <Svg width={width} height={height} style={styles.layer}>
          <Path d={wave(front.y + 7)} stroke={hot[0]} strokeWidth={3} fill="none" />
        </Svg>
        <Animated.View style={[styles.layer, early]}>
          <Svg width={width} height={height}>
            <Path d={wave(front.y + 17)} stroke={hot[1]} strokeWidth={2.4} fill="none" />
          </Svg>
        </Animated.View>
      </>
    );
  }
  if (env === 'skyisle') {
    return (
      <Svg width={width} height={height} style={styles.layer}>
        <Path d={at(24).map((x, i) => cloud(x, front.y + 14 + (i % 2) * 7)).join('')} fill={S.snow} fillOpacity={0.75} />
      </Svg>
    );
  }
  if (env !== 'swamp') return null;
  return (
    <Svg width={width} height={height} style={styles.layer}>
      {at(46, 22).map((x, i) => {
        const y = front.y + 5 + ((i * 5) % 9);
        return (
          <React.Fragment key={x}>
            <Path d={`M${x} ${y}L${x + 8} ${y - 2.2}C${x + 4} ${y - 4.4} ${x - 9} ${y - 3} ${x - 9} ${y}S${x + 3} ${y + 3.6} ${x + 8} ${y + 1.6}Z`} fill={S.woods} />
            {i % 2 ? <Path d={`M${x - 4} ${y - 1}q-3-4 0-5q1 2 1.5 2q.5-3 2.5-4q2 1 2.5 4q.5 0 1.5-2q3 1 0 5Z`} fill={S.pink} stroke={paper} strokeWidth={0.6} /> : null}
          </React.Fragment>
        );
      }      )}
    </Svg>
  );
});

/** A row's shapes in turn all the way across, their heights uneven but the same every time. */
const planted = (line: Line, width: number): Item[] =>
  Array.from({ length: Math.ceil(width / line.step) + 1 }, (_, i): Item => [line.arts[i % line.arts.length], i * line.step - 4, line.h - ((i * 7) % (line.vary + 1)), line.foot, line.tones[i % line.tones.length]]);

/** A second, smaller copy of a scatter that falls in its gaps. */
const between = (items: readonly Item[], layer: 'far' | 'near' | 'sky'): Item[] =>
  items.map(([a, x, h, f, t]): Item => [a, (x + TILE * 0.47) % TILE, h * 0.68, layer === 'near' ? f - 4 : f, layer === 'far' && t === 1 ? 0 : t]);

/** The scatter once per tile across the width. */
const scattered = (items: readonly Item[], width: number): Item[] =>
  Array.from({ length: Math.ceil(width / TILE) }, (_, k) => items.map(([a, x, h, f, t]): Item => [a, x + k * TILE, h, f, t])).flat();

/**
 * What stands around the ride: `far` behind it, `near` in front, `sky` above. `x` runs from the left of the water. Nothing
 * far is put where `clear` says the landmark stands. Every plain shape of one colour is packed into one path, so a full
 * world is a handful of svg nodes and redrawing never stalls the frame.
 */
export const Surroundings = memo(function Surroundings({ env, layer, width, height, ground, paper, clear }: { env: EnvId; layer: 'far' | 'near' | 'sky'; width: number; height: number; ground: string; paper: string; clear?: [number, number] }) {
  const c0 = clear ? clear[0] : 0;
  const c1 = clear ? clear[1] : 0;
  const hasClear = !!clear;
  const packed = useMemo(() => {
    const set = SCENERY[env];
    const own = layer === 'far' ? set.far : layer === 'near' ? set.near : set.sky ?? [];
    const lines = layer === 'far' ? (set.lines ?? []).flatMap((l) => planted(l, width)) : [];
    const all = [...lines, ...scattered(between(own, layer), width), ...scattered(own, width)];
    const faded = mixHex(paper, ground, 0.46);
    const solid = mixHex(paper, ground, 0.86);
    const haze = mixHex(paper, ground, 0.24);
    const paintOf = (t: Tone) => (t === -1 ? haze : t === 0 ? faded : t === 1 ? solid : mixHex(paper, S[t], 0.88));
    const fills = new Map<string, string>();
    let cut = '';
    const asks: Item[] = [];
    for (const item of all) {
      const [art, x, h, foot, tone] = item;
      if (art.startsWith('pal:')) {
        if (hasClear && x + 24 * (h / 18) > c0 && x < c1) continue;
        asks.push(item);
        continue;
      }
      if (art.startsWith('prop:')) {
        if (hasClear && x + 24 * (h / 32) > c0 && x < c1) continue;
        asks.push(item);
        continue;
      }
      const shape: Shape = SHAPES[art as keyof typeof SHAPES];
      const k = h / shape.h;
      if (hasClear && x + shape.w * k > c0 && x < c1) continue;
      const fill = paintOf(tone);
      const d = fitPath(shape.d, x, foot - h, k);
      fills.set(fill, (fills.get(fill) ?? '') + d);
      if (shape.cut) cut += fitPath(shape.cut, x, foot - h, k);
    }
    return { layers: [...fills], cut, asks };
  }, [env, layer, width, ground, paper, hasClear, c0, c1]);
  return (
    <Svg width={width} height={height} style={styles.layer}>
      {packed.layers.map(([fill, d]) => (
        <Path key={fill} d={d} fill={fill} />
      ))}
      {packed.cut ? <Path d={packed.cut} fill={paper} /> : null}
      {packed.asks.map(([art, x, h, foot, tone], i) => {
        const k = h / (art.startsWith('pal:') ? 18 : 32);
        return (
          <G key={`${art}-${i}`} transform={`translate(${x} ${foot - h}) scale(${k})`}>
            {art.startsWith('pal:') ? (
              <PalPaths id={art.slice(4) as PalId} fill={artFill(tone, paper, ground)} paper={paper} />
            ) : (
              <PropArt id={art.slice(5) as PropId} far={artFill(tone, paper, ground)} paper={paper} />
            )}
          </G>
        );
      })}
    </Svg>
  );
});

/** The colour of one tone against the paper and the ground it stands on. */
function artFill(t: Tone, paper: string, ground: string): string {
  if (t === -1) return mixHex(paper, ground, 0.24);
  if (t === 0) return mixHex(paper, ground, 0.46);
  if (t === 1) return mixHex(paper, ground, 0.86);
  return mixHex(paper, S[t], 0.88);
}

/** A pal's two paths, inside a group that already places it. */
function PalPaths({ id, fill, paper }: { id: PalId; fill: string; paper: string }) {
  const art = PAL_ART[id];
  return (
    <>
      <Path d={art.d} fill={fill} />
      <Path d={art.cut} fill={paper} fillRule="evenodd" />
    </>
  );
}

/** A landmark's shapes, for a 24 by 32 box. `glow` lights its lamp. */
export const PropArt = memo(function PropArt({ id, far, paper, glow }: { id: PropId; far: string; paper: string; glow?: string }) {
  const p = PROP_ART[id];
  return (
    <>
      {p.base ? <Path d={p.base[0]} fill={S[p.base[1]]} /> : null}
      <Path d={p.d} fill={far} />
      {p.accent ? <Path d={p.accent[0]} fill={S[p.accent[1]]} /> : null}
      {p.cut ? <Path d={p.cut} fill={paper} /> : null}
      {p.lamp && glow ? <Circle cx={p.lamp[0]} cy={p.lamp[1]} r={p.lamp[2] * 2.2 || 6.4} fill={id === 'lantern' ? S.warm : glow} fillOpacity={0.25} /> : null}
      {p.lamp && p.lamp[2] ? <Circle cx={p.lamp[0]} cy={p.lamp[1]} r={p.lamp[2]} fill={glow ?? SUN} /> : null}
    </>
  );
});

export const PalArt = memo(function PalArt({ id, color, paper, size = 22 }: { id: PalId; color: string; paper: string; size?: number }) {
  const art = PAL_ART[id];
  return (
    <Svg width={size} height={(size * 18) / 24} viewBox="0 0 24 18">
      <Path d={art.d} fill={color} />
      <Path d={art.cut} fill={paper} fillRule="evenodd" />
    </Svg>
  );
});

const styles = StyleSheet.create({ layer: { position: 'absolute', left: 0, top: 0 }, stars: { top: 8 } }); // design-exception: stars sit inside the sky
