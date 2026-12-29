import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { haptic } from '../../constants/haptics';
import { alpha, medalColors, spacing, type } from '../../constants/theme';
import { gearCopy as G } from '../../constants/copy';
import { VESSEL_IDS, setBoat, useBoat, type BoatId } from '../../utils/prefs/extras';
import { setLoadout, useLoadout } from '../../utils/prefs/profile';
import { medalFor, type Rarity, type Vessel } from '../../utils/stats/medals';
import { envById, ENVS, PAL_NAMES, PROP_NAMES, RIDES, unlockOf, type EnvId, type LandRide } from '../../utils/stats/gear';
import { MedalSheet } from '../medals/MedalSheet';
import { useMedals } from '../medals/useMedals';
import { SoftShape } from '../expressive/SoftShape';
import { HeroPager } from '../expressive/HeroTiles';
import { POSTCARD_HEIGHT, Postcard } from '../medals/UnlockArt';
import { BOATS } from '../expressive/boats';
import { BoatArt } from '../expressive/Craft';
import { PalArt, PropArt, useScene } from '../expressive/Scene';
import { PressableScale } from '../ui/PressableScale';
import { WaaverIcon } from '../WaaverIcon';
import { FocusAnchor, rowKey } from './settingsFocus';

/** One titled shelf that scrolls sideways. */
function Shelf({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.shelf}>
      <Text style={[type.bodyStrong, { color: colors.text }]} accessibilityRole="header">{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.shelfRow}>
        {children}
      </ScrollView>
    </View>
  );
}

/** The star that says which one is chosen, or the lock in the colour of the medal that opens it. */
function Mark({ on, gate }: { on: boolean; gate?: { rarity: Rarity } }) {
  const { colors, roles } = useTheme();
  if (!on && !gate) return null;
  const metal = gate ? medalColors[gate.rarity] : null;
  return (
    <SoftShape kind="sunny" size={46} fill={metal && !on ? metal.lo : roles?.pill ?? colors.accent} spin={on}>
      <WaaverIcon name={on ? 'check' : 'lock'} size={22} color={metal && !on ? metal.ink : roles?.pillOn ?? colors.bg} />
    </SoftShape>
  );
}

interface Choice {
  label: string;
  on: boolean;
  medal?: string;
  locked: boolean;
  onPress: () => void;
}

