/**
 * Expressive Stats pieces: a chart of rounded bars (one per day, week or month) and the medals the milestones earn.
 * Both read the same real numbers as the Classic city and tickets; nothing here is sample data.
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { alpha, spacing, type } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { statsCopy as C } from '../../constants/copy';
import { PressableScale } from '../ui';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { fmtCount, shortDate, spanLabel } from '../../utils/stats/format';
import { recordsOf, type Slice } from '../../utils/stats/slice';
import type { Bucket } from '../../utils/stats/insights';
import { dayKey, dayNumber } from '../../utils/stats/time';

const BAR_AREA = 132; // design-exception: chart bar area height
const GB = 1024 ** 3;

export interface StatsBarsProps {
  buckets: Bucket[];
  selected: number;
  onPick: (i: number) => void;
  inert: boolean;
  /** Colours the chart sits in: a container colour and the text colour that reads on it. */
  accent: string;
  muted: string;
}

/** One rounded bar per bucket. Tap a bar to read it; the chosen one takes the strong colour. Heights are relative to the biggest bucket. */
export function StatsBars({ buckets, selected, onPick, inert, accent, muted }: StatsBarsProps) {
  const top = useMemo(() => Math.max(1, ...buckets.map((b) => b.downloaded)), [buckets]);
  const labelled = buckets.length <= 8;
  const s = useMemo(() => makeStyles(), []);
  return (
    <View style={s.chart} accessibilityRole="adjustable" accessibilityLabel={`Chart, ${buckets.length} bars`}>
      <View style={s.bars}>
        {buckets.map((b, i) => {
          const on = i === selected && !inert;
          const h = b.future || b.downloaded <= 0 ? 8 : Math.max(14, Math.round((b.downloaded / top) * BAR_AREA)); // design-exception: smallest bar heights
          return (
            <PressableScale
              key={`${b.start}-${i}`}
              containerStyle={s.slot}
              style={s.slotInner}
              disabled={inert || b.future}
              onPress={() => onPick(i)}
              accessibilityRole="button"
              accessibilityLabel={`${b.label}${b.current ? ', today' : ''}`}
              accessibilityState={{ selected: on }}
            >
              <View style={[s.bar, { height: h, backgroundColor: on ? accent : alpha(accent, b.future ? 0.12 : 0.32), borderRadius: on ? 12 : 99 }]} />
            </PressableScale>
          );
        })}
      </View>
      {labelled ? (
        <View style={s.labels}>
          {buckets.map((b, i) => (
            <Text key={`${b.start}-${i}`} style={[s.label, { color: i === selected && !inert ? accent : muted }]} numberOfLines={1}>
              {b.label.slice(0, 1)}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const MEDAL_ICON: Record<string, WaaverIconName> = {
  gb100: 'download',
  dl1000: 'queue',
  first4k: 'play',
  streak: 'alarm',
  firstDebrid: 'cloud',
  night50: 'moon',
  tb1: 'folder',
  dl5000: 'grid',
};
const MEDAL_SHAPE: Record<string, SoftShapeKind> = {
  gb100: 'burst',
  dl1000: 'c9',
  first4k: 'flower',
  streak: 'clover',
  firstDebrid: 'c7',
  night50: 'puffy',
  tb1: 'sunny',
  dl5000: 'c8',
};
const MEDAL_TITLE: Record<string, string> = { gb100: '100 GB', dl1000: '1,000', first4k: '4K', streak: 'Streak', firstDebrid: 'Debrid', night50: 'Night', tb1: '1 TB', dl5000: '5,000' };
const ORDER = ['gb100', 'dl1000', 'first4k', 'streak', 'firstDebrid', 'night50', 'tb1', 'dl5000'] as const;

/** Every milestone as a medal in a Material shape: earned ones are coloured and dated, the rest wait greyed with what is left to do. */
export function Medals({ slice, today }: { slice: Slice; today: number }) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const rec = useMemo(() => recordsOf(slice, today), [slice, today]);
  const s = useMemo(() => makeStyles(), []);
  if (!r) return null;
  const tones = [
    { bg: r.a, fg: r.aon },
    { bg: r.b, fg: r.bon },
    { bg: r.c, fg: r.con },
  ];
  return (
    <View style={[s.medalCard, { backgroundColor: r.s1 }]}>
      <Text style={[s.medalHead, { color: r.ink }]} accessibilityRole="header">Medals</Text>
      <View style={s.medalGrid}>
        {ORDER.map((key, i) => {
          const t = key === 'streak' ? rec.streak : rec.tickets.find((x) => x.key === key);
          if (!t) return null;
          const earned = !!t.reached;
          const tone = tones[i % tones.length];
          const date =
            key === 'streak'
              ? earned && t.from != null && t.to != null
                ? spanLabel(t.from, t.to)
                : ''
              : earned && t.at != null
                ? shortDate(dayNumber(dayKey(t.at * 1000)))
                : '';
          const left =
            !earned && t.progress
              ? key === 'tb1'
                ? `${fmtCount(Math.floor(t.progress.have / GB))} of 1,024 GB`
                : `${fmtCount(t.progress.have)} of 5,000`
              : earned
                ? date
                : C.streak.notYet;
          return (
            <View key={key} style={s.medal} accessible accessibilityLabel={`${MEDAL_TITLE[key]}, ${earned ? 'earned' : 'not yet'}${left ? `, ${left}` : ''}`}>
              <SoftShape spin={earned} kind={MEDAL_SHAPE[key]} size={72} fill={earned ? tone.bg : alpha(r.ink, 0.1)}>
                <WaaverIcon name={MEDAL_ICON[key]} size={30} color={earned ? tone.fg : alpha(r.ink, 0.4)} />
              </SoftShape>
              <Text style={[s.medalTitle, { color: earned ? r.ink : r.ink2 }]} numberOfLines={1}>{MEDAL_TITLE[key]}</Text>
              <Text style={[s.medalSub, { color: r.ink2 }]} numberOfLines={2}>{key === 'streak' && earned ? `${t.days} days` : left}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    chart: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
    bars: { height: BAR_AREA, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }, // design-exception: bar gap
    slot: { flex: 1, height: BAR_AREA, justifyContent: 'flex-end' },
    slotInner: { flex: 1, justifyContent: 'flex-end', alignItems: 'stretch' },
    bar: { width: '100%' },
    labels: { flexDirection: 'row', gap: 6, marginTop: spacing.xs },
    label: { ...type.bodyStrong, flex: 1, textAlign: 'center', fontSize: 12, lineHeight: 16 }, // design-exception: chart label 12
    medalCard: { marginTop: spacing.md, borderRadius: M3Radius.extraLargePlus, padding: spacing.lg, gap: spacing.md },
    medalHead: { ...type.heading, fontSize: 20, lineHeight: 26 }, // design-exception: medals heading 20
    medalGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg },
    medal: { width: '25%', alignItems: 'center', gap: 4 },
    medalTitle: { ...type.bodyStrong, fontSize: 13, lineHeight: 17, textAlign: 'center' }, // design-exception: medal title 13
    medalSub: { ...type.body, fontSize: 11, lineHeight: 14, textAlign: 'center' }, // design-exception: medal detail 11
  });
