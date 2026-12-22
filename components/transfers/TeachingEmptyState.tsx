import React, { useMemo } from 'react';
import { QuickChips } from './QuickChips';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';
import { ThemeColors, radius, spacing, touch, type } from '../../constants/theme';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { Button, PressableScale } from '../ui';
import { empty } from '../../constants/copy';
import { PopIn } from '../motion/PopIn';
import { ExpressiveHero } from '../onboarding/ExpressiveHero';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { SoftShape } from '../expressive/SoftShape';
import { stackCorners, STACK_CARD_HEIGHT } from './ExpressiveCardFace';
import { PracticeWave } from './PracticeWave';
import { SwipeRow } from './SwipeRow';
import { hideTip as hideTipPref, showAllTips, useHiddenTips } from '../../utils/prefs/tipsHidden';
import { playSound } from '../../utils/sounds';

import { DISPLAY_FONT } from '../../constants/fontStyles';
import { roleCycle, type ExpressiveRoles } from '../../constants/expressivePalette';

/** Dismissing a tip makes the same sound as removing a wave. */
const hideTip = (key: string) => {
  playSound('removed');
  hideTipPref(key);
};

/** Room under the content for the + button, which floats over this screen's bottom corner. */
const FAB_CLEARANCE = 96;

export interface TeachingEmptyStateProps {
  /** Opens the add screen, where a link can be typed or pasted. The main button. */
  onAdd: () => void;
  onOpenFile: () => void;
  /** Opens Search. */
  onSearch: () => void;
  /** Opens the in-app Browser. */
  onBrowse: () => void;
  /** Opens the QR scanner. */
  onScan?: () => void;
  /** Opens Surprise me. */
  onSurprise?: () => void;
  /** Search sources switched on, for the Search tile's subtitle. */
  searchSources: number;
  /** Expressive: the hero. It scrolls with the tips, so the whole page moves together. */
  header?: React.ReactNode;
}

function FinderTile({ icon, title, subtitle, onPress }: { icon: PixelIconName; title: string; subtitle: string; onPress: () => void }) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      containerStyle={styles.tileOuter}
      style={styles.finder}
    >
      <PixelIcon name={icon} size={24} color={colors.download} />
      <Text style={styles.finderTitle}>{title}</Text>
      <Text style={styles.finderSub}>{subtitle}</Text>
    </PressableScale>
  );
}

