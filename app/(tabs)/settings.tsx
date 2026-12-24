import { useThemeM3 } from '../../context/ThemeM3Provider';
import { setSoundPrefs, useSoundPrefs } from '../../utils/sounds';
import { setMotionPrefs, useMotionPrefs } from '../../utils/prefs/motionPrefs';
import { haptic, setHapticsEnabled } from '../../constants/haptics';
import { PopIn } from '../../components/motion/PopIn';
import { QuickToggles, type QuickToggle } from '../../components/settings/SettingsTiles';
import { soundPackName } from '../../utils/sounds/registry';
import { reportDockScroll } from '../../components/tabs/dockScroll';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Linking, NativeScrollEvent, NativeSyntheticEvent, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { maglevEngine } from 'maglev-engine';
import { useSettings } from '../../context/SettingsContext';
import { useTheme, SettingsTheme } from '../../context/ThemeContext';
import { useMaglevEngine as useEngine } from '../../context/EngineContext';
import { Banner, EDGES_NO_BOTTOM, IconButton, ListRow, Screen, SectionHeader, Toggle } from '../../components/ui';
import { PixelIconName } from '../../components/PixelIcon';
import { useSearchPrefs } from '../../utils/prefs/search';
import { scheduleSummary, useSchedule } from '../../utils/prefs/schedule';
import { feedAutomationSummary, useFeedAutomation } from '../../utils/prefs/feedAutomation';
import { useAssistantPrefs } from '../../utils/prefs/assistantApp';
import { useBrowserPrefs } from '../../utils/prefs/browser';
import { Card, formatLimit, friendlyPath } from '../../components/settings/SettingsParts';
import { spacing, type } from '../../constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../hooks/useResponsive';
import { audioCopy, banners, watchCopy } from '../../constants/copy';
import { useWatches } from '../../utils/watch/store';
import { useUpdatePrefs } from '../../utils/prefs/update';
import { useStatsPrefs } from '../../utils/stats/prefs';
import { useLinkDownloadPrefs } from '../../utils/prefs/linkDownloads';
import { useSubtitleSettings } from '../../components/subtitles-settings/useSubtitleSettings';
import { guideCopy } from '../../constants/guideCopy';
import { debridSettingsCopy } from '../../constants/debridSettingsCopy';
import { hubValue, useDebridAccounts } from '../../utils/debridAccounts';
import { debridOn } from '../../utils/debridAdd';
import { SettingsFocusProvider } from '../../components/settings/settingsFocus';
import { SETTINGS_INDEX } from '../../utils/settingsIndex';
import { StopWaaverDialog, StopWaaverRow } from '../../components/settings/StopWaaver';
import { SettingTone } from '../../components/settings/SettingBadge';
import { SettingsSearchField, SettingsSearchResults } from '../../components/settings/SettingsSearch';

const ACCENT_LABEL = {
  lime: 'Lime',
  cyan: 'Cyan',
  pink: 'Pink',
  orange: 'Orange',
  violet: 'Violet',
  blue: 'Blue',
  amber: 'Amber',
  mint: 'Mint',
} as const;
const MODE_LABEL = { oled: 'OLED', dim: 'Dim', light: 'Light', system: 'System' } as const;

interface RowSpec {
  icon: PixelIconName;
  title: string;
  value: string;
  route: string;
}

/** One settings row. Memoised so a telemetry tick or an unrelated change never re-renders the list. */
const SettingsRow = React.memo(function SettingsRow({ icon, title, value, route }: RowSpec) {
  const router = useRouter();
  const onPress = useCallback(() => router.push(`/settings/${route}` as never), [router, route]);
  return <ListRow icon={icon} title={title} value={value} onPress={onPress} />;
});

/** Stats row: opens the Stats screen, which lives outside /settings. The year card is shared from Stats itself. */
function StatsRow() {
  const keep = useStatsPrefs().keepStats;
  const router = useRouter();
  const onPress = useCallback(() => router.push('/stats' as never), [router]);
  return <ListRow icon="grid" title="Stats" value={keep ? 'Your downloads, by day' : 'Off'} onPress={onPress} />;
}

