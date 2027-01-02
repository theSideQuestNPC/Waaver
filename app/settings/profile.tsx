import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { alpha, spacing, type } from '../../constants/theme';
import { mixHex } from '../../constants/expressivePalette';
import { haptic } from '../../constants/haptics';
import { medalCopy, profileCopy as C } from '../../constants/copy';
import { ListRow, Sheet, SectionHeader, TextField } from '../../components/ui';
import { PixelIcon } from '../../components/PixelIcon';
import { Caption, SettingsPage } from '../../components/settings/SettingsParts';
import { PressableScale } from '../../components/ui/PressableScale';
import { SeaIcon } from '../../components/WaaverIcon';
import { Avatar } from '../../components/medals/Avatar';
import { MedalBadge } from '../../components/medals/MedalBadge';
import { MedalGrid } from '../../components/medals/MedalGrid';
import { MedalSheet } from '../../components/medals/MedalSheet';
import { useMedals } from '../../components/medals/useMedals';
import { FlipCard } from '../../components/medals/FlipCard';
import { WavyProgress } from '../../components/expressive/WavyProgress';
import { EMBLEMS, FREE_EMBLEMS, medalFor, RARITIES, type MedalState } from '../../utils/stats/medals';
import { SHOWCASE_MAX, setProfile, useProfile } from '../../utils/prefs/profile';
import { useResponsive } from '../../hooks/useResponsive';

/** Night, morning, afternoon, evening. */
const partOfDay = () => {
  const h = new Date().getHours();
  return h < 5 ? 0 : h < 12 ? 1 : h < 18 ? 2 : h < 22 ? 3 : 0;
};

/** Rarest first. */
const rarestFirst = (list: readonly MedalState[]) => [...list].sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));

