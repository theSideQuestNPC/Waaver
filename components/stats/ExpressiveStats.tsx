/**
 * Expressive Stats pieces: a chart of rounded bars (one per day, week or month) and a short row of medals.
 * Both read the same real numbers as the Classic city and tickets; nothing here is sample data.
 */
import React, { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { alpha, spacing, type } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { medalCopy } from '../../constants/copy';
import { Button, PressableScale } from '../ui';
import { MedalCell } from '../medals/MedalBadge';
import { MedalSheet } from '../medals/MedalSheet';
import { useMedals } from '../medals/useMedals';
import type { Bucket } from '../../utils/stats/insights';

const BAR_AREA = 132; // design-exception: chart bar area height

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

/** The medals closest to hand: the newest earned and the nearest to come. Tap one for its story; the rest live in the profile. */
export function Medals() {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const router = useRouter();
  const { states } = useMedals();
  const [open, setOpen] = useState<string | null>(null);
  const s = useMemo(() => makeStyles(), []);
  if (!r) return null;
  const earned = states.filter((m) => m.earned);
  const next = states.filter((m) => !m.earned).sort((a, b) => b.progress - a.progress);
  const shown = [...earned.slice(-4), ...next].slice(0, 8);
  return (
    <View style={[s.medalCard, { backgroundColor: r.s1 }]}>
      <View style={s.medalTop}>
        <Text style={[s.medalHead, { color: r.ink }]} accessibilityRole="header">{medalCopy.title}</Text>
        <Text style={[s.medalSub, { color: r.ink2 }]}>{medalCopy.count(earned.length, states.length)}</Text>
      </View>
      <View style={s.medalGrid}>
        {shown.map((m) => (
          <View key={m.id} style={s.medalCell}>
            <MedalCell medal={m} onPress={() => setOpen(m.id)} fill size={64} />
          </View>
        ))}
      </View>
      <Button label={medalCopy.seeAll} variant="secondary" fullWidth onPress={() => router.push('/settings/medals' as never)} />
      <MedalSheet medal={states.find((m) => m.id === open) ?? null} onClose={() => setOpen(null)} />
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
    medalTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    medalCell: { flexGrow: 1, flexBasis: 140 }, // design-exception: two chips on a phone, more on wider screens
    medalHead: { ...type.heading, fontSize: 20, lineHeight: 26 }, // design-exception: medals heading 20
    medalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    medalSub: { ...type.body, fontSize: 11, lineHeight: 14, textAlign: 'center' }, // design-exception: medal detail 11
  });
