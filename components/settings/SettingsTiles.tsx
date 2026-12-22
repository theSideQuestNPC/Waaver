import React, { useMemo } from 'react';
import { PopIn } from '../motion/PopIn';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { alpha, spacing, type } from '../../constants/theme';
import { haptic } from '../../constants/haptics';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { SETTINGS_ACCENTS, CATEGORY_ACCENTS, SETTINGS_WHITE } from '../../constants/settingsAccents';
import { mixHex, tonalTile } from '../../constants/expressivePalette';
import { contrastRatio, ensureContrast } from '../../utils/color';
import { PressableScale } from '../ui/PressableScale';

export interface SettingsTile {
  title: string;
  sub: string;
  route: string;
  icon: WaaverIconName;
  /** Runs instead of opening the route, for a tile that opens a link or a dialog. The route is then only its key. */
  onPress?: () => void;
  /** Colours to preview under the words. Only the Appearance tile uses it: it shows the palette that is on now. */
  dots?: string[];
}

type TileSpec = {
  /** Which column of its block the tile sits in. */
  col: 'L' | 'R' | 'W';
  /** Which group of tiles it belongs to: a group is two columns side by side, or one wide tile. */
  block: number;
  height: number;
  /** `tall` stacks the badge over the words; `row` puts them side by side. */
  layout: 'tall' | 'row';
  /** Corner radii, top-left first. Each tile is shaped differently, so the grid is never a wall of one shape. */
  corners: [number, number, number, number];
  shape: SoftShapeKind;
  badge: number;
  tone: 'a' | 'b' | 'c' | 'ab' | 'bc';
};

/** The first eight tiles are laid out by hand: tall, short, wide and pill tiles, in different shapes. Any more fall back to the last spec. */
const SPECS: TileSpec[] = [
  { block: 0, col: 'L', height: 196, layout: 'tall', corners: [44, 44, 44, 12], shape: 'burst', badge: 64, tone: 'a' },
  { block: 0, col: 'R', height: 128, layout: 'tall', corners: [28, 28, 10, 28], shape: 'c9', badge: 44, tone: 'c' },
  { block: 0, col: 'R', height: 176, layout: 'tall', corners: [40, 12, 40, 40], shape: 'c7', badge: 56, tone: 'b' },
  { block: 0, col: 'L', height: 108, layout: 'row', corners: [54, 54, 54, 54], shape: 'c8', badge: 40, tone: 'ab' },
  { block: 1, col: 'W', height: 96, layout: 'row', corners: [36, 36, 36, 36], shape: 'burst', badge: 56, tone: 'c' },
  { block: 2, col: 'L', height: 190, layout: 'tall', corners: [12, 44, 44, 44], shape: 'c9', badge: 60, tone: 'a' },
  { block: 2, col: 'R', height: 90, layout: 'row', corners: [46, 46, 46, 46], shape: 'c7', badge: 36, tone: 'bc' },
  { block: 2, col: 'R', height: 90, layout: 'row', corners: [20, 46, 20, 46], shape: 'c8', badge: 36, tone: 'b' },
];

const GAP = 10; // design-exception: sheet tile gap 10

/** A tile colour made of two of the palette's three, so no tile is plain white or black and every one still matches. */
function blendTone(r: ExpressiveRoles, t: 'ab' | 'bc' | 'a' | 'b' | 'c', dark: boolean): { bg: string; fg: string } {
  // Mixing two deep tones makes mud, so a tile between two roles takes a hue a step round the wheel from one of them.
  return t === 'bc' ? tonalTile(r, 'b', dark, -70) : tonalTile(r, 'a', dark, 55);
}

/** The icon each category wears next to its name. */
const CATEGORY_ICONS: Record<string, WaaverIconName> = { Waves: 'download', General: 'settings', 'Finding things': 'search', 'Network and power': 'globe', App: 'grid' };

