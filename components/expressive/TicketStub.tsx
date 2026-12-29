import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { haptic } from '../../constants/haptics';
import { washHex } from '../../constants/expressivePalette';
import { alpha, spacing, type } from '../../constants/theme';
import { soundNext } from '../../utils/sounds';
import { useReduceMotion } from '../motion/useReduceMotion';
import { PressableScale } from '../ui/PressableScale';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { BITE, HANG, SIDE_ROOM, STUB_H, TOOTH, acrossPath, bend, leftTeethPath, sheetPath, sheetStops } from './tearShape';
import { nearWater } from './SailStrip';
import { useGround } from './Scene';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Shares of the stub's width: torn this far it finishes itself; let go past the second and it finishes too. */
const ASSIST = 0.62; // design-exception: the paper takes over
const KEEP = 0.45; // design-exception: far enough to finish on release
const RIP = 190; // design-exception: the rest of the tear
const WHIP = 260; // design-exception: the loose stub leaves
const PRINT = 260; // design-exception: a fresh stub comes out
const PAD = spacing.sm;
/** How far the sea fades down into the stub. */
const SPILL = 24; // design-exception: overlay only, and deeper than a bite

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
  /** The ticket's paper and ink, and the page behind it (for the bites). */
  paper: string;
  ink: string;
  page: string;
}

interface Tear {
  /** How far along the perforation the tear has run, in points. */
  run: SharedValue<number>;
  /** 1: torn from the left end toward the right; -1: the other way. */
  side: SharedValue<number>;
  /** 0 to 1: the loose stub leaves the way it was pulled. */
  gone: SharedValue<number>;
}