/** What every choice on a shelf shares: a radio that taps, and says which medal is missing. */
function Pick({ label, on, medal, locked, onPress, children }: Choice & { children: (gate?: { rarity: Rarity }) => React.ReactNode }) {
  const { states } = useMedals();
  const gate = medal ? states.find((s) => s.id === medal) : undefined;
  return (
    <PressableScale
      haptic={false}
      scaleTo={0.93}
      onPress={() => {
        haptic('select');
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={locked && gate ? G.locked(label, gate.name) : label}
    >
      {children(locked ? gate : undefined)}
    </PressableScale>
  );
}

/** A ride or a landmark on the many-pointed star the palette picker uses: filled when chosen. */
function Tile({ art, ...choice }: Choice & { art: (ink: string, fill: string) => React.ReactNode }) {
  const { colors, roles } = useTheme();
  const fill = choice.on ? roles?.a ?? colors.accent : colors.surfaceRaised;
  const ink = choice.on ? roles?.aon ?? colors.bg : colors.text;
  return (
    <Pick {...choice}>
      {(gate) => (
        <View style={styles.tile}>
          <SoftShape kind="sunny" size={STAR} fill={fill}>
            <View style={gate && styles.faded}>{art(ink, fill)}</View>
          </SoftShape>
          <Text style={[type.bodyStrong, styles.label, { color: colors.text }]} numberOfLines={1}>{choice.label}</Text>
          <View style={styles.mark}>
            <Mark on={choice.on} gate={gate} />
          </View>
        </View>
      )}
    </Pick>
  );
}

/**
 * The skies, one to a page, swiped like the Waves tiles. Landing on an unlocked sky chooses it; a locked one opens the medal that unlocks it.
 * The page is the sky as the ticket draws it, so a preview is the real thing.
 */
function SkyPager({ current, worlds, env, earned, onPick, onLocked }: { current: EnvId | null; worlds: readonly EnvId[]; env: EnvId; earned: (medal?: string) => boolean; onPick: (id: EnvId | null) => void; onLocked: (medal: string) => void }) {
  const { colors } = useTheme();
  const { states } = useMedals();
  const [width, setWidth] = useState(0);
  const choices: (EnvId | null)[] = [null, ...worlds];
  const startAt = Math.max(0, choices.indexOf(current));
  const page = (id: EnvId | null) => {
    const medal = id ? unlockOf('env', id)?.medal : undefined;
    const on = current === id;
    const gate = medal ? states.find((s) => s.id === medal) : undefined;
    const locked = !on && !earned(medal);
    const label = id ? envById(id).name : G.auto;
    const sub = on ? null : locked && gate ? G.locked(label, gate.name) : id ? G.skyUse : G.skyAuto;
    return (
      <PressableScale
        key={id ?? 'auto'}
        haptic="select"
        scaleTo={0.98}
        onPress={() => (locked && gate ? onLocked(gate.id) : onPick(id))}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        accessibilityLabel={`${label}. ${sub}`}
      >
        <View style={[styles.skyPage, { height: POSTCARD_HEIGHT }]}>
          <Postcard env={id ?? env} width={width} flat />
          {/* The chosen sky gets only its tick and a locked sky only its lock, both a badge in the corner. Any other sky names itself. */}
          {on || locked ? (
            <View style={styles.skyTick}>
              <Mark on={on} gate={locked ? gate : undefined} />
            </View>
          ) : (
            <View style={[styles.skyLabel, { backgroundColor: alpha(colors.surfaceRaised, 0.92) }]}>
              <Text style={[type.bodyStrong, styles.skyName, { color: colors.text }]} numberOfLines={1}>{label}</Text>
              <Text style={[type.body, { color: colors.textMuted }]} numberOfLines={2}>{sub}</Text>
            </View>
          )}
        </View>
      </PressableScale>
    );
  };
  return (
    <View style={styles.skyBox} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 ? (
        <HeroPager
          variant="bare"
          label={G.world}
          initialIndex={startAt}
          pages={choices.map(page)}
          onIndexChange={(i) => {
            const id = choices[i];
            const medal = id ? unlockOf('env', id)?.medal : undefined;
            if (id !== current && earned(medal)) onPick(id);
          }}
        />
      ) : null}
    </View>
  );
}

/** The water rides shown in the picker. */
const WATER_PICKS: readonly BoatId[] = ['ferry', 'sail', 'ball', 'clipper', 'jetski', 'surf'];

/** The world on the Waves ticket, the ride that crosses it and the landmark it heads for. */
export function BoatPicker() {
  const { colors } = useTheme();
  const boat = useBoat();
  const { states } = useMedals();
  const loadout = useLoadout();
  const { env, terrain, pal, ride, prop } = useScene();
  const [open, setOpen] = useState<string | null>(null);
  const earned = (medal?: string) => !medal || !!states.find((s) => s.id === medal)?.earned;
  // Locked opens its medal; what is already chosen (a restored backup) stays usable.
  const pick = (on: boolean, medal: string | undefined, apply: () => void) => (on || earned(medal) ? apply() : setOpen(medal!));
  const world = envById(env);
  // Day and night follow the theme, so they are not picked here.
  const worlds = ENVS.filter((e) => e.id !== 'day' && e.id !== 'night');
  const rides: readonly BoatId[] = terrain === 'water' ? WATER_PICKS : RIDES[terrain];
  return (
    <FocusAnchor anchorKey={rowKey('Your ride')}>
      <View style={styles.root}>
        <View style={styles.skies}>
          <Text style={[type.bodyStrong, { color: colors.text }]} accessibilityRole="header">{G.world}</Text>
          <SkyPager current={loadout.env} worlds={worlds.map((w) => w.id)} env={env} earned={earned} onPick={(id) => setLoadout({ env: id })} onLocked={(medal) => setOpen(medal)} />
        </View>
        <Shelf title={G.ride}>
          {rides.map((id) => {
            const on = id === ride;
            const medal = VESSEL_IDS.includes(id as Vessel) ? medalFor({ vessel: id })?.id : unlockOf('ride', id)?.medal;
            return (
              <Tile
                key={id}
                label={BOATS[id].label}
                on={on}
                medal={medal}
                locked={!on && !earned(medal)}
                onPress={() => pick(on, medal, () => (terrain === 'water' ? setBoat(id) : setLoadout({ [terrain]: id as LandRide })))}
                art={(ink, fill) => (
                  <Svg width={60} height={52} viewBox="0 -0.5 24 21">
                    <BoatArt id={id} ink={ink} paper={fill} />
                  </Svg>
                )}
              />
            );
          })}
        </Shelf>
        <Shelf title={G.landmark}>
          {world.props.map((id) => {
            const on = id === prop;
            const medal = unlockOf('prop', id)?.medal;
            return (
              <Tile
                key={id}
                label={PROP_NAMES[id]}
                on={on}
                medal={medal}
                locked={!on && !earned(medal)}
                onPress={() => pick(on, medal, () => setLoadout({ props: { ...loadout.props, [env]: id } }))}
                art={(ink, fill) => (
                  <Svg width={39} height={52} viewBox="0 0 24 32">
                    <PropArt id={id} far={ink} paper={fill} />
                  </Svg>
                )}
              />
            );
          })}
        </Shelf>
        <View style={[styles.pal, { backgroundColor: colors.surfaceRaised }]}>
          <PalArt id={pal} color={colors.text} paper={colors.surfaceRaised} size={36} />
          <Text style={[type.bodyStrong, styles.palText, { color: colors.text }]}>{G.pal(PAL_NAMES[pal], world.name)}</Text>
        </View>
        {/* The boat kept for water, so it is not forgotten while the world is snow or sand. */}
        {terrain !== 'water' ? <Text style={[type.body, { color: colors.textMuted }]}>{G.waiting(BOATS[boat].label)}</Text> : null}
        <MedalSheet medal={states.find((s) => s.id === open) ?? null} onClose={() => setOpen(null)} />
      </View>
    </FocusAnchor>
  );
}

const STAR = 96; // design-exception: choice star

const styles = StyleSheet.create({
  root: { gap: spacing.lg, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg },
  shelf: { gap: spacing.sm },
  skies: { gap: spacing.sm },
  skyBox: { alignSelf: 'stretch' },
  skyPage: { borderRadius: 24, overflow: 'hidden' }, // design-exception: sky page card
  skyLabel: { position: 'absolute', top: spacing.md, left: spacing.md, right: spacing.md, borderRadius: 24, padding: spacing.md, gap: 2 }, // design-exception: sky name card
  skyName: { flexShrink: 1 },
  skyTick: { position: 'absolute', top: spacing.md, right: spacing.md }, // design-exception: corner tick on the chosen sky
  bleed: { marginHorizontal: -spacing.lg },
  shelfRow: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  tile: { width: STAR, alignItems: 'center', gap: spacing.xs },
  label: { fontSize: 12, lineHeight: 16 }, // design-exception: choice name
  faded: { opacity: 0.35 },
  mark: { position: 'absolute', top: 0, right: 0 },
  pal: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 24, padding: spacing.md }, // design-exception: pal row
  palText: { flex: 1 },
});
