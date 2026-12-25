import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';

import { ThemeColors, spacing, touch, type } from '../../constants/theme';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { FactArrow, FactBadge } from './factRow';
import { PressableScale } from '../ui';

interface Props {
  label: string;
  /** Plain text value, muted. Ignored when `valueNode` is given. */
  value?: string;
  /** A value that sets its own colours, such as the speed (cyan down, lime up). */
  valueNode?: React.ReactNode;
  /** Makes the row tappable and shows a chevron. */
  onPress?: () => void;
  /** Set for a row that folds open (Speed): the chevron points down, and up while open. */
  expanded?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  testID?: string;
  /** Expressive: the row's own shaped badge. With it the label sits above the value. */
  icon?: PixelIconName;
  /** Expressive: what a tap does (Change, Open, Copy). The row shows an arrow; a screen reader says the word. */
  action?: string;
}

/**
 * One fact on a detail page (Link, Saved to, Started, Speed): a label and its value, with no box and no divider. In
 * Expressive a row with an `icon` gets a shaped badge, the value in bold under its label, and an arrow if a tap does
 * something. Rows are spaced by their own height so they stay 44 px to tap.
 */
export function InfoRow({ label, value, valueNode, onPress, expanded, accessibilityLabel, accessibilityHint, disabled, testID, icon, action }: Props) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const rich = expressive && icon;
  const body = rich ? (
    <>
      <FactBadge icon={icon} />
      <View style={styles.richText}>
        <Text style={styles.richLabel}>{label}</Text>
        {valueNode ?? (
          <Text style={styles.richValue} numberOfLines={2}>
            {value}
          </Text>
        )}
      </View>
      {onPress ? (
        expanded === undefined ? (
          <FactArrow />
        ) : (
          <View style={expanded ? styles.flip : null}>
            <PixelIcon name="chevron-down" size={24} color={colors.text} />
          </View>
        )
      ) : null}
    </>
  ) : (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.valueBox}>
        {valueNode ?? (
          <Text style={styles.value} numberOfLines={2}>
            {value}
          </Text>
        )}
      </View>
      {onPress ? (
        <View style={expanded ? styles.flip : null}>
          <PixelIcon name={expanded === undefined ? 'chevron-right' : 'chevron-down'} size={16} color={colors.textMuted} />
        </View>
      ) : null}
    </>
  );
  if (!onPress) {
    return (
      <View style={[styles.row, rich && styles.richRow]} accessible accessibilityLabel={accessibilityLabel ?? `${label}, ${value ?? ''}`} testID={testID}>
        {body}
      </View>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [label, value, action].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, ...(expanded === undefined ? null : { expanded }) }}
      style={(pressed) => [styles.row, rich && styles.richRow, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {body}
    </PressableScale>
  );
}

/** The spaced column the rows sit in: a gap between them, never a line. */
export function InfoRows({ children }: { children: React.ReactNode }) {
  return <View style={styles0.rows}>{children}</View>;
}

const styles0 = StyleSheet.create({ rows: { gap: spacing.xs } });

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    row: { minHeight: touch.min, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    // The press feedback that still shows with reduce motion on (the scale does not).
    pressed: { backgroundColor: c.surface },
    disabled: { opacity: 0.4 },
    label: { ...type.body, fontSize: type.size.base, color: c.text },
    valueBox: { flex: 1, alignItems: 'flex-end' },
    value: { ...type.body, fontSize: type.size.md, color: c.textMuted, textAlign: 'right' },
    flip: { transform: [{ scaleY: -1 }] },
    richRow: { minHeight: 56 }, // design-exception: two-line row
    richText: { flex: 1, gap: 2 },
    richLabel: { ...type.body, fontSize: type.size.base, color: c.textMuted },
    richValue: { ...type.bodyStrong, fontSize: type.size.xl, color: c.text },
  });
