import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import Svg, { Circle, Path } from 'react-native-svg';
import { ANCHOR_D, FERRY } from '../expressive/SailStrip';
import { ensureContrast } from '../../utils/color';
import { useTheme } from '../../context/ThemeContext';
import type { SharedValue } from 'react-native-reanimated';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { haptic } from '../../constants/haptics';
import { refreshCopy } from '../../constants/copy';
import { REFRESH_PULL_PX, refreshArmed, refreshPull } from '../../constants/touches';
import { useReduceMotion } from '../motion';
import { PullContext } from './RefreshTrain';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Where the band rests while a refresh runs. */
const HOLD_PX = 84; // design-exception: band that stays open while refreshing
/** A refresh shows for at least this long, so a quick one still reads as a refresh. */
const MIN_SHOW_MS = 1050; // design-exception: shortest visible refresh
const TWO_PI = Math.PI * 2;
/** One full tour of the shapes, in ms: about 0.65 s for each shape, the pace of Material's loading indicator. */
const TOUR_MS = 3300; // design-exception: loading indicator shape tour
const SEA_PX = 56; // design-exception: waterline inside the band
const SWELL = 2; // design-exception: wave height
const LENGTH = 80; // design-exception: one swell
const SHIP = 48; // design-exception: ship size
const ANCHOR = 30; // design-exception: anchor size
const SIDE = 20; // design-exception: room at both ends
/** One dash from the left to the anchor. */
const RACE_MS = 500; // design-exception: a fast crossing

interface Band {
  off: SharedValue<number>;
  phase: SharedValue<number>;
  busy: SharedValue<number>;
  pop: SharedValue<number>;
}
const BandContext = createContext<Band | null>(null);

/**
 * Pull to refresh for the Expressive look: Material 3 Expressive's loading indicator. Pulling at the top opens a band
 * right above the first wave with a shape in a soft disc: it grows, turns and morphs from one shape to the next as the
 * finger pulls. Past the threshold it pops and the phone ticks once. Let go there and the band springs open and holds
 * while the refresh runs, the shape turning and morphing on its own; when it ends the band drops away with one more
 * pop. Let go early and it falls back. Give the list `renderRefreshScroll` (from RefreshTrain) so a pull can only start
 * at the top and never fights a normal scroll, and put `WaveBand` in the list's header.
 */
