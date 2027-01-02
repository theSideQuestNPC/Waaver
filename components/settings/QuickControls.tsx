import React, { useMemo } from 'react';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDockClearance } from '../tabs/ExpressiveTabBar';
import { useRouter } from 'expo-router';
import Animated, { LinearTransition, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { SPEED_PRESET_MAP, maglevEngine } from 'maglev-engine';
import { PopIn } from '../motion/PopIn';
import { useReduceMotion } from '../motion/useReduceMotion';
import { Chip, SectionHeader } from '../ui';
import { PressableScale } from '../ui/PressableScale';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { useFreeSpace } from '../expressive/HeroTiles';
import { usePasteLink } from '../transfers/QuickChips';
import { useSettingAccent } from './SettingBadge';
import { useTheme } from '../../context/ThemeContext';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { useSettings } from '../../context/SettingsContext';
import { useEngineActions, useEngineTelemetry } from '../../context/EngineContext';
import { washHex, type ExpressiveRoles } from '../../constants/expressivePalette';
import { formatBytes, formatSpeed } from '../../constants/format';
import { setHapticsEnabled } from '../../constants/haptics';
import { DEFAULT_QUICK_CONTROLS, DEFAULT_TABLET_QUICK_CONTROLS, QUICK_CONTROLS, QUICK_CONTROL_IDS, QUICK_GROUPS, type QuickControlId } from '../../constants/quickControls';
import { type } from '../../constants/theme';
import { PALETTE_PRESETS, presetSeeds } from '../../constants/themeM3';
import { boostBlockedReason } from '../../utils/boost';
import { ensureContrast } from '../../utils/color';
import { assistantPrefs, useAssistantPrefs } from '../../utils/prefs/assistantApp';
import { getBoostIntroSeen } from '../../utils/prefs/boostIntro';
import { STREAM_QUALITIES, useBrowserPrefs } from '../../utils/prefs/browser';
import { useCatchCopiedLinks } from '../../utils/prefs/clipboard';
import { useFeedAutomation } from '../../utils/prefs/feedAutomation';
import { setFinishedShelf, useFinishedShelf } from '../../utils/prefs/finishedShelf';
import { setMotionPrefs, useMotionPrefs } from '../../utils/prefs/motionPrefs';
import { setQuickControls, useQuickControls } from '../../utils/prefs/quickControls';
import { useSchedule } from '../../utils/prefs/schedule';
import { useUpdatePrefs } from '../../utils/prefs/update';
import { setSoundPrefs, useSoundPrefs } from '../../utils/sounds';
import { formatLimit } from '../../utils/speedLimits';
import { SPEED_TEST_USES, cancelSpeedTest, runSpeedTest, useSpeedTest } from '../../utils/speedTest';
import { pickSurprise } from '../../utils/surprise';

/** What a tile shows and does. With `on` it is a switch; without it, a button. */
interface Face {
  on?: boolean;
  /** The small line under the name. A switch without one says On or Off. */
  value?: string;
  title?: string;
  icon?: WaaverIconName;
  press: () => void;
}

const SWAP = LinearTransition.springify().damping(17).stiffness(320).mass(0.7);
const COME = ZoomIn.springify().damping(14).stiffness(320).mass(0.6);
const GO = ZoomOut.duration(120); // design-exception: a removed tile is gone before the next one slides into its place

function Tile({ id, face, onRemove, wide, height }: { id: QuickControlId; face: Face; onRemove?: () => void; wide?: boolean; height?: number }) {
  const { roles, dark, colors } = useTheme();
  const accent = useSettingAccent();
  const compact = useUiLayout() === 'compact';
  const r = roles as ExpressiveRoles;
  const on = face.on === true;
  // Dark mode: the plain palette roles. Light mode: on is a clear tint of the primary and off a faint one.
  const bg = on ? (dark ? r.aC : washHex(r.a, 0.5)) : dark ? r.s1 : washHex(r.a, 0.82);
  const fg = on ? (dark ? r.aCon : ensureContrast(r.ink, bg, 7)) : r.ink;
  const words = useMemo(() => makeWords(fg), [fg, colors]);
  const title = face.title ?? QUICK_CONTROLS[id].title;
  const value = face.value ?? (face.on ? 'On' : 'Off');
  return (
    <PressableScale
      style={[styles.tile, wide && styles.tileWide, compact && styles.tileCompact, height ? { height } : null, { backgroundColor: bg, borderRadius: on && !onRemove ? 36 : 22 }]} // design-exception: a control that is on turns into a pill
      haptic={onRemove || face.on !== undefined ? 'select' : 'tap'}
      onPress={onRemove ?? face.press}
      accessibilityRole={face.on !== undefined && !onRemove ? 'switch' : 'button'}
      accessibilityLabel={onRemove ? `Remove ${title}` : face.value ? `${title}, ${face.value}` : title}
      accessibilityState={face.on !== undefined && !onRemove ? { checked: face.on } : undefined}
    >
      {accent ? (
        <View style={[styles.circle, { backgroundColor: accent.bg }]}>
          <WaaverIcon name={face.icon ?? QUICK_CONTROLS[id].icon} size={20} color={accent.fg} selected={on} />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={words.title} numberOfLines={compact ? 1 : 2}>{title}</Text>
        <Text style={words.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{value}</Text>
      </View>
      {onRemove ? (
        // On the corner, outside the words, so a tile reads the same while it is edited.
        <View style={[styles.minus, { backgroundColor: r.ink }]}>
          <WaaverIcon name="minus" size={18} color={r.bg} />
        </View>
      ) : null}
    </PressableScale>
  );
}

interface LiveProps {
  id: QuickControlId;
  onRemove?: () => void;
  wide?: boolean;
  height?: number;
}

/** Pause all, or Resume all once nothing runs. Reads the list itself, so its ticks redraw this one tile only. */
function PauseTile(p: LiveProps) {
  const { telemetry, downloads } = useEngineTelemetry();
  const { pauseAll, resumeAll } = useEngineActions();
  const running =
    telemetry.torrents.filter((t) => t.state === 'DOWNLOADING' || t.state === 'SEEDING' || t.state === 'QUEUED').length +
    downloads.filter((d) => d.state === 'downloading' || d.state === 'queued').length;
  const paused = telemetry.torrents.filter((t) => t.state === 'PAUSED').length + downloads.filter((d) => d.state === 'paused').length;
  const face: Face =
    running === 0 && paused > 0
      ? { title: 'Resume all', icon: 'play', value: `${paused} paused`, press: () => void resumeAll() }
      : { value: running > 0 ? `${running} running` : '0 running', press: () => (running > 0 ? void pauseAll() : undefined) };
  return <Tile {...p} face={face} />;
}

function PasteTile(p: LiveProps) {
  const { paste, note } = usePasteLink();
  return <Tile {...p} face={{ value: note ?? 'Start now', press: () => void paste() }} />;
}

function SpeedTestTile(p: LiveProps) {
  const { phase, result, live } = useSpeedTest();
  const busy = phase === 'ping' || phase === 'down' || phase === 'up';
  const down = busy ? live.downBps : result?.downBps;
  const value = down ? formatSpeed(down) : busy ? 'Testing…' : phase === 'failed' ? 'No answer' : `Uses ${SPEED_TEST_USES}`;
  return <Tile {...p} face={{ value, icon: busy ? 'stop' : undefined, press: () => (busy ? cancelSpeedTest() : void runSpeedTest()) }} />;
}

function SpaceTile(p: LiveProps) {
  const router = useRouter();
  const fs = useFreeSpace();
  const value = fs ? formatBytes(fs.free) : fs === null ? 'Unknown' : 'Checking…';
  return <Tile {...p} face={{ value, press: () => router.push('/free-space' as never) }} />;
}

/** Controls that follow something that changes by itself. The rest come from useFaces. */
const LIVE = { pause: PauseTile, paste: PasteTile, speedtest: SpeedTestTile, space: SpaceTile } satisfies Partial<Record<QuickControlId, React.ComponentType<LiveProps>>>;
type LiveId = keyof typeof LIVE;

const PARALLEL = [1, 2, 3, 5, 8, 12] as const;

/** Every control that is a setting or a way to a screen, wired to the same store its own settings page uses. */
function useFaces(): Record<Exclude<QuickControlId, LiveId>, Face> {
  const router = useRouter();
  const m3 = useThemeM3();
  const { settings, updateSettings, setSpeedPreset } = useSettings();
  const { bandwidth: b, network: n, power: p, storage: s, appearance: a } = settings;
  const { lastLimit } = useQuickControls();
  const [browser, setBrowser] = useBrowserPrefs();
  const [updates, setUpdates] = useUpdatePrefs();
  const [schedule, setSchedule] = useSchedule();
  const [feeds, setFeeds] = useFeedAutomation();
  const [catching, setCatching] = useCatchCopiedLinks();
  const sounds = useSoundPrefs();
  const motion = useMotionPrefs();
  const shelf = useFinishedShelf();
  const assistant = useAssistantPrefs();

  const flip = (on: boolean, set: (next: boolean) => void): Face => ({ on, press: () => set(!on) });
  const open = (route: string, value: string): Face => ({ value, press: () => router.push(route as never) });
  const network = (patch: Partial<typeof n>) => updateSettings((prev) => ({ network: { ...prev.network, ...patch } }));
  const power = (patch: Partial<typeof p>) => updateSettings((prev) => ({ power: { ...prev.power, ...patch } }));
  const storage = (patch: Partial<typeof s>) => updateSettings((prev) => ({ storage: { ...prev.storage, ...patch } }));

  const limit = b.downloadPreset === 'CUSTOM' ? b.downloadLimitBytesPerSec : SPEED_PRESET_MAP[b.downloadPreset];
  const boostBlocked = boostBlockedReason(n) !== null;
  const { preset, oledMode } = m3.expressiveTheme;

  return {
    scan: open('/scan-qr', 'Camera'),
    inspect: open('/link-inspector', 'Look inside'),
    upnext: open('/up-next', 'The line'),
    stats: open('/stats', 'By day'),
    surprise: { value: 'Try one', press: () => router.push(pickSurprise().route as never) },
    shuffle: {
      value: PALETTE_PRESETS.find((x) => x.id === preset)?.label ?? 'Your own',
      press: () => {
        // A palette mixed by hand lives only in the theme, so a random one would wipe it: show the palettes instead.
        if (preset === 'custom') return router.push('/settings/interface' as never);
        const others = PALETTE_PRESETS.filter((x) => x.id !== preset);
        const next = others[Math.floor(Math.random() * others.length)].id;
        m3.setExpressiveTheme({ preset: next, seeds: { ...presetSeeds[next] } });
      },
    },

    limit: {
      on: limit > 0,
      value: limit > 0 ? formatLimit(limit) : 'Off',
      press: () => {
        if (limit > 0) {
          setQuickControls({ lastLimit: limit });
          setSpeedPreset('download', 'UNLIMITED');
        } else setSpeedPreset('download', 'CUSTOM', lastLimit);
      },
    },
    parallel: {
      value: b.maxActiveDownloads === 1 ? '1 torrent' : `${b.maxActiveDownloads} torrents`,
      press: () => {
        const maxActiveDownloads = PARALLEL.find((x) => x > b.maxActiveDownloads) ?? PARALLEL[0];
        updateSettings((prev) => ({ bandwidth: { ...prev.bandwidth, maxActiveDownloads } }));
      },
    },
    quality: {
      value: browser.streamQuality === 'ask' ? 'Ask me' : `${browser.streamQuality}p`,
      press: () => setBrowser({ streamQuality: STREAM_QUALITIES[(STREAM_QUALITIES.indexOf(browser.streamQuality) + 1) % STREAM_QUALITIES.length] }),
    },
    music: flip(browser.videoType === 'audio', (on) => setBrowser({ videoType: on ? 'audio' : 'video' })),
    wifi: flip(n.wifiOnly, (wifiOnly) => network({ wifiOnly })),
    vpn: flip(n.vpnOnly, (vpnOnly) => network({ vpnOnly })),
    boost: flip(n.boost.enabled && !boostBlocked, (enabled) => {
      // Its own page explains the mobile data cost once, and why it is blocked.
      if (boostBlocked || (enabled && !getBoostIntroSeen())) return router.push({ pathname: '/settings/speed', params: { focus: 'speed-boost' } } as never);
      updateSettings((prev) => ({ network: { ...prev.network, boost: { ...prev.network.boost, enabled } } }));
    }),
    seed: flip(n.seedOnMobileData, (seedOnMobileData) => network({ seedOnMobileData })),
    charging: flip(p.downloadOnlyWhileCharging, (downloadOnlyWhileCharging) => power({ downloadOnlyWhileCharging })),
    stopDone: flip(b.stopWhenDone, (stopWhenDone) => updateSettings((prev) => ({ bandwidth: { ...prev.bandwidth, stopWhenDone } }))),
    closeDone: flip(p.autoExitOnComplete, (autoExitOnComplete) => power({ autoExitOnComplete })),
    restart: flip(p.resumeAfterRestart, (resumeAfterRestart) => power({ resumeAfterRestart })),
    instant: flip(s.addWithoutAsking, (addWithoutAsking) => storage({ addWithoutAsking })),
    gallery: flip(s.hideFromGallery, (hideFromGallery) => storage({ hideFromGallery })),
    catch: flip(catching, setCatching),
    schedule: flip(schedule.enabled, (enabled) => setSchedule({ enabled })),
    feeds: flip(feeds.enabled, (enabled) => setFeeds({ enabled })),

    dark: flip(m3.isDark, (on) => m3.setExpressiveTheme({ mode: on ? 'dark' : 'light' })),
    black: flip(oledMode, (next) => m3.setExpressiveTheme({ oledMode: next })),
    sound: flip(sounds.enabled, (enabled) => setSoundPrefs({ enabled })),
    vibe: flip(a.vibration, (vibration) => {
      updateSettings((prev) => ({ appearance: { ...prev.appearance, vibration } }));
      setHapticsEnabled(vibration);
    }),
    anim: flip(motion.animations, (animations) => setMotionPrefs({ animations })),
    dock: flip(motion.dockShrink, (dockShrink) => setMotionPrefs({ dockShrink })),
    shelf: flip(shelf, setFinishedShelf),

    ads: flip(browser.adBlock, (adBlock) => setBrowser({ adBlock })),
    private: flip(browser.privateBrowsing, (privateBrowsing) => {
      if (privateBrowsing) return setBrowser({ privateBrowsing });
      // Some phones lose every sign-in when this goes off. Its own page asks first on those.
      void maglevEngine
        .browserPrivateIsolation()
        .then((r) => r.ok && !r.profiles)
        .catch(() => false)
        .then((ask) => (ask ? router.push('/settings/browser-privacy' as never) : setBrowser({ privateBrowsing: false })));
    }),
    darkPages: flip(browser.darkPages, (darkPages) => setBrowser({ darkPages })),
    desktop: flip(browser.desktopMode, (desktopMode) => setBrowser({ desktopMode })),
    update: flip(updates.updateAutoCheck, (updateAutoCheck) => setUpdates({ updateAutoCheck })),
    assistant: flip(assistant.enabled, (enabled) => assistantPrefs.update({ enabled })),
  };
}

/** The tiles at the top of Settings. While `editing`, a tap takes one out and the chips under them put more in.
 *  `wide` is the landscape tablet's column: it fills the height, with its own, longer list. */
export function QuickControls({ editing, wide = false, trailing }: { editing: boolean; wide?: boolean; /** Buttons beside the section's name. */ trailing?: React.ReactNode }) {
  const prefs = useQuickControls();
  const ids = wide ? prefs.tabletIds : prefs.ids;
  const save = (next: QuickControlId[]) => setQuickControls(wide ? { tabletIds: next } : { ids: next });
  const { expressive } = useTheme();
  const reduce = useReduceMotion();
  const faces = useFaces();
  // The tablet's starting list fills the column, up to seven rows, without scrolling. A list the person edited shows whole.
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const dockRoom = useDockClearance();
  const compact = useUiLayout() === 'compact';
  const untouched = wide && !editing && ids.join() === DEFAULT_TABLET_QUICK_CONTROLS.join();
  const room = height - insets.top - ABOVE_GRID - dockRoom + 10;
  const rows = Math.max(3, Math.min(WIDE_ROWS, Math.floor(room / (compact ? 62 : 68)))); // design-exception: the shortest tile and its gap
  const tileH = wide ? Math.round(Math.min(compact ? 70 : 90, Math.max(compact ? 50 : 56, room / rows - 10))) : undefined; // design-exception: tile height bounds
  const across = width * 0.4 >= 500 ? 3 : 2; // design-exception: three tiles need this much of the two-fifths column
  const shown = untouched ? ids.slice(0, rows * across) : ids;
  const rest = useMemo(() => QUICK_CONTROL_IDS.filter((id) => !ids.includes(id)), [ids]);
  if (!expressive || (ids.length === 0 && !editing && !trailing)) return null;
  const move = editing && !reduce;
  return (
    <View style={styles.section}>
      <SectionHeader title="Quick controls" trailing={trailing ? <View style={{ flexDirection: 'row' }}>{trailing}</View> : undefined} />
      {ids.length === 0 ? <EmptyNote /> : null}
      <PopIn>
        <View style={styles.grid}>
          {shown.map((id) => {
            const onRemove = editing ? () => save(ids.filter((x) => x !== id)) : undefined;
            const Live = id in LIVE ? LIVE[id as LiveId] : null;
            return (
              <Animated.View key={id} style={[styles.cell, wide && across === 3 && styles.cellThird]} layout={move ? SWAP : undefined} entering={move ? COME : undefined} exiting={move ? GO : undefined}>
                {Live ? <Live id={id} onRemove={onRemove} wide={wide} height={tileH} /> : <Tile id={id} face={faces[id as Exclude<QuickControlId, LiveId>]} onRemove={onRemove} wide={wide} height={tileH} />}
              </Animated.View>
            );
          })}
        </View>
      </PopIn>
      {editing ? (
        <View style={styles.more}>
          {QUICK_GROUPS.map((group) => {
            const inGroup = rest.filter((id) => QUICK_CONTROLS[id].group === group);
            if (inGroup.length === 0) return null;
            return (
              <View key={group} style={styles.section}>
                <SectionHeader title={group} />
                <View style={styles.chips}>
                  {inGroup.map((id) => (
                    <Chip key={id} label={QUICK_CONTROLS[id].title} icon="plus" onPress={() => save([...ids, id])} />
                  ))}
                </View>
              </View>
            );
          })}
          <View style={styles.chips}>
            <Chip label="Back to the first set" icon="undo" onPress={() => save([...(wide ? DEFAULT_TABLET_QUICK_CONTROLS : DEFAULT_QUICK_CONTROLS)])} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function EmptyNote() {
  const { colors } = useTheme();
  const words = useMemo(() => makeWords(colors.text), [colors]);
  return <Text style={words.value}>Nothing here yet. Tap one below to add it.</Text>;
}

/** The tablet column above the tiles: its title, the profile card and the section's name. */
const ABOVE_GRID = 240; // design-exception: measured height above the quick controls
const WIDE_ROWS = 7; // design-exception: rows of quick controls on a tablet

const styles = StyleSheet.create({
  section: { gap: 8 }, // design-exception: the same gap as every section on the page
  // Two equal columns that run to the card edges: each cell carries half the gap, the grid takes it back.
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }, // design-exception: half the tile gap
  cell: { width: '50%', padding: 5 }, // design-exception: half the tile gap each side
  cellThird: { width: '33.333%' },
  tile: { height: 76, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }, // design-exception: quick tile 76 high
  tileWide: { paddingHorizontal: 10 }, // design-exception: a little more room for words in the column
  tileCompact: { height: 56 }, // design-exception: compact quick tile 56 high
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, // design-exception: the same 40 circle as every setting
  text: { flex: 1, minWidth: 0 },
  minus: { position: 'absolute', top: -5, right: -5, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, // design-exception: remove badge, 26 circle on the tile's corner
  more: { gap: 18, marginTop: 10 }, // design-exception: space between the groups of controls to add
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, // design-exception: chip gap 8
});

/** Read when drawn, so a change of font reaches the tiles. */
const makeWords = (color: string) =>
  StyleSheet.create({
    title: { ...type.bodyStrong, fontSize: 16, lineHeight: 20, color }, // design-exception: tile title 16
    value: { ...type.body, fontSize: 13, lineHeight: 17, marginTop: 1, color }, // design-exception: tile state 13
  });
