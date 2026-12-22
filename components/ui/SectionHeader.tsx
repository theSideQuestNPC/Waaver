import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { usePageInk } from './pageInk';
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
  const { colors: base, expressive } = useTheme();
  const ink = usePageInk();
  const colors = useMemo(() => (ink ? { ...base, textMuted: ink.muted } : base), [base, ink]);
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  return (
    <FocusAnchor anchorKey={sectionKey(title)}>
      <View style={styles.row}>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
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

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    row: {
      minHeight: expressive ? 44 : touch.min,
      flexDirection: 'row',
      alignItems: expressive ? 'center' : 'flex-end',
      justifyContent: expressive ? 'flex-start' : 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: expressive ? spacing.xl : 0,
      paddingBottom: spacing.sm,
      gap: expressive ? spacing.sm : 0,
    },
    title: {
      ...type.bodyStrong,
      fontSize: expressive ? 15 : type.size.sm, // design-exception: section label 15
      color: c.textMuted,
      flexShrink: 1,
    },
    trailing: { marginLeft: spacing.sm, marginRight: 'auto' },
    action: { minHeight: 20, justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    actionText: { ...type.bodyStrong, fontSize: type.size.sm, color: c.accentText },
  });