function Words({ action, hint, ink, end }: { action: TicketAction; hint: string; ink: string; end: boolean }) {
  return (
    <View style={[styles.press, end && styles.pressEnd]}>
      <View style={styles.title}>
        <WaaverIcon name={action.icon} size={22} color={ink} />
        <Text style={[type.heading, styles.label, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>{action.label}</Text>
      </View>
      <Text style={[type.body, styles.hint, { color: ink }]} numberOfLines={1}>{hint}</Text>
    </View>
  );
}

/** Half of the printing on the loose sheet: it rides the paper at its own middle, whole, so the words are never cut up. */
function Printed({ left, width, sheet, tear, children }: { left: number; width: number; sheet: number; tear: Tear; children: React.ReactNode }) {
  const ride = useAnimatedStyle(() => {
    const middle = left + width / 2;
    const p = bend(tear.side.value > 0 ? middle : sheet - middle, STUB_H / 2, tear.run.value, sheet, tear.gone.value * 0.5);
    const x = tear.side.value > 0 ? p.x : sheet - p.x;
    return { transform: [{ translateX: x - middle }, { translateY: p.y - STUB_H / 2 }, { rotateZ: `${-tear.side.value * p.turn}rad` }] };
  });
  return <Animated.View style={[styles.printed, { left, width }, ride]}>{children}</Animated.View>;
}

/** The sheet while it tears: one piece of paper with a ragged top edge, flat and in one colour. */
function TornSheet({ width, tear, paper, ink, split, children }: { width: number; tear: Tear; paper: string; ink: string; split: boolean; children: React.ReactNode }) {
  const stops = useMemo(() => sheetStops(width), [width]);
  const box = { width: width + SIDE_ROOM * 2, height: STUB_H + HANG };
  const { run, side, gone } = tear;
  const sheet = useAnimatedProps(() => ({ d: sheetPath(stops, width, run.value, side.value, gone.value * 0.5) }));
  const line = useAnimatedProps(() => ({ d: acrossPath(width / 2, width, run.value, side.value, spacing.xl, gone.value * 0.5) }));
  return (
    <>
      <Svg width={box.width} height={box.height} style={styles.sheet}>
        <AnimatedPath animatedProps={sheet} fill={paper} />
        {split ? <AnimatedPath animatedProps={line} stroke={ink} strokeOpacity={0.3} strokeWidth={2} strokeLinecap="round" /> : null}
      </Svg>
      {children}
    </>
  );
}

/**
 * The bottom of the Waves ticket. Pull it sideways and it tears along the perforation, one flat sheet of paper that bends
 * away behind your finger; past most of the way it finishes on its own, whips off the way you pulled, and the next stub
 * comes out. Right pauses or resumes everything, left starts the copied link. A tap on either half does the same, so
 * nothing depends on the gesture. The paper stays solid throughout: it never fades.
 */
export function TicketStub({ action, paste, paper, ink, page }: TicketStubProps) {
  const ground = useGround(ink);
  const reduce = useReduceMotion();
  const screen = useWindowDimensions().width;
  const [width, setWidth] = useState(0);
  const run = useSharedValue(0);
  const side = useSharedValue(1);
  const gone = useSharedValue(0);
  /** 1: the next stub is still behind the ticket; 0: it is out. */
  const hidden = useSharedValue(0);
  const taken = useSharedValue(false);
  /** The width again, for the gesture: it must read today's, not the one it was built with. */
  const span = useSharedValue(0);
  const busy = useRef(false);
  const live = useRef({ action, paste });
  live.current = { action, paste };
  const tear = useMemo(() => ({ run, side, gone }), [run, side, gone]);
  const stops = useMemo(() => sheetStops(width), [width]);

  const act = useCallback((dir: number) => {
    const l = live.current;
    (dir > 0 && l.action ? l.action : l.paste).run();
  }, []);

  const finish = useCallback(
    (dir: number) => {
      if (busy.current) return;
      soundNext('tear');
      haptic('commit');
      if (reduce) {
        run.value = 0;
        taken.value = false;
        act(dir);
        return;
      }
      busy.current = true;
      side.value = dir;
      run.value = withTiming(width, { duration: RIP, easing: Easing.out(Easing.quad) });
      setTimeout(() => {
        gone.value = withTiming(1, { duration: WHIP, easing: Easing.in(Easing.quad) });
      }, RIP - 20);
      setTimeout(() => {
        act(dir);
        hidden.value = 1;
        run.value = 0;
        gone.value = 0;
        hidden.value = withTiming(0, { duration: PRINT, easing: Easing.out(Easing.cubic) });
        busy.current = false;
        taken.value = false;
      }, RIP + WHIP);
    },
    [reduce, width, act, run, side, gone, hidden, taken],
  );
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
        scheduleOnRN(finish, side.value);
      } else run.value = withSpring(0, { damping: 20, stiffness: 240, mass: 0.6, overshootClamping: true });
    },
  });

  // At rest the real, tappable stub shows; while it tears, the loose sheet does.
  const resting = useAnimatedStyle(() => ({ opacity: run.value > 0.5 ? 0 : 1, transform: [{ translateY: -STUB_H * hidden.value }] }));
  const leaving = useAnimatedStyle(() => {
    const g = gone.value;
    return {
      opacity: run.value > 0.5 ? 1 : 0,
      transform: [{ translateX: side.value * g * (screen + 60) }, { translateY: 70 * g * g }, { rotateZ: `${side.value * 9 * g}deg` }],
    };
  });
  const teeth = useAnimatedProps(() => ({ d: leftTeethPath(stops, width, run.value, side.value) }));
  // Drawn from the end still attached, so the dashes stay put while the tear eats them.
  const dashes = useAnimatedProps(() => {
    const near = Math.min(width - BITE * 2, Math.max(BITE * 2, run.value));
    const a = side.value > 0 ? width - BITE * 2 : BITE * 2;
    const b = side.value > 0 ? near : width - near;
    return { d: Math.abs(a - b) < 1 ? 'M0 0' : `M${a + SIDE_ROOM} 4L${b + SIDE_ROOM} 4` };
  });

  const half = action ? (width - PAD * 2 - 2) / 2 : width - PAD * 2;
  const button = (a: TicketAction, dir: number, hint: string) => (
    <PressableScale containerStyle={styles.half} onPress={() => tap(dir)} haptic={false} accessibilityRole="button" accessibilityLabel={a.label} accessibilityHint="Tears the ticket stub" style={styles.half}>
      <Words action={a} hint={hint} ink={ink} end={dir > 0} />
    </PressableScale>
  );

  return (
    <View style={styles.root} onLayout={(e) => {
      const w = Math.round(e.nativeEvent.layout.width);
      span.value = w;
      setWidth(w);
    }}>
      <GestureDetector gesture={pan}>
        <View style={styles.slot}>
          <Animated.View style={[styles.stub, width > 0 ? null : { backgroundColor: paper }, resting]}>
            {width > 0 ? (
              <Svg width={width + SIDE_ROOM * 2} height={STUB_H} style={styles.sheet}>
                <Path d={sheetPath(stops, width, 0, 1)} fill={paper} />
              </Svg>
            ) : null}
            {button(paste, -1, '‹‹ pull left')}
            {action ? <View style={[styles.split, { backgroundColor: alpha(ink, 0.3) }]} /> : null}
            {action ? button(action, 1, 'pull right ››') : null}
          </Animated.View>
        </View>
      </GestureDetector>
      {width > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {/* The sea carries on over the tear line and fades out below it, going round the two bites. */}
          <Svg width={width} height={SPILL} style={styles.spill}>
            <Defs>
              <LinearGradient id="stub-sea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={nearWater(paper, ground)} />
                <Stop offset="1" stopColor={nearWater(paper, ground)} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={`M${BITE} 0H${width - BITE}A${BITE} ${BITE} 0 0 0 ${width} ${BITE}V${SPILL}H0V${BITE}A${BITE} ${BITE} 0 0 0 ${BITE} 0Z`} fill="url(#stub-sea)" />
          </Svg>
          <Svg width={width + SIDE_ROOM * 2} height={TOOTH + 4} style={styles.edge}>
            <AnimatedPath animatedProps={dashes} stroke={washHex(paper, 1)} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="7 7" />
          </Svg>
          <Svg width={width + SIDE_ROOM * 2} height={TOOTH} style={styles.sheet}>
            <AnimatedPath animatedProps={teeth} fill={paper} />
          </Svg>
          {/* The ticket's half of the bites; the stub carries its own. */}
          <View style={[styles.bite, styles.biteLeft, { backgroundColor: page }]} />
          <View style={[styles.bite, styles.biteRight, { backgroundColor: page }]} />
          {reduce ? null : (
            <Animated.View style={[StyleSheet.absoluteFill, leaving]}>
              <TornSheet width={width} tear={tear} paper={paper} ink={ink} split={action !== null}>
                <Printed left={PAD} width={half} sheet={width} tear={tear}>
                  <Words action={paste} hint="‹‹ pull left" ink={ink} end={false} />
                </Printed>
                {action ? (
                  <Printed left={width - PAD - half} width={half} sheet={width} tear={tear}>
                    <Words action={action} hint="pull right ››" ink={ink} end />
                  </Printed>
                ) : null}
              </TornSheet>
            </Animated.View>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 3 },
  // The next stub slides out from behind the ticket, so the slot cuts off the part that is not out yet.
  slot: { height: STUB_H, overflow: 'hidden' },
  stub: { flexDirection: 'row', height: STUB_H, paddingHorizontal: PAD },
  sheet: { position: 'absolute', left: -SIDE_ROOM, top: 0 },
  spill: { position: 'absolute', left: 0, top: 0 },
  edge: { position: 'absolute', left: -SIDE_ROOM, top: -4 }, // design-exception: centred on the perforation
  bite: { position: 'absolute', top: -BITE, width: BITE * 2, height: BITE, borderTopLeftRadius: BITE, borderTopRightRadius: BITE },
  biteLeft: { left: -BITE },
  biteRight: { right: -BITE },
  half: { flex: 1 },
  printed: { position: 'absolute', top: 0, height: STUB_H },
  press: { flex: 1, justifyContent: 'center', gap: 2, paddingHorizontal: spacing.md },
  pressEnd: { alignItems: 'flex-end' },
  split: { width: 2, borderRadius: 1, marginVertical: spacing.xl },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontSize: 20, lineHeight: 26, flexShrink: 1 }, // design-exception: ticket stub title
  hint: { fontSize: 12, opacity: 0.75 }, // design-exception: tear hint
});
