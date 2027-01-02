import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { useTheme } from '../../context/ThemeContext';
import { DOCK_SHADOW, dockInk, dockSelected, dockSurface, type ExpressiveRoles } from '../../constants/expressivePalette';
import { alpha, spacing, type } from '../../constants/theme';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { PressableScale } from '../ui/PressableScale';
import { SoftShape } from '../expressive/SoftShape';
import { useMotionPrefs } from '../../utils/prefs/motionPrefs';
import { useReduceMotion } from '../motion/useReduceMotion';
import { setAddMenuOpen } from '../add/addMenuStore';
import { badgeLabel } from '../../utils/feeds';
import { useDockCompact, useDockHidden } from './dockScroll';
import { SPLIT_MIN_WIDTH } from '../../constants/layoutM3';
import { usePaneWidth } from '../../utils/prefs/paneWidth';
import { useResponsive } from '../../hooks/useResponsive';
import { MorphShape } from '../expressive/MorphShape';

export interface DockItem {
  name: string;
  title: string;
  icon: WaaverIconName;
  badge?: number;
  dot?: boolean;
}

interface BarProps extends BottomTabBarProps {
  items: DockItem[];
  tablet: boolean;
}

/** Opens the Add menu from any tab: Transfers owns the menu's handlers, so go there first. */
function useAdd(props: BottomTabBarProps) {
  return () => {
    const current = props.state.routes[props.state.index]?.name;
    const target = props.state.routes.find((r) => r.name === 'index');
    if (current !== 'index' && target) props.navigateToTab(target.key);
    setAddMenuOpen(true);
  };
}

function press(props: BottomTabBarProps, name: string) {
  const route = props.state.routes.find((r) => r.name === name);
  if (!route) return;
  const focused = props.state.routes[props.state.index]?.name === name;
  const event = props.emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
  if (!focused && !event.defaultPrevented) props.navigateToTab(route.key);
}

/** How far the dock reaches up from the bottom edge: content that scrolls under it keeps this much clear at its end. */
export function useDockClearance(): number {
  const insets = useSafeAreaInsets();
  const { dockHeight } = useResponsive();
  return dockHeight + spacing.sm + Math.max(insets.bottom, spacing.sm) + spacing.sm;
}

export function ExpressiveTabBar(props: BarProps) {
  const hidden = useDockHidden();
  // Settings is a full page of its own on a phone: no dock over it (its back arrow returns to Waves). A tablet keeps it.
  if (!props.tablet && props.state.routes[props.state.index]?.name === 'settings') return null;
  // Selecting transfers puts its own toolbar where the dock and its + button are.
  if (hidden) return null;
  return props.tablet ? <TileDock {...props} /> : <Dock {...props} />;
}

// ---------------------------------------------------------------- phone dock

