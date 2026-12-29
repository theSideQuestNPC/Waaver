import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SettingsPage } from '../../components/settings/SettingsParts';
import { PressableScale } from '../../components/ui';
import { SoftShape, type SoftShapeKind } from '../../components/expressive/SoftShape';
import { PopIn } from '../../components/motion/PopIn';
import { WaaverIcon } from '../../components/WaaverIcon';
import { WaaverMark } from '../../components/brand/WaaverMark';
import { onShape } from '../../components/settings/SettingBadge';
import { useReduceMotion } from '../../components/motion/useReduceMotion';
import { useTheme } from '../../context/ThemeContext';
import { GUIDE, guideCopy, type GuideCategory, type GuideItem } from '../../constants/guideCopy';
import { ensureContrast } from '../../utils/color';
import { haptic } from '../../constants/haptics';
import { spacing, type } from '../../constants/theme';
import type { ExpressiveRoles } from '../../constants/expressivePalette';

const SHAPES: SoftShapeKind[] = ['burst', 'c9', 'c8', 'c7'];
/** Tabs are switched to, not pushed. Everything else opens on top of the guide. */
const TAB_ROUTES = new Set(['/', '/browse', '/search', '/feeds']);

/** One category pill. The selected one springs up as it lights, and the unselected ones settle back. */
function CategoryPill({ cat, selected, onPress, tint, tintOn, idle, idleOn }: {
  cat: GuideCategory;
  selected: boolean;
  onPress: () => void;
  tint: string;
  tintOn: string;
  idle: string;
  idleOn: string;
}) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(selected ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) {
      pop.setValue(selected ? 1 : 0);
      return;
    }
    Animated.spring(pop, { toValue: selected ? 1 : 0, damping: 9, stiffness: 260, mass: 0.7, useNativeDriver: true }).start();
  }, [selected, reduce, pop]);
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const styles = useMemo(() => makePillStyles(), []);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <PressableScale
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        accessibilityLabel={cat.label}
        style={[styles.pill, { backgroundColor: selected ? tint : idle }]}
      >
        <WaaverIcon name={cat.icon} size={20} color={selected ? tintOn : idleOn} />
        <Text style={[styles.pillText, { color: selected ? tintOn : idleOn }]} numberOfLines={1}>{cat.label}</Text>
      </PressableScale>
    </Animated.View>
  );
}

/** Settings › Waaver Guide: what Waaver is, what it does and how to make it yours. */
export default function GuideScreen() {
  const router = useRouter();
  const { colors, expressive, roles } = useTheme();
  const r = (expressive ? roles : null) as ExpressiveRoles | null;
  const [active, setActive] = useState(0);
  const cat = GUIDE[active];
  const styles = useMemo(() => makeStyles(colors.text, colors.textMuted), [colors]);

  const card = r?.s1 ?? colors.surface;
  const cardInk = r ? ensureContrast(r.ink, card, 7) : colors.text;
  const cardMuted = r ? ensureContrast(r.ink2, card, 4.5) : colors.textMuted;
  const accent = r?.a ?? colors.accent;
  const accentOn = r?.aon ?? colors.onAccent;
  const badge = r?.c ?? colors.accent;
  const badgeOn = r?.con ?? colors.onAccent;
  const idle = r?.s2 ?? colors.surfaceRaised;
  const idleOn = r ? ensureContrast(r.ink, idle, 7) : colors.text;

  const select = useCallback((i: number) => {
    setActive(i);
    haptic('select');
  }, []);
  const open = useCallback(
    (route: string) => {
      if (TAB_ROUTES.has(route)) router.navigate(route as never);
      else router.push(route as never);
    },
    [router],
  );

  return (
    <SettingsPage title={guideCopy.title}>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
        horizontal
        bounces
        overScrollMode="always"
        alwaysBounceHorizontal
        contentContainerStyle={styles.tabs}
        style={styles.tabsScroll}
        accessibilityRole="tablist"
        accessibilityLabel={guideCopy.tabsLabel}
      >
        {GUIDE.map((c, i) => (
          <CategoryPill key={c.id} cat={c} selected={i === active} onPress={() => select(i)} tint={accent} tintOn={accentOn} idle={idle} idleOn={idleOn} />
        ))}
      </ScrollView>

      {/* The key restarts the pop-in, so every category arrives with its own motion. */}
      <View key={cat.id} style={styles.page}>
        <PopIn index={0}>
          <View style={styles.head}>
            <SoftShape kind={SHAPES[active % SHAPES.length]} size={88} fill={badge} spin>
              {/* The first page is about Waaver itself, so it wears the logo rather than an icon. */}
              {active === 0 ? <WaaverMark bare size={56} arrow={onShape(badge)} wave={onShape(badge)} /> : <WaaverIcon name={cat.icon} size={38} color={onShape(badge)} />}
            </SoftShape>
            <Text style={styles.heading} accessibilityRole="header">{cat.heading}</Text>
            <Text style={styles.intro}>{cat.intro}</Text>
          </View>
        </PopIn>
        {cat.items.map((item: GuideItem, n) => (
          <PopIn key={item.title} index={n + 1}>
            <PressableScale
              disabled={!item.route}
              onPress={() => item.route && open(item.route)}
              accessibilityRole={item.route ? 'button' : 'text'}
              accessibilityLabel={item.route ? `${item.title}. ${item.body}` : undefined}
              style={[styles.item, { backgroundColor: card }]}
            >
              <View style={[styles.itemIcon, { backgroundColor: badge }]}>
                <WaaverIcon name={item.icon} size={22} color={badgeOn} />
              </View>
              <View style={styles.itemText}>
                <Text style={[styles.itemTitle, { color: cardInk }]}>{item.title}</Text>
                <Text style={[styles.itemBody, { color: cardMuted }]}>{item.body}</Text>
              </View>
              {item.route ? <WaaverIcon name="chevron-right" size={20} color={cardMuted} /> : null}
            </PressableScale>
          </PopIn>
        ))}
      </View>
    </SettingsPage>
  );
}

const makePillStyles = () =>
  StyleSheet.create({
    pill: { height: 44, borderRadius: 22, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, // design-exception: guide pill is a full capsule
    pillText: { ...type.bodyStrong, fontSize: type.size.base },
  });

const makeStyles = (text: string, muted: string) =>
  StyleSheet.create({
    tabsScroll: { flexGrow: 0, marginHorizontal: -spacing.lg },
    tabs: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
    page: { gap: spacing.sm, paddingTop: spacing.sm },
    head: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
    heading: { ...type.heading, fontSize: type.size.xl, color: text, textAlign: 'center' },
    intro: { ...type.body, fontSize: type.size.lg, lineHeight: 26, color: muted, textAlign: 'center' }, // design-exception: readable intro line height
    item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 28, overflow: 'hidden' }, // design-exception: guide card radius
    itemIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, // design-exception: icon badge is a circle
    itemText: { flex: 1, gap: 2 },
    itemTitle: { ...type.bodyStrong, fontSize: type.size.md },
    itemBody: { ...type.body, fontSize: type.size.base, lineHeight: 20 }, // design-exception: card body line height
  });
