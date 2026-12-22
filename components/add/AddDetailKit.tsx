import { SiteMarkForUrl, siteMarkFor } from '../brand/SiteMark';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, alpha, spacing, type } from '../../constants/theme';
import { DISPLAY_FONT } from '../../constants/fontStyles';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { SoftShape } from '../expressive/SoftShape';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { IconButton, PlainIconButtons } from '../ui/IconButton';
import { PressableScale } from '../ui/PressableScale';

/** The side padding of the screens that use these pieces; the hero pulls out by the same amount to touch the edges. */
export const ADD_SIDE = spacing.xl;

/**
 * The top of an Expressive add screen: a full-colour hero that runs to the top and side edges like Waves, with back inside it.
 * A big soft badge, the name of what is being added in large type, and its facts as chips.
 */
export function AddHero({ kicker, title, chips, icon = 'download', siteUrl, onBack, side = ADD_SIDE }: { kicker: string; title: string; chips: string[]; icon?: WaaverIconName; /** The pasted link: a known social or video site shows its own logo in the badge. */ siteUrl?: string | null; onBack?: () => void; /** The side padding of the list the hero sits in, which it pulls out of to reach the edges. */ side?: number }) {
  const { roles, colors } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(colors, r), [colors, r]);
  if (!r) return null;
  return (
    <View style={[styles.hero, { paddingTop: insets.top + spacing.xs, marginHorizontal: -side }]} accessible accessibilityLabel={`${title}. ${chips.join(', ')}`}>
      <PlainIconButtons.Provider value>
        <View style={styles.heroHead}>
          {onBack ? <IconButton icon="back" accessibilityLabel="Go back" color={r.heron} onPress={onBack} /> : null}
          <Text style={styles.kicker}>{kicker}</Text>
        </View>
      </PlainIconButtons.Provider>
      <View style={styles.heroBody}>
        <SoftShape kind="burst" size={84} fill={r.heroAcc}>
          {siteMarkFor(siteUrl) ? <SiteMarkForUrl url={siteUrl} size={46} /> : <WaaverIcon name={icon} size={36} color={r.hero} />}
        </SoftShape>
        <Text style={styles.heroTitle} numberOfLines={3} ellipsizeMode="middle">{title}</Text>
      </View>
      <View style={styles.chips}>
        {chips.map((c) => (
          <View key={c} style={styles.chip}>
            <Text style={styles.chipText}>{c}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** The link the add came from, as a small card: a link badge and the address, which can run to two lines. */
export function SourceCard({ url }: { url: string }) {
  const { roles, colors } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(colors, r), [colors, r]);
  if (!r) return null;
  return (
    <View style={styles.source} accessible accessibilityLabel={`Link ${url}`}>
      <View style={styles.sourceIcon}>
        {siteMarkFor(url) ? <SiteMarkForUrl url={url} size={32} /> : <WaaverIcon name="link" size={20} color={colors.text} />}
      </View>
      <Text style={styles.sourceText} numberOfLines={2} ellipsizeMode="middle">{url}</Text>
    </View>
  );
}

/** How many parts to split the download into: round number buttons, the chosen one filled. */
export function PartsCard<T extends number>({ options, value, onChange, disabled }: { options: readonly T[]; value: T; onChange: (v: T) => void; disabled?: boolean }) {
  const { roles, colors } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(colors, r), [colors, r]);
  if (!r) return null;
  return (
    <View style={styles.parts}>
      <View style={styles.partsHead}>
        <Text style={styles.partsLabel}>Parts</Text>
        <Text style={styles.partsValue}>{value}</Text>
      </View>
      <View style={styles.partsRow} accessibilityRole="radiogroup" accessibilityLabel="Parts">
        {options.map((n) => {
          const on = n === value;
          return (
            <PressableScale
              key={n}
              onPress={() => onChange(n)}
              disabled={disabled}
              haptic="select"
              accessibilityRole="radio"
              accessibilityState={{ selected: on, disabled }}
              accessibilityLabel={`${n} parts`}
              containerStyle={styles.partWrap}
              style={[styles.part, on && { backgroundColor: r.c, borderRadius: 24 }]} // design-exception: selected part rounds to a circle
            >
              <Text style={[styles.partText, on && { color: r.con }]}>{n}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors, r: ExpressiveRoles | null) =>
  StyleSheet.create({
    hero: { backgroundColor: r?.hero, borderBottomLeftRadius: 44, borderBottomRightRadius: 44, paddingHorizontal: ADD_SIDE, paddingBottom: spacing.xl, marginBottom: spacing.lg, gap: spacing.md }, // design-exception: hero radius 44
    heroHead: { height: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginLeft: -8 }, // design-exception: hero header 56 high
    kicker: { ...type.bodyStrong, fontSize: 16, color: r?.heron, opacity: 0.85 }, // design-exception: hero kicker 16
    heroBody: { gap: spacing.md },
    heroTitle: { fontFamily: DISPLAY_FONT, fontSize: 26, lineHeight: 32, color: r?.heron }, // design-exception: hero title in the display face
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: { height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: r ? alpha(r.heron, 0.16) : undefined, justifyContent: 'center' }, // design-exception: hero chip 34 high
    chipText: { ...type.mono, fontSize: 13, color: r?.heron }, // design-exception: chip 13
    source: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 28, borderTopRightRadius: 10, backgroundColor: c.surface }, // design-exception: info card 28 with one 10 corner
    sourceIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }, // design-exception: icon square 40 / 14
    sourceText: { ...type.mono, flex: 1, minWidth: 0, fontSize: 12, lineHeight: 17, color: c.textMuted }, // design-exception: address 12
    parts: { padding: 16, borderRadius: 32, borderBottomRightRadius: 12, backgroundColor: c.surface, gap: 12 }, // design-exception: card 32 with one 12 corner
    partsHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    partsLabel: { ...type.bodyStrong, fontSize: 17, color: c.text }, // design-exception: card title 17
    partsValue: { fontFamily: DISPLAY_FONT, fontSize: 28, lineHeight: 32, color: r?.a }, // design-exception: number in the display face
    partsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    partWrap: { width: 48, height: 48 },
    part: { width: 48, height: 48, borderRadius: 16, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }, // design-exception: part button 48 / 16
    partText: { ...type.bodyStrong, fontSize: 16, color: c.text }, // design-exception: part number 16
  });