/** Debrid row: what Kotlin saved about the accounts, read again each time Settings comes into view. It makes no call to a service. */
function DebridRow() {
  const { settings } = useSettings();
  const { accounts, reload } = useDebridAccounts();
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  return <SettingsRow icon="cloud" title={debridSettingsCopy.rowTitle} value={hubValue(accounts, debridOn(settings.debrid))} route="debrid" />;
}

/** Storage row: the only row that reads the engine, kept apart so the rest of the list stays still. */
function StorageRow() {
  const { settings } = useSettings();
  const { storageStatus, defaultStoragePath } = useEngine();
  const folder = settings.downloadFolder?.displayName ?? friendlyPath(storageStatus?.path || defaultStoragePath);
  return <SettingsRow icon="folder" title="Storage" value={folder} route="storage" />;
}

/** Warning banners. Reads engine state itself, so engine ticks re-render only this block. */
function NeedsAttention() {
  const { permissionStatus, storageStatus, refreshPermissions, configWarning } = useEngine();
  const router = useRouter();
  const attention = useMemo(() => {
    const items: React.ReactElement[] = [];
    if (configWarning) {
      items.push(<Banner key="config" tone="warning" title={configWarning} />);
    }
    if (permissionStatus?.notifications === 'denied') {
      items.push(
        <Banner
          key="notif"
          tone="warning"
          title={banners.settings.notificationsOff.title}
          body={banners.settings.notificationsOff.body}
          actionLabel="Open settings"
          onAction={() => void Linking.openSettings()}
          actionBeside
        />,
      );
    }
    if (permissionStatus && !permissionStatus.batteryUnrestricted) {
      items.push(
        <Banner
          key="battery"
          tone="warning"
          title={banners.settings.batteryRestricted.title}
          actionLabel="Allow"
          onAction={() => void maglevEngine.openBatterySettings().then(refreshPermissions)}
        />,
      );
    }
    if (permissionStatus?.legacyStorage === 'denied') {
      items.push(
        <Banner
          key="legacy"
          tone="warning"
          title={banners.settings.legacyStorageDenied.title}
          body={banners.settings.legacyStorageDenied.body}
          actionLabel="Grant access"
          actionBeside
          onAction={() => void maglevEngine.requestLegacyStorage().then(refreshPermissions)}
        />,
      );
    }
    if (storageStatus?.safLost) {
      items.push(
        <Banner
          key="saf"
          tone="danger"
          title={banners.storage.folderAccessLost.title}
          body={banners.storage.folderAccessLost.body}
          actionLabel="Pick again"
          actionBeside
          onAction={() => router.push('/settings/storage')}
        />,
      );
    } else if (storageStatus?.fallback) {
      items.push(
        <Banner
          key="fallback"
          tone="info"
          title={banners.storage.appStorageFallback.title}
          body={banners.storage.appStorageFallback.body}
          actionLabel="Choose folder"
          actionBeside
          onAction={() => router.push('/settings/storage')}
        />,
      );
    }
    return items;
  }, [permissionStatus, storageStatus, refreshPermissions, configWarning, router]);

  if (attention.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title="Needs attention" />
      {attention}
    </View>
  );
}

const APP_VERSION = Constants.expoConfig?.version ?? '';

