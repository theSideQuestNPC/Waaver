/**
 * The two tiles a swipe reaches beside a transfer page's wave card: how it does against the person's own history, and
 * what it is to their week, or for a torrent who is feeding it. Every number is read from stats or from the engine.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DetailPeer } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { heroTileRoles, type ExpressiveRoles } from '../../constants/expressivePalette';
import { formatBytes, formatSpeed } from '../../constants/format';
import { alpha, type } from '../../constants/theme';
import { detailTilesCopy as C, todayTileCopy } from '../../constants/copy';
import { useSpeedUnit } from '../../utils/prefs/speedUnit';
import { getLiveCounts, getStatsStore } from '../../utils/stats';
import { mergeLive } from '../../utils/stats/delight';
import { useStatsPrefs } from '../../utils/stats/prefs';
import { allRange } from '../../utils/stats/slice';
import { tileFacts, type TileFacts } from '../../utils/stats/tileFacts';
import { dayKey, dayNumber, weekdayOf } from '../../utils/stats/time';
import { makeTileStyles, TileShell } from '../expressive/HeroTiles';

/** Undefined while reading, null when stats are off or can't be read. */
function useTileFacts(on: boolean): TileFacts | null | undefined {
  const [facts, setFacts] = useState<TileFacts | null | undefined>(undefined);
  useEffect(() => {
    if (!on) return undefined;
    let alive = true;
    let unsub: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    getStatsStore()
      .then((store) => {
        const load = () => {
          const today = dayNumber(dayKey(Date.now()));
          void store
            .slice(allRange(today))
            .then((s) => alive && setFacts(tileFacts({ ...s, dailyAll: mergeLive(s.dailyAll, getLiveCounts()) }, today)))
            .catch(() => alive && setFacts(null));
        };
        load();
        unsub = store.subscribe(() => {
          if (timer) return;
          timer = setTimeout(() => {
            timer = undefined;
            load();
          }, 1000);
        });
      })
      .catch(() => alive && setFacts(null));
    return () => {
      alive = false;
      unsub?.();
      if (timer) clearTimeout(timer);
    };
  }, [on]);
  return on ? facts : null;
}

function useStyles() {
  const { roles } = useTheme();
  const { short } = useResponsive();
  return useMemo(() => makeTileStyles(heroTileRoles(roles as ExpressiveRoles), short), [roles, short]);
}

/** Named amounts side by side, each as long as its share of the largest. The first one is this transfer, or the leader. */
function Bars({ rows }: { rows: { label: string; value: string; amount: number }[] }) {
  const s = useMemo(makeLocalStyles, []);
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const top = Math.max(...rows.map((x) => x.amount), 1);
  return (
    <View style={s.bars}>
      {rows.map((x, i) => (
        <View key={x.label} style={[s.bar, { backgroundColor: alpha(r.heron, 0.1) }]} accessible accessibilityLabel={`${x.label}: ${x.value}`}>
          <View style={[s.barFill, { width: `${Math.max(6, Math.round((x.amount / top) * 100))}%`, backgroundColor: alpha(r.heron, i === 0 ? 0.3 : 0.16) }]} />
          <Text style={[s.barLabel, { color: r.heron }]} numberOfLines={1}>{x.label}</Text>
          <Text style={[s.barValue, { color: r.heron }]} numberOfLines={1}>{x.value}</Text>
        </View>
      ))}
    </View>
  );
}

/** The last seven days as columns, today solid. */
function Week({ days, today }: { days: number[]; today: number }) {
  const s = useMemo(makeLocalStyles, []);
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const top = Math.max(...days, 1);
  return (
    <View style={s.week} accessible accessibilityLabel={`Last seven days, today ${formatBytes(days[6])}`}>
      {days.map((bytes, i) => (
        <View key={i} style={s.day}>
          <View style={[s.column, { backgroundColor: alpha(r.heron, 0.1) }]}>
            <View style={[s.columnFill, { height: bytes > 0 ? `${Math.max(14, Math.round((bytes / top) * 100))}%` : 0, backgroundColor: i === 6 ? r.heron : alpha(r.heron, 0.35) }]} />
          </View>
          <Text style={[s.letter, { color: r.heron }]}>{'SMTWTFS'[weekdayOf(today - 6 + i)]}</Text>
        </View>
      ))}
    </View>
  );
}

