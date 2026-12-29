import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import type { BoatId } from '../../utils/prefs/extras';
import { BOATS } from './boats';

type Live = { readonly value: number };

/**
 * How each boat carries itself on top of the water: `dy` in px and `rot` in degrees. `phase` runs 0 to 2π over and over,
 * so only whole multiples of it are used, or the boat would jump once a lap.
 */
/** Rides that stay off the ground: under the sea, over the clouds, over the city and in space. */
export const ALOFT: readonly BoatId[] = ['minisub', 'bathy', 'manta', 'plane', 'blimp', 'jet', 'starship', 'shuttle', 'saucer', 'windrunner', 'cloudrail', 'skywhale', 'breezeboard', 'shardrunner', 'prismrail', 'glowglider', 'crystalcart'];

export function boatPose(id: BoatId, phase: number, running: boolean): { dy: number; rot: number } {
  'worklet';
  // Calm on purpose: a slow roll with the water, never a hop. The helicopter hovers with its nose a touch down.
  if (ALOFT.includes(id)) return { dy: Math.sin(phase) * 1.5, rot: running ? 2 : 0 };
  if (id === 'heli') return { dy: running ? Math.sin(phase) : 0, rot: running ? 3 : 0 };
  return { dy: 0, rot: Math.sin(phase) * (running ? 2.5 : 1) };
}

/** A puff of smoke that rises from a point and fades, `rate` times a lap. */
function Puff({ x, y, k, at, rate, rise, color, phase }: { x: number; y: number; k: number; at: number; rate: number; rise: number; color: string; phase: Live }) {
  const style = useAnimatedStyle(() => {
    const turn = (phase.value / (Math.PI * 2)) * rate + at;
    const u = turn - Math.floor(turn);
    return { opacity: 0.55 * (1 - u), transform: [{ translateX: u * 4 * k * (at - 0.3) }, { translateY: -u * rise * k }, { scale: 0.6 + u }] };
  });
  const d = 3 * k;
  return <Animated.View style={[styles.layer, { left: x * k - d / 2, top: y * k - d / 2, width: d, height: d, borderRadius: d / 2 }, { backgroundColor: color }, style]} />;
}

/** The helicopter's blades in flight: the main one sweeps to a sliver and back, the tail one spins. */
function Rotors({ size, k, ink, phase }: { size: number; k: number; ink: string; phase: Live }) {
  const main = useAnimatedStyle(() => ({ transform: [{ scaleX: 0.2 + 0.8 * Math.abs(Math.cos(phase.value * 9)) }] }));
  const tail = useAnimatedStyle(() => ({ transform: [{ rotateZ: `${(phase.value * 8 * 180) / Math.PI}deg` }] }));
  const blades = BOATS.heli.rotors!;
  return (
    <>
      <Animated.View style={[styles.layer, { width: size, height: size, transformOrigin: `${13.7 * k}px ${2.7 * k}px` }, main]}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={blades.main} fill={ink} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.layer, { width: size, height: size, transformOrigin: `${1.45 * k}px ${9.8 * k}px` }, tail]}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={blades.tail} fill={ink} />
        </Svg>
      </Animated.View>
    </>
  );
}

