import React, { useMemo, useContext } from 'react';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import type { DetailPeer } from 'maglev-engine';
import { HeroPager } from '../expressive/HeroTiles';
import { DetailPaneContext } from '../layout/detailPane';
import { CrewTile, PaceTile, WeekTile } from './DetailTiles';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';

import { DISPLAY_FONT } from '../../constants/fontStyles';
import { ThemeColors, alpha, radius, spacing, type } from '../../constants/theme';
import { WaveSpeedCard } from '../expressive/WaveSpeedCard';
import { useEtaPhrase } from '../expressive/useEtaPhrase';
import { useSpeedHistory } from '../expressive/useSpeedHistory';
import { ArcProgress } from '../expressive/ArcProgress';
import { ProgressBar, type ProgressTone } from '../ui';
import type { BarFlow } from '../ui/FlowChevrons';

/** A state badge in a tint: the same box as the torrent page's StateBadge. */
export function ProgressBadge({ label, tint }: { label: string; tint: string }) {
  const { colors, expressive, roles } = useTheme();
  const compact = useUiLayout() === 'compact';
  const styles = useMemo(() => makeStyles(colors, expressive, undefined, undefined, compact), [colors, expressive, compact]);
  if (expressive && label === 'Paused') return null;
  return (
    <View style={[styles.badge, expressive && roles ? { backgroundColor: roles.cC } : { borderColor: tint, backgroundColor: alpha(tint, 0.12) }]}>
      <Text style={[styles.badgeText, { color: expressive && roles ? roles.cCon : tint }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export interface ProgressCardProps {
  badge: React.ReactNode;
  percent: string;
  /** Read instead of the percent text. */
  percentLabel?: string;
  progress: number;
  /** The amount is not known: the bar keeps moving instead of showing a fill. */
  indeterminate?: boolean;
  tone: ProgressTone;
  /** Set only while bytes arrive through Boost or a debrid service: the bar wears the same flow as the list card. */
  flow?: BarFlow | null;
  barLabel: string;
  /** When set, the whole card reads as this one label. */
  accessibilityLabel?: string;
  /** Expressive: this transfer's speed now, in bytes per second, for the wave speed card. */
  speedBps?: number;
  /** Expressive: bytes arrive now, so the bars move. */
  moving?: boolean;
  /** Expressive: "1.4 GB / 2.1 GB", said next to the percent. */
  sizeText?: string;
  /** Expressive: bytes still to come, for the time-left sentence. Null when the size isn't known. */
  remainingBytes?: number | null;
  /** Expressive: what the swipe tiles compare: bytes on disk, and the engine's own count of working time and bytes. */
  doneBytes?: number;
  activeSecs?: number;
  sessionBytes?: number;
  /** A torrent's connected peers. Left out for a link download. */
  peers?: readonly DetailPeer[];
  /** Set only while seeding: the upload speed the card shows instead of the download's. */
  seedBps?: number;
  /** Expressive: short facts under the bar, such as when it finished. */
  facts?: readonly { label: string; value: string }[];
  /** Expressive: the card runs flush from the top of the screen and draws this header (back, actions) inside it. */
  bleed?: { topInset: number; header: React.ReactNode };
  /** Under the bar: the Compact line, or the torrent's limit row. */
  children?: React.ReactNode;
}

/** The progress card both transfer pages (and the previews in the Download page look sheet) draw: badge and percent, the bar, then what is under it. */
export function ProgressCard({ badge, percent, percentLabel, progress, indeterminate, tone, flow = null, barLabel, accessibilityLabel, speedBps, moving, sizeText, remainingBytes, doneBytes = 0, activeSecs, sessionBytes, peers, seedBps, facts, bleed, children }: ProgressCardProps) {
  const pane = useContext(DetailPaneContext);
  const { colors, expressive, roles } = useTheme();
  const seeding = seedBps != null;
  const speed = seeding ? seedBps : speedBps ?? 0;
  const live = seeding ? seedBps > 0 : !!moving;
  const history = useSpeedHistory(speed, expressive && speedBps != null && live);
  const waveCard = expressive && roles && speedBps != null;
  const eta = useEtaPhrase(remainingBytes ?? null, speedBps ?? 0, expressive && !!moving);
  const compact = useUiLayout() === 'compact';
  const styles = useMemo(() => makeStyles(colors, expressive, roles?.a, roles?.aon, compact), [colors, expressive, roles, compact]);
  if (waveCard) {
    const card = (paged: boolean) => (
      <WaveSpeedCard
        bps={speed}
        history={history}
        status={badge}
        progress={indeterminate ? null : progress}
        progressText={[percent, sizeText].filter(Boolean).join('  ·  ')}
        running={live}
        eta={eta}
        dots
        seeding={seeding}
        facts={facts}
        flush={paged}
        bleed={paged ? undefined : bleed}
      />
    );
    return (
      <View style={styles.waveWrap} accessibilityLabel={accessibilityLabel}>
        {bleed ? (
          <HeroPager
            topInset={bleed.topInset}
            minHeight={pane?.heroHeight}
            header={bleed.header}
            label="Transfer tiles"
            steady
            pages={[
              <React.Fragment key="speed">{card(true)}</React.Fragment>,
              <PaceTile key="pace" speedBps={seeding ? 0 : live ? speed : 0} activeSecs={activeSecs} sessionBytes={sessionBytes} />,
              peers ? <CrewTile key="crew" peers={peers} seeding={seeding} /> : <WeekTile key="week" bytes={doneBytes} />,
            ]}
          />
        ) : (
          card(false)
        )}
        {children}
      </View>
    );
  }
  return (
    <View style={styles.summary} accessible={accessibilityLabel ? true : undefined} accessibilityLabel={accessibilityLabel}>
      <View style={styles.summaryTop}>
        {badge}
        <Text style={styles.percent} accessibilityLabel={percentLabel}>
          {percent}
        </Text>
      </View>
      {expressive && roles && !indeterminate ? (
        <>
          <ArcProgress progress={progress} color={roles.aon} track={alpha(roles.aon, 0.22)} knobFill={roles.pill} knobIcon="download" />
          {/* The arc is a picture; the bar below is what a screen reader reads. */}
          <View style={styles.srBar} accessible={!accessibilityLabel}>
            <ProgressBar tint={roles.aon} progress={progress} tone={tone} accessibilityLabel={barLabel} decorative={!!accessibilityLabel} />
          </View>
        </>
      ) : (
        <ProgressBar tint={roles?.aon} progress={progress} indeterminate={indeterminate} tone={tone} flow={flow} accessibilityLabel={barLabel} decorative={!!accessibilityLabel} />
      )}
      {children}
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean, block: string | undefined, onBlock: string | undefined, compact: boolean) =>
  StyleSheet.create({
    summary: {
      backgroundColor: expressive ? block ?? c.surfaceRaised : c.surface,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      borderRadius: expressive ? 44 : radius.lg, // design-exception: sheet hero card radius 44
      padding: expressive ? (compact ? spacing.md : spacing.xl) : compact ? spacing.md : spacing.lg,
      marginBottom: spacing.md,
      gap: expressive ? (compact ? spacing.sm : spacing.lg) : compact ? spacing.sm : spacing.md,
    },
    waveWrap: { marginBottom: spacing.md, gap: spacing.md },
    srBar: { height: 0, overflow: 'hidden', opacity: 0 },
    summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
    badge: { flexShrink: 1, alignSelf: expressive ? 'center' : 'flex-start', borderRadius: expressive ? M3Radius.full : radius.sm, borderWidth: expressive ? 0 : 1, paddingHorizontal: expressive ? spacing.md : spacing.sm, paddingVertical: expressive ? spacing.xs : 2 },
    badgeText: { ...type.bodyStrong, fontSize: type.size.sm },
    percent: { ...(expressive ? { fontFamily: DISPLAY_FONT } : type.monoBold), fontSize: expressive ? 48 : type.size.xxl, color: expressive ? onBlock ?? c.text : c.text }, // design-exception: sheet big percent
  });
