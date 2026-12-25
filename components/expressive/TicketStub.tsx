import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../constants/haptics';
import { alpha, spacing, type } from '../../constants/theme';
import { useReduceMotion } from '../motion/useReduceMotion';
import { PressableScale } from '../ui/PressableScale';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';

/** Shares of the stub's width: torn this far it finishes itself; let go past the second and it finishes too. */
const ASSIST = 0.62; // design-exception: the paper takes over
const KEEP = 0.45; // design-exception: far enough to finish on release
const SLICES = 22; // design-exception: strips that bend as one sheet
const DROOP = 74; // design-exception: how far the free end hangs
const CURL = 62; // design-exception: degrees the free end turns over
const NOTCH = 24; // design-exception: ticket bite
const DASHES = 26; // design-exception: perforation dashes
const RIP = 260; // design-exception: the rest of the tear
const FALL = 300; // design-exception: the torn stub falls
const BACK = 300; // design-exception: a fresh stub comes up

export interface TicketAction {
  label: string;
  icon: WaaverIconName;
  run: () => void;
}

export interface TicketStubProps {
  /** Tear to the right: Pause all or Resume all. Null when there is nothing to pause or resume. */
  action: TicketAction | null;
  /** Tear to the left: start the link on the clipboard. */
  paste: TicketAction;
  /** The ticket's paper and ink, and the page behind it (for the bites and the ragged edge). */
  paper: string;
  ink: string;
  page: string;
}

interface Tear {
  /** How far along the perforation the tear has run, in points. */
  run: SharedValue<number>;
  /** 1: torn from the left end toward the right; -1: the other way. */
  side: SharedValue<number>;
}

/**
 * One strip of the torn sheet. Strips the tear has passed hang lower and turn over the further they are behind it, and
 * each leans along the curve, so together they read as one piece of paper peeling off.
 */
function Strip({ index, width, tear, shade, page, children }: { index: number; width: number; tear: Tear; shade: string; page: string; children: React.ReactNode }) {
  const slice = width / SLICES;
  const centre = (index + 0.5) * slice;
  const free = () => {
    'worklet';
    const along = tear.side.value > 0 ? centre : width - centre;
    return Math.max(0, tear.run.value - along) / width;
  };
  const bend = useAnimatedStyle(() => {
    const d = free();
    const slope = (DROOP * 1.7 * Math.pow(d, 0.7)) / width;
    return {
      transform: [
        { perspective: 500 },
        { translateY: DROOP * Math.pow(d, 1.7) },
        { rotateZ: `${-tear.side.value * Math.atan(slope) * (180 / Math.PI)}deg` },
        { rotateX: `${Math.min(1, d * 1.3) * CURL}deg` },
      ],
    };
  });
  const shadow = useAnimatedStyle(() => ({ opacity: Math.min(0.45, free() * 0.8) }));
  const ragged = useAnimatedStyle(() => ({ opacity: free() > 0.01 ? 1 : 0 }));
  return (
    <Animated.View style={[styles.strip, { left: index * slice, width: slice + 1 }, bend]}>
      <View style={{ width, marginLeft: -index * slice }}>
        {children}
        <Animated.View style={[StyleSheet.absoluteFill, styles.corners, { backgroundColor: shade }, shadow]} />
      </View>
      {/* The bit of perforation that stayed behind. */}
      <Animated.View style={[styles.tooth, { left: slice / 2 - 4, backgroundColor: page }, ragged]} />
    </Animated.View>
  );
}

/**
 * The bottom of the Waves ticket. Pull it sideways and it tears along the perforation, peeling and curling behind your
 * finger; past most of the way it finishes on its own. Right pauses or resumes everything, left starts the copied link.
 * A tap on either half does the same, so nothing depends on the gesture.
 */
