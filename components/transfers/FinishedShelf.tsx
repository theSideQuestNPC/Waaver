import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, FadeInRight, type SharedValue, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { roleCycle, type ExpressiveRoles } from '../../constants/expressivePalette';
import { spacing, type } from '../../constants/theme';
import { formatBytes } from '../../constants/format';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { PressableScale } from '../ui/PressableScale';
import { SoftShape } from '../expressive/SoftShape';
import { useReduceMotion } from '../motion/useReduceMotion';
import { badgeShapeFor } from './cardPalette';
import { WaveSectionHeader } from './WaveSectionHeader';

export interface ShelfEntry {
  key: string;
  name: string;
  /** Real size in bytes, or null when the transfer never reported one. */
  sizeBytes: number | null;
  glyph: PixelIconName;
  torrent: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

const HEIGHT = 168; // design-exception: carousel item height
const SMALL = 40; // design-exception: Material's smallest carousel item
const GAP = 8; // design-exception: carousel item gap
const RADIUS = 28; // design-exception: Material carousel item corner

/** Width of the item `s` places from the front: large at 0, medium at 1, small at 2, and none beyond, so items squish as they pass. */
function widthAt(s: number, large: number, medium: number) {
  'worklet';
  return interpolate(s, [-1, 0, 1, 2, 3], [0, large, medium, SMALL, 0], Extrapolation.CLAMP);
}

// Real Material 3 carousel from Jetpack Compose (`@expo/ui`). It exists only on Android; elsewhere, or if the native view is
// missing, the Reanimated carousel below draws the same layout.
type Compose = typeof import('@expo/ui/jetpack-compose');
type Modifiers = typeof import('@expo/ui/jetpack-compose/modifiers');
let compose: Compose | null = null;
let modifiers: Modifiers | null = null;
if (Platform.OS === 'android') {
  try {
    compose = require('@expo/ui/jetpack-compose') as Compose;
    modifiers = require('@expo/ui/jetpack-compose/modifiers') as Modifiers;
  } catch {
    compose = null;
    modifiers = null;
  }
}

/** Falls back to the Reanimated carousel if the Compose one throws while drawing. */
class ComposeGuard extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * The Material 3 multi-browse carousel of the newest finished files: one large item, a medium one and a small one
 * peeking, which squish and grow as you scroll. It moves one card per swipe and finishes the move itself. Each item wears its file type's shape; a tap opens the
 * transfer and a hold opens the same menu as on a card.
 */
export function FinishedShelf({ entries, title }: { entries: ShelfEntry[]; title: string }) {
  const { colors, roles, dark } = useTheme();
  const r = roles as ExpressiveRoles;
  const [width, setWidth] = useState(0);
  const fallback = <ReanimatedCarousel entries={entries} width={width} />;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <WaveSectionHeader title={title} count={entries.length} color={colors.text} animate />
      {width <= 0 ? (
        <View style={{ height: HEIGHT + spacing.sm * 2 }} />
      ) : entries.length < 3 ? (
        // A carousel of one or two cannot scroll to its second card, so they sit side by side at full size instead.
        <StillRow entries={entries} width={width} />
      ) : compose && modifiers ? (
        <ComposeGuard fallback={fallback}>
          <ComposeCarousel entries={entries} width={width} dark={dark} compose={compose} modifiers={modifiers} />
        </ComposeGuard>
      ) : (
        fallback
      )}
    </View>
  );
}

function StillRow({ entries, width }: { entries: ShelfEntry[]; width: number }) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles;
  const s = useMemo(() => makeStyles(), []);
  const each = Math.floor((width - spacing.lg * 2 - GAP * (entries.length - 1)) / entries.length);
  return (
    <View style={s.still}>
      {entries.map((e, i) => (
        <StillItem key={e.key} entry={e} bg={roleCycle(r, i + 1)} width={each} />
      ))}
    </View>
  );
}

function StillItem({ entry, bg, width }: { entry: ShelfEntry; bg: { bg: string; fg: string }; width: number }) {
  const s = useMemo(() => makeStyles(), []);
  const w = useSharedValue(width);
  useEffect(() => {
    w.value = width;
  }, [w, width]);
  return (
    <View style={[s.stillItem, { width, backgroundColor: bg.bg }]}>
      <ItemPress entry={entry} bg={bg} w={w} large={width} />
    </View>
  );
}

