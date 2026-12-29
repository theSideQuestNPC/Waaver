import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';
import { ThemeColors, radius, spacing, type } from '../../constants/theme';
import { PixelIcon, PixelIconName } from '../PixelIcon';
import { LongName, PressableScale } from '../ui';
import { DETAIL_TOOLBAR_SPACE, DetailToolbar, type ToolbarAction } from '../detail/DetailToolbar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface BulkBarProps {
  disabled: boolean;
  onPause: () => void;
  onResume: () => void;
  onDelete: () => void;
  /** Expressive: the selected ones go first and the rest wait for them. */
  onRush: () => void;
  /** Classic: the one selected transfer's name, shown whole above the buttons. Null with none or several selected. */
  name?: string | null;
  /** The bar's height as it changes (it grows with the name), so the list can end above it. */
  onHeight?: (height: number) => void;
}

export function BulkBar({ disabled, onPause, onResume, onDelete, onRush, name, onHeight }: BulkBarProps) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const insets = useSafeAreaInsets();
  const cell = (label: string, icon: PixelIconName, onPress: () => void, tint: string) => (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label} selected`}
      accessibilityState={{ disabled }}
      style={(pressed) => [styles.cell, pressed && styles.cellPressed, disabled && styles.cellDisabled]}
    >
      <PixelIcon name={icon} size={20} color={tint} />
      <Text style={[styles.label, { color: tint }]} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
  const measure = onHeight ? (e: { nativeEvent: { layout: { height: number } } }) => onHeight(Math.ceil(e.nativeEvent.layout.height)) : undefined;
  // Expressive: the dock is away while selecting, and these float where it was, like the detail page's toolbar.
  if (expressive) {
    const actions: ToolbarAction[] = [
      { key: 'pause', icon: 'pause', label: 'Pause', spoken: 'Pause selected', onPress: onPause, primary: true, disabled },
      { key: 'resume', icon: 'play', label: 'Resume', spoken: 'Resume selected', onPress: onResume, disabled },
      { key: 'rush', icon: 'boost', label: 'Rush', spoken: 'Rush selected', onPress: onRush, disabled },
      { key: 'delete', icon: 'trash', label: 'Delete', spoken: 'Delete selected', onPress: onDelete, disabled },
    ];
    return (
      <View style={styles.float} pointerEvents="box-none" onLayout={measure}>
        <View style={{ height: DETAIL_TOOLBAR_SPACE + insets.bottom }} pointerEvents="box-none">
          <DetailToolbar actions={actions} />
        </View>
      </View>
    );
  }
  return (
    // The tab bar below already clears the system navigation bar, so no safe-area inset here.
    <View style={styles.bar} onLayout={measure}>
      {name ? (
        <View style={styles.nameStrip}>
          <LongName name={name} size="line" testID="bulk-bar-name" />
        </View>
      ) : null}
      <View style={styles.cells}>
        {cell('Pause', 'pause', onPause, colors.text)}
        {cell('Resume', 'play', onResume, colors.text)}
        {cell('Delete', 'trash', onDelete, colors.danger)}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    float: { position: 'absolute', left: 0, right: 0, bottom: 0 },
    bar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    nameStrip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: c.border },
    cells: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
    cell: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: expressive ? M3Radius.large : radius.md },
    cellPressed: { backgroundColor: c.surfaceRaised },
    cellDisabled: { opacity: 0.4 },
    label: { ...type.bodyStrong, fontSize: type.size.sm },
  });
