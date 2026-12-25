import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, alpha, radius, spacing, type, touch } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { PressableScale } from './PressableScale';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { ensureContrast } from '../../utils/color';
import { useSettingAccent } from '../settings/SettingBadge';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  count?: number;
  /** A small icon before the label; when the chip is selected (Expressive) it gives way to the check. */
  icon?: WaaverIconName;
  disabled?: boolean;
  testID?: string;
  /** `radio` for a single-choice group: reports a checked state. Default `button`. */
  role?: 'button' | 'radio' | 'tab';
  /** Ref to the chip's pressable, so a sheet it opens can return screen reader focus to it. */
  pressableRef?: React.Ref<any>;
  /** Tighter sides, so a short row of chips fits on one line on a small phone. */
  compact?: boolean;
  /** Expressive: when selected, fill with the tertiary (the home pages' accent). */
  tertiary?: boolean;
}

export function Chip({ label, selected = false, onPress, count, icon, disabled = false, testID, role = 'button', pressableRef, compact = false, tertiary = false }: ChipProps) {
  const { colors, expressive, roles, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  // Expressive: a selected chip is the bolder tone of the palette (the vivid secondary in dark mode, the deep primary in
  // light), never a dark neutral; an idle chip stays the lighter, quieter surface. Its ink is checked against it.
  const on = expressive && roles ? (tertiary ? { bg: roles.c, fg: ensureContrast(roles.con, roles.c, 4.5) } : dark ? { bg: roles.b, fg: ensureContrast(roles.bon, roles.b, 4.5) } : { bg: roles.a, fg: ensureContrast(roles.aon, roles.a, 4.5) }) : null;
  const group = useSettingAccent();
  const hasCount = typeof count === 'number';
  return (
    <PressableScale
      pressableRef={pressableRef}
      onPress={onPress}
      haptic="select"
      disabled={disabled}
      hitSlop={expressive ? { top: 5, bottom: 5 } : undefined}
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={hasCount ? `${label}, ${count}` : label}
      accessibilityState={role === 'radio' ? { checked: selected, disabled } : { selected, disabled }}
      style={(pressed) => [
        styles.chip,
        compact && styles.compact,
        selected ? [styles.selected, on && { backgroundColor: on.bg }] : pressed ? styles.pressed : styles.idle,
        group && { backgroundColor: selected ? group.chosen : group.fill },
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.label, { color: group ? group.onFill : selected ? (on?.fg ?? (expressive ? colors.onAccent : colors.accentText)) : colors.text }]}>
        {label}
      </Text>
      {hasCount ? (
        <View style={[styles.count, selected && styles.countSelected]}>
          <Text style={[styles.countText, { color: group ? group.onFill : selected ? (on?.fg ?? (expressive ? colors.onAccent : colors.accentText)) : colors.textMuted }]}>{count}</Text>
        </View>
      ) : null}
      {expressive && selected && !(tertiary && icon) ? <WaaverIcon name="check" size={18} color={group?.onFill ?? on?.fg ?? colors.onAccent} /> : expressive && icon ? <WaaverIcon name={icon} size={18} color={group ? group.onFill : selected ? on?.fg ?? colors.onAccent : colors.textMuted} /> : null}
    </PressableScale>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    chip: {
      minHeight: expressive ? 36 : touch.min, // design-exception: Expressive chips are 36 high (a 5 dp hit slop keeps the target 46)
      flexDirection: 'row',
      alignItems: 'center',
      gap: expressive ? 6 : spacing.sm, // design-exception: chip gap 6
      paddingHorizontal: expressive ? spacing.md : spacing.lg,
      paddingVertical: expressive ? 0 : spacing.xs,
      borderRadius: expressive ? 12 : radius.pill, // design-exception: chip corner 12
      borderWidth: expressive ? 0 : 1,
    },
    idle: { backgroundColor: expressive ? c.surfaceRaised : c.surface, borderColor: c.border },
    pressed: { backgroundColor: c.surfaceRaised, borderColor: c.border },
    compact: { paddingHorizontal: 10, gap: 4 }, // design-exception: compact chip, 10 sides
    selected: {
      backgroundColor: expressive ? c.accent : alpha(c.accent, 0.15),
      borderColor: expressive ? 'transparent' : c.accent,
    },
    disabled: { opacity: 0.4 },
    label: { ...type.bodyStrong, fontSize: expressive ? 13 : type.size.md, flexShrink: 1 }, // design-exception: Expressive chip label 13
    count: {
      minWidth: 20,
      minHeight: 20, // grows with the text at a large font scale, so the number is never clipped
      paddingHorizontal: 5, // design-exception: small chip tuned to its 20 dp minimum; side padding 5
      borderRadius: expressive ? M3Radius.full : 4, // design-exception: Classic count radius 4 sits under half its height
      backgroundColor: expressive ? 'transparent' : c.surfaceRaised, // Expressive: the number sits straight on the chip, no box
      alignItems: 'center',
      justifyContent: 'center',
    },
    countSelected: { backgroundColor: expressive ? 'transparent' : alpha(c.accent, 0.16) },
    countText: { ...type.mono, fontSize: type.size.xs },
  });
