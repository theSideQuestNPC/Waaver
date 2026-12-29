/** What a medal is, how to earn it, how far along it is and what it unlocks. Opens like the other bottom sheets. */
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import Svg from 'react-native-svg';
import { SeaIcon } from '../WaaverIcon';
import { useTheme } from '../../context/ThemeContext';
import { alpha, medalColors, spacing, type } from '../../constants/theme';
import { medalCopy as C } from '../../constants/copy';
import { Button, Sheet } from '../ui';
import { useReduceMotion } from '../motion/useReduceMotion';
import { BOATS } from '../expressive/boats';
import { BoatArt } from '../expressive/Craft';
import { MedalBadge } from './MedalBadge';
import { fmtCount, fmtSize, fmtSpeed } from '../../utils/stats/format';
import type { MedalState, Metric } from '../../utils/stats/medals';
import { setBoat, useBoat } from '../../utils/prefs/extras';
import { setLoadout, setProfile, useLoadout, useProfile } from '../../utils/prefs/profile';
import { ENVS, gearOfMedal, SAND_RIDES, SNOW_RIDES, type EnvId, type LandRide, type PropId, type Unlock } from '../../utils/stats/gear';
import type { BoatId } from '../../utils/prefs/extras';
import { UnlockArt } from './UnlockArt';

export function medalAmount(metric: Metric, value: number): string {
  if (metric === 'speed') return value >= 1 ? fmtSpeed(value) : '0 MB/s';
  if (metric === 'hauled' || metric === 'biggest' || metric === 'shared') return value >= 1 ? fmtSize(value) : '0 GB';
  return fmtCount(Math.floor(value));
}

function Progress({ value, color, track }: { value: number; color: string; track: string }) {
  const reduce = useReduceMotion();
  const w = useSharedValue(reduce ? value : 0);
  useEffect(() => {
    w.value = reduce ? value : withDelay(140, withSpring(value, { damping: 16, stiffness: 110 })); // design-exception: the bar fills after the sheet lands
  }, [value, reduce, w]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, w.value)) * 100}%` }));
  return (
    <View style={[styles.track, { backgroundColor: track }]} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

export function MedalSheet({ medal, onClose }: { medal: MedalState | null; onClose: () => void }) {
  const { colors, roles } = useTheme();
  const reduce = useReduceMotion();
  const boat = useBoat();
  const loadout = useLoadout();
  const profile = useProfile();
  const accent = roles?.a ?? colors.accent;
  // The last medal stays drawn while the sheet slides away.
  const last = React.useRef(medal);
  if (medal) last.current = medal;
  const md = medal ?? last.current;
  if (!md) return null;
  const metal = medalColors[md.rarity];
  const reward = md.reward;
  // Everything this medal hands out, each with its own Use button once earned.
  const rows: { key: string; art: React.ReactNode; text: string; on: boolean; use: () => void }[] = [];
  if (reward && 'vessel' in reward) {
    rows.push({
      key: 'vessel', text: C.vessel(BOATS[reward.vessel].label), on: boat === reward.vessel, use: () => setBoat(reward.vessel),
      art: (
        <Svg width={56} height={48} viewBox="0 -0.5 24 21">
          <BoatArt id={reward.vessel} ink={colors.text} paper={colors.surfaceRaised} />
        </Svg>
      ),
    });
  } else if (reward) {
    rows.push({
      key: 'emblem', text: C.emblem(reward.emblem.replace(/-/g, ' ')), on: profile.emblem === reward.emblem, use: () => setProfile({ emblem: reward.emblem }),
      art: <SeaIcon name={reward.emblem} size={36} color={colors.text} />,
    });
  }
  // Where each kind of unlock is kept: a ride on the ground it runs on, a landmark in every world that has it.
  const chosen = (item: Unlock) => {
    if (item.kind === 'env') return loadout.env === item.id;
    if (item.kind === 'ride') return boat === item.id || loadout.snow === item.id || loadout.sand === item.id;
    return Object.values(loadout.props).includes(item.id as PropId);
  };
  const take = (item: Unlock) => {
    if (item.kind === 'env') return setLoadout({ env: item.id as EnvId });
    if (item.kind === 'prop') return setLoadout({ props: { ...loadout.props, ...Object.fromEntries(ENVS.filter((e) => e.props.includes(item.id as PropId)).map((e) => [e.id, item.id])) } });
    if ((SNOW_RIDES as readonly string[]).includes(item.id)) return setLoadout({ snow: item.id as LandRide });
    if ((SAND_RIDES as readonly string[]).includes(item.id)) return setLoadout({ sand: item.id as LandRide });
    return setBoat(item.id as BoatId);
  };
  for (const item of gearOfMedal(md.id)) {
    rows.push({
      key: item.id, text: C.unlock[item.kind](item.name), on: chosen(item), use: () => take(item),
      art: <UnlockArt item={item} ink={colors.text} paper={colors.surfaceRaised} />,
    });
  }
  return (
    <Sheet visible={!!medal} onClose={onClose} title={md.name} subtitle={C.how[md.metric](medalAmount(md.metric, md.target))}>
      <View style={styles.body}>
        <Animated.View key={md.id} entering={reduce ? undefined : ZoomIn.springify().damping(11).stiffness(160)}>
          <MedalBadge medal={md} size={150} />
        </Animated.View>
        <View style={styles.wide}>
          <Progress value={md.progress} color={md.earned ? metal.lo : accent} track={alpha(colors.text, 0.1)} />
          <Text style={[type.bodyStrong, styles.amount, { color: colors.text }]}>
            {md.earned ? C.maxed : C.of(medalAmount(md.metric, md.have), medalAmount(md.metric, md.target))}
          </Text>
        </View>
        <View style={styles.wide}>
          <Text style={[type.body, { color: colors.textMuted }]}>{C.unlocks}</Text>
          {rows.map((row) => (
            <View key={row.key} style={[styles.reward, { backgroundColor: colors.surfaceRaised }]}>
              <View style={styles.rewardArt}>{row.art}</View>
              <Text style={[type.bodyStrong, styles.rewardText, { color: colors.text }]}>{row.text}</Text>
              {md.earned ? <Button label={row.on ? C.inUse : C.use} variant={row.on ? 'secondary' : 'primary'} onPress={row.use} /> : null}
            </View>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: spacing.lg, paddingTop: spacing.sm },
  wide: { alignSelf: 'stretch', gap: spacing.sm },
  track: { height: 16, borderRadius: 8, overflow: 'hidden' }, // design-exception: thick expressive progress
  fill: { height: '100%', borderRadius: 8 }, // design-exception: thick expressive progress
  amount: { textAlign: 'center', fontVariant: ['tabular-nums'] },
  reward: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 24, padding: spacing.md }, // design-exception: reward card
  rewardArt: { minWidth: 60, alignItems: 'center' },
  rewardText: { flex: 1 },
});
