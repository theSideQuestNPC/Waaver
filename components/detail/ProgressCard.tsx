import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';

import { DISPLAY_FONT } from '../../constants/fontStyles';
import { formatBytes, formatSpeed } from '../../constants/format';
import { detailStatsCopy } from '../../constants/copy';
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
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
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
  /** Expressive: the card runs flush from the top of the screen and draws this header (back, actions) inside it. */
  bleed?: { topInset: number; header: React.ReactNode };
  /** Under the bar: the Compact line, or the torrent's limit row. */
  children?: React.ReactNode;
}

/** The progress card both transfer pages (and the previews in the Download page look sheet) draw: badge and percent, the bar, then what is under it. */
export function ProgressCard({ badge, percent, percentLabel, progress, indeterminate, tone, flow = null, barLabel, accessibilityLabel, speedBps, moving, sizeText, remainingBytes, bleed, children }: ProgressCardProps) {
  const { colors, expressive, roles } = useTheme();
  const history = useSpeedHistory(speedBps ?? 0, expressive && speedBps != null && !!moving);
  const waveCard = expressive && roles && speedBps != null;
  const eta = useEtaPhrase(remainingBytes ?? null, speedBps ?? 0, expressive && !!moving);
  const styles = useMemo(() => makeStyles(colors, expressive, roles?.a, roles?.aon), [colors, expressive, roles]);
  if (waveCard) {
    // Facts for the tiles, each only when it is really known.
    const moved = history.filter((p) => p.value > 0);
    const left = remainingBytes ?? 0;
    const stats: { label: string; value: string }[] = [];
    if (left > 0) stats.push({ label: detailStatsCopy.left, value: formatBytes(left) });
    if (moved.length > 0) stats.push({ label: detailStatsCopy.average, value: formatSpeed(moved.reduce((sum, p) => sum + p.value, 0) / moved.length) });
    if (moving && left > 0 && (speedBps ?? 0) > 0) {
      const at = new Date(Date.now() + (left / (speedBps as number)) * 1000);
      stats.push({ label: detailStatsCopy.doneBy, value: at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
    }
    return (
      <View style={styles.waveWrap} accessibilityLabel={accessibilityLabel}>
        <WaveSpeedCard
          bps={speedBps ?? 0}
          history={history}
          status={badge}
          progress={indeterminate ? null : progress}
          progressText={[percent, sizeText].filter(Boolean).join('  ·  ')}
          running={!!moving}
          eta={eta}
          stats={stats}
          dots
          bleed={bleed}
        />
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

const makeStyles = (c: ThemeColors, expressive: boolean, block?: string, onBlock?: string) =>
  StyleSheet.create({
    summary: {
      backgroundColor: expressive ? block ?? c.surfaceRaised : c.surface,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      borderRadius: expressive ? 44 : radius.lg, // design-exception: sheet hero card radius 44
      padding: expressive ? spacing.xl : spacing.lg,
      marginBottom: spacing.md,
      gap: expressive ? spacing.lg : spacing.md,
    },
    waveWrap: { marginBottom: spacing.md, gap: spacing.md },
    srBar: { height: 0, overflow: 'hidden', opacity: 0 },
    summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
    badge: { flexShrink: 1, alignSelf: expressive ? 'center' : 'flex-start', borderRadius: expressive ? M3Radius.full : radius.sm, borderWidth: expressive ? 0 : 1, paddingHorizontal: expressive ? spacing.md : spacing.sm, paddingVertical: expressive ? spacing.xs : 2 },
    badgeText: { ...type.bodyStrong, fontSize: type.size.sm },
    percent: { ...(expressive ? { fontFamily: DISPLAY_FONT } : type.monoBold), fontSize: expressive ? 48 : type.size.xxl, color: expressive ? onBlock ?? c.text : c.text }, // design-exception: sheet big percent
  });