function ComposeCarousel({ entries, width, dark, compose: c, modifiers: m }: { entries: ShelfEntry[]; width: number; dark: boolean; compose: Compose; modifiers: Modifiers }) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles;
  const { Host, HorizontalMultiBrowseCarousel, RNHostView } = c;
  const large = Math.round(Math.max(0, width - spacing.lg * 2) * 0.56);
  return (
    <Host colorScheme={dark ? 'dark' : 'light'} style={{ width, height: HEIGHT + spacing.sm * 2 }}>
      <HorizontalMultiBrowseCarousel
        preferredItemWidth={large}
        itemSpacing={GAP}
        contentPadding={{ start: spacing.lg, end: spacing.lg, top: spacing.sm, bottom: spacing.sm }}
        flingBehavior="singleAdvance"
        modifiers={[m.fillMaxWidth(), m.height(HEIGHT + spacing.sm * 2)]}
      >
        {entries.map((e, i) => (
          <RNHostView key={e.key} modifiers={[m.maskClip(m.Shapes.RoundedCorner(RADIUS))]}>
            <ComposeItem entry={e} bg={roleCycle(r, i + 1)} large={large} />
          </RNHostView>
        ))}
      </HorizontalMultiBrowseCarousel>
    </Host>
  );
}

/** One Compose carousel item: its width follows the squish, so the body reads it from the layout. */
function ComposeItem({ entry, bg, large }: { entry: ShelfEntry; bg: { bg: string; fg: string }; large: number }) {
  const s = useMemo(() => makeStyles(), []);
  const measured = useSharedValue(large);
  // Smoothed, so the icon glides as the item changes size between layout reports.
  const w = useDerivedValue(() => withSpring(measured.value, { damping: 22, stiffness: 320, mass: 0.6 }));
  return (
    <View style={[s.composeItem, { backgroundColor: bg.bg }]} onLayout={(e) => { measured.value = e.nativeEvent.layout.width; }}>
      {/* The content keeps its large size and is clipped, so a shrinking item never re-wraps its words. */}
      <View style={[s.composeInner, { width: large }]}>
        <ItemPress entry={entry} bg={bg} w={w} large={large} />
      </View>
    </View>
  );
}

function ItemPress({ entry, bg, w, large }: { entry: ShelfEntry; bg: { bg: string; fg: string }; w: SharedValue<number>; large: number }) {
  const s = useMemo(() => makeStyles(), []);
  return (
    <PressableScale
      onPress={entry.onPress}
      onLongPress={entry.onLongPress}
      haptic="tap"
      accessibilityRole="button"
      accessibilityLabel={`${entry.name}${entry.sizeBytes != null ? `, ${formatBytes(entry.sizeBytes)}` : ''}`}
      style={s.face}
    >
      <ItemBody entry={entry} bg={bg} w={w} large={large} />
    </PressableScale>
  );
}

/**
 * The file's type shape, name and size. As the item squeezes toward a sliver the words fade out and the shape slides to the
 * middle of the item, turning and growing a little on the way, so a squeezed item is just its icon.
 */
function ItemBody({ entry, bg, w, large }: { entry: ShelfEntry; bg: { bg: string; fg: string }; w: SharedValue<number>; large: number }) {
  const s = useMemo(() => makeStyles(), []);
  // 0 at full size, 1 (icon centred) as soon as the item is down to 60% of it: the medium item and the sliver both count.
  const squish = useDerivedValue(() => interpolate(w.value, [large * 0.6, large * 0.88], [1, 0], Extrapolation.CLAMP));
  const shape = useAnimatedStyle(() => {
    const q = squish.value;
    return {
      transform: [
        { translateX: q * ((w.value - 48) / 2 - 16) },
        { translateY: q * ((HEIGHT - 48) / 2 - 16) },
        { rotate: `${q * 180}deg` },
        // Never wider than the item, so the sliver shows its whole icon instead of a cut one.
        { scale: Math.min(1 + q * 0.15, Math.max(0, w.value - 8) / 48) },
      ],
    };
  });
  // The shape turns as it slides to the middle; the glyph turns back the same amount, so it stays upright.
  const upright = useAnimatedStyle(() => ({ transform: [{ rotate: `${-squish.value * 180}deg` }] }));
  const words = useAnimatedStyle(() => ({ opacity: interpolate(w.value, [large * 0.7, large * 0.95], [0, 1], Extrapolation.CLAMP) }));
  return (
    <View style={s.content}>
      <Animated.View style={[s.shapeSlot, shape]}>
        <SoftShape spin={false} kind={badgeShapeFor(entry.glyph, entry.torrent)} size={48} fill={bg.fg}>
          <Animated.View style={upright}>
            <PixelIcon name={entry.glyph} size={24} color={bg.bg} />
          </Animated.View>
        </SoftShape>
      </Animated.View>
      <Animated.View style={[s.words, words]}>
        <Text style={[s.name, { color: bg.fg }]} numberOfLines={3}>{entry.name}</Text>
        {entry.sizeBytes != null ? <Text style={[s.size, { color: bg.fg }]} numberOfLines={1}>{formatBytes(entry.sizeBytes)}</Text> : null}
      </Animated.View>
    </View>
  );
}

