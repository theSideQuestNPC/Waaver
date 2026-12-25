import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, radius, type, touch } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { PressableScale } from './PressableScale';
import { useSettingAccent } from '../settings/SettingBadge';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  accessibilityLabel?: string;
  /** A 20 dp Pixelarticons icon before the label. */
  icon?: PixelIconName;
  /**
   * A second tap target at the end of the segment, at least 44 dp wide, with a chevron-down. The label part still picks
   * the segment; this part runs `onPress` (for example, to open a list of choices) and never changes the value.
   */
  trailing?: { onPress: () => void; accessibilityLabel: string };
}

export interface SegmentedControlProps<T extends string> {
  /** 2 to 5 options. */
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  testID,
}: SegmentedControlProps<T>) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  // On a settings page the pieces are filled with the page's colour and worded in white; the chosen one is deeper, with a check.
  const group = useSettingAccent();
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} testID={testID}>
      {options.map((o, i) => {
        // Sheet tabs: outer corners 24, inner corners 8, each segment its own fill.
        const last = i === options.length - 1;
        const active = o.value === value;
        // Connected buttons: the outer ends are round, the joins are tight corners, and the chosen piece rounds off fully so it
        // reads as one pill lifted out of the row. Each piece has its own fill, so the pieces stay clearly divided.
        const inner = 8; // design-exception: join corner of a connected button
        const outer = 24; // design-exception: end corner of a connected button
        const corners = expressive
          ? active
            ? { borderTopLeftRadius: 24, borderBottomLeftRadius: 24, borderTopRightRadius: 24, borderBottomRightRadius: 24 } // design-exception: chosen piece is a full pill
            : { borderTopLeftRadius: i === 0 ? outer : inner, borderBottomLeftRadius: i === 0 ? outer : inner, borderTopRightRadius: i === options.length - 1 ? outer : inner, borderBottomRightRadius: i === options.length - 1 ? outer : inner }
          : null;
        const color = group ? group.onFill : active ? colors.onAccent : expressive ? colors.text : colors.textMuted;
        const paint = group ? { backgroundColor: active ? group.chosen : group.fill } : null;
        const face = (
          <>
            {group && active && !o.icon ? <PixelIcon name="check" size={16} color={color} /> : null}
            {o.icon ? <PixelIcon name={o.icon} size={20} color={color} /> : null}
            <Text style={[styles.label, { color }]} numberOfLines={1}>
              {o.label}
            </Text>
          </>
        );
        const main = (
          <PressableScale
            onPress={() => !active && onChange(o.value)}
            haptic={active ? false : 'select'}
            accessibilityRole="radio"
            accessibilityLabel={o.accessibilityLabel ?? o.label}
            accessibilityState={{ selected: active, checked: active }}
            containerStyle={[o.trailing ? styles.mainOuter : styles.segOuter, corners]}
            style={(pressed) => [styles.face, corners, expressive && !o.trailing && !active && styles.idle, !o.trailing && (active ? styles.active : pressed && styles.pressed), !o.trailing && paint]}
          >
            {face}
          </PressableScale>
        );
        if (!o.trailing) return <React.Fragment key={o.value}>{main}</React.Fragment>;
        // The segment's background sits on a wrapper so the label and the chevron read as one selected shape.
        // collapsable={false} keeps Android from flattening the wrapper while it draws nothing: re-creating it on
        // selection could drop its corner radius, so the selected Debrid side showed square corners.
        return (
          <View key={o.value} collapsable={false} style={[styles.seg, corners, expressive && styles.idle, active && styles.active, paint]}>
            {main}
            <PressableScale
              onPress={o.trailing.onPress}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel={o.trailing.accessibilityLabel}
              containerStyle={styles.trailingOuter}
              style={styles.face}
            >
              <PixelIcon name="chevron-down" size={24} color={color} />
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    wrap: {
      flexDirection: 'row',
      height: expressive ? 48 : touch.min, // design-exception: sheet tabs are 48 high
      padding: expressive ? 0 : 3, // design-exception: track inset 3 gives the active segment an even optical border with its radius
      gap: expressive ? 6 : 3, // design-exception: connected button gap 6, so the pieces read as divided
      borderRadius: expressive ? 0 : radius.md,
      backgroundColor: expressive ? 'transparent' : c.surface,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
    },
    idle: { backgroundColor: c.surfaceRaised },
    seg: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: expressive ? M3Radius.full : radius.sm + 1, overflow: 'hidden', backgroundColor: 'transparent' },
    segOuter: { flex: 1 },
    mainOuter: { flex: 1, alignSelf: 'stretch' },
    trailingOuter: { width: touch.min, alignSelf: 'stretch' },
    face: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: expressive ? M3Radius.full : radius.sm + 1 }, // design-exception: icon-to-label gap tighter than spacing.sm so the Debrid segment fits a narrow phone
    active: { backgroundColor: c.accent },
    pressed: { backgroundColor: c.surfaceRaised },
    label: { ...type.bodyStrong, fontSize: type.size.md },
  });