/** The beach ball rolls over once a lap, about its own middle (the ship itself pivots on its keel). */
function Roll({ size, k, ink, paper, phase }: { size: number; k: number; ink: string; paper: string; phase: Live }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotateZ: `${(phase.value * 180) / Math.PI}deg` }] }));
  return (
    <Animated.View style={[styles.layer, { width: size, height: size, transformOrigin: `${12 * k}px ${9.4 * k}px` }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <BoatArt id="ball" ink={ink} paper={paper} />
      </Svg>
    </Animated.View>
  );
}

/** A steamer's paddle wheel, turning while the downloads run. */
function Wheel({ cx, k, ink, paper, phase, running }: { cx: number; k: number; ink: string; paper: string; phase: Live; running: boolean }) {
  const spin = useAnimatedStyle(() => ({ transform: [{ rotateZ: `${running ? (phase.value * 3 * 180) / Math.PI : 0}deg` }] }));
  const d = 8 * k;
  return (
    <Animated.View style={[styles.layer, { left: cx * k - d / 2, top: 15 * k - d / 2 }, spin]}>
      <Svg width={d} height={d} viewBox="0 0 8 8">
        <Circle cx={4} cy={4} r={3.2} fill={paper} stroke={ink} strokeWidth={1.4} />
        <Path d="M4 0.6V7.4M0.6 4H7.4M1.6 1.6L6.4 6.4M6.4 1.6L1.6 6.4" stroke={ink} strokeWidth={0.8} />
      </Svg>
    </Animated.View>
  );
}

/** Foam trailing behind a water craft while it moves: three curls that come and go with the roll. */
const FOAM: readonly BoatId[] = ['ferry', 'sail', 'tankwa', 'speed', 'steam', 'duck', 'skiff', 'trawler', 'clipper', 'icebreaker', 'dreadnought', 'jetski'];
function Wake({ size, paper, phase, running }: { size: number; paper: string; phase: Live; running: boolean }) {
  const style = useAnimatedStyle(() => ({ opacity: running ? 0.4 + 0.6 * Math.abs(Math.sin(phase.value * 3)) : 0 }));
  return (
    <Animated.View style={[styles.layer, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M4.4 18.4Q1 18.2 -3.4 19.2M2.8 16.6Q-0.6 16 -4.6 16.4M19.6 18.4Q22 18 24.4 18.8" stroke={paper} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** The speedboat's bow spray. */
function Spray({ size, ink, phase }: { size: number; ink: string; phase: Live }) {
  const style = useAnimatedStyle(() => ({ opacity: 0.35 + 0.65 * Math.abs(Math.sin(phase.value * 6)) }));
  return (
    <Animated.View style={[styles.layer, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M2.8 17.4Q0 13.6 -4 15.2M2.6 19Q-0.6 17.2 -4 19M21.6 17.6Q23.6 16.2 25.6 17.6" stroke={ink} strokeWidth={1.2} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** A short engine flare that flickers while the craft moves. */
const THRUST: readonly BoatId[] = ['jet', 'starship', 'shuttle', 'saucer', 'lightbike', 'speed', 'jetski', 'cloudrail', 'prismrail', 'glowglider', 'crystalcart', 'ashrail', 'magmarover'];
function Flame({ size, color, phase, running }: { size: number; color: string; phase: Live; running: boolean }) {
  const style = useAnimatedStyle(() => ({
    opacity: running ? 0.45 + 0.55 * Math.abs(Math.sin(phase.value * 7)) : 0,
    transform: [{ scaleX: running ? 0.8 + 0.5 * Math.abs(Math.sin(phase.value * 5)) : 1 }],
  }));
  return (
    <Animated.View style={[styles.layer, { width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M2.6 11.2L0 12.8L2.6 14.4Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

/** The craft's shapes for a 24-unit box, ringed in `paper` so it stands clear of whatever is behind it. */
export function BoatArt({ id, ink, paper, flying = false }: { id: BoatId; ink: string; paper: string; /** Leave the rotors out: `Rotors` is turning them. */ flying?: boolean }) {
  const { art, rotors } = BOATS[id];
  return (
    <>
      {art.map(([d], i) => <Path key={i} d={d} fill={paper} stroke={paper} strokeWidth={2.2} strokeLinejoin="round" />)}
      {art.map(([d, t], i) => <Path key={`t${i}`} d={d} fill={t === 'ink' ? ink : paper} fillRule="evenodd" />)}
      {rotors && !flying ? <Path d={`${rotors.main}${rotors.tail}`} fill={ink} /> : null}
    </>
  );
}

/** A boat with its moving parts, in a `size` square. `ink` draws it, `paper` rings it so it stands clear of the water. */
export function Craft({ id, size, ink, paper, phase, running }: { id: BoatId; size: number; ink: string; paper: string; phase: Live; running: boolean }) {
  const k = size / 24;
  const smoke = running ? (id === 'ferry' ? [[12, 1]] : id === 'steam' ? [[9.2, 2], [14.8, 2]] : null) : null;
  return (
    <View style={{ width: size, height: size }}>
      {id === 'ball' && running ? (
        <Roll size={size} k={k} ink={ink} paper={paper} phase={phase} />
      ) : (
        <Svg width={size} height={size} viewBox="0 0 24 24" style={styles.layer}>
          <BoatArt id={id} ink={ink} paper={paper} flying={running} />
        </Svg>
      )}
      {id === 'steam' ? (
        <>
          <Wheel cx={3.6} k={k} ink={ink} paper={paper} phase={phase} running={running} />
          <Wheel cx={20.4} k={k} ink={ink} paper={paper} phase={phase} running={running} />
        </>
      ) : null}
      {id === 'heli' && running ? <Rotors size={size} k={k} ink={ink} phase={phase} /> : null}
      {(id === 'speed' || id === 'jetski' || id === 'snowmobile' || id === 'buggy') && running ? <Spray size={size} ink={ink} phase={phase} /> : null}
      {FOAM.includes(id) ? <Wake size={size} paper={paper} phase={phase} running={running} /> : null}
      {THRUST.includes(id) && running ? <Flame size={size} color={paper} phase={phase} running={running} /> : null}
      {smoke?.flatMap(([x, y]) => [0, 0.5].map((at) => <Puff key={`${x}-${at}`} x={x} y={y} k={k} at={at} rate={2} rise={7} color={ink} phase={phase} />))}
    </View>
  );
}

const styles = StyleSheet.create({ layer: { position: 'absolute', left: 0, top: 0 } });