export default function SettingsIndex() {
  const { settings, updateSettings } = useSettings();
  const { colors, expressive } = useTheme();
  const m3 = useThemeM3();
  const darkOn = m3.isDark;
  const { permissionStatus } = useEngine();
  const [searchPrefs] = useSearchPrefs();
  const [schedule] = useSchedule();
  const [feedAuto] = useFeedAutomation();
  const assistant = useAssistantPrefs();
  const watches = useWatches();
  const [browserPrefs, setBrowserPrefs] = useBrowserPrefs();
  const [updatePrefs, setUpdatePrefs] = useUpdatePrefs();
  const [linkPrefs] = useLinkDownloadPrefs();
  const [subtitles] = useSubtitleSettings();
  const [query, setQuery] = useState('');
  const [stopOpen, setStopOpen] = useState(false);
  const router = useRouter();
  // A search result that points at a row on this tab (Stop Maglev) arrives as a focus param.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const focusTarget = useMemo(() => {
    const entry = focus ? SETTINGS_INDEX.find((e) => e.id === focus) : null;
    return entry ? { title: entry.title, section: entry.section } : null;
  }, [focus]);
  const contentRef = useRef<React.ComponentRef<typeof View>>(null);
  const clearFocus = useCallback(() => {
    try {
      router.setParams({ focus: undefined } as never);
    } catch {
      // The navigator is not mounted yet; the param only stops a second scroll on return.
    }
  }, [router]);
  // The result sits under the search box, and the rows are not shown while a query is typed, so leave search first.
  useEffect(() => {
    if (focus) setQuery('');
  }, [focus]);
  // Coming back from a result: empty field, no keyboard, so one Back press leaves as expected.
  useFocusEffect(
    useCallback(() => {
      setQuery('');
      Keyboard.dismiss();
    }, []),
  );
  const searching = query.trim().length > 0;
  const { bandwidth: b, network: n, power: p, appearance: a } = settings;

  // Strings only, so the memoised rows below see equal props until a value really changes.
  const limits =
    b.downloadLimitBytesPerSec <= 0 && b.uploadLimitBytesPerSec <= 0
      ? 'Unlimited'
      : `↓ ${formatLimit(b.downloadLimitBytesPerSec)} · ↑ ${formatLimit(b.uploadLimitBytesPerSec)}`;
  const power =
    p.batteryCutoffThreshold > 0
      ? `Pause below ${p.batteryCutoffThreshold}%`
      : p.downloadOnlyWhileCharging
        ? 'Charging only'
        : 'Off';
  const queue = `${b.maxActiveDownloads} at a time`;
  const presetName = m3.expressiveTheme.preset.charAt(0).toUpperCase() + m3.expressiveTheme.preset.slice(1);
  const interfaceValue = expressive ? `${presetName} · ${darkOn ? 'Dark' : 'Light'}` : `${MODE_LABEL[a.mode]} · ${ACCENT_LABEL[a.accent]}`;
  const network = n.wifiOnly ? 'Wi-Fi only' : 'Any network';
  const scheduling = scheduleSummary(schedule);
  const providers = `${searchPrefs.enabled.length} on`;
  const auto = feedAutomationSummary(feedAuto);

  const downloadsValue = linkPrefs.downloadParts === 1 ? '1 part' : `${linkPrefs.downloadParts} parts`;
  const alerts = permissionStatus?.notifications === 'granted' ? 'On' : 'Off';

  const soundPrefs = useSoundPrefs();
  const motion = useMotionPrefs();
  const quickItems: QuickToggle[] = [
    { key: 'dark', title: 'Dark mode', icon: 'moon', on: darkOn, onToggle: (on) => m3.setExpressiveTheme({ mode: on ? 'dark' : 'light' }) },
    { key: 'wifi', title: 'Wi-Fi only', icon: 'wifi', on: n.wifiOnly, onToggle: (wifiOnly) => updateSettings((prev) => ({ network: { ...prev.network, wifiOnly } })) },
    { key: 'ads', title: 'Ad blocking', icon: 'shield', on: browserPrefs.adBlock, onToggle: (adBlock) => setBrowserPrefs({ adBlock }) },
    { key: 'update', title: 'Updates', icon: 'download', on: updatePrefs.updateAutoCheck, onToggle: (updateAutoCheck) => setUpdatePrefs({ updateAutoCheck }) },
    { key: 'sound', title: 'Sounds', icon: 'alarm', on: soundPrefs.enabled, onToggle: (enabled) => setSoundPrefs({ enabled }) },
    {
      key: 'vibe',
      title: 'Vibration',
      icon: 'bell',
      on: a.vibration,
      onToggle: (vibration) => {
        updateSettings((prev) => ({ appearance: { ...prev.appearance, vibration } }));
        setHapticsEnabled(vibration);
        if (vibration) haptic('select');
      },
    },
    { key: 'anim', title: 'Animations', icon: 'surprise', on: motion.animations, onToggle: (animations) => setMotionPrefs({ animations }) },
    { key: 'dock', title: 'Dock shrink', icon: 'grid', on: motion.dockShrink, onToggle: (dockShrink) => setMotionPrefs({ dockShrink }) },
    { key: 'stats', title: 'Stats', icon: 'grid', on: false, onToggle: () => undefined, onOpen: () => router.push('/stats' as never), value: 'Your downloads' },
  ];
  const soundsOn = soundPrefs.enabled;
  const soundPack = soundPrefs.pack;
  const generalRows: RowSpec[] = [
    { icon: 'interface', title: 'Appearance', value: interfaceValue, route: 'interface' },
    { icon: 'assistant', title: 'Assistant', value: assistant.enabled ? 'Experimental · On' : 'Experimental · Off', route: 'assistant' },
    { icon: 'browser', title: 'Browser', value: browserPrefs.adBlock ? 'Ad blocking on' : 'Ad blocking off', route: 'browser' },
    { icon: 'bell', title: 'Notifications', value: alerts, route: 'notifications' },
    { icon: 'alarm', title: 'Sounds', value: soundsOn ? `${soundPackName(soundPack)} pack` : 'Off', route: 'sounds' },
    { icon: 'upload', title: 'Backup and restore', value: 'Settings and downloads', route: 'backup' },
  ];
  const findRows: RowSpec[] = [
    { icon: 'search', title: 'Search sources', value: providers, route: 'search-providers' },
    { icon: 'feeds', title: 'Auto-download', value: auto, route: 'feeds' },
    { icon: 'subtitles', title: 'Subtitles', value: subtitles.enabled ? 'On' : 'Off', route: 'subtitles' },
  ];
  const downloadsRow: RowSpec = { icon: 'arrow-down', title: 'Adding and finishing', value: downloadsValue, route: 'downloads' };
  const speedRow: RowSpec = { icon: 'bandwidth', title: 'Speed and sharing', value: `${limits} · ${queue}`, route: 'speed' };
  const videoSitesRow: RowSpec = {
    icon: 'file-video',
    title: 'Video sites',
    value:
      browserPrefs.videoType === 'audio'
        ? `Audio · ${audioCopy.qualities[browserPrefs.audioQuality]} · ${audioCopy.formats[browserPrefs.audioFormat]}`
        : `Video · ${browserPrefs.streamQuality === 'ask' ? 'Ask for quality' : `${browserPrefs.streamQuality}p`}`,
    route: 'video-sites',
  };
  const scheduleRow: RowSpec = { icon: 'schedule', title: 'Scheduling', value: scheduling, route: 'scheduling' };
  const watchRow: RowSpec = { icon: 'radar', title: watchCopy.rowTitle, value: watchCopy.rowValue(watches.length), route: 'watch' };
  const networkRows: RowSpec[] = [
    { icon: 'network', title: 'Network', value: network, route: 'network' },
    { icon: 'power', title: 'Power', value: power, route: 'power' },
  ];
  const tipsRow: RowSpec = { icon: 'card-text', title: guideCopy.title, value: guideCopy.rowValue, route: 'guide' };
  const appRows: RowSpec[] = [
    { icon: 'about', title: 'About', value: APP_VERSION, route: 'about' },
    { icon: 'download', title: 'Updates', value: updatePrefs.updateAutoCheck ? 'Checks daily' : 'Manual', route: 'updates' },
  ];

  const scrollRef = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  const { tablet } = useResponsive();
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    reportDockScroll(e.nativeEvent.contentOffset.y);
  }, []);
  const scrollToY = useCallback((y: number, animated: boolean) => scrollRef.current?.scrollTo({ y, animated }), []);

  return (
    <SettingTone.Provider value="settings">
    <SettingsTheme accent={null}>
    <Screen title={expressive ? undefined : 'SETTINGS'} edges={EDGES_NO_BOTTOM} contentStyle={styles.body}>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} overScrollMode="always" bounces
        ref={scrollRef}
        style={styles.body}
        onScroll={onScroll}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
      >
        {expressive ? (
          // The heading scrolls away with the page: once you are down the list the back button and title are not needed.
          <View style={[styles.pageHeader, styles.pageHeaderExpressive]}>
            {tablet ? null : <IconButton icon="back" bare onPress={() => router.navigate('/' as never)} accessibilityLabel="Go back" />}
            <Text style={[type.heading, styles.pageTitle, { color: colors.text }]} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>Settings</Text>
          </View>
        ) : null}
        <View ref={contentRef} collapsable={false} style={[styles.content, expressive && styles.contentExpressive, { paddingBottom: spacing.xxxl + insets.bottom }]}>
        <SettingsFocusProvider target={focusTarget} contentRef={contentRef} scrollTo={scrollToY} onDone={clearFocus}>
        <SettingsSearchField query={query} onChangeQuery={setQuery} />
        {searching ? (
          <SettingsSearchResults query={query} />
        ) : (
          <>
            <NeedsAttention />
            {expressive ? (
              <View style={styles.section}>
                <SectionHeader title="Quick controls" />
                <QuickToggles items={quickItems} />
              </View>
            ) : null}
            <PopIn index={1} grow={false}>
            <View style={styles.section}>
              <SectionHeader title="App" />
              <Card>
                {appRows.map((r) => (
                  <SettingsRow key={r.route} {...r} />
                ))}
                <StatsRow />
                <SettingsRow {...tipsRow} />
              </Card>
            </View>
            </PopIn>
            <PopIn index={2} grow={false}>
            <View style={styles.section}>
              <SectionHeader title="General" />
              <Card>
                {generalRows.map((r) => (
                  <SettingsRow key={r.route} {...r} />
                ))}
              </Card>
            </View>
            </PopIn>
            <PopIn index={3} grow={false}>
            <View style={styles.section}>
              <SectionHeader title="Finding things" />
              <Card>
                {findRows.map((r) => (
                  <SettingsRow key={r.route} {...r} />
                ))}
              </Card>
            </View>
            </PopIn>
            <PopIn index={4} grow={false}>
            <View style={styles.section}>
              <SectionHeader title="Waves" />
              <Card>
                <SettingsRow {...downloadsRow} />
                <SettingsRow {...videoSitesRow} />
                <DebridRow />
                <SettingsRow {...speedRow} />
                <StorageRow />
                <SettingsRow {...scheduleRow} />
                <SettingsRow {...watchRow} />
              </Card>
            </View>
            </PopIn>
            <PopIn index={5} grow={false}>
            <View style={styles.section}>
              <SectionHeader title="Network and power" />
              <Card>
                {networkRows.map((r) => (
                  <SettingsRow key={r.route} {...r} />
                ))}
              </Card>
            </View>
            </PopIn>
            <PopIn index={6} grow={false}>
            <View style={[styles.section, expressive ? styles.stopSection : null]}>
              {expressive ? <StopWaaverRow onPress={() => setStopOpen(true)} /> : (
                <Card>
                  <StopWaaverRow onPress={() => setStopOpen(true)} />
                </Card>
              )}
            </View>
            </PopIn>
          </>
        )}
        </SettingsFocusProvider>
        </View>
      </ScrollView>
      <StopWaaverDialog visible={stopOpen} onClose={() => setStopOpen(false)} />
    </Screen>
    </SettingsTheme>
    </SettingTone.Provider>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  // The back button, then one big word in the display face: the page's typographic poster, like the reference.
  pageHeader: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, gap: spacing.xs },
  // Expressive: the same 840 max width as every settings sub-page, so the header lines up with the cards.
  pageHeaderExpressive: { width: '100%', maxWidth: 840, alignSelf: 'center' },
  pageTitle: { fontSize: 34, lineHeight: 42 }, // design-exception: page title 34, the same as every other settings page
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  contentExpressive: { paddingHorizontal: spacing.xl, gap: spacing.xl, width: '100%', maxWidth: 840, alignSelf: 'center' },
  section: { gap: spacing.sm },
  stopSection: { marginTop: spacing.xxl },
});

export { ErrorBoundary } from '../../components/ErrorScreen';
