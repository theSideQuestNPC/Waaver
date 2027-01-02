import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEngineActions, useEngineNotice } from '../../context/EngineContext';
import { useTheme } from '../../context/ThemeContext';
import { spacing, type } from '../../constants/theme';
import { SNACK_MAX_WIDTH } from '../../constants/layoutM3';
import { ensureContrast } from '../../utils/color';
import { WaaverIcon } from '../WaaverIcon';
import { Banner } from './Banner';
import { PressableScale } from './PressableScale';
import { useMotion } from './useMotion';

/** Bottom of the tab bar (56) plus a gap. Matches where Transfers used to place its own notice. */
const TAB_BAR_CLEARANCE = 56 + spacing.sm;

/** Full-screen lists that have no tab bar under them: the notice sits at the bottom edge instead of floating over a row. */
const NO_TAB_BAR_SCREENS = new Set(['browser-history', 'browser-bookmarks']);

/**
 * The one place engine notices ("Added to Transfers.", "Link copied.", Undo after a remove) show.
 * It sits at the app root so every screen and sheet can raise one. It is a one-line snackbar: the message, then its
 * action (Undo, Retry…) inline, kept until the engine times it out, or a dismiss button for a plain one.
 */
export function NoticeHost() {
  const { notice } = useEngineNotice();
  const { dismissNotice } = useEngineActions();
  const insets = useSafeAreaInsets();
  const screen = useSegments()[0];
  const { expressive, roles } = useTheme();
  const motion = useMotion();
  const styles = useMemo(makeStyles, []);
  if (!notice) return null;
  const clearance = NO_TAB_BAR_SCREENS.has(screen) ? 0 : TAB_BAR_CLEARANCE;
  return (
    <View style={[wrapStyle.wrap, { bottom: insets.bottom + spacing.lg + clearance }]} pointerEvents="box-none">
      {expressive && roles ? (
        // A Material 3 snackbar: the inverse surface (ink on the page colour, flipped), the message, then its action.
        <Animated.View
          key={notice.message}
          entering={motion.disabled ? undefined : FadeInDown.springify().damping(13).stiffness(230)}
          exiting={motion.disabled ? undefined : FadeOutDown.duration(motion.fast)}
          style={[styles.snack, { backgroundColor: roles.ink }]}
          accessibilityLiveRegion="polite"
        >
          <Text style={[styles.snackText, { color: roles.bg }]}>{notice.message}</Text>
          {notice.actionLabel ? (
            <PressableScale onPress={notice.onAction} haptic="tap" accessibilityRole="button" accessibilityLabel={notice.actionLabel} style={styles.snackAction}>
              <Text style={[styles.snackActionText, { color: ensureContrast(roles.b, roles.ink, 4.5) }]}>{notice.actionLabel}</Text>
            </PressableScale>
          ) : null}
          <PressableScale onPress={dismissNotice} haptic="tap" accessibilityRole="button" accessibilityLabel="Dismiss" style={styles.snackAction}>
            <WaaverIcon name="close" size={20} color={roles.bg} />
          </PressableScale>
        </Animated.View>
      ) : (
      <Banner
        tone="neutral"
        compact
        title={notice.message}
        actionLabel={notice.actionLabel}
        onAction={notice.onAction}
        onDismiss={dismissNotice}
      />
      )}
    </View>
  );
}

const wrapStyle = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.lg, right: spacing.lg, alignItems: 'center' },
});

const makeStyles = () =>
  StyleSheet.create({
    snack: { width: '100%', maxWidth: SNACK_MAX_WIDTH, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.lg, paddingRight: spacing.sm, paddingVertical: spacing.sm, borderRadius: 16 }, // design-exception: snackbar 52 high, 16 corners
    snackText: { ...type.body, flex: 1, fontSize: 14, lineHeight: 20 }, // design-exception: snackbar message 14
    snackAction: { minHeight: 44, minWidth: 44, paddingHorizontal: spacing.sm, alignItems: 'center', justifyContent: 'center' }, // design-exception: action target 44
    snackActionText: { ...type.bodyStrong, fontSize: 14 }, // design-exception: snackbar action 14
  });