export function WaveRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown> | void; children: ReactNode }) {
  const reduce = useReduceMotion();

  const off = useSharedValue(0);
  const phase = useSharedValue(0);
  const arm = useSharedValue(0);
  const pop = useSharedValue(1);
  const live = useSharedValue(false);
  const busy = useSharedValue(0);
  const tracking = useSharedValue(false);
  const atTop = useSharedValue(true);
  const still = useSharedValue(reduce);
  const canPull = useDerivedValue(() => atTop.value && !live.value);

  const liveRef = useRef(false);
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  useEffect(() => {
    still.value = reduce;
  }, [reduce, still]);

  // The loader turns and morphs whenever it is on screen.
  useAnimatedReaction(
    () => off.value > 0.5 || live.value,
    (on, was) => {
      if (on && !was) {
        if (!still.value) phase.value = withRepeat(withTiming(phase.value + TWO_PI, { duration: TOUR_MS, easing: Easing.linear }), -1, false);
      } else if (!on && was) {
        cancelAnimation(phase);
      }
    },
  );

  const splash = useCallback(() => {
    'worklet';
    if (still.value) return;
    pop.value = withSequence(withTiming(1.5, { duration: 90 }), withSpring(1, { damping: 5, stiffness: 300, mass: 0.7 })); // design-exception: bubbly splash
  }, [pop, still]);

  const drop = useCallback(() => {
    'worklet';
    busy.value = 0;
    if (still.value) {
      off.value = 0;
      return;
    }
    off.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) }); // design-exception: band drops away
    splash();
  }, [busy, off, still, splash]);

  const hold = useCallback(() => {
    'worklet';
    busy.value = 1;
    off.value = still.value ? HOLD_PX : withSpring(HOLD_PX, { damping: 9, stiffness: 170, mass: 0.9 });
    splash();
  }, [busy, off, still, splash]);

  function onArm() {
    haptic('tap');
  }
  function start() {
    if (liveRef.current) return;
    liveRef.current = true;
    live.value = true;
    AccessibilityInfo.announceForAccessibility(refreshCopy.refreshing);
    let pending: Promise<unknown>;
    try {
      pending = Promise.resolve(refreshRef.current());
    } catch (e) {
      pending = Promise.reject(e);
    }
    const minimum = new Promise<void>((res) => setTimeout(res, reduce ? 0 : MIN_SHOW_MS));
    Promise.all([
      pending.then(
        (res) => res !== false,
        () => false,
      ),
      minimum,
    ]).then(([ok]) => {
      AccessibilityInfo.announceForAccessibility(ok ? refreshCopy.refreshed : refreshCopy.failed);
      liveRef.current = false;
      live.value = false;
      scheduleOnUI(drop);
    });
  }
  // A screen reader can't pull: the frame carries a Refresh action that opens the band and runs the same refresh.
  const startFromAction = () => {
    if (liveRef.current) return;
    start();
    scheduleOnUI(hold);
  };

  const pan = usePanGesture(
    useMemo(
      () => ({
        // On the phone the pan is off unless the list is at the top, so a drag mid-list is only ever a scroll. The web
        // gesture handler throws "No handler for tag" on a shared-value config, so there the check is made in onActivate.
        ...(Platform.OS === 'web' ? null : { enabled: canPull }),
        activeOffsetY: 8,
        failOffsetY: -8,
        failOffsetX: [-12, 12] as [number, number],
        onActivate: () => {
          'worklet';
          // Only at the top and while no refresh runs. Read here, not as a shared value in the config: the web gesture
          // handler throws "No handler for tag" when a config update lands after its handler was dropped.
          if (!canPull.value) return;
          tracking.value = true;
          arm.value = 0;
        },
        onUpdate: (e: { translationY: number }) => {
          'worklet';
          if (!tracking.value) return;
          off.value = refreshPull(e.translationY);
          const next = refreshArmed(off.value, arm.value === 1);
          if (next === (arm.value === 1)) return;
          arm.value = next ? 1 : 0;
          if (next) {
            splash();
            scheduleOnRN(onArm);
          }
        },
        onDeactivate: (e: { canceled: boolean }) => {
          'worklet';
          if (!tracking.value) return;
          tracking.value = false;
          if (arm.value === 1 && !e.canceled) {
            live.value = true;
            scheduleOnRN(start);
            hold();
            return;
          }
          arm.value = 0;
          off.value = still.value ? 0 : withSpring(0, { damping: 16, stiffness: 220, mass: 0.8, overshootClamping: true });
        },
        onFinalize: () => {
          'worklet';
          if (!tracking.value) return;
          tracking.value = false;
          off.value = withTiming(0, { duration: 200 }); // design-exception: pull cancelled, water falls back
        },
      }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [],
    ),
  );
  const pull = useMemo(() => ({ pan, atTop }), [pan, atTop]);
  const band = useMemo(() => ({ off, phase, busy, pop }), [off, phase, busy, pop]);

  return (
    <PullContext.Provider value={pull}>
      <BandContext.Provider value={band}>
        <GestureDetector gesture={pan} touchAction="pan-y">
          <Animated.View
            style={styles.frame}
            accessibilityActions={[{ name: 'activate', label: refreshCopy.accessibilityAction }]}
            onAccessibilityAction={(e) => {
              if (e.nativeEvent.actionName === 'activate') startFromAction();
            }}
          >
            {children}
          </Animated.View>
        </GestureDetector>
      </BandContext.Provider>
    </PullContext.Provider>
  );
}

/**
 * The loader. It sits in the list's header, just above the first wave, and grows with the pull: the waves below it
 * slide down. It is nothing (zero height) at rest.
 */
export function WaveBand() {
  const band = useContext(BandContext);
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles;
  if (!band) return null;
  return <BandBody band={band} r={r} />;
}

function waterAt(x: number, phase: number): number {
  'worklet';
  return SEA_PX - SWELL * Math.sin(((Math.PI * 2) / LENGTH) * x - phase);
}

