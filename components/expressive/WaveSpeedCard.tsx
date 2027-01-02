import { useSpeedUnit } from '../../utils/prefs/speedUnit';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '../../hooks/useResponsive';
import { useTheme } from '../../context/ThemeContext';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { heroTileRoles } from '../../constants/expressivePalette';
import { boldenHex } from '../../utils/color';
import { alpha, sceneColors, type } from '../../constants/theme';
import { SPEED_FONT } from '../../constants/fontStyles';
import { Figures } from '../ui/Figures';
import { formatSpeed } from '../../constants/format';
import { speedBars, type SpeedPoint } from '../../utils/speedBars';
import { useReduceMotion } from '../motion/useReduceMotion';
import { PressableScale } from '../ui/PressableScale';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { SoftShape } from './SoftShape';
import { SpeedGraph } from './SpeedGraph';
import { ensureContrast } from '../../utils/color';
import { PopIn } from '../motion/PopIn';

/** An empty line that keeps its height: a plain space collapses to nothing on the web. */
const BLANK = '\u00A0';
const BARS = 16; // design-exception: slices of the minute the peak is read from
const WINDOW_MS = 60_000;
const DOT_COLS = 22; // design-exception: dot columns across a detail card
const DOT_ROWS = 7; // design-exception: dot rows, so a full column is seven dots

export interface WaveSpeedAction {
  label: string;
  icon: WaaverIconName;
  onPress: () => void;
}

export interface WaveSpeedCardProps {
  /** What is moving now, in bytes per second. */
  bps: number;
  /** Real readings from the last minute. */
  history: readonly SpeedPoint[];
  /** The state in words: "Downloading", "Paused". Or a node, such as the page's state badge. Null: no waves at all, a shorter card. */
  status: React.ReactNode;
  /** 0 to 1 for the bar under the chart, or null for none. */
  progress: number | null;
  /** The words under the bar: "68%  ·  1.4 GB / 2.1 GB". */
  progressText?: string;
  /** Pills under the card's content. The home card has them; a detail page leaves them out. */
  actions?: WaveSpeedAction[];
  /** The bars move only while bytes arrive. */
  running: boolean;
  /** The faint word behind the numbers. The home card has it. */
  watermark?: string;
  /** Full-width and flush with the top of the screen: square on top, rounded below, with this header drawn inside it. */
  bleed?: { topInset: number; header: React.ReactNode };
  /** The time left in words, from real remaining bytes and speed (useEtaPhrase). Absent while paused or done. */
  eta?: string | null;
  /** A field of round dots whose columns rise with the speed, for a detail page. The bars stay on the home card. */
  dots?: boolean;
  /** Only the content, with no card, header or background of its own: for a page inside a pager that draws them. */
  flush?: boolean;
  /** A torrent that is giving back: the speed is upload, and one dot per column rolls along instead of filled columns. */
  seeding?: boolean;
  /** Short facts under the bar, such as when it finished. */
  facts?: readonly { label: string; value: string }[];
  /** Nothing is moving: what the same slots hold instead of the speed, so the card keeps its size. */
  idle?: WaveSpeedIdle;
}

export interface WaveSpeedIdle {
  /** Changes when the card turns from one kind of rest to another: its slots then pop their new content in. */
  mode: string;
  icon: WaaverIconName;
  /** Instead of the peak. */
  side: string;
  /** Instead of the speed. */
  number?: { value: string; unit: string };
  /** Instead of the chart: a caption, a file name and a line about it. */
  fact?: { label: string; name: string; note: string };
}

/**
 * The wave speed card: a badge and the state, the speed in big numerals, a row of rounded bars for the last minute,
 * and how far along it is. The home screen shows the sum of everything; a detail page shows one transfer.
 */
/** One column of the dot chart. Memoised: the card ticks every second and most columns have not changed. */
const DotColumn = memo(function DotColumn({ lit, only, styles }: { lit: number; only?: number; styles: ReturnType<typeof makeStyles> }) {
  return (
    <View style={styles.dotCol}>
      {Array.from({ length: DOT_ROWS }, (_, k) => (
        <View key={k} style={[styles.dot, only != null ? (k === only ? styles.dotGiven : null) : k < lit ? styles.dotOn : null]} />
      ))}
    </View>
  );
});

