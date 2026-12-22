import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import type { SharedValue } from 'react-native-reanimated';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { alpha } from '../../constants/theme';
import { haptic } from '../../constants/haptics';
import { refreshCopy } from '../../constants/copy';
import { REFRESH_PULL_PX, refreshArmed, refreshPull } from '../../constants/touches';
import { useReduceMotion } from '../motion';
import { PullContext } from './RefreshTrain';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Where the band rests while a refresh runs. */
const HOLD_PX = 84; // design-exception: band that stays open while refreshing
/** A refresh shows for at least this long, so a quick one still reads as a refresh. */
const MIN_SHOW_MS = 900; // design-exception: shortest visible refresh
const TWO_PI = Math.PI * 2;
/** One full tour of the shapes, in ms: about 0.65 s for each shape, the pace of Material's loading indicator. */
const TOUR_MS = 3300; // design-exception: loading indicator shape tour
/** The shapes the loader morphs through, as [lobes, base radius, lobe depth, turn] in a 100-unit box (SoftShape's formula). */
const MORPH = [
  [8, 36, 7, 0], // soft burst
  [5, 38, 6, 0], // cookie
  [2, 34, 8, 0], // oval
  [7, 38, 5, 0], // wide cookie
  [5, 38, 4, Math.PI], // rounded pentagon
] as const; // design-exception: loading indicator shape set
const MORPH_POINTS = 72; // design-exception: points on the morphing outline
const SHAPE_PX = 46; // design-exception: loader shape size
const DISC_PX = 72; // design-exception: loader disc size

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

/** The point on the outline at angle `th` while morphing at `pos` (0 to MORPH.length, wrapping): a blend of two shapes. */
function morphRadius(pos: number, th: number): number {
  'worklet';
  const n = MORPH.length;
  const i = Math.floor(pos) % n;
  const t0 = pos - Math.floor(pos);
  const t = t0 * t0 * (3 - 2 * t0);
  const a = MORPH[i];
  const b = MORPH[(i + 1) % n];
  const ra = a[1] + a[2] * Math.cos(a[0] * th + a[3]);
  const rb = b[1] + b[2] * Math.cos(b[0] * th + b[3]);
  return ra + (rb - ra) * t;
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

function BandBody({ band, r }: { band: Band; r: ExpressiveRoles }) {
  const { off, phase, pop } = band;
  const frame = useAnimatedStyle(() => ({ height: Math.max(0, off.value) }));
  const grow = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, off.value / HOLD_PX));
    return { opacity: Math.min(1, k * 1.6), transform: [{ scale: (0.4 + 0.6 * k) * pop.value }] };
  });
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${phase.value * (180 / Math.PI) + off.value * 2}deg` }] }));
  const shape = useAnimatedProps(() => {
    const pos = (phase.value / TWO_PI) * MORPH.length + off.value * 0.025;
    let d = '';
    for (let i = 0; i < MORPH_POINTS; i++) {
      const th = (i * TWO_PI) / MORPH_POINTS;
      const rad = morphRadius(pos, th);
      d += `${i === 0 ? 'M' : 'L'}${(50 + rad * Math.cos(th)).toFixed(1)} ${(50 + rad * Math.sin(th)).toFixed(1)} `;
    }
    return { d: d + 'Z' };
  });
  return (
    <Animated.View style={[styles.band, frame]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={styles.center}>
        <Animated.View style={[styles.disc, { backgroundColor: alpha(r.c, 0.3) }, grow]}>
          <Animated.View style={turn}>
            <Svg width={SHAPE_PX} height={SHAPE_PX} viewBox="0 0 100 100">
              <AnimatedPath animatedProps={shape} fill={r.c} stroke={r.c} strokeWidth={3} strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  band: { overflow: 'hidden' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  disc: { width: DISC_PX, height: DISC_PX, borderRadius: DISC_PX / 2, alignItems: 'center', justifyContent: 'center' },
});
