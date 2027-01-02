/** Small pictures of what a medal opens: a world, a ride or a landmark. */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import Svg from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { type EnvId, type PropId, type Unlock } from '../../utils/stats/gear';
import { useBoat, type BoatId } from '../../utils/prefs/extras';
import { useLoadout } from '../../utils/prefs/profile';
import { BoatArt } from '../expressive/Craft';
import { PropArt, Sky, sceneOf, skyOf } from '../expressive/Scene';
import { SEA_HEIGHT, Voyage } from '../expressive/SailStrip';

/** Room at the sides so the landmark is not cut off; the ground still reaches the edges. */
const SIDE = 10; // design-exception: postcard inset
export const POSTCARD_HEIGHT = SEA_HEIGHT + 40;

/** A still picture of a world, drawn by the same scene as the Waves ticket: its sky, ground, landmark, ride and pal. */
export function Postcard({ env, width, flat }: { env: EnvId; width: number; /** Square corners, for a card that clips it itself. */ flat?: boolean }) {
  const { colors, roles } = useTheme();
  const boat = useBoat();
  const loadout = useLoadout();
  const sail = useSharedValue(0.45);
  const lit = useSharedValue(0);
  // Caught with the storm's lightning lit, and the pal halfway through its jump.
  const phase = useSharedValue(1.35);
  const leap = useSharedValue(0.045);
  const paper = skyOf(env, colors.surfaceRaised);
  const scene = useMemo(() => sceneOf(loadout, boat, env), [loadout, boat, env]);
  return (
    <View style={[styles.card, flat ? styles.flat : null, { width, backgroundColor: paper }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Voyage width={width - SIDE * 2} bleed={SIDE} ink={roles?.a ?? colors.accent} paper={paper} sail={sail} lit={lit} phase={phase} leap={leap} running={false} scene={scene} />
    </View>
  );
}

/** A world's sky on its own: sun or moon, stars, weather. */
export function SkyBand({ env, width }: { env: EnvId; width: number }) {
  const { colors, roles } = useTheme();
  const phase = useSharedValue(1.35);
  return <Sky env={env} width={width} ink={roles?.a ?? colors.accent} moon={roles?.c ?? colors.accent} phase={phase} />;
}

export function UnlockArt({ item, ink, paper }: { item: Unlock; ink: string; paper: string }) {
  if (item.kind === 'env') return <Postcard env={item.id as EnvId} width={104} />;
  if (item.kind === 'prop') {
    return (
      <Svg width={30} height={40} viewBox="0 0 24 32">
        <PropArt id={item.id as PropId} far={ink} paper={paper} />
      </Svg>
    );
  }
  return (
    <Svg width={56} height={48} viewBox="0 -0.5 24 21">
      <BoatArt id={item.id as BoatId} ink={ink} paper={paper} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: { height: POSTCARD_HEIGHT, borderRadius: 24, overflow: 'hidden', justifyContent: 'flex-end', paddingHorizontal: SIDE }, // design-exception: postcard
  flat: { borderRadius: 0 },
});
