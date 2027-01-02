import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '../../hooks/useResponsive';
import { useTheme } from '../../context/ThemeContext';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { heroTileRoles } from '../../constants/expressivePalette';
import { alpha, type } from '../../constants/theme';
import { DISPLAY_FONT } from '../../constants/fontStyles';
import { formatBytes } from '../../constants/format';
import { useEngineActions, useMaglevEngine as useEngine } from '../../context/EngineContext';
import { friendlyPath } from '../settings/SettingsParts';
import { SoftShape } from './SoftShape';
import { PopIn } from '../motion/PopIn';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { useReduceMotion } from '../motion/useReduceMotion';
import { PressableScale } from '../ui/PressableScale';
import { LoadingDots } from '../ui';
import { formatSpeed } from '../../constants/format';
import { useSpeedUnit } from '../../utils/prefs/speedUnit';
import { todayTileCopy } from '../../constants/copy';
import { getLiveCounts, getStatsStore } from '../../utils/stats';
import { mergeLive } from '../../utils/stats/delight';
import { useStatsPrefs } from '../../utils/stats/prefs';
import { allRange, recordsOf } from '../../utils/stats/slice';
import { dayKey, dayNumber } from '../../utils/stats/time';
import { SPEED_TEST_HOST, SPEED_TEST_USES, cancelSpeedTest, runSpeedTest, useSpeedTest, type SpeedTestResult } from '../../utils/speedTest';

/** The shell every extra tile shares: same colour, same flat top and rounded bottom as the wave speed card. */
export function TileShell({ topInset, header, icon, title, spin = true, children }: { topInset: number; header: React.ReactNode; icon: WaaverIconName; title: string; spin?: boolean; children: React.ReactNode }) {
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const { short } = useResponsive();
  const styles = useMemo(() => makeStyles(r, short), [r, short]);
  return (
    <View style={[styles.shell, { paddingTop: topInset }]}>
      {header}
      <View style={styles.body}>
        <PopIn index={1} grow={false}>
          <View style={styles.top}>
            <SoftShape spin={spin} kind="c9" size={40} fill={r.heroAcc}>
              <WaaverIcon name={icon} size={18} color={r.hero} />
            </SoftShape>
            <Text style={styles.title}>{title}</Text>
          </View>
        </PopIn>
        {/* The tile's rows (numeral, stats, bar, button) sit in one column with a gap, so no tile stacks them edge to edge. */}
        <PopIn index={2} grow={false}><View style={styles.content}>{children}</View></PopIn>
      </View>
    </View>
  );
}

/** Free and total room on the phone: undefined while reading, null when it can't be read. */
export function useFreeSpace() {
  const { getFreeSpace } = useEngineActions();
  const [fs, setFs] = useState<{ free: number; total: number } | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const load = () =>
      void getFreeSpace()
        .then((res) => {
          if (!alive) return;
          setFs(res.ok && res.totalBytes > 0 ? { free: res.freeBytes, total: res.totalBytes } : null);
        })
        .catch(() => alive && setFs(null));
    load();
    const id = setInterval(load, 30_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [getFreeSpace]);
  return fs;
}

