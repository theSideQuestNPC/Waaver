import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';

import { ThemeColors, radius, spacing, type, touch } from '../../constants/theme';
import { haptic } from '../../constants/haptics';
import { useReduceMotion } from '../motion';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { panelOpacity, type SwipeRight } from './swipe';

/** Width of the revealed panel, margin included (rows sit inside a spacing.lg margin). */
const PANEL = spacing.lg + 96;
/** Past this pull a release runs the action, and the phone ticks once. */
const TRIGGER = 56; // design-exception: the magnet lets go after a short pull
/** The finger travels this much for each unit of pull, so the swipe feels weighty. */
const FRICTION = 1.5; // design-exception: swipe weight
/** The spring the row settles with: firm and a little bouncy, so it snaps back and into place like a magnet. */
const MAGNET = { damping: 9, stiffness: 380, mass: 0.7 }; // design-exception: swipe spring
/** Before the trigger the card follows the swipe at this share (it feels held back); after it, at RUN (it lets go). */
const HOLD = 0.42; // design-exception: magnet pull
const RUN = 2.4; // design-exception: magnet release
/** The give of the card's extra pull: quick, with a hint of lag so the hold and the release can be felt. */
const GIVE = { damping: 22, stiffness: 420, mass: 0.6 }; // design-exception: magnet give
/** Horizontal travel before the swipe claims the touch. */
const ACTIVATE_X = 14; // design-exception: swipe slop
/** A vertical move this far first hands the touch to the list, so a thumb on a card always scrolls. */
const FAIL_Y = 10; // design-exception: scroll slop
/** A quick flick past half the trigger counts as a swipe too. */
const FLING = 1100; // design-exception: flick speed

/** Rows spring shut the moment the finger lifts, so none is ever left open; kept so the list can still call it. */
export function closeOpenSwipe(): void {}

/**
 * How far the card shows for a pull of `t`. Up to the trigger it holds back, as if something pulls it back; past the
 * trigger the magnet lets go and it runs ahead of the finger. Capped so it never shows more than the panel.
 */
function magnetShown(t: number) {
  'worklet';
  const a = Math.abs(t);
  const shown = a <= TRIGGER ? a * HOLD : TRIGGER * HOLD + (a - TRIGGER) * RUN;
  return Math.sign(t) * Math.min(shown, PANEL - 8);
}

