import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { heroTileRoles, type ExpressiveRoles } from '../../constants/expressivePalette';
import { alpha, touch, type } from '../../constants/theme';
import { PressableScale } from '../ui/PressableScale';
import { useReduceMotion } from '../motion/useReduceMotion';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';

const OUTER = 24; // design-exception: the group's two ends are fully round (half the 48 high button)
const INNER = 14; // design-exception: buttons that touch their neighbour keep a soft inner corner
const IDLE_W = 52; // design-exception: an icon-only button, 52 wide for the thumb
const EDGE = 16; // design-exception: the icon sits 16 from the right edge, which centres it in an idle button
const SWING = { damping: 9, stiffness: 520, mass: 0.5 } as const; // design-exception: a quick spring that overshoots and settles
const SQUISH = { damping: 10, stiffness: 560, mass: 0.5 } as const; // design-exception: neighbours give way fast

export interface FilterSegmentProps {
  label: string;
  icon: WaaverIconName;
  count: number;
  selected: boolean;
  first: boolean;
  last: boolean;
  /** This button's place in the row, and which place is held down right now (-1 for none). A shared value, so holding a button never re-renders the row. */
  index: number;
  held: SharedValue<number>;
  onPress: () => void;
}

/**
 * One button of the connected filter group. The width is animated directly (never stretched), so the icon keeps its
 * shape: idle buttons are icons, the chosen one springs wider to show its name and count, and a held button pushes its
 * neighbours aside. The icon stays on the right.
 */
export function FilterSegment({ label, icon, count, selected, first, last, index, held, onPress }: FilterSegmentProps) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles;
  const reduce = useReduceMotion();
  const tile = useMemo(() => heroTileRoles(r), [r]);
  const s = useMemo(() => makeStyles(), []);
  const bg = selected ? tile.hero : alpha(r.aon, 0.18);
  const fg = selected ? tile.heron : r.aon;
  // The name and count are measured once at their natural width, so the chosen button opens to exactly that.
  const [natural, setNatural] = useState(0);
  const sel = useSharedValue(selected ? 1 : 0);
  const selW = useSharedValue(IDLE_W);
  useEffect(() => {
    selW.value = natural > 0 ? natural + 8 + 20 + EDGE + 18 : IDLE_W;
  }, [natural, selW]);
  useEffect(() => {
    sel.value = reduce ? (selected ? 1 : 0) : withSpring(selected ? 1 : 0, SWING);
  }, [selected, reduce, sel]);
  // A held button grows 8 px and its neighbours give 4 px; this runs on the UI thread, so touching the row costs no render.
  const nudge = useDerivedValue(() => {
    const h = held.value;
    const to = h === index ? 8 : h >= 0 && Math.abs(h - index) === 1 ? -4 : 0; // design-exception: px a held button grows and its neighbours give
    return reduce ? to : withSpring(to, SQUISH);
  });
  const box = useAnimatedStyle(() => {
    const left = (first ? OUTER : INNER) + (OUTER - (first ? OUTER : INNER)) * sel.value;
    const right = (last ? OUTER : INNER) + (OUTER - (last ? OUTER : INNER)) * sel.value;
    return {
      width: IDLE_W + (selW.value - IDLE_W) * sel.value + nudge.value,
      borderTopLeftRadius: left,
      borderBottomLeftRadius: left,
      borderTopRightRadius: right,
      borderBottomRightRadius: right,
    };
  });
  const words = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, sel.value * 1.5 - 0.3)) }));
  return (
    <PressableScale
      onPress={onPress}
      onPressIn={() => {
        held.value = index;
      }}
      onPressOut={() => {
        held.value = -1;
      }}
      haptic="select"
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count}`}
      accessibilityState={{ selected }}
      style={undefined}
    >
      <Animated.View style={[s.box, box, { backgroundColor: bg }]}>
        <View style={s.row}>
          <Animated.View style={[s.words, words]} onLayout={(e) => setNatural(Math.ceil(e.nativeEvent.layout.width))}>
            <Text style={[s.label, { color: fg }]} numberOfLines={1}>{label}</Text>
            <Text style={[s.count, { color: fg }]}>{count}</Text>
          </Animated.View>
          <WaaverIcon name={icon} size={20} color={fg} />
        </View>
      </Animated.View>
    </PressableScale>
  );
}

/** The row itself: buttons 4 px apart, so each keeps its own shape and the held one has room to grow. */
export function FilterSegmentRow({ children }: { children: React.ReactNode }) {
  return <View style={rowStyle.row}>{children}</View>;
}

const rowStyle = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 }, // design-exception: connected buttons sit 4 apart
});

const makeStyles = () =>
  StyleSheet.create({
    box: { height: touch.min + 4, overflow: 'hidden' }, // design-exception: 48 high connected button
    // Fixed 260 wide and pinned to the right, so the words never squeeze or wrap while the button is narrow.
    row: { position: 'absolute', right: EDGE, top: 0, bottom: 0, width: 260, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }, // design-exception: icon pinned right, words to its left
    words: { flexDirection: 'row', alignItems: 'center', gap: 8 }, // design-exception: gap between name and count
    label: { ...type.bodyStrong, fontSize: 14 }, // design-exception: button label 14
    count: { ...type.mono, fontSize: 13 }, // design-exception: count 13
  });