export function TicketStub({ action, paste, paper, ink, page }: TicketStubProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const run = useSharedValue(0);
  const side = useSharedValue(1);
  const fall = useSharedValue(0);
  const rise = useSharedValue(0);
  const taken = useSharedValue(false);
  /** The width again, for the gesture: it must read today's, not the one it was built with. */
  const span = useSharedValue(0);
  const busy = useRef(false);
  const live = useRef({ action, paste });
  live.current = { action, paste };

  const act = useCallback((dir: number) => {
    const l = live.current;
    (dir > 0 && l.action ? l.action : l.paste).run();
  }, []);

  const finish = useCallback(
    (dir: number) => {
      if (busy.current) return;
      haptic('commit');
      if (reduce) {
        run.value = 0;
        act(dir);
        return;
      }
      busy.current = true;
      side.value = dir;
      run.value = withTiming(width * 1.15, { duration: RIP, easing: Easing.inOut(Easing.quad) });
      setTimeout(() => {
        fall.value = withTiming(1, { duration: FALL, easing: Easing.in(Easing.quad) });
      }, RIP);
      setTimeout(() => {
        act(dir);
        run.value = 0;
        fall.value = 0;
        rise.value = 1;
        rise.value = withTiming(0, { duration: BACK, easing: Easing.out(Easing.cubic) });
        busy.current = false;
        taken.value = false;
      }, RIP + FALL);
    },
    [reduce, width, act, run, side, fall, rise, taken],
  );
  const tick = useCallback(() => haptic('select'), []);
  // Letting go after a pull must not also count as a tap on the half under the finger (the web does that).
  const dragged = useRef(0);
  const mark = useCallback(() => {
    dragged.current = Date.now();
  }, []);
  const tap = (dir: number) => {
    if (Date.now() - dragged.current > 500) finish(dir); // design-exception: a release, not a tap
  };

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      'worklet';
      scheduleOnRN(mark);
      if (taken.value) return;
      const far = Math.abs(e.translationX);
      side.value = e.translationX < 0 ? -1 : 1;
      run.value = far;
      if (span.value > 0 && far >= span.value * ASSIST) {
        taken.value = true;
        scheduleOnRN(finish, side.value);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      if (taken.value) return;
      // The release itself says how far the pull went; the last move can fall short of it.
      if (span.value > 0 && Math.max(run.value, Math.abs(e.translationX)) >= span.value * KEEP) {
        side.value = e.translationX < 0 ? -1 : 1;
        taken.value = true;
        scheduleOnRN(tick);
        scheduleOnRN(finish, side.value);
      } else run.value = withSpring(0, { damping: 16, stiffness: 240, mass: 0.6 });
    },
  });

  const whole = useAnimatedStyle(() => ({
    opacity: (1 - fall.value) * (1 - rise.value),
    transform: [{ translateY: fall.value * 130 + rise.value * 30 }, { rotateZ: `${-side.value * fall.value * 16}deg` }],
  }));
  // At rest the real, tappable stub shows; while it tears, the bending strips do.
  const resting = useAnimatedStyle(() => ({ opacity: run.value > 0.5 ? 0 : 1 }));
  const tearing = useAnimatedStyle(() => ({ opacity: run.value > 0.5 ? 1 : 0 }));

  const face = (live_: boolean) => {
    const half = (a: TicketAction, dir: number, hint: string) => {
      const words = (
        <>
          <View style={styles.title}>
            <WaaverIcon name={a.icon} size={22} color={ink} />
            <Text style={[type.heading, styles.label, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>{a.label}</Text>
          </View>
          <Text style={[type.body, styles.hint, { color: ink }]} numberOfLines={1}>{hint}</Text>
        </>
      );
      return live_ ? (
        <PressableScale containerStyle={styles.half} onPress={() => tap(dir)} haptic={false} accessibilityRole="button" accessibilityLabel={a.label} accessibilityHint="Tears the ticket stub" style={[styles.press, dir > 0 && styles.pressEnd]}>
          {words}
        </PressableScale>
      ) : (
        <View style={styles.half}>
          <View style={[styles.press, dir > 0 && styles.pressEnd]}>{words}</View>
        </View>
      );
    };
    return (
      <View style={[styles.stub, styles.corners, { backgroundColor: paper }]}>
        {half(paste, -1, '‹‹ pull left')}
        {action ? <View style={[styles.split, { backgroundColor: alpha(ink, 0.3) }]} /> : null}
        {action ? half(action, 1, 'pull right ››') : null}
      </View>
    );
  };

  return (
    <View style={styles.root} onLayout={(e) => {
      const w = Math.round(e.nativeEvent.layout.width);
      span.value = w;
      setWidth(w);
    }}>
      <View style={styles.perforation} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={styles.dashes}>
          {Array.from({ length: DASHES }, (_, i) => (
            <View key={i} style={[styles.dash, { backgroundColor: alpha(ink, 0.4) }]} />
          ))}
        </View>
        <View style={[styles.notch, styles.notchLeft, { backgroundColor: page }]} />
        <View style={[styles.notch, styles.notchRight, { backgroundColor: page }]} />
      </View>
      <GestureDetector gesture={pan}>
        <Animated.View style={whole}>
          <Animated.View style={resting}>{face(true)}</Animated.View>
          {width > 0 && !reduce ? (
            <Animated.View style={[StyleSheet.absoluteFill, tearing]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {Array.from({ length: SLICES }, (_, i) => (
                <Strip key={i} index={i} width={width} tear={{ run, side }} shade={ink} page={page}>
                  {face(false)}
                </Strip>
              ))}
            </Animated.View>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 3 },
  perforation: { height: 0, zIndex: 2 },
  dashes: { position: 'absolute', left: NOTCH, right: NOTCH, top: -1, flexDirection: 'row', justifyContent: 'space-between' },
  dash: { width: 6, height: 2, borderRadius: 1 },
  notch: { position: 'absolute', width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, top: -NOTCH / 2 },
  notchLeft: { left: -NOTCH / 2 },
  notchRight: { right: -NOTCH / 2 },
  strip: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  tooth: { position: 'absolute', top: -4, width: 8, height: 8, transform: [{ rotate: '45deg' }] },
  corners: { borderBottomLeftRadius: 36, borderBottomRightRadius: 36 }, // design-exception: same corners as the pager
  stub: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: spacing.md, paddingHorizontal: spacing.sm, height: 92 }, // design-exception: ticket stub height
  half: { flex: 1 },
  press: { flex: 1, justifyContent: 'center', gap: 2, paddingHorizontal: spacing.md },
  pressEnd: { alignItems: 'flex-end' },
  split: { width: 2, borderRadius: 1, marginVertical: spacing.sm },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontSize: 20, lineHeight: 26, flexShrink: 1 }, // design-exception: ticket stub title
  hint: { fontSize: 12, opacity: 0.75 }, // design-exception: tear hint
});
