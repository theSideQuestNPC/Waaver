import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { useTheme } from '../../context/ThemeContext';
import { dockInk, dockSelected, dockSurface, type ExpressiveRoles } from '../../constants/expressivePalette';
import { alpha, spacing, type } from '../../constants/theme';
import { formatBytes } from '../../constants/format';
import { useEngineActions } from '../../context/EngineContext';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { PressableScale } from '../ui/PressableScale';
import { WavyProgress } from '../expressive/WavyProgress';
import { SoftShape } from '../expressive/SoftShape';
import { WaaverMark } from '../brand/WaaverMark';
import { useMotionPrefs } from '../../utils/prefs/motionPrefs';
import { useReduceMotion } from '../motion/useReduceMotion';
import { setAddMenuOpen } from '../add/addMenuStore';
import { badgeLabel } from '../../utils/feeds';
import { useDockCompact, useDockHidden } from './dockScroll';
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
  rail: boolean;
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
  // Settings is a full page of its own on a phone: no dock over it (its back arrow returns to Waves). The tablet rail stays.
  if (!props.rail && props.state.routes[props.state.index]?.name === 'settings') return null;
  // Selecting transfers puts its own toolbar where the dock and its + button are.
  if (!props.rail && hidden) return null;
  return props.rail ? <Rail {...props} /> : <Dock {...props} />;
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
  const styles = useMemo(() => makeDockStyles(r, metrics.dockHeight, metrics.narrow), [r, metrics.dockHeight, metrics.narrow]);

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
                    <WaaverIcon name={item.icon} size={n <= 4 && !metrics.narrow ? 30 : 24} color={color} selected={selected} />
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
        <MorphShape size={metrics.dockHeight} fill={r.c} ink={r.con}>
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
    dock: { flex: 1, height: dockH, borderRadius: dockH / 2, backgroundColor: dockSurface(r), padding: DOCK_PAD, flexDirection: 'row' }, // design-exception: dock 64 high, fully rounded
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

// ---------------------------------------------------------------- tablet Add button

/** The phone dock's Add button, floating in the bottom-right corner of a tablet, where the thumb rests. */
export function TabletAddButton({ onAdd }: { onAdd: () => void }) {
  const hidden = useDockHidden();
  const { roles } = useTheme();
  const insets = useSafeAreaInsets();
  const { dockHeight } = useResponsive();
  const r = roles as ExpressiveRoles;
  if (hidden) return null;
  return (
    <View pointerEvents="box-none" style={[tabletAddStyles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.sm), paddingRight: spacing.md }]}>
      <PressableScale
        onPress={onAdd}
        haptic="tap"
        accessibilityRole="button"
        accessibilityLabel="Add a link or torrent"
        style={{ width: dockHeight, height: dockHeight, alignItems: 'center', justifyContent: 'center' }}
      >
        <MorphShape size={dockHeight} fill={r.c} ink={r.con}>
          {(ink) => <WaaverIcon name="plus" size={30} color={ink} />}
        </MorphShape>
      </PressableScale>
    </View>
  );
}

const tabletAddStyles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'flex-end' },
});

// ---------------------------------------------------------------- tablet rail

function useStorage(): { used: number; total: number } | null {
  const { getFreeSpace } = useEngineActions();
  const [fs, setFs] = useState<{ used: number; total: number } | null>(null);
  useEffect(() => {
    let alive = true;
    void getFreeSpace()
      .then((res) => {
        if (!alive || !res.ok || !(res.totalBytes > 0)) return;
        setFs({ used: Math.max(0, res.totalBytes - res.freeBytes), total: res.totalBytes });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [getFreeSpace]);
  return fs;
}

function Rail(props: BarProps) {
  const { items } = props;
  const { roles } = useTheme();
  const insets = useSafeAreaInsets();
  const storage = useStorage();
  const r = roles as ExpressiveRoles;
  const sel = useMemo(() => dockSelected(r), [r]);
  const styles = useMemo(() => makeRailStyles(r), [r]);
  const activeName = props.state.routes[props.state.index]?.name;
  const settings = items.find((i) => i.name === 'settings');
  const main = items.filter((i) => i.name !== 'settings');

  const row = (item: DockItem) => {
    const selected = item.name === activeName;
    const color = selected ? sel.fg : r.ink2;
    return (
      <PressableScale
        key={item.name}
        onPress={() => press(props, item.name)}
        haptic="select"
        accessibilityRole="tab"
        accessibilityLabel={item.title}
        accessibilityState={{ selected }}
        style={[styles.row, selected && styles.rowOn]}
      >
        <WaaverIcon name={item.icon} size={26} color={color} selected={selected} />
        <Text style={[styles.rowLabel, { color }]} numberOfLines={1}>{item.title}</Text>
        {item.badge ? <Text style={[styles.count, { color }]}>{badgeLabel(item.badge)}</Text> : null}
      </PressableScale>
    );
  };

  return (
    <View style={[styles.rail, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
      <View style={styles.brand}>
        <WaaverMark size={36} />
        <Text style={styles.brandText} accessibilityRole="header">Waaver</Text>
      </View>
      <View style={styles.list}>{main.map(row)}</View>
      <View style={styles.grow} />
      {storage ? (
        <View style={styles.storage} accessible accessibilityLabel={`Storage, ${formatBytes(storage.used)} of ${formatBytes(storage.total)} used`}>
          <Text style={styles.storageLabel}>STORAGE</Text>
          <Text style={styles.storageNum} numberOfLines={1} adjustsFontSizeToFit>{formatBytes(storage.used)}</Text>
          <Text style={styles.storageSub}>{`of ${formatBytes(storage.total)} used`}</Text>
          <View style={styles.storageBar}><WavyProgress progress={storage.used / storage.total} color={dockInk(r)} /></View>
        </View>
      ) : null}
      {settings ? row(settings) : null}
    </View>
  );
}

const makeRailStyles = (r: ExpressiveRoles) =>
  StyleSheet.create({
    rail: { width: 236, height: '100%', backgroundColor: r.bg, paddingHorizontal: spacing.md, gap: spacing.sm }, // design-exception: sheet rail is 236 wide
    brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.sm, height: 44 },
    mark: { width: 40, height: 40, borderRadius: 14, borderBottomLeftRadius: 5, backgroundColor: r.c, alignItems: 'center', justifyContent: 'center' }, // design-exception: sheet logo tile 40 / 14 / 5
    brandText: { ...type.heading, fontSize: 20, color: r.ink }, // design-exception: sheet wordmark 20
    list: { gap: 6 }, // design-exception: sheet rail row gap 6
    row: { height: 56, borderRadius: 28, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }, // design-exception: sheet rail row 56 / 28
    rowOn: { backgroundColor: dockSelected(r).bg },
    rowLabel: { ...type.bodyStrong, fontSize: 17, flex: 1 }, // design-exception: sheet rail label 17
    count: { ...type.mono, fontSize: 13 }, // design-exception: sheet mono count 13
    grow: { flex: 1 },
    storage: { backgroundColor: dockSurface(r), borderRadius: 32, borderBottomLeftRadius: 12, padding: 16 }, // design-exception: sheet storage card 32 / 12
    storageLabel: { ...type.mono, fontSize: 11, color: dockInk(r) }, // design-exception: sheet mono label 11
    storageNum: { ...type.heading, fontSize: 44, lineHeight: 48, color: dockInk(r), marginTop: 4 }, // design-exception: storage numeral
    storageSub: { ...type.mono, fontSize: 12, color: dockInk(r), marginBottom: 8 }, // design-exception: sheet mono 12
    storageBar: { marginTop: 4 },
  });