function Panel({
  translation,
  sign,
  fill,
  ink,
  icon,
  label,
}: {
  translation: SharedValue<number>;
  sign: 1 | -1;
  fill: string;
  ink: string;
  icon: PixelIconName;
  label: string;
}) {
  const { colors, expressive } = useTheme();
  const s = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  // One tick as the pull crosses the trigger distance, in either direction.
  useAnimatedReaction(
    () => sign * translation.value >= TRIGGER,
    (past, was) => {
      if (was !== null && past !== was) scheduleOnRN(haptic, 'select');
    },
  );
  const lit = useAnimatedStyle(() => ({ opacity: panelOpacity(sign * translation.value, TRIGGER) }));
  // Past the trigger the icon pops, like the row has caught on a magnet.
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(sign * translation.value >= TRIGGER ? 1.25 : 1, MAGNET) }] }));
  return (
    // Always hidden from screen readers: the card itself exposes Pause, Resume and Remove as accessibility actions.
    <View style={[s.panel, s.panelAt, sign === 1 ? s.panelLeft : s.panelRight, sign === 1 ? s.atLeft : s.atRight]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[s.fill, { backgroundColor: fill, alignItems: 'center' }, lit]}>
        <Animated.View style={[s.content, pop]}>
          <PixelIcon name={icon} size={24} color={ink} />
          <Text style={[s.label, { color: ink }]} numberOfLines={1}>
            {label}
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

export interface SwipeRowProps {
  /** Row identity: a recycled row snaps shut when it shows another item. */
  id: string;
  right: SwipeRight | null;
  left: boolean;
  /** False while multi-select is on or the row has no action. */
  enabled: boolean;
  onRight: (kind: SwipeRight['kind']) => void;
  onLeft: () => void;
  children: React.ReactNode;
}

/**
 * Swipe right to Pause or Resume, left to Remove. The card is held back by a magnet until the pull passes the
 * trigger, then lets go: a release past it runs the action and the row springs back (a removal flies off and melts);
 * a short drag just springs back. The pan is the row's own: a vertical move of FAIL_Y fails it at once, so a thumb that
 * starts on a card still scrolls the list. Mounted only while the setting is on.
 */
function SwipeRowImpl({ id, right, left, enabled, onRight, onLeft, children }: SwipeRowProps) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const live = useRef({ right, left, onRight, onLeft });
  live.current = { right, left, onRight, onLeft };

  // The pull in swipe units (the finger's travel divided by FRICTION): positive is a swipe right.
  const pull = useSharedValue(0);
  // Where the card sits: the pull after the magnet's hold and release.
  const tx = useSharedValue(0);
  const canRight = useSharedValue(!!right);
  const canLeft = useSharedValue(left);
  const leave = useSharedValue(1);
  const dir = useSharedValue(1);
  const pop = useSharedValue(1);
  const still = useSharedValue(reduce);
  useEffect(() => {
    canRight.value = !!right;
    canLeft.value = left;
  }, [right, left, canRight, canLeft]);
  useEffect(() => {
    still.value = reduce;
  }, [reduce, still]);
  // A recycled row shows another item: snap shut.
  useEffect(() => {
    pull.value = 0;
    tx.value = 0;
    leave.value = 1;
    pop.value = 1;
  }, [id, pull, tx, leave, pop]);

  const renderRightPanel = right ? (
    <Panel
      translation={pull}
      sign={1}
      fill={right.kind === 'remove' ? colors.danger : right.kind === 'pause' ? colors.download : colors.accent}
      ink={right.kind === 'remove' ? colors.onDanger : right.kind === 'pause' ? colors.bg : colors.onAccent}
      icon={right.kind === 'remove' ? 'trash' : right.kind === 'pause' ? 'pause' : right.kind === 'open' ? 'external' : 'play'}
      label={right.label}
    />
  ) : null;
  const renderLeftPanel = left ? <Panel translation={pull} sign={-1} fill={colors.danger} ink={colors.onDanger} icon="trash" label="Remove" /> : null;

  // A removal morphs: the card shrinks and fades into the panel before it leaves the list. Once the pull passes the
  // magnet the card lets go: a remove flies off the way it was pulled while it melts into a blob; a pause or resume
  // pops (squeezes and springs back) as the row settles.
  const leaveStyle = useAnimatedStyle(() => {
    const gone = 1 - leave.value;
    return {
      opacity: leave.value,
      borderRadius: gone * 70, // design-exception: card melts into a blob as it leaves
      overflow: gone > 0 ? ('hidden' as const) : ('visible' as const),
      transform: [{ translateX: dir.value * gone * 260 }, { scale: (0.3 + 0.7 * leave.value) * pop.value }], // design-exception: fly distance
    };
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }] }));

  const settle = useCallback(() => {
    pull.value = withSpring(0, MAGNET);
    tx.value = withSpring(0, MAGNET);
  }, [pull, tx]);
  const run = useCallback(
    (remove: boolean, d: 1 | -1, act: () => void) => {
      dir.value = d;
      if (reduce) {
        act();
        settle();
        return;
      }
      if (!remove) {
        pop.value = withSequence(withTiming(0.92, { duration: 80 }), withSpring(1, MAGNET)); // design-exception: pause pop
        act();
        settle();
        return;
      }
      leave.value = withTiming(0, { duration: 300, easing: Easing.in(Easing.back(1.4)) }); // design-exception: card flies off and melts
      setTimeout(() => {
        act();
        pull.value = 0;
        tx.value = 0;
        leave.value = 1;
      }, 310);
    },
    [leave, dir, pop, pull, tx, reduce, settle],
  );
  const fire = useCallback(
    (d: 1 | -1) => {
      const l = live.current;
      if (d === 1 && l.right) {
        const kind = l.right.kind;
        run(kind === 'remove', 1, () => l.onRight(kind));
      } else if (d === -1 && l.left) run(true, -1, l.onLeft);
      else settle();
    },
    [run, settle],
  );

  const pan = usePanGesture({
    enabled: enabled && (!!right || left),
    activeOffsetX: [-ACTIVATE_X, ACTIVATE_X],
    failOffsetY: [-FAIL_Y, FAIL_Y],
    onUpdate: (e) => {
      'worklet';
      const raw = e.translationX;
      // A side with no action barely moves: it gives a little and stays shut.
      const none = (raw > 0 && !canRight.value) || (raw < 0 && !canLeft.value);
      const p = (raw / FRICTION) * (none ? 0.12 : 1);
      pull.value = p;
      const shown = magnetShown(p);
      tx.value = still.value ? shown : withSpring(shown, GIVE);
    },
    onDeactivate: (e) => {
      'worklet';
      const p = pull.value;
      const flick = Math.abs(e.velocityX) > FLING && Math.abs(p) > TRIGGER * 0.5;
      if ((p >= TRIGGER || (flick && p > 0)) && canRight.value) scheduleOnRN(fire, 1);
      else if ((p <= -TRIGGER || (flick && p < 0)) && canLeft.value) scheduleOnRN(fire, -1);
      else {
        pull.value = withSpring(0, MAGNET);
        tx.value = withSpring(0, MAGNET);
      }
    },
  });

  return (
    <View>
      {renderRightPanel}
      {renderLeftPanel}
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View style={leaveStyle}>
          <Animated.View style={slide}>{children}</Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

export const SwipeRow = memo(SwipeRowImpl);

// Rebuilt with the theme: the font style applies live and `type` reads it when the styles are made.
const makeStyles = (_c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    panel: { width: PANEL, height: '100%' },
    panelAt: { position: 'absolute', top: 0, bottom: 0 },
    atLeft: { left: 0 },
    atRight: { right: 0 },
    panelLeft: { paddingLeft: spacing.lg },
    panelRight: { paddingRight: spacing.lg },
    fill: { flex: 1, justifyContent: 'center', borderRadius: expressive ? M3Radius.extraLarge : radius.lg }, // the action sits in the middle of the colour, left and right
    content: { alignItems: 'center', gap: 2, minWidth: touch.min },
    label: { ...type.mono, fontSize: type.size.sm, lineHeight: 16 },
  });