/** Big shortcuts to real settings screens in the sheet's tile language: a soft badge, the name, and its current value. No two neighbours share a size or a shape. */
export function SettingsTiles({ tiles }: { tiles: SettingsTile[] }) {
  const { roles, dark } = useTheme();
  const router = useRouter();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(r), [r]);
  if (!r || tiles.length === 0) return null;
  const tone = (t: TileSpec['tone']) => (t === 'a' || t === 'b' || t === 'c' ? tonalTile(r, t, dark) : blendTone(r, t, dark));

  const draw = (t: SettingsTile, spec: TileSpec) => {
    const c = tone(spec.tone);
    const [tl, tr, br, bl] = spec.corners;
    const row = spec.layout === 'row';
    return (
      <PressableScale
        key={t.route}
        containerStyle={spec.col === 'W' ? undefined : undefined}
        style={[
          styles.tile,
          row ? styles.tileRow : styles.tileTall,
          { height: spec.height, backgroundColor: c.bg, borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomRightRadius: br, borderBottomLeftRadius: bl },
        ]}
        onPress={() => router.push(`/settings/${t.route}` as never)}
        accessibilityRole="button"
        accessibilityLabel={`${t.title}, ${t.sub}`}
      >
        <SoftShape spin kind={spec.shape} size={spec.badge} fill={r.pill}>
          <WaaverIcon name={t.icon} size={Math.round(spec.badge * 0.46)} color={r.pillOn} />
        </SoftShape>
        <View style={row ? styles.rowText : undefined}>
          <Text style={[styles.title, row && styles.titleRow, { color: c.fg }]} numberOfLines={1}>{t.title}</Text>
          <Text style={[styles.sub, { color: c.fg }]} numberOfLines={1}>{t.sub}</Text>
        </View>
      </PressableScale>
    );
  };

  const items = tiles.map((t, i) => ({ t, spec: SPECS[Math.min(i, SPECS.length - 1)] }));
  const blocks = Array.from(new Set(items.map((x) => x.spec.block))).sort((x, y) => x - y);
  return (
    <View style={styles.stack}>
      {blocks.map((b) => {
        const inBlock = items.filter((x) => x.spec.block === b);
        const wide = inBlock.find((x) => x.spec.col === 'W');
        if (wide) return <View key={b}>{draw(wide.t, wide.spec)}</View>;
        const col = (side: 'L' | 'R') => (
          <View style={styles.col}>{inBlock.filter((x) => x.spec.col === side).map((x) => draw(x.t, x.spec))}</View>
        );
        return (
          <View key={b} style={styles.cols}>
            {col('L')}
            {col('R')}
          </View>
        );
      })}
    </View>
  );
}

type CycleSpec = Omit<TileSpec, 'block' | 'col'>;

/** Tiles in a category go left, right, left, right. Each step of this cycle differs in height, layout, corners and shape, so the grid never reads as a list. */
const CYCLE: CycleSpec[] = [
  { height: 150, layout: 'tall', corners: [40, 40, 40, 12], shape: 'burst', badge: 52, tone: 'a' },
  { height: 96, layout: 'row', corners: [46, 46, 46, 46], shape: 'c9', badge: 40, tone: 'c' },
  { height: 118, layout: 'tall', corners: [28, 28, 10, 28], shape: 'c7', badge: 44, tone: 'b' },
  { height: 164, layout: 'tall', corners: [12, 40, 40, 40], shape: 'c8', badge: 52, tone: 'ab' },
  { height: 92, layout: 'row', corners: [20, 46, 20, 46], shape: 'burst', badge: 40, tone: 'b' },
  { height: 138, layout: 'tall', corners: [36, 12, 36, 36], shape: 'c9', badge: 48, tone: 'c' },
  { height: 108, layout: 'row', corners: [14, 44, 14, 44], shape: 'c7', badge: 42, tone: 'ab' },
  { height: 176, layout: 'tall', corners: [44, 12, 44, 44], shape: 'burst', badge: 58, tone: 'b' },
  { height: 104, layout: 'tall', corners: [10, 40, 40, 10], shape: 'c8', badge: 40, tone: 'a' },
  { height: 128, layout: 'tall', corners: [40, 40, 12, 40], shape: 'c9', badge: 46, tone: 'c' },
];
const TONES: TileSpec['tone'][] = ['a', 'c', 'b', 'ab', 'bc'];
/** The blob shapes that take turns behind the tiles' words. */
const BLOBS: SoftShapeKind[] = ['puffy', 'c9', 'clover', 'c7', 'flower'];

export interface CategoryGroup {
  title: string;
  tiles: SettingsTile[];
}

/**
 * Every settings screen as a tile, grouped by category. Each category opens with one wide card that names it,
 * then its tiles sit in two columns of different heights. A route that starts with a slash is opened as it is.
 */
