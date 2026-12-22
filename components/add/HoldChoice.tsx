import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { spacing, type } from '../../constants/theme';
import { upNextCopy } from '../../constants/copy';
import { Button, Chip, SegmentedControl, Sheet, useNarrowText } from '../ui';
import { useMotion } from '../ui/useMotion';
import { PressableScale } from '../ui/PressableScale';
import { atLocal, formatWhen, nudge, quickTimes } from '../../utils/upNextTime';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import type { ExpressiveRoles } from '../../constants/expressivePalette';

export type HoldMode = 'now' | 'queue' | 'schedule';
export interface HoldState {
  mode: HoldMode;
  /** Epoch ms of the chosen start, set while `mode` is `schedule`. */
  at: number | null;
}
export const HOLD_NOW: HoldState = { mode: 'now', at: null };

/** The button words for the choice: null means keep the screen's own label. */
export function holdLabel(h: HoldState): string | null {
  if (h.mode === 'queue') return upNextCopy.cta.queue;
  if (h.mode === 'schedule' && h.at != null) return upNextCopy.cta.schedule(formatWhen(h.at));
  return null;
}

/** True when the add should wait: the transfer is added on hold and put on the Up next list. */
export const isHeld = (h: HoldState): boolean => h.mode === 'queue' || (h.mode === 'schedule' && h.at != null);

/**
 * Start now, add to the queue, or schedule a time: one row above an add screen's button.
 * Choosing Schedule opens the time sheet straight away, and the chosen time stays on a tappable line to change it.
 */
