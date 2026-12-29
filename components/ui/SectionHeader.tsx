import React, { useContext, useMemo } from 'react';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SettingTone } from '../settings/SettingBadge';
import { ThemeColors, spacing, type, touch } from '../../constants/theme';
import { FocusAnchor, sectionKey } from '../settings/settingsFocus';

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Small element after the title, such as a tag. */
  trailing?: React.ReactNode;
}

export function SectionHeader({ title, actionLabel, onAction, trailing }: SectionHeaderProps) {
  const { colors, expressive } = useTheme();
  // On a settings page the heading is large and in ink. `SettingsPage` keeps it close to the card it names.
  const inSettings = useContext(SettingTone) !== null && expressive;
  const compact = useUiLayout() === 'compact';
  const styles = useMemo(() => makeStyles(colors, expressive, compact), [colors, expressive, compact]);
  return (
    <FocusAnchor anchorKey={sectionKey(title)}>
      <View style={[styles.row, inSettings && styles.settingsRow]}>
        <Text style={[styles.title, inSettings && styles.settingsTitle]} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
        {actionLabel && onAction ? (
          <Pressable
            onPress={onAction}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            <Text style={styles.actionText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </FocusAnchor>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean, compact: boolean) =>
  StyleSheet.create({
    row: {
      minHeight: expressive ? 44 : touch.min,
      flexDirection: 'row',
      alignItems: expressive ? 'center' : 'flex-end',
      justifyContent: expressive ? 'flex-start' : 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: expressive ? (compact ? spacing.xs : spacing.xl) : 0,
      paddingBottom: compact ? spacing.xs : spacing.sm,
      gap: expressive ? spacing.sm : 0,
    },
    title: {
      ...type.bodyStrong,
      fontSize: expressive ? 15 : type.size.sm, // design-exception: section label 15
      color: c.textMuted,
      flexShrink: 1,
    },
    settingsRow: { minHeight: 30, paddingHorizontal: spacing.sm, paddingTop: 0, paddingBottom: 0 }, // design-exception: section title row
    settingsTitle: { ...type.heading, fontSize: 24, lineHeight: 30, color: c.text }, // design-exception: section title 24
    trailing: { marginLeft: spacing.sm, marginRight: 'auto' },
    action: { minHeight: 20, justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    actionText: { ...type.bodyStrong, fontSize: type.size.sm, color: c.accentText },
  });