/** The same Material layout drawn with Reanimated, for the web preview and as a fallback. */
function ReanimatedCarousel({ entries, width }: { entries: ShelfEntry[]; width: number }) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles;
  const reduce = useReduceMotion();
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.value = e.contentOffset.x;
  });
  const inner = Math.max(0, width - spacing.lg * 2);
  const large = Math.round(inner * 0.56);
  const medium = Math.max(SMALL, inner - large - SMALL - GAP * 2);
  const step = large + GAP;
  return (
    <>
      {width > 0 ? (
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          bounces
          alwaysBounceHorizontal
          overScrollMode="always"
          decelerationRate="fast"
          // One card per swipe: a few pixels of drag and the row finishes the move itself and settles on the next card.
          snapToInterval={step}
          snapToAlignment="start"
          disableIntervalMomentum
          scrollEventThrottle={16}
          style={Platform.OS === 'web' ? ({ scrollSnapType: 'x mandatory' } as object) : undefined}
          onScroll={onScroll}
          contentContainerStyle={{ width: width + step * (entries.length - 1), height: HEIGHT + spacing.sm * 2 }}
        >
          {/* The browser has no snapToInterval, so it snaps to these invisible marks, one card per swipe. */}
          {Platform.OS === 'web'
            ? entries.map((e, i) => <View key={`snap-${e.key}`} pointerEvents="none" style={{ position: 'absolute', left: i * step, width: 1, height: 1, scrollSnapAlign: 'start', scrollSnapStop: 'always' } as object} />)
            : null}
          {entries.map((e, i) => (
            <CarouselItem key={e.key} entry={e} index={i} scrollX={scrollX} step={step} large={large} medium={medium} left={spacing.lg} bg={roleCycle(r, i + 1)} reduce={reduce} />
          ))}
        </Animated.ScrollView>
      ) : null}
    </>
  );
}

function CarouselItem({
  entry,
  index,
  scrollX,
  step,
  large,
  medium,
  left,
  bg,
  reduce,
}: {
  entry: ShelfEntry;
  index: number;
  scrollX: SharedValue<number>;
  step: number;
  large: number;
  medium: number;
  left: number;
  bg: { bg: string; fg: string };
  reduce: boolean;
}) {
  const s = useMemo(() => makeStyles(), []);
  // Where this item sits: the widths and gaps of every item before it, from how far the row has scrolled.
  const frame = useAnimatedStyle(() => {
    const p = scrollX.value / step;
    let x = 0;
    for (let j = 0; j < index; j++) {
      const w = widthAt(j - p, large, medium);
      x += w + GAP * Math.min(1, w / SMALL);
    }
    const w = widthAt(index - p, large, medium);
    return { width: w, opacity: w < 1 ? 0 : 1, transform: [{ translateX: scrollX.value + left + x }] };
  });
  const w = useDerivedValue(() => widthAt(index - scrollX.value / step, large, medium));
  return (
    // The slide-in lives on this wrapper, so it never fights the frame's own position transform.
    <Animated.View style={s.slot} pointerEvents="box-none" entering={reduce ? undefined : FadeInRight.delay(index * 70).springify().damping(18).stiffness(160).mass(0.9)}>
      <Animated.View style={[s.frame, frame]}>
        <PressableScale
          onPress={entry.onPress}
          onLongPress={entry.onLongPress}
          haptic="tap"
          accessibilityRole="button"
          accessibilityLabel={`${entry.name}${entry.sizeBytes != null ? `, ${formatBytes(entry.sizeBytes)}` : ''}`}
          style={[s.fill, { backgroundColor: bg.bg }]}
        >
          {/* The content keeps its large size and is clipped, so a shrinking item never re-wraps its words. */}
          <View style={[s.composeInner, { width: large }]}>
            <ItemBody entry={entry} bg={bg} w={w} large={large} />
          </View>
        </PressableScale>
      </Animated.View>
    </Animated.View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    slot: { position: 'absolute', left: 0, right: 0, top: spacing.sm, height: HEIGHT },
    frame: { position: 'absolute', left: 0, top: 0, height: HEIGHT, borderRadius: RADIUS, overflow: 'hidden' },
    fill: { flex: 1, borderRadius: RADIUS },
    composeItem: { flex: 1, overflow: 'hidden' },
    // A fixed-size box that never shrinks with the item, so the icon and words are placed by exact numbers and clipped by the item.
    composeInner: { height: HEIGHT, flexShrink: 0 },
    face: { height: HEIGHT },
    still: { flexDirection: 'row', gap: GAP, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
    stillItem: { height: HEIGHT, borderRadius: RADIUS, overflow: 'hidden' },
    content: { width: '100%', height: HEIGHT },
    shapeSlot: { position: 'absolute', left: 16, top: 16 }, // design-exception: carousel item padding 16
    words: { position: 'absolute', left: 16, right: 16, bottom: 16, gap: 2 }, // design-exception: carousel item padding 16
    name: { ...type.bodyStrong, fontSize: 17, lineHeight: 22 }, // design-exception: carousel item title 17
    size: { ...type.mono, fontSize: 13, opacity: 0.85 }, // design-exception: carousel item size 13
  });