export function CategoryTiles({ groups }: { groups: CategoryGroup[] }) {
  const { roles, dark } = useTheme();
  const router = useRouter();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(r), [r]);
  if (!r) return null;
  const tone = (t: TileSpec['tone']) => (t === 'a' || t === 'b' || t === 'c' ? tonalTile(r, t, dark) : blendTone(r, t, dark));
  // A setting's own colour for its badge, lightened in dark mode. Where it would not stand out from the tile behind it
  // (under 2:1), the palette's pill colour is used instead, so the badge never disappears.
  const badgeFor = (hue: string | undefined, behind: string) => {
    if (!hue) return { fill: r.pill, ink: r.pillOn };
    const lit = dark ? mixHex(hue, SETTINGS_WHITE, 0.18) : hue;
    if (contrastRatio(lit, behind) < 2) return { fill: r.pill, ink: r.pillOn };
    return { fill: lit, ink: ensureContrast(SETTINGS_WHITE, lit, 4.5) };
  };
  const shifted = (t: TileSpec['tone'], by: number) => TONES[(TONES.indexOf(t) + by) % TONES.length];

  return (
    <View style={styles.categories}>
      {groups.map((g, gi) => {
        const head = tone(shifted('a', gi));
        const cols: React.ReactElement[][] = [[], []];
        g.tiles.forEach((t, i) => {
          const spec = CYCLE[i % CYCLE.length];
          const c = tone(shifted(spec.tone, gi));
          const [tl, tr, br, bl] = spec.corners;
          const row = spec.layout === 'row';
          cols[i % 2].push(
            <PopIn key={t.route} index={i + gi}>
            <PressableScale
              style={[
                styles.tile,
                row ? styles.tileRow : styles.tileTall,
                { minHeight: spec.height, backgroundColor: c.bg, borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomRightRadius: br, borderBottomLeftRadius: bl },
              ]}
              onPress={() => (t.onPress ? t.onPress() : router.push((t.route.startsWith('/') ? t.route : `/settings/${t.route}`) as never))}
              accessibilityRole="button"
              accessibilityLabel={`${t.title}, ${t.sub}`}
            >
              {/* A big soft blob in the tile's own ink, low and to the right and cut by the corner, like the reference cards. */}
              <View style={[styles.blob, { opacity: 0.1 }]} pointerEvents="none">
                <SoftShape kind={BLOBS[(i + gi) % BLOBS.length]} size={Math.round(Math.max(spec.height, 120) * 1.25)} fill={c.fg} />
              </View>
              {/* The icon sits on a quiet cookie badge of the same ink, not a bright colour of its own. */}
              <SoftShape spin kind={spec.shape} size={spec.badge + 8} fill={alpha(c.fg, 0.18)}>
                <WaaverIcon name={t.icon} size={Math.round(spec.badge * 0.5)} color={c.fg} />
              </SoftShape>
              <View style={row ? styles.rowText : undefined}>
                <Text style={[styles.title, row && styles.titleRow, { color: c.fg }]} numberOfLines={2}>{t.title}</Text>
                <Text style={[styles.sub, { color: c.fg }]} numberOfLines={row ? 1 : 2}>{t.sub}</Text>
                {t.dots?.length ? (
                  <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {t.dots.map((d, di) => (
                      <View key={di} style={[styles.dot, { backgroundColor: d, marginLeft: di === 0 ? 0 : -8 }]} />
                    ))}
                  </View>
                ) : null}
              </View>
            </PressableScale>
            </PopIn>,
          );
        });
        return (
          <View key={g.title} style={styles.stack} accessibilityRole="summary">
            <View style={styles.categoryHead} accessible accessibilityRole="header" accessibilityLabel={`${g.title}, ${g.tiles.length} screens`}>
              <SoftShape spin kind={CYCLE[gi % CYCLE.length].shape} size={40} fill={alpha(r.ink, 0.14)}>
                <WaaverIcon name={CATEGORY_ICONS[g.title] ?? g.tiles[0]?.icon ?? 'settings'} size={20} color={r.ink} />
              </SoftShape>
              <Text style={styles.categoryTitle} numberOfLines={1}>{g.title}</Text>
              <Text style={styles.categoryCount}>{g.tiles.length}</Text>
            </View>
            <View style={styles.cols}>
              <View style={styles.col}>{cols[0]}</View>
              <View style={styles.col}>{cols[1]}</View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export interface QuickToggle {
  key: string;
  title: string;
  icon: WaaverIconName;
  on: boolean;
  onToggle: (next: boolean) => void;
  /** Set for a tile that opens a screen instead of flipping a setting. `value` is the small line under its name. */
  onOpen?: () => void;
  value?: string;
}

/** The sheet's quick toggles: a tile each for the settings people flip most. On is a tertiary pill, off is quiet. */
export function QuickToggles({ items }: { items: QuickToggle[] }) {
  const { roles, dark } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(r), [r]);
  if (!r) return null;
  const onTone = tonalTile(r, 'a', dark);
  const openTone = tonalTile(r, 'b', dark);
  return (
    <PopIn>
    <View style={styles.togglePanel}>
    <View style={styles.grid}>
      {items.map((t) =>
        t.onOpen ? (
          // A shortcut to a screen (Stats): it opens something instead of flipping something, so it has no On or Off.
          <PressableScale
            key={t.key}
            containerStyle={styles.cell}
            style={[styles.toggle, { backgroundColor: openTone.bg, borderRadius: 22 }]}
            onPress={() => {
              haptic('tap');
              t.onOpen?.();
            }}
            accessibilityRole="button"
            accessibilityLabel={t.title}
          >
            <WaaverIcon name={t.icon} size={26} color={openTone.fg} />
            <View style={styles.toggleText}>
              <Text style={[styles.toggleTitle, { color: openTone.fg }]} numberOfLines={1}>{t.title}</Text>
              <Text style={[styles.toggleState, { color: openTone.fg }]} numberOfLines={1}>{t.value ?? 'Open'}</Text>
            </View>
          </PressableScale>
        ) : (
        <PressableScale
          key={t.key}
          containerStyle={styles.cell}
          style={[styles.toggle, t.on ? { backgroundColor: onTone.bg, borderRadius: 36 } : { backgroundColor: r.s1, borderRadius: 22 }]}
          onPress={() => {
            haptic('select');
            t.onToggle(!t.on);
          }}
          accessibilityRole="switch"
          accessibilityLabel={t.title}
          accessibilityState={{ checked: t.on }}
        >
          <WaaverIcon name={t.icon} size={26} color={t.on ? onTone.fg : r.ink} selected={t.on} />
          <View style={styles.toggleText}>
            <Text style={[styles.toggleTitle, { color: t.on ? onTone.fg : r.ink }]} numberOfLines={1}>{t.title}</Text>
            <Text style={[styles.toggleState, { color: t.on ? onTone.fg : r.ink2 }]}>{t.on ? 'On' : 'Off'}</Text>
          </View>
        </PressableScale>
        ),
      )}
    </View>
    </View>
    </PopIn>
  );
}

/** A small left-aligned label above a group of tiles. */
export function TileLabel({ children, sub }: { children: string; sub?: string }) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(r), [r]);
  return (
    <View style={styles.label}>
      <Text style={styles.labelTitle} accessibilityRole="header">{children}</Text>
      {sub ? <Text style={styles.labelSub}>{sub}</Text> : null}
    </View>
  );
}

const makeStyles = (r: ExpressiveRoles | null) =>
  StyleSheet.create({
    // The quick toggles sit on one soft panel, like the cards below sit on the page.
    togglePanel: { paddingHorizontal: 0 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, // design-exception: sheet tile gap 10
    cell: { flexGrow: 1, flexBasis: '46%' },
    stack: { gap: GAP, paddingHorizontal: spacing.xs },
    categories: { gap: 28 }, // design-exception: space between category groups
    // A plain heading, not a filled pill, so it never reads as something to press.
    categoryHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.sm, paddingBottom: 2 },
    categoryTitle: { ...type.heading, fontSize: 24, lineHeight: 28, flex: 1, color: r?.ink }, // design-exception: category title 24
    categoryCount: { ...type.mono, fontSize: 14, color: r?.ink2 }, // design-exception: category count 14
    cols: { flexDirection: 'row', gap: GAP, alignItems: 'flex-start' },
    col: { flex: 1, gap: GAP },
    tile: { padding: 20, overflow: 'hidden' }, // design-exception: tile padding 20
    blob: { position: 'absolute', right: -34, bottom: -44 }, // design-exception: a blob cut by the tile corner
    dots: { flexDirection: 'row', marginTop: 10 }, // design-exception: palette preview row
    dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: r?.s1 }, // design-exception: palette preview dot
    tileTall: { justifyContent: 'space-between' },
    tileRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }, // design-exception: row tile spacing
    rowText: { flex: 1, minWidth: 0 },
    title: { ...type.heading, fontSize: 22, lineHeight: 26 }, // design-exception: tile title 22, like the reference cards
    titleRow: { fontSize: 18, lineHeight: 22 }, // design-exception: compact tile title 18
    sub: { ...type.body, fontSize: 13, lineHeight: 17, marginTop: 2, opacity: 0.8 }, // design-exception: tile caption 13
    toggle: { height: 76, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }, // design-exception: quick toggle 104 high, radius 32
    toggleText: { flex: 1, minWidth: 0 },
    toggleTitle: { ...type.bodyStrong, fontSize: 16, lineHeight: 20 }, // design-exception: toggle title 16
    toggleState: { ...type.body, fontSize: 13, lineHeight: 17, marginTop: 1 }, // design-exception: toggle state 13
    label: { paddingHorizontal: spacing.sm, marginBottom: -spacing.xs },
    labelTitle: { ...type.bodyStrong, fontSize: 16, color: r?.a }, // design-exception: group label 16
    labelSub: { ...type.body, fontSize: 13, color: r?.ink2, marginTop: 2 }, // design-exception: group caption 13
  });