export function HoldChoice({ value, onChange, children }: { value: HoldState; onChange: (h: HoldState) => void; children?: React.ReactNode }) {
  const { colors, expressive, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [open, setOpen] = useState(false);
  const narrow = useNarrowText();
  // Connected buttons: round at the two ends, a tight corner where pieces join.
  const joins = (m: HoldMode) => ({
    borderTopLeftRadius: m === 'now' ? 28 : 8, // design-exception: connected button corners
    borderBottomLeftRadius: m === 'now' ? 28 : 8, // design-exception: connected button corners
    borderTopRightRadius: m === 'schedule' ? 28 : 8, // design-exception: connected button corners
    borderBottomRightRadius: m === 'schedule' ? 28 : 8, // design-exception: connected button corners
  });
  const r = roles as ExpressiveRoles | null;
  const pick = (mode: HoldMode) => {
    if (mode === 'schedule') {
      onChange({ mode, at: value.at ?? quickTimes()[0].at });
      setOpen(true);
    } else onChange({ mode, at: null });
  };
  if (expressive && r && children) {
    return (
      <View style={styles.wrap}>
        <SplitStart value={value} pick={pick} onEditTime={() => setOpen(true)} r={r}>{children}</SplitStart>
        <TimeSheet visible={open} value={value.at ?? quickTimes()[0].at} onClose={() => setOpen(false)} onChange={(at) => onChange({ mode: 'schedule', at })} />
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      {expressive ? <Text style={styles.heading}>When to start</Text> : null}
      {expressive && r ? (
        // One quiet track with three choices; the chosen one takes the primary colour. Icons give way to the words on a narrow phone.
        <View style={styles.tiles} accessibilityRole="radiogroup" accessibilityLabel="When to start">
          {([
            { mode: 'now', label: upNextCopy.start.now, icon: 'play' },
            { mode: 'queue', label: upNextCopy.start.queue, icon: 'queue' },
            { mode: 'schedule', label: upNextCopy.start.schedule, icon: 'calendar' },
          ] as { mode: HoldMode; label: string; icon: WaaverIconName }[]).map((t) => {
            const on = value.mode === t.mode;
            return (
              <PressableScale
                key={t.mode}
                onPress={() => pick(t.mode)}
                haptic="select"
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t.label}
                containerStyle={styles.tileWrap}
                style={[styles.tile, joins(t.mode), on && { backgroundColor: r.a, borderRadius: 28 }]} // design-exception: chosen piece is a full pill
              >
                {narrow ? null : <WaaverIcon name={t.icon} size={18} color={on ? r.aon : colors.textMuted} selected={on} />}
                <Text style={[styles.tileText, on && { color: r.aon }]} numberOfLines={1}>{t.label}</Text>
              </PressableScale>
            );
          })}
        </View>
      ) : (
        <SegmentedControl
          accessibilityLabel="When to start"
          value={value.mode}
          onChange={pick}
          options={[
            { value: 'now', label: upNextCopy.start.now },
            { value: 'queue', label: upNextCopy.start.queue },
            { value: 'schedule', label: upNextCopy.start.schedule },
          ]}
        />
      )}
      {value.mode === 'queue' ? <Text style={styles.hint}>{upNextCopy.hintQueue}</Text> : null}
      {value.mode === 'schedule' && value.at != null ? (
        <PressableScale onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Starts ${formatWhen(value.at)}. ${upNextCopy.actions.edit}`} style={styles.when}>
          <Text style={styles.whenText}>{formatWhen(value.at)}</Text>
          <Text style={styles.whenAction}>{upNextCopy.actions.edit}</Text>
        </PressableScale>
      ) : null}
      {value.mode === 'schedule' ? <Text style={styles.hint}>{upNextCopy.hintSchedule}</Text> : null}
      <TimeSheet visible={open} value={value.at ?? quickTimes()[0].at} onClose={() => setOpen(false)} onChange={(at) => onChange({ mode: 'schedule', at })} />
      {children}
    </View>
  );
}

const MODES: { mode: HoldMode; label: string; icon: WaaverIconName }[] = [
  { mode: 'now', label: upNextCopy.start.now, icon: 'play' },
  { mode: 'queue', label: upNextCopy.start.queue, icon: 'queue' },
  { mode: 'schedule', label: upNextCopy.start.schedule, icon: 'calendar' },
];

/**
 * A split button: the screen's own Start button leads, and a separate menu button sits beside it. The menu button turns
 * half a turn and goes from a squircle to a circle while its choices (filter chips) are open; the chosen way to start
 * shows as the darker chip. The button's label already says what the choice does ("Add to queue", "Schedule …").
 */
function SplitStart({ value, pick, onEditTime, r, children }: { value: HoldState; pick: (m: HoldMode) => void; onEditTime: () => void; r: ExpressiveRoles; children: React.ReactNode }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const m = useMotion();
  const [menu, setMenu] = useState(false);
  const t = useSharedValue(0);
  const toggle = () => {
    const next = !menu;
    setMenu(next);
    t.value = m.disabled ? (next ? 1 : 0) : withSpring(next ? 1 : 0, { damping: 11, stiffness: 240, mass: 0.7 });
  };
  const knob = useAnimatedStyle(() => ({ borderRadius: 16 + 12 * t.value })); // design-exception: squircle 16 to circle 28
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.value * 180}deg` }] }));
  return (
    <View style={styles.split}>
      <View style={styles.splitRow}>
        <View style={styles.splitMain}>{children}</View>
        <PressableScale onPress={toggle} haptic="select" accessibilityRole="button" accessibilityLabel="Choose when to start" accessibilityState={{ expanded: menu }} containerStyle={styles.splitKnobWrap}>
          <Animated.View style={[styles.splitKnob, { backgroundColor: r.a }, knob]}>
            <Animated.View style={turn}>
              <WaaverIcon name="down" size={24} color={r.aon} />
            </Animated.View>
          </Animated.View>
        </PressableScale>
      </View>
      {menu ? (
        <Animated.View entering={m.disabled ? undefined : FadeInDown.springify().damping(12).stiffness(220)} style={styles.splitChips} accessibilityRole="radiogroup" accessibilityLabel="When to start">
          {MODES.map((o) => (
            <Chip key={o.mode} label={o.label} icon={o.icon} role="radio" selected={value.mode === o.mode} onPress={() => { pick(o.mode); if (o.mode !== 'schedule') toggle(); }} />
          ))}
        </Animated.View>
      ) : null}
      {value.mode === 'schedule' && value.at != null ? (
        <PressableScale onPress={onEditTime} accessibilityRole="button" accessibilityLabel={`Starts ${formatWhen(value.at)}. ${upNextCopy.actions.edit}`} style={styles.when}>
          <Text style={styles.whenText}>{formatWhen(value.at)}</Text>
          <Text style={styles.whenAction}>{upNextCopy.actions.edit}</Text>
        </PressableScale>
      ) : null}
      {value.mode === 'queue' ? <Text style={styles.hint}>{upNextCopy.hintQueue}</Text> : null}
    </View>
  );
}