function Dock(props: BarProps) {
  const { items } = props;
  const { roles } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const add = useAdd(props);
  const motionPrefs = useMotionPrefs();
  const metrics = useResponsive();
  const dockH = metrics.dockHeight;
  const compact = useDockCompact() && motionPrefs.dockShrink;
  const [width, setWidth] = useState(0);
  const [kicks, setKicks] = useState<Record<string, number>>({});
  const tap = (name: string) => {
    setKicks((k) => ({ ...k, [name]: (k[name] ?? 0) + 1 }));
    // Settings takes the dock off screen, so it waits a beat for the cog to be seen turning.
    if (name === 'settings' && !reduce) setTimeout(() => press(props, name), 220); // design-exception: the cog's turn
    else press(props, name);
  };
  const activeName = props.state.routes[props.state.index]?.name;
  const activeIndex = items.findIndex((i) => i.name === activeName);
  const n = items.length;

  // The selected tab opens into a pill with its label; the others stay icons. Widths spring to the new layout.
  const inner = Math.max(0, width - 2 * DOCK_PAD);
  const open = n > 1 ? Math.min(OPEN_MAX, inner * 0.4) : inner;
  const rest = n > 1 ? (inner - open) / (n - 1) : 0;
  const widths = useRef(items.map(() => new Animated.Value(0))).current;
  while (widths.length < n) widths.push(new Animated.Value(0));
  const placed = useRef(false);
  useEffect(() => {
    if (inner === 0) return;
    items.forEach((item, i) => {
      const to = i === activeIndex ? open : rest;
      if (!placed.current || reduce) widths[i].setValue(to);
      else Animated.spring(widths[i], { toValue: to, useNativeDriver: false, damping: 16, stiffness: 300, mass: 0.7 }).start();
    });
    placed.current = true;
  }, [activeIndex, open, rest, inner, reduce, items, widths]);

  // Shrinks a little while the user scrolls down, back to full size on the first scroll up.
  const shrink = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) shrink.setValue(compact ? 1 : 0);
    else Animated.spring(shrink, { toValue: compact ? 1 : 0, useNativeDriver: true, damping: 18, stiffness: 260, mass: 0.7 }).start();
  }, [compact, reduce, shrink]);
  const scale = shrink.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] });

  const r = roles as ExpressiveRoles;
  const sel = useMemo(() => dockSelected(r), [r]);
  const styles = useMemo(() => makeDockStyles(r, dockH, metrics.narrow), [r, dockH, metrics.narrow]);

  return (
    <Animated.View
      style={[styles.outer, { paddingBottom: Math.max(insets.bottom, spacing.sm), transform: [{ scale }], transformOrigin: 'center bottom' }]}
      pointerEvents="box-none"
    >
      <View style={styles.dock} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {items.map((item, i) => {
          const selected = item.name === activeName;
          const badgeText = badgeLabel(item.badge ?? 0);
          const color = selected ? sel.fg : dockInk(r);
          return (
            <Animated.View key={item.name} style={[styles.slot, { width: widths[i] }]}>
              <PressableScale
                containerStyle={styles.fill}
                style={[styles.item, selected && styles.itemOn]}
                onPress={() => tap(item.name)}
                haptic="select"
                accessibilityRole="tab"
                accessibilityLabel={badgeText ? `${item.title}, ${item.badge} new` : item.dot ? `${item.title}, new reply` : item.title}
                accessibilityState={{ selected }}
              >
                <View>
                  <LiveIcon route={item.name} kick={kicks[item.name] ?? 0}>
                    <WaaverIcon name={item.icon} size={n <= 4 && !metrics.narrow ? 28 : 24} color={color} selected={selected} />
                  </LiveIcon>
                  {badgeText ? (
                    <View style={styles.badge}><Text style={styles.badgeText}>{badgeText}</Text></View>
                  ) : item.dot && !selected ? (
                    <View style={styles.dot} />
                  ) : null}
                </View>
                {selected ? (
                  <Text style={[styles.label, { color }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                ) : null}
              </PressableScale>
            </Animated.View>
          );
        })}
      </View>
      <PressableScale
        onPress={add}
        haptic="tap"
        accessibilityRole="button"
        accessibilityLabel="Add a link or torrent"
        style={styles.fab}
      >
        {/* The Add shape is drawn in SVG, so its shadow comes from a round plate under it. */}
        <View style={[styles.plate, { width: dockH, height: dockH, borderRadius: dockH / 2 }]} />
        <MorphShape size={dockH} fill={r.c} ink={r.con}>
          {(ink) => <WaaverIcon name="plus" size={30} color={ink} />}
        </MorphShape>
      </PressableScale>
    </Animated.View>
  );
}

/**
 * Each dock icon has its own little move when tapped: Settings turns, Waves (the download arrow) hops,
 * Search wiggles, the browser globe spins, anything else pops.
 */
function LiveIcon({ route, kick, children }: { route: string; kick: number; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!kick || reduce) return;
    t.setValue(0);
    Animated.spring(t, { toValue: 1, useNativeDriver: true, damping: 9, stiffness: 180, mass: 0.7 }).start();
  }, [kick, reduce, t]);
  const move = (inputRange: number[], outputRange: number[] | string[]) => t.interpolate({ inputRange, outputRange: outputRange as number[] });
  const transform =
    route === 'settings'
      ? [{ rotate: move([0, 1], ['0deg', '180deg']) }]
      : route === 'index'
        ? [{ translateY: move([0, 0.35, 0.7, 1], [0, -9, 3, 0]) }]
        : route === 'search'
          ? [{ rotate: move([0, 0.25, 0.6, 1], ['0deg', '-24deg', '18deg', '0deg']) }]
          : route === 'browse'
            ? [{ rotate: move([0, 1], ['0deg', '360deg']) }]
            : [{ scale: move([0, 0.4, 1], [1, 1.25, 1]) }];
  return <Animated.View style={{ transform: transform as never }}>{children}</Animated.View>;
}

const DOCK_PAD = 6; // design-exception: dock inner padding
const OPEN_MAX = 124; // design-exception: widest the selected pill grows

const makeDockStyles = (r: ExpressiveRoles, dockH: number, narrow: boolean) =>
  StyleSheet.create({
    // Floats over the screen: nothing is drawn behind the dock, so lists scroll underneath it.
    outer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md },
    dock: { flex: 1, height: dockH, borderRadius: dockH / 2, backgroundColor: dockSurface(r), padding: DOCK_PAD, flexDirection: 'row', boxShadow: DOCK_SHADOW }, // design-exception: dock 64 high, fully rounded
    plate: { position: 'absolute', boxShadow: DOCK_SHADOW },
    slot: { height: '100%' },
    fill: { flex: 1 },
    item: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: narrow ? spacing.xs : spacing.sm, borderRadius: (dockH - 2 * DOCK_PAD) / 2 }, // design-exception: selected pill inside the 64 dock
    itemOn: { backgroundColor: dockSelected(r).bg },
    label: { ...type.bodyStrong, fontSize: narrow ? 14 : 15, lineHeight: 20 }, // design-exception: dock label 15/700, 14 on a narrow phone
    fab: { width: dockH, height: dockH, alignItems: 'center', justifyContent: 'center' }, // design-exception: sheet Add button 72, radius 28
    badge: { position: 'absolute', top: -6, right: -10, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, backgroundColor: dockSurface(r), alignItems: 'center', justifyContent: 'center' }, // design-exception: fixed 16 badge
    badgeText: { ...type.monoBold, fontSize: 10, lineHeight: 12, color: dockInk(r) }, // design-exception: badge text in a 16 badge
    dot: { position: 'absolute', top: -2, right: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: dockSurface(r) }, // design-exception: 8 dp unread dot
  });

