import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { spacing, type } from '../../constants/theme';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { PressableScale } from '../ui/PressableScale';
import { useMotion } from '../ui/useMotion';
import { isNight, type ExpressiveRoles } from '../../constants/expressivePalette';

export interface ToolbarAction {
  key: string;
  icon: PixelIconName;
  label: string;
  /** Said by TalkBack instead of the label, where the label alone is too little. */
  spoken?: string;
  onPress: () => void;
  /** The one labelled action (Pause, Resume, Play): a filled chip in the primary colour. */
  primary?: boolean;
  disabled?: boolean;
  /** So a sheet this action opens can hand TalkBack focus back to it. */
  anchorRef?: React.Ref<any>;
  testID?: string;
}

/**
 * Expressive transfer pages: a small floating toolbar at the bottom, in the tertiary colour. The primary action carries its
 * word; the rest are round icon buttons. It replaces the actions that used to sit in the top bar, so nothing is lost,
 * and lives where the thumb is. Pages leave room for it with `DETAIL_TOOLBAR_SPACE`.
 */
export function DetailToolbar({ actions }: { actions: ToolbarAction[] }) {
  const { roles } = useTheme();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const styles = useMemo(makeStyles, []);
  if (!roles || actions.length === 0) return null;
  const night = isNight(roles.ink);
  return (
    <View style={[styles.wrap, { bottom: insets.bottom + spacing.md }]} pointerEvents="box-none">
      <Animated.View
        entering={motion.disabled ? undefined : FadeInDown.springify().damping(14).stiffness(220)}
        exiting={motion.disabled ? undefined : FadeOutDown.duration(motion.fast)}
        style={[styles.bar, { backgroundColor: night ? (roles as ExpressiveRoles).cC : roles.c }]}
        accessibilityRole="toolbar"
      >
        {actions.map((a) => (
          <PressableScale
            key={a.key}
            haptic="tap"
            disabled={a.disabled}
            pressableRef={a.anchorRef}
            testID={a.testID}
            accessibilityRole="button"
            accessibilityLabel={a.spoken ?? a.label}
            accessibilityState={{ disabled: a.disabled }}
            onPress={a.onPress}
            style={[a.primary ? styles.primary : styles.round, a.primary && { backgroundColor: roles.a }, a.disabled && styles.off]}
          >
            <PixelIcon name={a.icon} size={20} color={a.primary ? roles.aon : night ? (roles as ExpressiveRoles).cCon : roles.con} />
            {a.primary ? <Text style={[styles.label, { color: roles.aon }]} numberOfLines={1}>{a.label}</Text> : null}
          </PressableScale>
        ))}
      </Animated.View>
    </View>
  );
}

/** Bottom room a scrolling page keeps so its last row clears the toolbar (bar 52 + gaps). */
export const DETAIL_TOOLBAR_SPACE = 52 + spacing.md * 2;

const makeStyles = () =>
  StyleSheet.create({
    wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, height: 52, paddingHorizontal: spacing.xs, borderRadius: 26 }, // design-exception: toolbar 52 high, fully rounded
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, // design-exception: 44 round target
    primary: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, height: 44, paddingHorizontal: spacing.lg, borderRadius: 22 }, // design-exception: 44 high chip
    label: { ...type.bodyStrong, fontSize: 14 }, // design-exception: toolbar label 14
    off: { opacity: 0.4 },
  });
