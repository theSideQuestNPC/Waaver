import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { SlideInRight, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { paneLimits } from '../../constants/layoutM3';
import { PaneHandle } from './PaneHandle';
import TorrentDetail from '../../app/torrent/[id]';
import DownloadDetail from '../../app/download/[id]';
import DebridDetail from '../../app/debrid/[id]';
import { heroTileRoles, type ExpressiveRoles } from '../../constants/expressivePalette';
import { spacing } from '../../constants/theme';
import { PaneTint, useTheme } from '../../context/ThemeContext';
import { SpeedTestTile, StorageTile, TodayTile } from '../expressive/HeroTiles';
import { useReduceMotion } from '../motion/useReduceMotion';
import { useDockClearance } from '../tabs/ExpressiveTabBar';
import { DetailPaneContext } from './detailPane';

export type PaneItem = { kind: 't' | 'd' | 'b'; id: string };

const PAGES = { t: TorrentDetail, d: DownloadDetail, b: DebridDetail };
const TILES: Record<string, typeof StorageTile> = { storage: StorageTile, today: TodayTile, speedtest: SpeedTestTile };

/**
 * The right side of a tablet. With a transfer picked it is that transfer's own page; with nothing picked, a landscape
 * tablet shows the Wave tiles side by side with the list. Held upright, it slides over the list only for a transfer.
 */
export function TabletPane({ item, onClose, wide, width, tiles, actions, heroHeight }: { item: PaneItem | null; onClose: () => void; wide: boolean; width: number; tiles: string[]; actions: React.ReactNode; heroHeight: number }) {
  const { colors, roles } = useTheme();
  const insets = useSafeAreaInsets();
  const clearance = useDockClearance();
  // Side by side the dock sits over the list, so the panel runs to the bottom; slid over the list it keeps clear of the dock.
  const bottom = wide ? insets.bottom + spacing.sm : clearance;
  const reduce = useReduceMotion();
  const id = item?.id;
  const pane = useMemo(() => (id ? { id, close: onClose, heroHeight } : null), [id, onClose, heroHeight]);
  // The dragged width lives on the UI thread, so the list and the panel follow the finger without a re-render.
  const live = useSharedValue(width);
  useEffect(() => { live.value = width; }, [width, live]);
  const liveStyle = useAnimatedStyle(() => ({ width: live.value }));
  const limits = paneLimits(useWindowDimensions().width);
  if (!wide && !item) return null;
  const Page = item ? PAGES[item.kind] : null;
  const paper = heroTileRoles(roles as ExpressiveRoles).hero;
  const body = Page ? (
    <DetailPaneContext.Provider value={pane}>
      {/* A margin, not padding: the page pins its action bar to its own bottom edge, which must end above the dock. */}
      <View style={[styles.fill, styles.page, { marginBottom: bottom }]}>
        <PaneTint>
          <Page key={`${item!.kind}:${item!.id}`} />
        </PaneTint>
      </View>
    </DetailPaneContext.Provider>
  ) : (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.tiles, { paddingTop: insets.top + spacing.md, paddingBottom: bottom }]}>
      {actions}
      {tiles.map((t) => {
        const Tile = TILES[t];
        return Tile ? (
          <View key={t} style={[styles.card, { backgroundColor: paper }]}>
            <Tile topInset={spacing.xl} header={null} />
          </View>
        ) : null;
      })}
    </ScrollView>
  );
  if (wide) {
    return (
      <Animated.View style={[{ backgroundColor: colors.bg }, liveStyle]}>
        {body}
        <PaneHandle live={live} width={width} min={limits.min} max={limits.max} />
      </Animated.View>
    );
  }
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close details" />
      <Animated.View entering={reduce ? undefined : SlideInRight.duration(220)} style={[styles.sheet, { width, backgroundColor: colors.bg }]}>
        {body}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tiles: { paddingHorizontal: spacing.md, gap: spacing.md },
  card: { borderRadius: 32, overflow: 'hidden' }, // design-exception: the same round as the hero ticket
  // The page runs to the top like the ticket beside it; the gap on its left keeps the two apart.
  page: { marginLeft: spacing.md, overflow: 'hidden' },
  sheet: { position: 'absolute', top: 0, bottom: 0, right: 0 },
});