/** Picks a start time: quick choices, then the day and the time of day in steps. No date library: a plain stepper. */
export function TimeSheet({ visible, value, onClose, onChange }: { visible: boolean; value: number; onClose: () => void; onChange: (at: number) => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const d = new Date(value);
  const shiftDay = (n: number) => onChange(Math.max(Date.now() + 60_000, atLocal(value, n, d.getHours(), d.getMinutes())));
  const stepper = (label: string, text: string, minus: () => void, plus: () => void) => (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.steps}>
        <Button label="−" variant="secondary" onPress={minus} accessibilityLabel={`${label} earlier`} compact />
        <Text style={styles.rowValue}>{text}</Text>
        <Button label="+" variant="secondary" onPress={plus} accessibilityLabel={`${label} later`} compact />
      </View>
    </View>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title={upNextCopy.sheetTitle} subtitle={formatWhen(value)}>
      <View style={styles.sheetBody}>
        <View style={styles.quick}>
          {quickTimes().map((q) => (
            <Button key={q.label} label={q.label} variant="secondary" onPress={() => onChange(q.at)} compact />
          ))}
        </View>
        {stepper(upNextCopy.later.day, formatWhen(value).split(' ').slice(0, -1).join(' ').replace(/,$/, ''), () => shiftDay(-1), () => shiftDay(1))}
        {stepper(upNextCopy.later.hour, String(d.getHours()).padStart(2, '0'), () => onChange(nudge(value, -60)), () => onChange(nudge(value, 60)))}
        {stepper(upNextCopy.later.minute, String(d.getMinutes()).padStart(2, '0'), () => onChange(nudge(value, -5)), () => onChange(nudge(value, 5)))}
        <Text style={styles.note}>{upNextCopy.sheetNote}</Text>
        <Button label={upNextCopy.done} onPress={onClose} fullWidth />
      </View>
    </Sheet>
  );
}

const makeStyles = (c: import('../../constants/theme').ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg },
    heading: { ...type.bodyStrong, fontSize: 15, color: c.text }, // design-exception: group label 15
    split: { gap: spacing.sm },
    splitRow: { flexDirection: 'row', alignItems: 'center', gap: 6 }, // design-exception: split button gap 6
    splitMain: { flex: 1 },
    splitKnobWrap: { width: 56, height: 52 }, // design-exception: menu button 56 by 52, the Start button's height
    splitKnob: { width: 56, height: 52, alignItems: 'center', justifyContent: 'center' }, // design-exception: menu button 56 by 52
    splitChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    tiles: { flexDirection: 'row', gap: 6 }, // design-exception: connected button gap 6
    tileWrap: { flex: 1 },
    tile: { height: 52, backgroundColor: c.surfaceRaised, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8 }, // design-exception: choice segment 44 high
    tileText: { ...type.bodyStrong, fontSize: 14, color: c.textMuted }, // design-exception: segment label 14
    hint: { ...type.body, fontSize: 13, lineHeight: 18, color: c.textMuted }, // design-exception: hint 13
    when: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: spacing.md, borderRadius: 24, backgroundColor: c.surfaceRaised }, // design-exception: pill row 48 high
    whenText: { ...type.heading, fontSize: 17, color: c.text }, // design-exception: chosen time 17
    whenAction: { ...type.bodyStrong, fontSize: 14, color: c.accentText }, // design-exception: change link 14
    sheetBody: { gap: spacing.md, paddingBottom: spacing.sm },
    quick: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    rowLabel: { ...type.bodyStrong, fontSize: 15, color: c.text }, // design-exception: row label 15
    steps: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    rowValue: { ...type.heading, fontSize: 20, minWidth: 96, textAlign: 'center', color: c.text }, // design-exception: stepper value 20
    note: { ...type.body, fontSize: 13, lineHeight: 18, color: c.textMuted }, // design-exception: note 13
  });