export function WaveSpeedCard({ bps, history, status, progress, progressText, actions, running, bleed, eta, dots, flush, idle, seeding, facts }: WaveSpeedCardProps) {
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const reduce = useReduceMotion();
  const { short, tablet } = useResponsive();
  const compact = useUiLayout() === 'compact';
  const styles = useMemo(() => makeStyles(r, short, compact), [r, short, compact]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);

  const peak = history.reduce((m, p) => Math.max(m, p.value), 0);
  const bars = speedBars(history, running ? now : history[history.length - 1]?.at ?? now, WINDOW_MS, dots ? DOT_COLS : BARS);
  useSpeedUnit(); // rewrite the number when the unit setting changes
  const [value, rate] = idle?.number ? [idle.number.value, idle.number.unit] : formatSpeed(bps).split(' ');
  const unit = seeding && !idle?.number ? `${rate} up` : rate;
  // The seeding swell moves a step each second while bytes leave, and holds still otherwise.
  const swell = running ? Math.floor(now / 1000) : 0;
  // Every row is drawn whether or not bytes arrive: a row that came and went made the card jump on pause and on a stall.
  const rows = status != null;
  const mode = idle?.mode ?? 'live';

  return (
    <View style={flush ? styles.flush : [styles.card, bleed ? [styles.bleedCard, { paddingTop: bleed.topInset }] : null]}>
      {bleed && !flush ? bleed.header : null}
      <View style={styles.cardBody} accessible accessibilityLabel={`${typeof status === 'string' ? status : 'Speed'}. ${value} ${unit}${idle ? `. ${idle.side}${idle.fact ? `. ${idle.fact.label}: ${idle.fact.name}, ${idle.fact.note}` : ''}` : peak > 0 ? `. Peak ${formatSpeed(peak)}` : ''}${progress != null ? `. ${progressText ?? `${Math.round(progress * 100)} percent`}` : ''}`}>
      {rows ? (
      <PopIn key={`top-${mode}`} index={1} grow={false} enabled={!flush}>
      <View style={styles.top}>
        <View style={styles.status}>
          <SoftShape spin={running && !idle} kind="burst" size={40} fill={r.heroAcc}>
            <WaaverIcon name={idle?.icon ?? (seeding ? 'upload' : 'download')} size={18} color={r.hero} />
          </SoftShape>
          {typeof status === 'string' ? <Text style={styles.statusText} numberOfLines={1}>{status}</Text> : status}
        </View>
        <Text style={styles.peak} numberOfLines={1}>{idle ? idle.side : peak > 0 ? `Peak ${formatSpeed(peak)}` : ''}</Text>
      </View>
      </PopIn>
      ) : null}

      <PopIn key={`mid-${mode}`} index={2} grow={false} enabled={!flush}>
      <View style={dots ? styles.midDots : styles.mid}>
        <View style={dots ? styles.numbersDots : styles.numbers}>
          <Figures value={value} style={styles.num} />
          <Text style={styles.unit} numberOfLines={1}>{unit}</Text>
        </View>
        <View style={styles.chart}>
          {idle?.fact ? (
            <View style={styles.last}>
              <Text style={styles.axisText} numberOfLines={1}>{idle.fact.label}</Text>
              <Text style={styles.lastName} numberOfLines={2} ellipsizeMode="middle">{idle.fact.name}</Text>
              <Text style={styles.axisText} numberOfLines={1}>{idle.fact.note}</Text>
            </View>
          ) : (
          <>
          {dots ? (
            <View style={styles.dotField} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {bars.map((b, i) => {
                const h = b == null ? 0 : Math.max(0.14, Math.min(1, peak > 0 ? b / peak : 0));
                if (seeding) return <DotColumn key={i} lit={0} only={Math.round(((Math.sin((i - swell * 2) * 0.55) + 1) / 2) * (DOT_ROWS - 1))} styles={styles} />;
                return <DotColumn key={i} lit={b == null ? 0 : Math.max(1, Math.round(h * DOT_ROWS))} styles={styles} />;
              })}
            </View>
          ) : (
            <SpeedGraph points={history} now={running ? now : history[history.length - 1]?.at ?? now} height={tablet ? 120 : short ? 56 : 72} line={r.heron} up={ensureContrast(sceneColors.slate, r.hero, 3)} tipInk={r.hero} />
          )}
          <View style={styles.axis}>
            <Text style={styles.axisText}>60s ago</Text>
            <Text style={styles.axisText}>Now</Text>
          </View>
          </>
          )}
        </View>
      </View>
      </PopIn>

      {rows || progress != null ? (
        <PopIn key={`progress-${mode}`} index={3} grow={false} enabled={!flush}>
        <View style={styles.progress}>
          <Text style={styles.progressText} numberOfLines={1}>{(progress != null && progressText) || BLANK}</Text>
          <Text style={styles.etaText} numberOfLines={1}>{eta || BLANK}</Text>
        </View>
        </PopIn>
      ) : null}

      {facts && facts.length > 0 ? (
        <View style={styles.facts}>
          {facts.map((f) => (
            <View key={f.label} style={styles.fact} accessible accessibilityLabel={`${f.label}: ${f.value}`}>
              <Text style={styles.axisText} numberOfLines={1}>{f.label}</Text>
              <Text style={styles.etaText} numberOfLines={1} adjustsFontSizeToFit>{f.value}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {actions && actions.length > 0 ? (
        <PopIn index={4} grow={false} enabled={!flush}>
        <View style={styles.actions}>
          {actions.map((a) => (
            <PressableScale key={a.label} onPress={a.onPress} haptic="tap" accessibilityRole="button" accessibilityLabel={a.label} hitSlop={8} style={styles.pill}>
              <Text style={styles.pillText}>{a.label}</Text>
              <WaaverIcon name={a.icon} size={18} color={r.heron} />
            </PressableScale>
          ))}
        </View>
        </PopIn>
      ) : null}
      </View>
    </View>
  );
}

const makeStyles = (r: ExpressiveRoles, short: boolean, compact: boolean) =>
  StyleSheet.create({
    card: { borderRadius: 44, backgroundColor: r.hero, overflow: 'hidden', padding: compact ? 12 : 18, gap: compact ? 6 : 10 }, // design-exception: hero card radius 44
    // Full-bleed: no radius on top, a wider inset, and the screen's own header drawn inside.
    bleedCard: { borderTopLeftRadius: 0, borderTopRightRadius: 0, paddingHorizontal: 22, paddingBottom: 30, gap: 14, borderBottomLeftRadius: 52, borderBottomRightRadius: 52 }, // design-exception: hero flush with the top and sides
    cardBody: { gap: compact ? 6 : 10 },
    flush: { paddingHorizontal: compact ? 16 : 22, paddingBottom: compact ? 34 : 46 }, // design-exception: a page of the pager: the card's inset, clear of the dots
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    status: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
    statusText: { ...type.bodyStrong, fontSize: 16, color: r.heron }, // design-exception: card status 16
    peak: { ...type.body, fontSize: 13, color: r.heron, opacity: 0.85 }, // design-exception: peak caption 13
    mid: { flexDirection: 'row', alignItems: 'flex-end', gap: compact ? 8 : 14 },
    midDots: { gap: 14 },
    numbersDots: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
    numbers: { width: '48%' },
    // No fixed height: the field grows to fit all seven dots, so the top row is never clipped.
    dotField: { flexDirection: 'row', gap: 3, minHeight: short ? 72 : 92 }, // design-exception: dot field height floor
    dotCol: { flex: 1, flexDirection: 'column-reverse', justifyContent: 'flex-start', gap: 3 }, // design-exception: dot gap 3
    dot: { width: '100%', aspectRatio: 1, borderRadius: 99, backgroundColor: boldenHex(r.c, 1.3) },
    // Lit dots wear the primary; the rest the tertiary, a step bolder.
    dotOn: { backgroundColor: r.a },
    // Seeding: one bright dot a column, rolling outward.
    dotGiven: { backgroundColor: r.heron },
    num: { fontFamily: SPEED_FONT, fontSize: 84, lineHeight: 80, letterSpacing: 0, color: r.heron }, // design-exception: card numeral 56 in the display face
    unit: { ...type.bodyStrong, fontSize: 18, lineHeight: 22, color: r.heron }, // design-exception: unit 18
    chart: { flex: 1 },
    last: { gap: 2, paddingBottom: 4 }, // design-exception: last finished lines
    lastName: { ...type.bodyStrong, fontSize: 16, lineHeight: 20, color: r.heron }, // design-exception: file name 16
    axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
    axisText: { ...type.body, fontSize: 12, color: r.heron, opacity: 0.8 }, // design-exception: axis caption 12
    progress: { gap: 8 },
    progressText: { ...type.body, fontSize: 13, color: r.heron, opacity: 0.9 }, // design-exception: progress caption 13
    etaText: { ...type.bodyStrong, fontSize: 14, color: r.heron }, // design-exception: time-left sentence 14
    facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }, // design-exception: two facts a row
    fact: { width: '50%', paddingRight: 8 }, // design-exception: half the card each
    actions: { flexDirection: 'row', gap: 10, marginTop: 2 },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 14, borderRadius: 12, backgroundColor: alpha(r.heron, 0.16) }, // design-exception: assist chip 38 high, 12 corners
    pillText: { ...type.bodyStrong, fontSize: 14, color: r.heron }, // design-exception: pill label 15
  });
