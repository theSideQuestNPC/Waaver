import { useDockScroll } from '../tabs/dockScroll';
import React, { useMemo } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { useKeyboardInset } from '../assistant/useKeyboardInset';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSegments } from 'expo-router';
import { PageTint, useTheme } from '../../context/ThemeContext';
import { waveBackground, mixHex, settingsPageColor, type ExpressiveRoles } from '../../constants/expressivePalette';
import { ensureContrast } from '../../utils/color';
import { PageInkContext, type PageInk } from './pageInk';
import { ThemeColors, spacing, type } from '../../constants/theme';
import { IconButton } from './IconButton';
import { PopIn } from '../motion/PopIn';
import { ScreenTitleTrace } from '../debug/UiTraceHost';
import { uiTraceOn } from '../../utils/debug/uiTrace';

export interface ScreenProps {
  /** Leave it out to keep back and actions with no title, when the screen shows its own heading. */
  title?: string;
  /** What a screen reader says for the title, when it should say more than the title shows (a name and a state). */
  titleAccessibilityLabel?: string;
  onBack?: () => void;
  /** Right-side header actions (IconButtons). */
  actions?: React.ReactNode;
  scroll?: boolean;
  /**
   * Safe-area edges to pad. Default: all four, so a pushed screen's last buttons clear the system navigation bar
   * (the app draws edge-to-edge, so the bar overlaps the bottom of the window). Tab screens and screens that pad the bottom
   * themselves pass EDGES_NO_BOTTOM.
   */
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  contentStyle?: StyleProp<ViewStyle>;
  /** Expressive: the page wears the primary colour, as the Waves page does. A detail page sets it. */
  tinted?: boolean;
  children?: React.ReactNode;
  testID?: string;
}

/** The tab bar owns the bottom inset, so a tab screen leaves that edge out. */
export const EDGES_NO_BOTTOM: NonNullable<ScreenProps['edges']> = ['top', 'left', 'right'];
export const EXPRESSIVE_EDGES: NonNullable<ScreenProps['edges']> = ['left', 'right'];
const EDGES_ALL: NonNullable<ScreenProps['edges']> = ['top', 'left', 'right', 'bottom'];

/**
 * Bottom padding for a bar or list end that a screen draws itself (the screen leaves the bottom edge out). The inset is the
 * height of the system navigation bar, so padding by it alone leaves the last control touching the bar; the extra
 * keeps it clear. The window reaches under that bar on every Android version, and Android 8.1 reports the bar's height
 * like any other, so one rule serves them all.
 */
export function useBottomBarPadding(): number {
  return useSafeAreaInsets().bottom + spacing.sm;
}

export function Screen({
  title,
  titleAccessibilityLabel,
  onBack,
  actions,
  scroll = false,
  edges = EDGES_ALL,
  contentStyle,
  tinted = false,
  children,
  testID,
}: ScreenProps) {
  const { colors, expressive, roles, dark } = useTheme();
  const seg = useSegments() as string[];
  // Settings: no drifting shapes, and a grey page (neither near-black nor near-white) behind the tiles.
  const inSettings = seg[0] === 'settings' || (seg[0] === '(tabs)' && seg[1] === 'settings');
  const settingsBg = inSettings && expressive && roles ? settingsPageColor(roles as ExpressiveRoles, dark) : undefined;
  const pageColor = tinted && expressive && roles ? waveBackground(roles as ExpressiveRoles) : undefined;
  // Text straight on the page colour is held to a strong ratio against that colour, not against the usual background.
  const pageInk = useMemo<PageInk | null>(() => {
    if (!pageColor || !roles) return null;
    const text = ensureContrast(roles.aon, pageColor, 7);
    return { text, muted: ensureContrast(mixHex(text, pageColor, 0.2), pageColor, 4.5) };
  }, [pageColor, roles]);
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const hasHeader = !!title || !!onBack || !!actions;
  const onDockScroll = useDockScroll();
  const { ref: kbRef, inset: kbInset } = useKeyboardInset();
  const kb = Platform.OS === 'android' ? kbInset : 0;
  return (
    <PageInkContext.Provider value={pageInk}>
    <TintWrap on={!!pageColor}>
    <SafeAreaView style={[styles.root, pageColor ? { backgroundColor: pageColor } : settingsBg ? { backgroundColor: settingsBg } : null]} edges={edges} testID={testID}>
      {uiTraceOn() ? <ScreenTitleTrace title={title} /> : null}
      {hasHeader ? (
        <View style={[styles.header, expressive && roles ? { backgroundColor: 'transparent' } : null]}>
          {onBack ? <IconButton icon="back" bare onPress={onBack} accessibilityLabel="Go back" /> : null}
          {title ? (
            <Text style={[styles.title, !onBack && styles.titleNoBack, pageInk && { color: pageInk.text }]} numberOfLines={1} accessibilityRole="header" accessibilityLabel={titleAccessibilityLabel}>
              {title}
            </Text>
          ) : (
            // No title: the screen draws its own heading below (a detail screen's name), and an empty
            // heading here would be a stop with nothing to read. The spacer keeps the actions on the right.
            <View style={styles.spacer} />
          )}
          <View style={styles.actions}>{actions}</View>
        </View>
      ) : null}
      {scroll ? (
        <View ref={kbRef} style={styles.fill}>
        <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} style={styles.fill} overScrollMode="always" bounces contentContainerStyle={[contentStyle, kb > 0 ? { paddingBottom: kb + spacing.lg } : null]} keyboardShouldPersistTaps="handled" onScroll={onDockScroll} scrollEventThrottle={32}>
          {expressive
            ? React.Children.toArray(children).map((child, i) => (
                <PopIn key={(child as React.ReactElement).key ?? i} index={i} grow={false}>
                  {child}
                </PopIn>
              ))
            : children}
        </ScrollView>
        </View>
      ) : (
        <View style={[styles.fill, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
    </TintWrap>
    </PageInkContext.Provider>
  );
}

/** Lighter containers on pages painted in the primary colour; a plain pass-through everywhere else. */
function TintWrap({ on, children }: { on: boolean; children: React.ReactNode }) {
  return on ? <PageTint>{children}</PageTint> : <>{children}</>;
}

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    fill: { flex: 1 },
    // M3 top app bars are taller with more air around the title.
    header: {
      minHeight: expressive ? 72 : 56,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: expressive ? spacing.xl : spacing.sm,
      backgroundColor: c.bg,
    },
    title: { ...type.heading, fontSize: expressive ? 30 : type.size.xl, letterSpacing: expressive ? -0.5 : 0, // design-exception: sheet screen title
       color: c.text, flex: 1, marginLeft: spacing.xs },
    titleNoBack: { marginLeft: spacing.sm },
    spacer: { flex: 1 },
    actions: { flexDirection: 'row', alignItems: 'center' },
  });
