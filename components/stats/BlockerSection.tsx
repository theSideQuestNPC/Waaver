/**
 * Blocker: how many requests the browser's ad blocker stopped, overall (never per site). The data and time it saved are
 * estimates and say so. Rows for trackers and cookie notices only show once something counts them.
 */
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { empty, statsCopy as C } from '../../constants/copy';
import { ThemeColors, spacing, type } from '../../constants/theme';
import { Button } from '../ui';
import { useTheme } from '../../context/ThemeContext';
import { BarRows, HeroFigure, IconShape } from './ExpressiveSections';
import { Card, EmptyCard, HBar, SecHead, Tag, type SectionProps, useStatsStyles } from './cards';
import { fmtCount, fmtDuration, fmtSize, shortDate } from '../../utils/stats/format';
import { dayNumber } from '../../utils/stats/time';

export function BlockerSection({ cards }: SectionProps) {
  const { s, colors } = useStatsStyles();
  const h = useMemo(() => makeStyles(colors), [colors]);
  const [how, setHow] = useState(false);
  const b = cards.blocker;
  const total = b.blocked + b.cookies;
  const split = b.trackers > 0 || b.cookies > 0;
  const sub = b.cookies > 0 ? C.blocker.sub : C.tiles.blockedSub;
  const est = (title: string, value: string) => (
    <View style={h.est} accessible accessibilityLabel={`${title}, ${C.blocker.about} ${value}, ${C.blocker.estimate}`}>
      <View style={{ flex: 1 }}>
        <Text style={s.cap}>{title}</Text>
        <Text style={h.estV}>{`${C.blocker.about} ${value}`}</Text>
      </View>
      <Tag label={C.blocker.estimate} strong />
    </View>
  );
  const { expressive } = useTheme();
  const rows = (split ? [
    { key: 'ads', icon: 'block' as const, name: C.blocker.ads, n: b.ads },
    { key: 'trackers', icon: 'visibility-off' as const, name: C.blocker.trackers, n: b.trackers },
    ...(b.cookies > 0 ? [{ key: 'cookies', icon: 'cookie' as const, name: C.blocker.cookies, n: b.cookies }] : []),
  ] : [{ key: 'both', icon: 'block' as const, name: C.blocker.adsAndTrackers, n: b.blocked }])
    .map((r) => ({ key: r.key, icon: r.icon, name: r.name, value: fmtCount(r.n), fraction: total ? r.n / total : 0 }));
  const tile = (icon: 'data-saver-on' | 'timer', tone: number, title: string, value: string) => (
    <View style={h.tile} accessible accessibilityLabel={`${title}, ${C.blocker.about} ${value}, ${C.blocker.estimate}`}>
      <IconShape icon={icon} tone={tone} size={40} />
      <Text style={h.tileV}>{value}</Text>
      <Text style={s.cap}>{`${title} · ${C.blocker.estimate}`}</Text>
    </View>
  );
  return (
    <View>
      <SecHead title={C.blocker.title} />
      {total === 0 ? (
        <EmptyCard e={empty.statsBlocker} />
      ) : expressive ? (
        <Card gap>
          <HeroFigure icon="shield" value={fmtCount(total)} label={C.blocker.lead} caption={sub} tone={2} kind="c8" />
          <BarRows rows={rows} />
          <View style={h.tiles}>
            {tile('data-saver-on', 0, C.blocker.dataSaved, fmtSize(b.dataBytes))}
            {tile('timer', 1, C.blocker.timeSaved, fmtDuration(Math.round(b.secs)))}
          </View>
          {b.startsBeforeSince && b.since ? <Text style={s.cap}>{C.blocker.since(shortDate(dayNumber(b.since)))}</Text> : null}
        </Card>
      ) : (
        <Card gap>
          <Text style={s.cap}>{C.blocker.lead}</Text>
          <Text style={h.big} accessibilityLabel={`${fmtCount(total)} ${sub}`}>
            {fmtCount(total)}
          </Text>
          <Text style={s.cap}>{sub}</Text>
          {split ? (
            <>
              <HBar label={C.blocker.ads} fraction={b.ads / total} valueText={fmtCount(b.ads)} />
              <HBar label={C.blocker.trackers} fraction={b.trackers / total} valueText={fmtCount(b.trackers)} />
              {b.cookies > 0 ? <HBar label={C.blocker.cookies} fraction={b.cookies / total} valueText={fmtCount(b.cookies)} /> : null}
            </>
          ) : (
            <HBar label={C.blocker.adsAndTrackers} fraction={1} valueText={fmtCount(b.blocked)} />
          )}
          {est(C.blocker.dataSaved, fmtSize(b.dataBytes))}
          {est(C.blocker.timeSaved, fmtDuration(Math.round(b.secs)))}
          {b.startsBeforeSince && b.since ? <Text style={s.cap}>{C.blocker.since(shortDate(dayNumber(b.since)))}</Text> : null}
        </Card>
      )}
      <View style={h.howRow}>
        <Button label={C.blocker.howTitle} variant="secondary" fullWidth onPress={() => setHow((v) => !v)} />
      </View>
      {how ? <Text style={[s.cap, h.how]}>{C.blocker.how}</Text> : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    big: { ...type.heading, fontSize: type.size.display, lineHeight: 37, color: c.text, fontVariant: ['tabular-nums'] },
    est: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, borderTopWidth: 1, borderTopColor: c.border, paddingTop: spacing.sm },
    estV: { ...type.bodyStrong, fontSize: type.size.base, color: c.text },
    tiles: { flexDirection: 'row', gap: spacing.sm },
    tile: { flex: 1, backgroundColor: c.surfaceRaised, borderRadius: 24, padding: spacing.md, gap: spacing.xs }, // design-exception: estimate tile
    tileV: { ...type.heading, fontSize: type.size.xl, color: c.text },
    howRow: { marginTop: spacing.xs },
    how: { marginTop: spacing.sm, paddingHorizontal: spacing.xs },
  });
