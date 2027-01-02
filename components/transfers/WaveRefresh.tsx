import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, cancelAnimation, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SEA_HEIGHT, Voyage, nearWater } from '../expressive/SailStrip';
import { useGround } from '../expressive/Scene';
import { ensureContrast } from '../../utils/color';
import { useTheme } from '../../context/ThemeContext';
import type { SharedValue } from 'react-native-reanimated';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { haptic } from '../../constants/haptics';
import { refreshCopy } from '../../constants/copy';
import { REFRESH_PULL_PX, refreshArmed, refreshPull } from '../../constants/touches';
import { useReduceMotion } from '../motion';
import { PullContext } from './RefreshTrain';

/** Where the band rests while a refresh runs. */
const HOLD_PX = 104; // design-exception: band that stays open while refreshing
/** A refresh shows for at least this long, so a quick one still reads as a refresh. */
const MIN_SHOW_MS = 1500; // design-exception: shortest visible refresh: one crossing, the lamp lit, and a beat
const TWO_PI = Math.PI * 2;
/** One full tour of the shapes, in ms: about 0.65 s for each shape, the pace of Material's loading indicator. */
const TOUR_MS = 3300; // design-exception: loading indicator shape tour
const SIDE = 20; // design-exception: room at both ends
const TOP = 6; // design-exception: air above the sea
/** Where the sea's flat foot is, and how far it then thins into the page. */
const FOOT = TOP + SEA_HEIGHT + 3; // design-exception: one px up, so no seam shows
/** How far the ship comes out while you pull. */
const NOSE = 0.18; // design-exception: share of the crossing
/** The one dash from the left to the lighthouse, then the lamp. */
const RACE_MS = 820; // design-exception: an unhurried crossing
const DROP_MS = 600; // design-exception: the lamp flares
/** The loader stays in the background: never more than this strong. */
const STRENGTH = 0.5;

interface Band {
  off: SharedValue<number>;
  phase: SharedValue<number>;
  busy: SharedValue<number>;
}
const BandContext = createContext<Band | null>(null);

/**
 * Pull to refresh for the Expressive look: Material 3 Expressive's loading indicator. Pulling at the top opens a band
 * right above the first wave with water, a ship and a lighthouse. Past the threshold the phone ticks once. Let go there and
 * the band stays open while the ship crosses to the lighthouse, once; when the refresh ends the band drops away. Let go early and it falls back. Give the list `renderRefreshScroll` (from RefreshTrain) so a pull can only start
 * at the top and never fights a normal scroll, and put `WaveBand` in the list's header.
 */
export function WaveRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown> | void; children: ReactNode }) {
  const reduce = useReduceMotion();

  const off = useSharedValue(0);
  const phase = useSharedValue(0);
  const arm = useSharedValue(0);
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

  const drop = useCallback(() => {
    'worklet';
    busy.value = 0;
    if (still.value) {
      off.value = 0;
      return;
    }
    off.value = withTiming(0, { duration: 420, easing: Easing.inOut(Easing.cubic) }); // design-exception: band drifts away
  }, [busy, off, still]);

  const hold = useCallback(() => {
    'worklet';
    busy.value = 1;
    off.value = still.value ? HOLD_PX : withTiming(HOLD_PX, { duration: 300, easing: Easing.out(Easing.cubic) }); // design-exception: settles without a bounce
  }, [busy, off, still]);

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
          if (next) scheduleOnRN(onArm);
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
  const band = useMemo(() => ({ off, phase, busy }), [off, phase, busy]);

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

/**
 * Pulling down brings a ship out on the water at the left, with a lighthouse waiting at the right. On release it crosses once,
 * lights the lamp and stays there while the band closes. The ship faces you the whole way, like the one on the ticket.
 */
function BandBody({ band, r }: { band: Band; r: ExpressiveRoles }) {
  const { off, phase, busy } = band;
  const { dark, colors } = useTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const ink = dark ? r.c : ensureContrast(r.a, colors.bg, 3);
  const ground = useGround(ink);
  const sail = useSharedValue(0);
  const drop = useSharedValue(0);
  /** Set once a refresh has finished, so the ship keeps its place until the band is shut. */
  const done = useSharedValue(false);
  useAnimatedReaction(
    () => ({ on: busy.value === 1, open: off.value }),
    (now, was) => {
      if (now.on) {
        if (was?.on) return;
        done.value = true;
        sail.value = reduce ? 1 : withTiming(1, { duration: RACE_MS, easing: Easing.inOut(Easing.quad) });
        drop.value = reduce ? 1 : withDelay(RACE_MS - 20, withTiming(1, { duration: DROP_MS, easing: Easing.linear }));
      } else if (now.open <= 0.5) {
        cancelAnimation(sail);
        cancelAnimation(drop);
        sail.value = 0;
        drop.value = 0;
        done.value = false;
      } else if (!done.value) {
        // While pulling, the ship noses out of its berth.
        sail.value = Math.min(1, now.open / HOLD_PX) * NOSE;
      }
    },
    [reduce],
  );
  const frame = useAnimatedStyle(() => ({ height: Math.max(0, off.value) }));
  const fade = useAnimatedStyle(() => {
    const k = Math.max(0, Math.min(1, off.value / HOLD_PX));
    return { opacity: k * k * (3 - 2 * k) * STRENGTH }; // smoothstep: it breathes in instead of snapping
  });
  const wave = useDerivedValue(() => phase.value * 2 + off.value * 0.05);
  // It leans into the crossing and is upright again at the anchor.
  const lean = useDerivedValue(() => 4 * Math.sin(Math.PI * Math.max(0, Math.min(1, (sail.value - NOSE) / (1 - NOSE)))));
  return (
    <Animated.View style={[styles.band, frame]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 ? (
        <Animated.View style={[styles.stage, fade]}>
          <Voyage width={width - SIDE * 2} bleed={SIDE} ink={ink} paper={colors.bg} sail={sail} lit={drop} phase={wave} lean={lean} />
          <View style={styles.bleed}>
            <Svg width={width} height={HOLD_PX - FOOT}>
              <Defs>
                <LinearGradient id="wvFoot" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={nearWater(colors.bg, ground)} stopOpacity={1} />
                  <Stop offset="1" stopColor={nearWater(colors.bg, ground)} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect width={width} height={HOLD_PX - FOOT} fill="url(#wvFoot)" />
            </Svg>
          </View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  band: { overflow: 'hidden', justifyContent: 'center' },
  stage: { height: HOLD_PX, paddingHorizontal: SIDE, paddingTop: TOP },
  bleed: { position: 'absolute', left: 0, top: FOOT },
});