function sea(width: number, phase: number): string {
  'worklet';
  let d = `M0 ${waterAt(0, phase).toFixed(2)}`;
  for (let x = 4; x <= width; x += 4) d += ` L${x} ${waterAt(x, phase).toFixed(2)}`;
  return d;
}

/**
 * Pulling down launches a ship on the water at the left, with an anchor waiting at the right. While the refresh runs the
 * ship races across to the anchor, throwing spray lines behind it, again and again until it is done.
 */
function BandBody({ band, r }: { band: Band; r: ExpressiveRoles }) {
  const { off, phase, pop, busy } = band;
  const { dark, colors } = useTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const ink = dark ? r.c : ensureContrast(r.a, colors.bg, 3);
  const race = useSharedValue(0);
  useAnimatedReaction(
    () => busy.value === 1,
    (on, was) => {
      if (on && !was) {
        race.value = 0;
        if (!reduce) race.value = withRepeat(withTiming(1, { duration: RACE_MS, easing: Easing.out(Easing.quad) }), -1, false);
      } else if (!on && was) {
        cancelAnimation(race);
      }
    },
    [reduce],
  );
  const anchorX = Math.max(0, width - SIDE - ANCHOR);
  const reach = Math.max(0, anchorX - SHIP - 4 - SIDE);
  const x = useDerivedValue(() => {
    if (busy.value === 1) return SIDE + reach * (reduce ? 1 : race.value);
    // While pulling, the ship noses out of its berth.
    return SIDE + Math.min(1, off.value / HOLD_PX) * reach * 0.18;
  });
  const frame = useAnimatedStyle(() => ({ height: Math.max(0, off.value) }));
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, (off.value / HOLD_PX) * 1.6) }));
  const water = useAnimatedProps(() => ({ d: sea(width, phase.value * 2 + off.value * 0.05) }));
  const spray = useAnimatedProps(() => {
    if (busy.value !== 1) return { d: 'M0 0' };
    const from = x.value - 4;
    const long = Math.min(from - 4, 14 + race.value * 46);
    if (long <= 0) return { d: 'M0 0' };
    const y = SEA_PX - SHIP * 0.55;
    return { d: `M${from} ${y}h${-long}M${from + 4} ${y + 9}h${-long * 0.7}M${from} ${y + 18}h${-long * 0.45}` };
  });
  const ship = useAnimatedStyle(() => {
    const mid = x.value + SHIP / 2;
    const wave = phase.value * 2 + off.value * 0.05;
    const slope = Math.cos(((Math.PI * 2) / LENGTH) * mid - wave);
    const lean = busy.value === 1 ? -7 : 0;
    return { transform: [{ translateX: x.value }, { translateY: waterAt(mid, wave) - (SHIP * 18.4) / 24 + 1 }, { rotateZ: `${lean / 2 - slope * 3}deg` }, { scale: pop.value }] };
  });
  const moored = useAnimatedStyle(() => ({ transform: [{ translateX: anchorX }, { translateY: waterAt(anchorX + ANCHOR / 2, phase.value * 2 + off.value * 0.05) - (ANCHOR * 21) / 24 }] }));
  return (
    <Animated.View style={[styles.band, frame]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 ? (
        <Animated.View style={[styles.stage, fade]}>
          <Svg width={width} height={HOLD_PX} style={styles.layer}>
            <AnimatedPath animatedProps={water} stroke={ink} strokeWidth={3} strokeLinecap="round" fill="none" />
            <AnimatedPath animatedProps={spray} stroke={ink} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" fill="none" />
          </Svg>
          <Animated.View style={[styles.layer, ship]}>
            <Svg width={SHIP} height={SHIP} viewBox="0 0 24 24">
              <Path d={FERRY} fill={ink} fillRule="evenodd" />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.layer, moored]}>
            <Svg width={ANCHOR} height={ANCHOR} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx={12} cy={5} r={2.6} />
              <Path d={ANCHOR_D} />
            </Svg>
          </Animated.View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  band: { overflow: 'hidden', justifyContent: 'center' },
  stage: { height: HOLD_PX },
  layer: { position: 'absolute', left: 0, top: 0 },
});
