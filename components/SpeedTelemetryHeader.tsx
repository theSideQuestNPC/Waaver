import { useSpeedUnit } from '../utils/prefs/speedUnit';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { M3Radius } from '../constants/shapesM3';
import { ThemeColors, radius, spacing, type } from '../constants/theme';
import { formatBytes, formatSpeed } from '../constants/format';
import { DISPLAY_FONT } from '../constants/fontStyles';
import { useEngineTelemetry, useEngineTelemetryTick } from '../context/EngineContext';
import { useFreeSpace } from './expressive/HeroTiles';
import { shouldRecordSpeedSample } from '../utils/speedTelemetry';
import { Button } from './ui';
import { WaveSpeedCard, type WaveSpeedAction, type WaveSpeedIdle } from './expressive/WaveSpeedCard';
import { useEtaPhrase } from './expressive/useEtaPhrase';
import { speedTileCopy } from '../constants/copy';
import { WaaverIcon, type WaaverIconName } from './WaaverIcon';
import type { ExpressiveRoles } from '../constants/expressivePalette';

export interface SpeedTelemetryHeaderProps {
  downloadBytes: number;
  uploadBytes: number;
  /** Show Pause all when something is running, otherwise Resume all. */
  canPause: boolean;
  canResume: boolean;
  onPauseAll: () => void;
  onResumeAll: () => void;
  /** Across everything that is downloading: how far along it is, and the words for it. Absent when nothing is. */
  progress?: { frac: number; text: string } | null;
  /** Expressive: what is in the list, so the tile can say something useful while nothing downloads. Absent with no waves. */
  waves?: WavesAtRest;
  /** Expressive: draw the card full-width from the top of the screen, with this header inside it. */
  bleed?: { topInset: number; header: React.ReactNode };
}

export interface WavesAtRest {
  /** Something is downloading or about to. */
  running: boolean;
  paused: number;
  done: number;
  errors: number;
  /** Bytes still to come: of what is downloading, or of everything unfinished when nothing is. */
  left: number;
  /** The unfinished wave that is furthest along. */
  closest: { name: string; frac: number; left: number } | null;
}

interface SpeedSample {
  at: number;
  download: number;
  upload: number;
}

const HISTORY_LIMIT = 61;
const HISTORY_WINDOW_MS = 60_000;
const PLOT_WIDTH = 320;
const PLOT_HEIGHT = 56;

function smoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const previous = points[i - 1] ?? points[i];
    const start = points[i];
    const end = points[i + 1];
    const next = points[i + 2] ?? end;
    const control1 = { x: start.x + (end.x - previous.x) / 6, y: start.y + (end.y - previous.y) / 6 };
    const control2 = { x: end.x - (next.x - start.x) / 6, y: end.y - (next.y - start.y) / 6 };
    path += ` C ${control1.x} ${control1.y}, ${control2.x} ${control2.y}, ${end.x} ${end.y}`;
  }
  return path;
}

export function SpeedTelemetryHeader({ downloadBytes, uploadBytes, canPause, canResume, onPauseAll, onResumeAll, progress, waves, bleed }: SpeedTelemetryHeaderProps) {
  useSpeedUnit(); // rewrite the speeds when the unit setting changes
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const action = canPause
    ? <Button label="Pause all" variant="secondary" icon="pause" onPress={onPauseAll} />
    : canResume
      ? <Button label="Resume all" variant="secondary" icon="play" onPress={onResumeAll} />
      : null;

  if (expressive) {
    const actionFn = canPause
      ? { label: 'Pause all', icon: 'pause' as const, run: onPauseAll }
      : canResume
        ? { label: 'Resume all', icon: 'play' as const, run: onResumeAll }
        : null;
    return <ExpressiveSpeedTelemetryHeader downloadBytes={downloadBytes} uploadBytes={uploadBytes} actionFn={actionFn} progress={progress} waves={waves} bleed={bleed} />;
  }

  return (
    <View style={styles.strip}>
      <View style={styles.speeds}>
        <Text style={[styles.speed, { color: colors.download }]} accessibilityLabel={`Download ${formatSpeed(downloadBytes)}`}>
          {`↓ ${formatSpeed(downloadBytes)}`}
        </Text>
        <Text style={[styles.speed, { color: colors.upload }]} accessibilityLabel={`Upload ${formatSpeed(uploadBytes)}`}>
          {`↑ ${formatSpeed(uploadBytes)}`}
        </Text>
      </View>
      {action}
    </View>
  );
}