/** Shown when there are no transfers. Teaches the ways to add one: a link, a .torrent file, or finding something. */
export function TeachingEmptyState({ onAdd, onOpenFile, onSearch, onBrowse, onScan, onSurprise, searchSources, header }: TeachingEmptyStateProps) {
  const { colors, expressive } = useTheme();
  const { roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive, roles as ExpressiveRoles | null), [colors, expressive, roles]);
  const hint = empty.transfers.shareHint;
  const hidden = useHiddenTips();
  if (expressive && roles) {
    // Each tip is a card in the stack. One of them is a practice wave you can really swipe; nothing here is a download.
    type Tip = { key: string; title: string; meta: string; line: string; icon: WaaverIconName; shape: 'burst' | 'c9' | 'c8' | 'c7'; bg: string; fg: string; onPress?: () => void; practice?: boolean };
    // Tips use the three main colours in turn: primary, secondary, tertiary. The third tip is tertiary and the fourth is primary.
    const baseTips: Omit<Tip, 'bg' | 'fg'>[] = [
      { key: 'welcome', title: 'Welcome to Waaver', meta: 'Tutorial · 1 min', line: 'Tap to paste your first link or magnet.', icon: 'download', shape: 'burst', onPress: onAdd },
      { key: 'practice', title: 'Practice wave', meta: 'Try it', line: '', icon: 'download', shape: 'burst', practice: true },
      { key: 'hold', title: 'Hold for more', meta: 'Tips and tricks', line: 'Press and hold a wave to open its menu, with open, share, details and remove.', icon: 'queue', shape: 'c9' },
      { key: 'find', title: 'Find something', meta: 'Tutorial · 2 min', line: 'Search many sources at once, and add a result with one tap.', icon: 'search', shape: 'c8', onPress: onSearch },
      { key: 'browse', title: 'Grab a video', meta: 'Tutorial · 2 min', line: 'Open a page in the browser. Waaver finds the videos on it for you.', icon: 'globe', shape: 'c7', onPress: onBrowse },
      { key: 'share', title: 'Share into Waaver', meta: 'Tips and tricks', line: 'In any app, tap Share and pick Waaver to add a link without copying it.', icon: 'share', shape: 'c9' },
    ];
    const allTips: Tip[] = baseTips.map((t, i) => ({ ...t, ...roleCycle(roles, i) }));
    const tips = allTips.filter((t) => !hidden.includes(t.key));
    return (
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} style={styles.xScroll} overScrollMode="always" bounces contentContainerStyle={styles.xContent} testID="transfers-empty">
        {header}
        <QuickChips onScan={onScan} onOpenFile={onOpenFile} onSurprise={onSurprise} />
        <View style={styles.xList}>
          {tips.length === 0 ? (
            <PressableScale onPress={showAllTips} haptic="tap" accessibilityRole="button" accessibilityLabel="Show the tips again" style={styles.xShow}>
              <WaaverIcon name="refresh" size={20} color={roles.ink} />
              <Text style={[styles.xShowText, { color: roles.ink }]}>Show tips</Text>
            </PressableScale>
          ) : null}
          {tips.map((t, i) => {
            const position = i === tips.length - 1 ? 'last' : 'middle';
            return (
              <PopIn key={t.key} index={i} grow={false} style={i === 0 ? undefined : styles.xGap}>
                {t.practice ? (
                  <PracticeWave index={i} position={position} onDismiss={() => hideTip(t.key)} />
                ) : (
                  <SwipeRow id={`tip-${t.key}`} right={t.onPress ? { kind: 'open', label: 'Open' } : null} left enabled onRight={() => t.onPress?.()} onLeft={() => hideTip(t.key)}>
                  <PressableScale
                    onPress={t.onPress}
                    disabled={!t.onPress}
                    haptic="tap"
                    accessibilityRole={t.onPress ? 'button' : 'text'}
                    accessibilityLabel={`${t.title}. ${t.meta}. ${t.line}`}
                    style={[styles.xCard, stackCorners(position), { backgroundColor: t.bg }]}
                  >
                    <View style={styles.xTop}>
                      <SoftShape kind={t.shape} size={48} fill={roles.pill}>
                        <WaaverIcon name={t.icon} size={24} color={roles.pillOn} />
                      </SoftShape>
                      <View style={styles.xTitles}>
                        <Text style={[styles.xName, { color: t.fg }]} numberOfLines={1}>{t.title}</Text>
                        <Text style={[styles.xMeta, { color: t.fg }]} numberOfLines={1}>{t.meta}</Text>
                      </View>
                      <Text style={[styles.xStep, { color: t.fg }]}>{i + 1}</Text>
                    </View>
                    <Text style={[styles.xLine, { color: t.fg }]} numberOfLines={2}>{t.line}</Text>
                  </PressableScale>
                  </SwipeRow>
                )}
              </PopIn>
            );
          })}
        </View>
      </ScrollView>
    );
  }
  return (
    <View style={styles.root} testID="transfers-empty">
      <View style={styles.tile}>
        <PixelIcon name="transfers" size={24} color={colors.textMuted} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {empty.transfers.none.title}
      </Text>
      <Text style={styles.body}>{empty.transfers.none.body}</Text>
      <View style={styles.actions}>
        <Button label="Add a link" icon="link" fullWidth onPress={onAdd} />
        <Button label="Open a .torrent file" icon="file" variant="ghost" fullWidth onPress={onOpenFile} />
      </View>
      <View style={styles.divider}>
        <View style={styles.rule} />
        <Text style={styles.dividerLabel}>or find something</Text>
        <View style={styles.rule} />
      </View>
      <View style={styles.finders}>
        <FinderTile icon="search" title="Search" subtitle={`${searchSources} ${searchSources === 1 ? 'source' : 'sources'} at once`} onPress={onSearch} />
        <FinderTile icon="network" title="Browser" subtitle="Find videos on a page" onPress={onBrowse} />
      </View>
      <View style={styles.hint} accessible accessibilityLabel={hint}>
        <PixelIcon name="share" size={16} color={colors.textMuted} />
        <Text style={styles.hintText}>
          {/* The two words to look for in the other app's menus stand out. */}
          {hint.split(/("Share"|Waaver)/).map((part, i) =>
            i % 2 === 1 ? <Text key={i} style={styles.hintStrong}>{part}</Text> : part,
          )}
        </Text>
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean, r?: ExpressiveRoles | null) =>
  StyleSheet.create({
    xScroll: { flex: 1 },
    xContent: { paddingBottom: 130 }, // design-exception: clears the floating dock
    xList: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
    xShow: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 20, borderRadius: 24, backgroundColor: c.surface }, // design-exception: pill button 48
    xShowText: { ...type.bodyStrong, fontSize: 15 }, // design-exception: pill label 15
    xGap: { marginTop: spacing.md },
    xCard: { height: STACK_CARD_HEIGHT, paddingTop: 10, paddingHorizontal: 18 }, // design-exception: card padding 10 / 18
    xTop: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 48 },
    xTitles: { flex: 1, minWidth: 0 },
    xName: { ...type.heading, fontSize: 17, lineHeight: 22 }, // design-exception: card title 17
    xMeta: { ...type.body, fontSize: 12, lineHeight: 16, opacity: 0.75, marginTop: 1 }, // design-exception: card detail 12
    xStep: { fontFamily: DISPLAY_FONT, fontSize: 30, lineHeight: 36 }, // design-exception: step number in the display face
    xLine: { ...type.body, fontSize: 13, lineHeight: 18, opacity: 0.9, marginTop: 6 }, // design-exception: tip line 13
    root: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xxl, paddingTop: spacing.xxxl, paddingBottom: FAB_CLEARANCE },
    tile: {
      width: 56,
      height: 56,
      borderRadius: expressive ? M3Radius.extraLarge : radius.lg,
      backgroundColor: c.surfaceRaised,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { ...type.bodyStrong, fontSize: type.size.xl, color: c.text, marginTop: spacing.lg, textAlign: 'center' },
    body: { ...type.body, fontSize: type.size.md, lineHeight: 19, color: c.textMuted, marginTop: spacing.sm, textAlign: 'center', maxWidth: 300 },
    actions: { marginTop: spacing.xl, alignSelf: 'stretch', gap: spacing.sm },
    divider: { marginTop: spacing.xl, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: c.border },
    dividerLabel: { ...type.body, fontSize: type.size.sm, color: c.textMuted },
    finders: { marginTop: spacing.lg, alignSelf: 'stretch', flexDirection: 'row', gap: spacing.md },
    tileOuter: { flex: 1 },
    finder: {
      minHeight: touch.min,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
      paddingVertical: spacing.lg,
      paddingHorizontal: spacing.sm,
      borderRadius: expressive ? M3Radius.extraLarge : radius.lg,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    finderTitle: { ...type.bodyStrong, fontSize: type.size.base, color: c.text, textAlign: 'center' },
    hint: { marginTop: spacing.xxl, minHeight: touch.min, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
    hintText: { ...type.body, fontSize: type.size.sm, lineHeight: 16, color: c.textMuted, textAlign: 'center' },
    hintStrong: { ...type.bodyStrong, color: c.text },
    finderSub: { ...type.body, fontSize: type.size.sm, lineHeight: 16, color: c.textMuted, textAlign: 'center' },
  });
