import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { type } from '../../constants/theme';
import { DISPLAY_FONT } from '../../constants/fontStyles';
import { roleCycle, type ExpressiveRoles } from '../../constants/expressivePalette';
import { PressableScale } from '../ui';
import { SoftShape } from '../expressive/SoftShape';
import { WavyProgress } from '../expressive/WavyProgress';
import { WaaverIcon } from '../WaaverIcon';
import { playSound } from '../../utils/sounds';
import { SwipeRow } from './SwipeRow';
import { STACK_CARD_HEIGHT, stackCorners, type StackPosition } from './ExpressiveCardFace';

type Phase = 'down' | 'paused' | 'done' | 'gone';
/** One tick moves the practice download this far (of 1), every 100 ms: about thirty-five seconds start to finish, so there is time to try the gestures. */
const STEP = 0.0029;

/**
 * A practice wave for the tips on an empty Waves screen. It is not a download: nothing is fetched or saved.
 * It fills on its own timer so you can try the real gestures on it: swipe right to pause or resume,
 * left to remove. A finished one swipes right to remove, like a real wave.
 */
export function PracticeWave({ index, position, onDismiss }: { index: number; position: StackPosition; onDismiss: () => void }) {
  const { roles, colors } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(), []);
  // It starts paused, so nothing moves until the person starts it with a swipe or the button.
  const [phase, setPhase] = useState<Phase>('paused');
  const [progress, setProgress] = useState(0.04);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // The practice wave makes the same sounds a real one does, so the tips teach what the app sounds like.
  const lastPhase = useRef<Phase>('paused');
  useEffect(() => {
    const was = lastPhase.current;
    lastPhase.current = phase;
    if (was === phase) return;
    if (phase === 'down') playSound(was === 'paused' && progressRef.current <= 0.041 ? 'start' : 'resume');
    else if (phase === 'paused') playSound(was === 'down' ? 'pause' : 'touch');
    else if (phase === 'done') playSound('finished');
    else if (phase === 'gone') playSound('removed');
  }, [phase]);

  useEffect(() => {
    if (phase !== 'down') return;
    const id = setInterval(() => {
      setProgress((p) => {
        const next = Math.min(1, p + STEP);
        if (next >= 1) {
          clearInterval(id);
          setPhase('done');
        }
        return next;
      });
    }, 100); // design-exception: practice tick
    return () => clearInterval(id);
  }, [phase]);

  if (!r) return null;
  // The practice card is the second tip, so it wears the secondary colour.
  const { bg, fg } = roleCycle(r, index);
  const toggle = () => {
    if (phase === 'down') setPhase('paused');
    else if (phase === 'paused') setPhase('down');
  };
  const restart = () => {
    setProgress(0.04);
    setPhase('paused');
  };
  const pct = Math.round(progress * 100);
  const status = phase === 'done' ? 'Complete' : phase === 'paused' ? 'Paused' : 'Downloading';
  const hint =
    phase === 'done'
      ? 'Done. Swipe right to remove it, like a real wave.'
      : phase === 'paused'
        ? progress <= 0.041
          ? 'Paused. Swipe right to start.'
          : 'Paused. Swipe right again to resume.'
        : 'Swipe right to pause. Swipe left to remove.';

  if (phase === 'gone') {
    return (
      <SwipeRow id="practice-gone" right={{ kind: 'remove', label: 'Dismiss' }} left enabled onRight={onDismiss} onLeft={onDismiss}>
      <PressableScale onPress={restart} haptic="tap" accessibilityRole="button" accessibilityLabel="Bring the practice wave back" style={[styles.card, stackCorners(position), { backgroundColor: bg }]}>
        <View style={styles.top}>
          <SoftShape kind="c8" size={48} fill={r.pill}>
            <WaaverIcon name="refresh" size={24} color={r.pillOn} />
          </SoftShape>
          <View style={styles.titles}>
            <Text style={[styles.name, { color: fg }]} numberOfLines={1}>Removed</Text>
            <Text style={[styles.meta, { color: fg }]} numberOfLines={1}>Tap to practice again</Text>
          </View>
        </View>
      </PressableScale>
      </SwipeRow>
    );
  }

  const right = phase === 'done' ? { kind: 'remove' as const, label: 'Remove' } : phase === 'paused' ? { kind: 'resume' as const, label: progress <= 0.041 ? 'Start' : 'Resume' } : { kind: 'pause' as const, label: 'Pause' };
  return (
    <SwipeRow
      id="practice-wave"
      right={right}
      left
      enabled
      onRight={(kind) => {
        if (kind === 'remove') setPhase('gone');
        else if (kind === 'pause') setPhase('paused');
        else setPhase('down');
      }}
      onLeft={() => setPhase('gone')}
    >
      <View style={[styles.card, stackCorners(position), { backgroundColor: bg }]} accessible accessibilityLabel={`Practice wave. ${status}, ${pct} percent. ${hint}`}>
        <View style={styles.top}>
          <SoftShape kind="burst" size={48} fill={r.pill}>
            <WaaverIcon name={phase === 'done' ? 'check' : 'download'} size={24} color={r.pillOn} />
          </SoftShape>
          <View style={styles.titles}>
            <Text style={[styles.name, { color: fg }]} numberOfLines={1}>Practice wave</Text>
            <Text style={[styles.meta, { color: fg }]} numberOfLines={1}>{`${status} · practice only`}</Text>
          </View>
          <Text style={[styles.step, { color: fg }]}>{index + 1}</Text>
        </View>
        <View style={styles.waveRow}>
          <View style={styles.wave}>
            <WavyProgress progress={progress} color={fg} active={phase === 'down'} />
          </View>
          <Text style={[styles.pct, { color: fg }]}>{pct}%</Text>
        </View>
        <Text style={[styles.line, { color: fg }]} numberOfLines={2}>{hint}</Text>
      </View>
    </SwipeRow>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    card: { height: STACK_CARD_HEIGHT, paddingTop: 10, paddingHorizontal: 18 }, // design-exception: card padding 10 / 18
    top: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 48 },
    titles: { flex: 1, minWidth: 0 },
    name: { ...type.heading, fontSize: 17, lineHeight: 22 }, // design-exception: card title 17
    meta: { ...type.body, fontSize: 12, lineHeight: 16, marginTop: 1 }, // design-exception: card detail 12
    step: { fontFamily: DISPLAY_FONT, fontSize: 30, lineHeight: 36 }, // design-exception: step number in the display face
    waveRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, height: 26 }, // design-exception: wave row 26
    wave: { flex: 1 },
    pct: { ...type.mono, fontSize: 13, minWidth: 40, textAlign: 'right' }, // design-exception: percent 13
    line: { ...type.body, fontSize: 13, lineHeight: 18, marginTop: 4 }, // design-exception: tip line 13
  });