function ExpressiveSpeedTelemetryHeader({
  downloadBytes,
  uploadBytes,
  actionFn,
  progress,
  waves,
  bleed,
}: {
  bleed?: { topInset: number; header: React.ReactNode };
  downloadBytes: number;
  uploadBytes: number;
  progress?: { frac: number; text: string } | null;
  waves?: WavesAtRest;
  actionFn: { label: string; icon: WaaverIconName; run: () => void } | null;
}) {
  const { roles } = useTheme();
  const hs = useMemo(() => makeHeroStyles(roles as ExpressiveRoles), [roles]);
  const [history, setHistory] = useState<SpeedSample[]>([]);
  const telemetryTick = useEngineTelemetryTick();
  const lastSampledTick = useRef(telemetryTick);
  const [isActive, setIsActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      const active = state === 'active';
      setIsActive(active);
      if (active) {
        const now = Date.now();
        setHistory((previous) => previous.filter((point) => now - point.at >= 0 && now - point.at <= HISTORY_WINDOW_MS));
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (isActive) lastSampledTick.current = telemetryTick;
  }, [isActive]);

  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setHistory((previous) => previous.filter((point) => now - point.at >= 0 && now - point.at <= HISTORY_WINDOW_MS));
    }, 1000);
    return () => clearInterval(timer);
  }, [isActive]);

  useEffect(() => {
    if (!isActive || !shouldRecordSpeedSample(isActive, telemetryTick, lastSampledTick.current)) return;
    lastSampledTick.current = telemetryTick;
    const at = Date.now();
    setHistory((previous) => [
      ...previous.filter((point) => at - point.at >= 0 && at - point.at <= HISTORY_WINDOW_MS).slice(-(HISTORY_LIMIT - 1)),
      { at, download: downloadBytes, upload: uploadBytes },
    ]);
  }, [downloadBytes, uploadBytes, isActive, telemetryTick]);

  // Nothing downloading: a big 0 says nothing. Paused, the slots say what is left and which wave is nearly there;
  // with nothing unfinished, the room on the phone and the newest finished file.
  const fs = useFreeSpace();
  const { downloads } = useEngineTelemetry();
  const idle = useMemo((): WaveSpeedIdle | undefined => {
    if (downloadBytes > 0 || waves?.running) return undefined;
    const done = downloads.filter((d) => d.state === 'finished').sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))[0];
    const [value, unit] = fs ? formatBytes(fs.free).split(' ') : [];
    const last = done ? { label: speedTileCopy.last, name: done.name, note: done.size ? formatBytes(done.size) : '' } : undefined;
    if (waves && waves.paused > 0) {
      const [left, leftUnit] = formatBytes(waves.left).split(' ');
      const c = waves.closest;
      return {
        mode: 'paused',
        icon: 'pause',
        side: value ? speedTileCopy.free(`${value} ${unit}`) : '',
        number: waves.left > 0 ? { value: left, unit: speedTileCopy.left(leftUnit) } : { value: String(waves.paused), unit: speedTileCopy.onHold },
        fact: c && c.frac > 0 ? { label: speedTileCopy.closest, name: c.name, note: speedTileCopy.closestNote(Math.floor(c.frac * 100), formatBytes(c.left)) } : last,
      };
    }
    return { mode: 'rest', icon: 'check', side: '', number: value ? { value, unit: speedTileCopy.free(unit) } : undefined, fact: last };
  }, [downloadBytes, waves, downloads, fs]);
  const status = !waves ? null : downloadBytes > 0 ? speedTileCopy.downloading : waves.running ? speedTileCopy.noData : waves.paused > 0 ? speedTileCopy.paused : waves.errors > 0 ? speedTileCopy.errors : speedTileCopy.allDone;
  // The time left, while it runs; what is waiting, while it does not.
  const eta = useEtaPhrase(waves && waves.left > 0 ? waves.left : null, downloadBytes, !!waves?.running);
  const under = !waves ? null : waves.running ? eta : waves.paused > 0 ? speedTileCopy.waiting(waves.paused) : waves.done > 0 ? speedTileCopy.finished(waves.done) : null;
  const points = useMemo(() => history.map((h) => ({ at: h.at, value: h.download })), [history]);
  const actions: WaveSpeedAction[] = [
    ...(actionFn ? [{ label: actionFn.label, icon: actionFn.icon, onPress: actionFn.run }] : []),
  ];
  return (
    <View style={bleed ? undefined : hs.wrap}>
      <WaveSpeedCard
        bleed={bleed}
        bps={downloadBytes}
        history={points}
        status={status}
        progress={progress ? progress.frac : null}
        progressText={progress ? progress.text : undefined}
        actions={actions}
        running={isActive}
        eta={under}
        idle={idle}
      />
    </View>
  );
}

const makeHeroStyles = (_r: ExpressiveRoles) =>
  StyleSheet.create({
    wrap: { marginHorizontal: spacing.lg, marginVertical: spacing.sm },
  });

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    strip: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      columnGap: spacing.sm,
      rowGap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      backgroundColor: c.bg,
    },
    speeds: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: spacing.lg,
      rowGap: spacing.xs,
      flexShrink: 1,
    },
    speed: { ...type.monoBold, fontSize: type.size.md },
    card: {
      marginHorizontal: spacing.lg,
      marginVertical: spacing.sm,
      padding: spacing.xl,
      gap: spacing.sm,
      backgroundColor: expressive ? c.accent : c.surface,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      borderRadius: expressive ? M3Radius.extraLargePlus : radius.lg,
    },
    cardHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    eyebrow: {
      ...type.monoBold,
      fontSize: type.size.sm,
      color: expressive ? c.onAccent : c.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    peakPill: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: M3Radius.full,
      backgroundColor: expressive ? c.onAccent : c.surfaceRaised,
    },
    peakText: { ...type.monoBold, fontSize: type.size.xs, color: expressive ? c.accent : c.textMuted },
    heroSpeed: {
      ...type.monoBold,
      fontSize: type.size.display,
      color: expressive ? c.onAccent : c.text,
      lineHeight: type.size.display * 1.15,
    },
    heroUnit: { ...type.monoBold, fontSize: type.size.md },
    plot: {
      height: PLOT_HEIGHT,
      justifyContent: 'flex-end',
      overflow: 'hidden',
      borderBottomWidth: 1,
      borderColor: expressive ? c.onAccent : c.border,
      opacity: expressive ? 0.95 : 1,
    },
    plotEmpty: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: expressive ? c.onAccent : c.border },
    plotTimes: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
    plotTime: { ...type.monoBold, fontSize: type.size.xs, color: expressive ? c.onAccent : c.textMuted, opacity: 0.72 },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    speedFacts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md, flexShrink: 1 },
    downloadSpeed: { ...type.monoBold, fontSize: type.size.sm, color: expressive ? c.onAccent : c.download, flexShrink: 1 },
    uploadSpeed: { ...type.monoBold, fontSize: type.size.sm, color: expressive ? c.onAccent : c.upload, flexShrink: 1 },
  });