/** The captain's card: the front shows the medals only, a tap turns it to the back, where the name, emblem and front medals change. */
export default function ProfileSettings() {
  const { colors, roles } = useTheme();
  const profile = useProfile();
  const { states, rank } = useMedals();
  const [open, setOpen] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [frontOpen, setFrontOpen] = useState(false);
  const [when] = useState(partOfDay);
  const { tablet, width } = useResponsive();
  // A large screen puts the card beside the medals; a tablet held upright keeps one column with a roomier card.
  const two = tablet && width >= 900;
  const byId = (id: string) => states.find((s) => s.id === id) ?? null;

  // The card keeps the header's wash: a hint of the clock's tint over the card colour, the same on both faces.
  const tints = roles ? [roles.cC, roles.bC, roles.aC, roles.cC] : null;
  const onTints = roles ? [roles.cCon, roles.bCon, roles.aCon, roles.cCon] : null;
  const hero = tints ? mixHex(colors.surface, tints[when], 0.55) : colors.surfaceRaised;
  const onHero = onTints?.[when] ?? colors.text;

  const earned = states.filter((s) => s.earned);
  // The front: the medals chosen in the sheet, still earned, or the rarest three when nothing is chosen.
  const chosen = profile.showcase;
  const shown = chosen ? chosen.map(byId).filter((m): m is MedalState => !!m && m.earned) : rarestFirst(earned).slice(0, SHOWCASE_MAX);
  // What the sheet ticks: the same list the front shows, until the person changes it.
  const picked = chosen ?? shown.map((m) => m.id);
  const togglePick = (id: string) => {
    if (picked.includes(id)) setProfile({ showcase: picked.filter((x) => x !== id) });
    else if (picked.length < SHOWCASE_MAX) setProfile({ showcase: [...picked, id] });
  };
  const flip = () => {
    haptic('select');
    setFlipped((f) => !f);
  };

  const front = (
    <Pressable onPress={flip} accessibilityRole="button" accessibilityLabel={C.flipHint} style={[styles.card, styles.frontFace, tablet && styles.frontBig, { backgroundColor: hero }]}>
      <Avatar emblem={profile.emblem} size={tablet ? 160 : 104} />
      <View style={styles.panel}>
        <Text style={[type.body, { color: onHero }]}>{C.greeting[when]}</Text>
        <Text style={[type.heading, styles.name, { color: onHero }]} numberOfLines={1}>
          {profile.name.trim() || C.namePlaceholder}
        </Text>
        <View style={[styles.rank, { backgroundColor: onHero }]}>
          <Text style={[type.bodyStrong, { color: hero }]}>{rank.name}</Text>
        </View>
        {earned.length === 0 ? <Text style={[type.body, styles.none, { color: onHero }]}>{C.none}</Text> : null}
        {/* The medals themselves, as they are drawn in the grid below. */}
        <View style={styles.medals}>
          {shown.map((m) => (
            <MedalBadge key={m.id} medal={m} size={tablet ? 92 : 64} />
          ))}
        </View>
      </View>
      <Text style={[type.body, styles.tap, { color: onHero }]}>{C.tapToEdit}</Text>
    </Pressable>
  );

  // Only the header and the footer turn the card back. The fields, emblems and every other control keep their own taps.
  const back = (
    <View style={[styles.card, styles.backFace, { backgroundColor: hero }]}>
      <Pressable onPress={flip} accessibilityRole="button" accessibilityLabel={C.flipBack} style={styles.backHead}>
        <Text style={[type.heading, { color: onHero }]}>{C.title}</Text>
      </Pressable>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.backBody}>
        <TextField label={C.name} value={profile.name} placeholder={C.namePlaceholder} onChangeText={(name) => setProfile({ name })} maxLength={32} clearable />
        <Text style={[type.bodyStrong, { color: colors.text }]}>{C.emblem}</Text>
        <View style={styles.emblems}>
          {EMBLEMS.map((e) => {
            const gate = FREE_EMBLEMS.includes(e) ? undefined : medalFor({ emblem: e });
            const locked = !!gate && !byId(gate.id)?.earned;
            const on = profile.emblem === e;
            return (
              <View key={e} style={[styles.emblemCell, tablet && !two && styles.emblemCellWide]}>
                <PressableScale
                  haptic="select"
                  onPress={() => (locked && gate ? setOpen(gate.id) : setProfile({ emblem: e }))}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${e.replace(/-/g, ' ')}${locked ? `, ${medalCopy.locked}` : ''}`}
                >
                  <View style={[styles.emblem, { backgroundColor: on ? roles?.a ?? colors.accent : colors.surface }, on && styles.emblemOn]}>
                    <SeaIcon name={e} size={26} color={on ? roles?.aon ?? colors.bg : locked ? alpha(colors.text, 0.28) : colors.text} />
                    {locked ? <SeaIcon name="lock" size={14} color={colors.textMuted} style={styles.lock} /> : null}
                  </View>
                </PressableScale>
              </View>
            );
          })}
        </View>
        <ListRow icon="anchor" title={C.frontMedals} subtitle={C.frontPick(shown.length)} onPress={() => setFrontOpen(true)} accessibilityLabel={`${C.frontMedals}, ${C.frontPick(shown.length)}`} />
        <View style={styles.rankLine}>
          <WavyProgress progress={rank.progress} color={onHero} active={flipped} />
          <Text style={[type.body, { color: onHero }]}>{rank.next ? C.nextRank(rank.next.at - rank.points, rank.next.name) : C.topRank}</Text>
        </View>
      </ScrollView>
      <Pressable onPress={flip} accessibilityRole="button" accessibilityLabel={C.flipBack} style={styles.backFoot}>
        <Text style={[type.body, { color: onHero }]}>{C.flipBackHint}</Text>
      </Pressable>
    </View>
  );

  return (
    <SettingsPage title={C.title} maxWidth={two ? 1200 : undefined}>
      <Stack.Screen options={{ headerShown: false }} />

      {two ? (
        <View style={styles.columns}>
          <View style={styles.side}>
            <FlipCard front={front} back={back} flipped={flipped} />
          </View>
          <View style={styles.main}>
            <SectionHeader title={medalCopy.title} />
            <MedalGrid states={states} onPick={(m) => setOpen(m.id)} />
          </View>
        </View>
      ) : (
        <FlipCard front={front} back={back} flipped={flipped} />
      )}
      {two ? null : <SectionHeader title={medalCopy.title} />}
      {two ? null : <MedalGrid states={states} onPick={(m) => setOpen(m.id)} />}

      <Text style={[type.body, styles.local, { color: colors.textMuted }]}>{C.local}</Text>
      <MedalSheet medal={open ? byId(open) : null} onClose={() => setOpen(null)} />

      <Sheet visible={frontOpen} onClose={() => setFrontOpen(false)} title={C.frontSheet} subtitle={C.frontSheetBody} stableHeight>
        <ListRow
          icon="anchor"
          title={C.frontAuto}
          subtitle={C.frontAutoBody}
          accessibilityLabel={C.frontAuto}
          accessory={chosen === null ? <PixelIcon name="check" size={20} color={colors.accent} /> : null}
          onPress={() => setProfile({ showcase: null })}
        />
        {rarestFirst(earned).map((m) => {
          const on = picked.includes(m.id);
          return (
            <PressableScale
              key={m.id}
              haptic="select"
              scaleTo={0.98}
              onPress={() => togglePick(m.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${m.name}, ${medalCopy.rarity[m.rarity]}, ${on ? 'on the front' : 'not on the front'}`}
              style={[styles.pickRow, { backgroundColor: on ? alpha(colors.accent, 0.14) : colors.surfaceRaised }]}
            >
              <MedalBadge medal={m} size={48} />
              <View style={styles.pickText}>
                <Text style={[type.bodyStrong, { color: colors.text }]} numberOfLines={1}>{m.name}</Text>
                <Text style={[type.body, { color: colors.textMuted }]}>{medalCopy.rarity[m.rarity]}</Text>
              </View>
              {on ? <PixelIcon name="check" size={20} color={colors.accent} /> : null}
            </PressableScale>
          );
        })}
        <Caption>{picked.length >= SHOWCASE_MAX ? C.frontFull : C.frontPick(picked.length)}</Caption>
      </Sheet>
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  // One radius on every corner, the same on both faces of the card.
  card: { alignItems: 'center', gap: spacing.md, borderRadius: 36, padding: spacing.lg, overflow: 'hidden' }, // design-exception: captain card
  // The front is tall enough for the words, the medals and the hint to breathe.
  frontFace: { minHeight: 460, justifyContent: 'center' }, // design-exception: captain card height
  backFace: { flex: 1, alignItems: 'stretch' },
  frontBig: { minHeight: 600, gap: spacing.lg }, // design-exception: captain card height on a tablet
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl },
  side: { width: 420 }, // design-exception: the card's column beside the medals
  main: { flex: 1, gap: spacing.md },
  backHead: { alignSelf: 'stretch', paddingVertical: spacing.xs },
  backFoot: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: spacing.sm },
  panel: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.sm, borderRadius: 24, padding: spacing.md }, // design-exception: words panel
  name: { fontSize: 30, lineHeight: 36, maxWidth: '100%' }, // design-exception: captain name
  rank: { borderRadius: 999, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  none: { textAlign: 'center' },
  medals: { flexDirection: 'row', gap: spacing.md, minHeight: 64, alignItems: 'center', justifyContent: 'center' },
  tap: { textAlign: 'center', opacity: 0.8 },
  backBody: { gap: spacing.md, paddingBottom: spacing.lg },
  emblems: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  // Four to a row: the emblems get room to be tapped, and the grid runs to a third row.
  emblemCell: { width: '25%', alignItems: 'center' },
  emblemCellWide: { width: '12.5%' }, // design-exception: eight to a row across a wide card
  emblem: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }, // design-exception: emblem button
  emblemOn: { borderRadius: 18 }, // design-exception: chosen emblem squares off
  lock: { position: 'absolute', right: 4, bottom: 4 },
  rankLine: { gap: spacing.sm },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 24, padding: spacing.md }, // design-exception: medal pick row
  pickText: { flex: 1 },
  local: { textAlign: 'center' },
});