/** Real free and total space on the device, from the same call the dock rail uses. Unavailable says so instead of guessing. */
export function StorageTile({ topInset, header }: { topInset: number; header: React.ReactNode }) {
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const { short } = useResponsive();
  const styles = useMemo(() => makeStyles(r, short), [r, short]);
  const { storageStatus, defaultStoragePath } = useEngine();
  const fs = useFreeSpace();
  const used = fs ? Math.max(0, fs.total - fs.free) : 0;
  const frac = fs ? Math.min(1, used / fs.total) : 0;
  const folder = friendlyPath(storageStatus?.path || defaultStoragePath || '');
  return (
    <TileShell topInset={topInset} header={header} icon="folder" title="Storage">
      <View style={styles.mid}>
        <Text style={styles.num} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {fs === undefined ? '…' : fs ? formatBytes(fs.free) : 'Unavailable'}
        </Text>
        <Text style={styles.unitText}>{fs ? 'free' : fs === null ? 'Waaver could not read the device storage' : ''}</Text>
      </View>
      {fs ? (
        <View style={styles.progress}>
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${Math.max(2, Math.round(frac * 100))}%` }]} />
          </View>
          <Text style={styles.caption}>{`${formatBytes(used)} used of ${formatBytes(fs.total)}`}</Text>
        </View>
      ) : null}
      {folder ? <Text style={styles.caption} numberOfLines={1}>{`Saving to ${folder}`}</Text> : null}
    </TileShell>
  );
}

/** Today's real totals from the Stats store: bytes downloaded, files finished and the current streak. Off says so. */
export function TodayTile({ topInset, header }: { topInset: number; header: React.ReactNode }) {
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const { short } = useResponsive();
  const styles = useMemo(() => makeStyles(r, short), [r, short]);
  const { keepStats } = useStatsPrefs();
  const [d, setD] = useState<{ bytes: number; finished: number; streak: number } | null | undefined>(undefined);
  useEffect(() => {
    if (!keepStats) return undefined;
    let alive = true;
    let unsub: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = (store: Awaited<ReturnType<typeof getStatsStore>>) => {
      const key = dayKey(Date.now());
      const today = dayNumber(key);
      void store
        .slice(allRange(today))
        .then((s) => {
          if (!alive) return;
          const row = mergeLive(s.dailyAll, getLiveCounts()).find((x) => x.day === key);
          setD({ bytes: row?.downloaded ?? 0, finished: row?.finished ?? 0, streak: recordsOf(s, today).current });
        })
        .catch(() => alive && setD(null));
    };
    getStatsStore()
      .then((store) => {
        load(store);
        // A burst of writes while a download runs is read once a second, not once per write.
        unsub = store.subscribe(() => {
          if (timer) return;
          timer = setTimeout(() => {
            timer = undefined;
            load(store);
          }, 1000);
        });
      })
      .catch(() => alive && setD(null));
    return () => {
      alive = false;
      unsub?.();
      if (timer) clearTimeout(timer);
    };
  }, [keepStats]);
  return (
    <TileShell topInset={topInset} header={header} icon="clock" title={todayTileCopy.title}>
      {!keepStats ? (
        <View style={styles.mid}>
          <Text style={styles.unitText}>{todayTileCopy.off}</Text>
        </View>
      ) : (
        <View style={styles.mid}>
          <Text style={styles.num} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{d === undefined ? '…' : d ? formatBytes(d.bytes) : '—'}</Text>
          <Text style={styles.unitText}>{d === null ? todayTileCopy.unavailable : todayTileCopy.unit}</Text>
        </View>
      )}
      {keepStats && d ? (
        <View style={styles.chips}>
          <View style={styles.chip}><Text style={styles.chipLabel}>{todayTileCopy.finished(d.finished)}</Text></View>
          {d.streak > 0 ? <View style={styles.chip}><Text style={styles.chipLabel}>{todayTileCopy.streak(d.streak)}</Text></View> : null}
        </View>
      ) : null}
      {!keepStats ? <Text style={styles.caption}>{todayTileCopy.offHint}</Text> : null}
    </TileShell>
  );
}

/** A real speed test: ping, jitter, download and upload. It runs only when the person taps Run. */
export function SpeedTestTile({ topInset, header }: { topInset: number; header: React.ReactNode }) {
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const { short } = useResponsive();
  const styles = useMemo(() => makeStyles(r, short), [r, short]);
  const test = useSpeedTest();
  useSpeedUnit();
  const busy = test.phase === 'ping' || test.phase === 'down' || test.phase === 'up';
  const shown: Partial<SpeedTestResult> = busy ? test.live : test.result ?? {};
  const down = shown.downBps ? formatSpeed(shown.downBps).split(' ') : null;
  const label: Record<string, string> = { ping: 'Checking ping…', down: 'Testing download…', up: 'Testing upload…' };
  // Only what was measured: a chip with nothing in it is not drawn.
  const stat = (name: string, value: string | null, unit: string) =>
    value == null ? null : (
      <View style={styles.chip} key={name}>
        <Text style={styles.chipCount}>{value}</Text>
        <Text style={styles.chipLabel}>{unit ? `${name} · ${unit}` : name}</Text>
      </View>
    );
  const steps = ['ping', 'down', 'up'] as const;
  const at = steps.indexOf(test.phase as (typeof steps)[number]);
  const up = shown.upBps ? formatSpeed(shown.upBps).split(' ') : null;
  return (
    <TileShell topInset={topInset} header={header} icon="bandwidth" title="Speed test" spin={busy}>
      <View style={styles.mid}>
        <Text style={styles.num} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {down ? down[0] : busy ? 'Listening…' : 'How fast?'}
        </Text>
        {down ? <Text style={styles.unitText}>{down[1]}</Text> : null}
      </View>
      {busy ? (
        // The three parts of the test, the one running now filled in.
        <View style={styles.chips} accessibilityLabel={label[test.phase]}>
          {steps.map((step, i) => (
            <View key={step} style={[styles.chip, i === at && styles.stepOn]}>
              {i < at ? <WaaverIcon name="check" size={16} color={r.heron} /> : null}
              <Text style={[styles.chipLabel, i === at && styles.stepOnText]}>{step === 'ping' ? 'Ping' : step === 'down' ? 'Download' : 'Upload'}</Text>
              {i === at ? <LoadingDots color={r.hero} /> : null}
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.chips}>
        {stat('Ping', shown.pingMs != null ? String(shown.pingMs) : null, 'ms')}
        {stat('Jitter', shown.jitterMs != null ? String(shown.jitterMs) : null, 'ms')}
        {stat('Upload', up ? up[0] : null, up ? up[1] : '')}
      </View>
      <View style={styles.runRow}>
        <PressableScale
          onPress={() => (busy ? cancelSpeedTest() : void runSpeedTest())}
          haptic="commit"
          accessibilityRole="button"
          accessibilityLabel={busy ? 'Stop the speed test' : 'Run the speed test'}
          hitSlop={3}
          style={styles.runBtn}
        >
          <Text style={styles.runText}>{busy ? 'Stop' : test.result ? 'Run again' : 'Run test'}</Text>
          <WaaverIcon name={busy ? 'stop' : 'play'} size={18} color={r.hero} />
        </PressableScale>
        {!busy && (test.phase === 'failed' || !test.result) ? (
          <Text style={[styles.caption, { flex: 1 }]} numberOfLines={2}>
            {test.phase === 'failed'
                ? "Couldn't reach the test server. Check your connection."
                : `Uses about ${SPEED_TEST_USES} and contacts ${SPEED_TEST_HOST}.`}
          </Text>
        ) : null}
      </View>
    </TileShell>
  );
}

/**
 * The hero card stays put; a swipe changes what is inside it, one tile per swipe. The old tile fades and slides out
 * while the next one morphs in with a spring. The header (logo and buttons) belongs to the card, so it never moves.
 */
export function HeroPager({
  pages,
  topInset = 0,
  header,
  variant = 'hero',
  onIndexChange,
  label = 'Wave tiles',
  steady = false,
  initialIndex = 0,
  minHeight,
}: {
  pages: React.ReactNode[];
  topInset?: number;
  header?: React.ReactNode;
  /** 'hero' is the card that runs to the top of the screen; 'tile' is a rounded card that sits in a page. */
  variant?: 'hero' | 'tile' | 'bare';
  /** Called when a swipe lands on another page, with its index. */
  onIndexChange?: (index: number) => void;
  label?: string;
  /** Keep the tallest tile's height on every tile, so what is under the card never jumps. */
  steady?: boolean;
  /** The page shown first. */
  initialIndex?: number;
  /** Never shorter than this; the dots stay at the bottom. */
  minHeight?: number;
}) {
  const { roles } = useTheme();
  const r = useMemo(() => heroTileRoles(roles as ExpressiveRoles), [roles]);
  const { short } = useResponsive();
  const styles = useMemo(() => makeStyles(r, short), [r, short]);
  const reduce = useReduceMotion();
  const count = pages.length;
  const start = Math.max(0, Math.min(count - 1, initialIndex));
  const [index, setIndex] = useState(start);
  const indexRef = useRef(start);
  const onIndexChangeRef = useRef(onIndexChange);
  onIndexChangeRef.current = onIndexChange;
  const [heights, setHeights] = useState<number[]>([]);
  // The card is as tall as the tile showing, so the short speed tile is not padded out to the height of the tallest one.
  const tallest = heights.length ? Math.max(...heights.filter((h) => h != null)) : 0;
  const area = steady ? tallest : heights[index] ?? tallest;
  // Where each page sits relative to the current one: 0 is showing, -1 left of it, 1 right of it.
  const pos = useRef<Animated.Value[]>([]);
  while (pos.current.length < count) pos.current.push(new Animated.Value(pos.current.length - start));
  const drag = useRef(new Animated.Value(0)).current;

  const go = (to: number) => {
    const next = Math.max(0, Math.min(count - 1, to));
    if (next !== indexRef.current) {
      indexRef.current = next;
      setIndex(next);
      onIndexChangeRef.current?.(next);
    }
    pos.current.forEach((v, i) => {
      if (reduce) v.setValue(i - next);
      else Animated.spring(v, { toValue: i - next, damping: 15, stiffness: 190, mass: 0.8, useNativeDriver: true }).start();
    });
    if (reduce) drag.setValue(0);
    else Animated.spring(drag, { toValue: 0, damping: 16, stiffness: 260, mass: 0.7, useNativeDriver: true }).start();
  };
  // A tile turned off while the pager sits on it must not leave it on a page that is gone.
  useEffect(() => {
    if (indexRef.current >= count) go(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onPanResponderTerminationRequest: () => false,
        // The content leans a little with the finger; it only changes on release.
        onPanResponderMove: (_e, g) => drag.setValue(Math.max(-60, Math.min(60, g.dx * 0.3))),
        onPanResponderRelease: (_e, g) => {
          const cur = indexRef.current;
          if (g.dx < -40 || g.vx < -0.4) go(cur + 1);
          else if (g.dx > 40 || g.vx > 0.4) go(cur - 1);
          else go(cur);
        },
        onPanResponderTerminate: () => go(indexRef.current),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count, reduce],
  );

  if (count === 1) return <>{pages[0]}</>;
  return (
    <View style={[variant === 'bare' ? null : variant === 'tile' ? styles.tilePager : styles.pager, { paddingTop: variant === 'tile' ? 18 : variant === 'bare' ? 0 : topInset }, minHeight ? { minHeight } : null]} {...pan.panHandlers} accessibilityLabel={`${label}, ${index + 1} of ${count}`}>
      {header ? <View style={styles.pagerHead}>{header}</View> : null}
      <View style={area > 0 ? { height: variant === 'bare' ? area : area + DOT_ROOM } : undefined}>
        {pages.map((p, i) => {
          const v = pos.current[i];
          return (
            <Animated.View
              key={i}
              pointerEvents={i === index ? 'auto' : 'none'}
              importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
              onLayout={(e) => {
                const h = Math.round(e.nativeEvent.layout.height);
                setHeights((prev) => (prev[i] === h ? prev : Object.assign([...prev], { [i]: h })));
              }}
              style={[
                styles.page,
                i === index ? null : styles.pageAway,
                {
                  opacity: v.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0], extrapolate: 'clamp' }),
                  transform: [
                    { translateX: Animated.add(Animated.multiply(v, 48), drag) },
                    { scale: v.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.92, 1, 0.92], extrapolate: 'clamp' }) },
                  ],
                },
              ]}
            >
              {p}
            </Animated.View>
          );
        })}
      </View>
      {/* A bare pager keeps its dots under the pages, outside whatever they show. */}
      <View style={variant === 'bare' ? styles.dotsBelow : styles.dots} pointerEvents="none">
        {pages.map((_, i) => (
          <Dot key={i} on={i === index} animate={!reduce} color={r.heron} />
        ))}
      </View>
    </View>
  );
}

/** Extra room under the page for the tile indicator, so it sits clear of the buttons above it. */
const DOT_ROOM = 16; // design-exception: gap between the page's last row and the indicator

export function Dot({ on, animate, color }: { on: boolean; animate: boolean; color: string }) {
  const w = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (!animate) w.setValue(on ? 1 : 0);
    else Animated.spring(w, { toValue: on ? 1 : 0, damping: 14, stiffness: 220, mass: 0.7, useNativeDriver: false }).start();
  }, [on, animate, w]);
  return <Animated.View style={{ height: 8, borderRadius: 4, backgroundColor: color, opacity: w.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), width: w.interpolate({ inputRange: [0, 1], outputRange: [8, 22] }) }} />; // design-exception: page dot 8, current 22
}

const makeStyles = (r: ExpressiveRoles, short: boolean) =>
  StyleSheet.create({
    shell: { flex: 1, paddingHorizontal: 22, paddingBottom: 26, gap: 10 }, // design-exception: same flush hero as the wave speed card
    body: { gap: 12 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    title: { ...type.bodyStrong, fontSize: 16, color: r.heron }, // design-exception: tile title 16
    mid: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, minHeight: short ? 48 : 56 }, // design-exception: numeral row, shorter on a short phone
    num: { fontFamily: DISPLAY_FONT, fontVariant: ['tabular-nums'], fontSize: 40, lineHeight: 48, letterSpacing: -1, color: r.heron, flexShrink: 1 }, // design-exception: card numeral 52 in the display face
    unitText: { ...type.bodyStrong, fontSize: 16, lineHeight: 20, color: r.heron, paddingBottom: 8, flexShrink: 1 }, // design-exception: unit 18
    progress: { gap: 8 },
    content: { gap: 12 },
    track: { height: 16, borderRadius: 8, backgroundColor: alpha(r.heron, 0.16), overflow: 'hidden' }, // design-exception: progress bar 16 high
    trackFill: { height: '100%', borderRadius: 8, backgroundColor: r.heroAcc },
    caption: { ...type.body, fontSize: 13, color: r.heron, opacity: 0.9 }, // design-exception: caption 13
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, // design-exception: chip gap 8
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 12, backgroundColor: alpha(r.heron, 0.14) }, // design-exception: assist chip 34 high, 12 corners
    chipCount: { ...type.bodyStrong, fontSize: 15, color: r.heron }, // design-exception: chip count 15
    chipLabel: { ...type.body, fontSize: 13, color: r.heron, opacity: 0.9 }, // design-exception: chip label 13
    stepOn: { backgroundColor: r.heron },
    stepOnText: { ...type.bodyStrong, color: r.hero, opacity: 1 },
    runRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    runBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 16, borderRadius: 12, backgroundColor: r.heroAcc }, // design-exception: Run pill 48 high
    runText: { ...type.bodyStrong, fontSize: 14, color: r.hero }, // design-exception: chip label 14
    pager: { backgroundColor: r.hero, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden' }, // design-exception: the hero card that stays put
    tilePager: { backgroundColor: r.hero, borderRadius: 36, overflow: 'hidden' }, // design-exception: a rounded tile that sits in a page
    pagerHead: { paddingHorizontal: 22, marginBottom: 12 },
    page: { position: 'absolute', left: 0, right: 0, top: 0 },
    pageAway: { zIndex: 0 },
    dotsBelow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingTop: 10 }, // design-exception: dot row under a bare pager
    dots: { position: 'absolute', left: 0, right: 0, bottom: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  });

/** The tiles' own styles, for tiles drawn outside this file. */
export const makeTileStyles = makeStyles;
