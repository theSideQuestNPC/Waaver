import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { EXPRESSIVE_SCRIM, isNight, type ExpressiveRoles } from '../../constants/expressivePalette';
import { spacing, type } from '../../constants/theme';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { useReduceMotion } from '../motion/useReduceMotion';
import { useResponsive } from '../../hooks/useResponsive';
import { SPLIT_MIN_WIDTH } from '../../constants/layoutM3';
import { usePaneWidth } from '../../utils/prefs/paneWidth';
import { MorphShape } from '../expressive/MorphShape';


export interface AddPill {
  key: string;
  icon: WaaverIconName;
  label: string;
  /** Read out with the label, e.g. what the clipboard holds. */
  hint?: string;
  disabled?: boolean;
  /** Drawn as a round button with just the icon; the label is still read by screen readers. */
  iconOnly?: boolean;
  onPress: () => void;
}

/**
 * The sheet's expanding Add menu: the dock's Add button turns into a close circle and tertiary pills rise above it,
 * over a 62% scrim. The first pill in the list is the top one.
 */
export function AddMenuPills({ visible, onClose, pills }: { visible: boolean; onClose: () => void; pills: AddPill[] }) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles;
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  // A tablet's dock sits in the middle, so its menu opens above the middle too, not in the far corner.
  const { width, dockHeight, tablet } = useResponsive();
  // The menu opens on Waves, where a wide tablet's dock centres over the list beside the details panel.
  const paneWidth = usePaneWidth(width);
  const beside = tablet && width >= SPLIT_MIN_WIDTH ? paneWidth : 0;
  const styles = useMemo(() => makeStyles(r), [r]);
  // Icon-only buttons (Surprise me, the QR scanner) share a row; every other action has a row to itself. The last row sits nearest the Add button, under the thumb.
  const rows = useMemo(() => {
    const out: AddPill[][] = [];
    for (const p of pills) {
      const last = out[out.length - 1];
      if (p.iconOnly && last && last.every((q) => q.iconOnly)) last.push(p);
      // A tablet has the width for two actions a row, which keeps the menu short enough for a landscape screen.
      else if (tablet && !p.iconOnly && last && last.length === 1 && !last[0].iconOnly) last.push(p);
      else out.push([p]);
    }
    return out;
  }, [pills, tablet]);
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  // Each row of pills has its own spring, so they pop up one after another instead of sliding as one block.
  const rowP = useRef<Animated.Value[]>([]);
  while (rowP.current.length < rows.length) rowP.current.push(new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (reduce) {
        progress.setValue(1);
        rowP.current.forEach((v) => v.setValue(1));
      } else {
        Animated.spring(progress, { toValue: 1, useNativeDriver: true, damping: 30, stiffness: 320, mass: 0.7 }).start();
        // The row nearest the Add button goes first; each next one starts 45 ms later, with a swingy overshoot.
        rowP.current.forEach((v, ri) =>
          Animated.sequence([
            Animated.delay((rowP.current.length - 1 - ri) * 45), // design-exception: stagger between rows
            Animated.spring(v, { toValue: 1, useNativeDriver: true, damping: 30, stiffness: 380, mass: 0.6 }), // design-exception: a quick pop that settles once
          ]).start(),
        );
      }
    } else if (mounted) {
      if (reduce) {
        progress.setValue(0);
        rowP.current.forEach((v) => v.setValue(0));
        setMounted(false);
      } else {
        rowP.current.forEach((v) => Animated.timing(v, { toValue: 0, duration: 120, useNativeDriver: true }).start()); // design-exception: short exit
        Animated.timing(progress, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => setMounted(false)); // design-exception: short exit so the menu never lingers over the list
      }
    }
  }, [visible, reduce, mounted, progress]);

  if (!mounted) return null;
  const bottom = Math.max(insets.bottom, spacing.sm);
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[styles.scrim, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      <View
        style={[styles.column, { bottom: bottom + dockHeight + spacing.md, width: Math.min(width - spacing.md * 2, 360) }, tablet && { right: beside + (width - beside - 420) / 2, width: 420, bottom: bottom + 2 * dockHeight + spacing.xl }]}
        pointerEvents="box-none"
      >
        {rows.map((row, ri) => {
          const p = rowP.current[ri] ?? progress;
          const lift = p.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }); // design-exception: rises 36 px, then overshoots
          const grow = p.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
          return (
            <Animated.View key={ri} pointerEvents="box-none" style={[styles.row, tablet && styles.rowTablet, { opacity: p.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: lift }, { scale: grow }] }]}>
              {row.map((p) => (
                <Pressable
                  key={p.key}
                  onPress={() => {
                    onClose();
                    p.onPress();
                  }}
                  disabled={p.disabled}
                  accessibilityRole="button"
                  accessibilityLabel={p.hint ? `${p.label}, ${p.hint}` : p.label}
                  accessibilityState={{ disabled: !!p.disabled }}
                  style={({ pressed }) => [styles.pill, p.iconOnly ? styles.pillIcon : styles.pillWide, p.disabled && styles.disabled, pressed && styles.pressed]}
                >
                  <WaaverIcon name={p.icon} size={24} color={isNight(r.ink) ? r.cCon : r.con} />
                  {p.iconOnly ? null : <Text style={styles.label} numberOfLines={1}>{p.label}</Text>}
                </Pressable>
              ))}
            </Animated.View>
          );
        })}
      </View>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close menu"
        style={[styles.close, { bottom, width: dockHeight, height: dockHeight }, tablet && { right: beside + (width - beside - dockHeight) / 2, bottom: bottom + dockHeight + spacing.md }]}
      >
        <MorphShape size={dockHeight} fill={r.c} ink={r.con}>
          {(ink) => (
            <Animated.View style={{ transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '135deg'] }) }] }}>
              <WaaverIcon name="plus" size={30} color={ink} />
            </Animated.View>
          )}
        </MorphShape>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (r: ExpressiveRoles) =>
  StyleSheet.create({
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: EXPRESSIVE_SCRIM },
    column: { position: 'absolute', right: spacing.md, gap: 10 }, // design-exception: pill gap 10
    row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }, // design-exception: pill gap 10
    rowTablet: { justifyContent: 'center' },
    pill: { height: 52, borderRadius: 26, backgroundColor: isNight(r.ink) ? r.cC : r.c, flexDirection: 'row', alignItems: 'center' }, // design-exception: sheet menu pill
    pillWide: { paddingLeft: 16, paddingRight: 22, gap: 12 }, // design-exception: a wide pill has its own row
    pillIcon: { width: 52, justifyContent: 'center' }, // design-exception: icon-only pill is a circle 56 high, fully rounded
    label: { ...type.bodyStrong, fontSize: 15, flexShrink: 1, color: isNight(r.ink) ? r.cCon : r.con }, // design-exception: menu pill label 15/700
    disabled: { opacity: 0.45 },
    pressed: { transform: [{ scale: 0.96 }] },
    close: { position: 'absolute', right: spacing.md, width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }, // design-exception: the Add button, turned into close
  });