/** One tile's body: the big figure and its words, up to two chips, and a line when there is nothing to show yet. */
function Figures({ big, unit, chips, note }: { big: string; unit?: string; chips?: [string, string][]; note?: string }) {
  const styles = useStyles();
  return (
    <>
      <View style={styles.mid}>
        <Text style={styles.num} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{big}</Text>
        {unit ? <Text style={styles.unitText}>{unit}</Text> : null}
      </View>
      {chips && chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map(([value, label]) => (
            <View key={label} style={styles.chip}>
              <Text style={styles.chipCount}>{value}</Text>
              <Text style={styles.chipLabel}>{label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {note ? <Text style={styles.caption}>{note}</Text> : null}
    </>
  );
}

/** This transfer's speed (now, or its own average once it stops) beside the usual one from every finish on record. */
export function PaceTile({ speedBps, activeSecs, sessionBytes }: { speedBps: number; activeSecs?: number; sessionBytes?: number }) {
  const { keepStats } = useStatsPrefs();
  const facts = useTileFacts(keepStats);
  useSpeedUnit();
  const mine = speedBps > 0 ? speedBps : sessionBytes && activeSecs && activeSecs >= 3 ? sessionBytes / activeSecs : 0;
  const usual = facts?.usual ?? null;
  const ratio = usual && mine > 0 ? mine / usual : null;
  const rows: { label: string; value: string; amount: number }[] = [];
  if (mine > 0 && usual) rows.push({ label: C.thisOne, value: formatSpeed(mine), amount: mine });
  if (usual) rows.push({ label: C.usual, value: formatSpeed(usual), amount: usual });
  if (facts?.best) rows.push({ label: C.best, value: formatSpeed(facts.best), amount: facts.best });
  return (
    <TileShell topInset={0} header={null} icon="bolt" title={C.paceTitle} spin={speedBps > 0}>
      {!keepStats ? (
        <Figures big={todayTileCopy.off} note={todayTileCopy.offHint} />
      ) : ratio != null ? (
        <>
          <Figures big={`${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}×`} unit={speedBps > 0 ? C.nowUnit : C.averageUnit} />
          <Bars rows={rows} />
        </>
      ) : usual ? (
        <>
          <Figures big={formatSpeed(usual).split(' ')[0]} unit={C.usualUnit(formatSpeed(usual).split(' ')[1])} />
          <Bars rows={rows} />
        </>
      ) : (
        <Figures big={facts === undefined ? '…' : facts === null ? C.unread : C.noRival} note={facts ? C.noRivalHint : undefined} />
      )}
    </TileShell>
  );
}

/** How much of the last seven days this one transfer is. */
export function WeekTile({ bytes }: { bytes: number }) {
  const { keepStats } = useStatsPrefs();
  const facts = useTileFacts(keepStats);
  // A share under one percent still shows as one; with none of it down yet the week's total stands in.
  const share = facts && facts.week > 0 && bytes > 0 ? Math.max(1, Math.min(100, Math.round((bytes / facts.week) * 100))) : 0;
  const [total, totalUnit] = formatBytes(facts?.week ?? 0).split(' ');
  return (
    <TileShell topInset={0} header={null} icon="clock" title={C.weekTitle} spin={false}>
      {!keepStats ? (
        <Figures big={todayTileCopy.off} note={todayTileCopy.offHint} />
      ) : facts && facts.week > 0 ? (
        <>
          <Figures
            big={share > 0 ? `${share}%` : total}
            unit={share > 0 ? C.weekUnit : C.weekTotal(totalUnit)}
            chips={share > 0 ? [[formatBytes(facts.week), C.week], [formatBytes(facts.today), C.today]] : [[formatBytes(facts.today), C.today]]}
          />
          <Week days={facts.days} today={dayNumber(dayKey(Date.now()))} />
        </>
      ) : (
        <Figures big={facts === undefined ? '…' : facts === null ? C.unread : C.quiet} note={facts ? C.quietHint : undefined} />
      )}
    </TileShell>
  );
}

/** Who is moving this torrent: the biggest peer's share of it, how many take part, and the app most of them run. */
export function CrewTile({ peers, seeding }: { peers: readonly DetailPeer[]; seeding: boolean }) {
  const rates = peers.map((p) => (seeding ? p.upBps : p.downBps)).filter((v) => v > 0);
  const total = rates.reduce((a, b) => a + b, 0);
  const names = new Map<string, number>();
  for (const p of peers) {
    const name = p.client.split(/[\s/]/)[0];
    if (name && name.toLowerCase() !== 'unknown') names.set(name, (names.get(name) ?? 0) + 1);
  }
  const common = [...names].sort((a, b) => b[1] - a[1])[0]?.[0];
  const chips: [string, string][] = [];
  if (rates.length > 0) chips.push([String(rates.length), seeding ? C.taking : C.sending]);
  if (common) chips.push([common, C.mostly]);
  const leaders = peers
    .map((p) => ({ label: p.client && p.client.toLowerCase() !== 'unknown' ? p.client : p.addr, amount: seeding ? p.upBps : p.downBps }))
    .filter((p) => p.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)
    // Two peers can run the same app: the key and label carry the place.
    .map((p, i) => ({ label: `${i + 1}. ${p.label}`, amount: p.amount, value: formatSpeed(p.amount) }));
  return (
    <TileShell topInset={0} header={null} icon="peers" title={C.crewTitle} spin={total > 0}>
      {total > 0 ? (
        <>
          <Figures big={`${Math.round((Math.max(...rates) / total) * 100)}%`} unit={seeding ? C.taker : C.giver} chips={chips} />
          <Bars rows={leaders} />
        </>
      ) : peers.length > 0 ? (
        <Figures big={String(peers.length)} unit={C.waiting} chips={chips} />
      ) : (
        <Figures big={C.noCrew} note={C.noCrewHint} />
      )}
    </TileShell>
  );
}

// Built inside the component, so the text styles follow the live font.
const makeLocalStyles = () => StyleSheet.create({
  bars: { gap: 6 }, // design-exception: bar gap 6
  bar: { height: 34, borderRadius: 12, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 12 }, // design-exception: bar 34 high, 12 corners like the tile chips
  barFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 12 }, // design-exception: matches the track
  barLabel: { ...type.body, fontSize: 13, flexShrink: 1 }, // design-exception: chip label 13
  barValue: { ...type.bodyStrong, fontSize: 14 }, // design-exception: bar value 14
  week: { flexDirection: 'row', gap: 8 }, // design-exception: column gap 8
  day: { flex: 1, alignItems: 'center', gap: 4 },
  column: { width: '100%', height: 72, borderRadius: 12, overflow: 'hidden', justifyContent: 'flex-end' }, // design-exception: day column 72 high
  columnFill: { width: '100%', borderRadius: 12 }, // design-exception: matches the track
  letter: { ...type.body, fontSize: 12, opacity: 0.8 }, // design-exception: day letter 12
});