// ---------------------------------------------------------------- tablet dock

/** A tablet's floating dock, only as wide as its tiles. Its size follows the screen's. Add stands alone beside it, as on a phone. */
function TileDock(props: BarProps) {
  const { items } = props;
  const { roles } = useTheme();
  const insets = useSafeAreaInsets();
  const add = useAdd(props);
  const { dockHeight, width } = useResponsive();
  const [kicks, setKicks] = useState<Record<string, number>>({});
  const r = roles as ExpressiveRoles;
  const tileStyles = useMemo(() => makeTileStyles(), [r]);
  const sel = dockSelected(r);
  const activeName = props.state.routes[props.state.index]?.name;
  const h = dockHeight - 2 * DOCK_PAD;
  const search = items.find((i) => i.name === 'search');
  const main = items.filter((i) => i !== search);
  // On Waves the details panel holds the right side; the dock centres over the list, never over the panel.
  const paneWidth = usePaneWidth(width);
  const beside = activeName === 'index' && width >= SPLIT_MIN_WIDTH ? paneWidth : 0;
  return (
    <View pointerEvents="box-none" style={[tileStyles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.sm), paddingRight: spacing.md + beside }]}>
      {[main, search ? [search] : []].map((group, g) => (
      <View key={g} style={[tileStyles.dock, { backgroundColor: dockSurface(r), borderRadius: dockHeight / 2 }]}>
        {group.map((item) => {
          const selected = item.name === activeName;
          const badgeText = badgeLabel(item.badge ?? 0);
          const color = selected ? sel.fg : dockInk(r);
          return (
            <PressableScale
              key={item.name}
              containerStyle={tileStyles.slot}
              style={[
                tileStyles.tile,
                { height: h, minWidth: h, borderRadius: h / 2 },
                selected && [tileStyles.tileOpen, { backgroundColor: sel.bg }],
              ]}
              onPress={() => {
                setKicks((k) => ({ ...k, [item.name]: (k[item.name] ?? 0) + 1 }));
                press(props, item.name);
              }}
              haptic="select"
              accessibilityRole="tab"
              accessibilityLabel={badgeText ? `${item.title}, ${item.badge} new` : item.dot ? `${item.title}, new reply` : item.title}
              accessibilityState={{ selected }}
            >
              <View>
                <LiveIcon route={item.name} kick={kicks[item.name] ?? 0}>
                  <WaaverIcon name={item.icon} size={Math.round(h * 0.52)} color={color} selected={selected} />
                </LiveIcon>
                {badgeText ? (
                  <View style={[tileStyles.badge, { backgroundColor: dockSurface(r) }]}><Text style={[tileStyles.badgeText, { color: dockInk(r) }]}>{badgeText}</Text></View>
                ) : null}
              </View>
              {selected ? <Text style={[tileStyles.label, { color }]} numberOfLines={1}>{item.title}</Text> : null}
            </PressableScale>
          );
        })}
        {g === 1 || !search ? (
          <PressableScale onPress={add} haptic="tap" accessibilityRole="button" accessibilityLabel="Add a link or torrent">
            <MorphShape size={h} fill={r.c} ink={r.con}>
              {(ink) => <WaaverIcon name="plus" size={Math.round(h * 0.54)} color={ink} />}
            </MorphShape>
          </PressableScale>
        ) : null}
      </View>
      )).slice(0, search ? 2 : 1)}
    </View>
  );
}

const makeTileStyles = () => StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md },
  dock: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: DOCK_PAD, flexShrink: 1, boxShadow: DOCK_SHADOW },
  slot: { flexShrink: 1 },
  tile: { maxWidth: '100%', paddingHorizontal: spacing.xs, alignItems: 'center', justifyContent: 'center' },
  tileOpen: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xl },
  label: { ...type.bodyStrong, fontSize: 17, lineHeight: 22 }, // design-exception: tablet dock label beside its icon
  badge: { position: 'absolute', top: -6, right: -10, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, // design-exception: fixed 16 badge
  badgeText: { ...type.monoBold, fontSize: 10, lineHeight: 12 }, // design-exception: badge text in a 16 badge
});
