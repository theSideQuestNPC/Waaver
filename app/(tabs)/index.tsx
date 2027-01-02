import { formatBytes, formatSpeed } from '../../constants/format';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderBar } from '../../components/HeaderBar';
import { SurpriseSheet } from '../../components/add/SurpriseSheet';
import { HeroPager, SpeedTestTile, StorageTile, TodayTile } from '../../components/expressive/HeroTiles';
import { TicketStub, type TicketStubProps } from '../../components/expressive/TicketStub';
import { SailStripMemo as SailStrip } from '../../components/expressive/SailStrip';
import { useHeroTiles, visibleHeroTiles } from '../../utils/prefs/heroTiles';
import { useFinishedShelf } from '../../utils/prefs/finishedShelf';
import { PopIn } from '../../components/motion/PopIn';
import { HoldSheet, type HoldAction } from '../../components/transfers/HoldSheet';
import { PlainIconButtons } from '../../components/ui/IconButton';
import { heroTileRoles, type ExpressiveRoles } from '../../constants/expressivePalette';
import { FilterPills } from '../../components/FilterPills';
import { CARD_GAP, CARD_GAP_COMPACT, TransferCard } from '../../components/TransferCard';
import { DownloadCard } from '../../components/transfers/DownloadCard';
import { DebridCard } from '../../components/transfers/DebridCard';
import { useDebridActions } from '../../components/debrid/useDebridActions';
import { debridRemoveNote, type DebridRowActionKind } from '../../utils/debridCopy';
import { closeOpenSwipe } from '../../components/transfers/SwipeRow';
import { useDownloadActions } from '../../components/transfers/useDownloadActions';
import { FloatingActionButton } from '../../components/FloatingActionButton';
import { SpeedTelemetryHeader } from '../../components/SpeedTelemetryHeader';
import { BulkBar } from '../../components/transfers/BulkBar';
import { SubtitleSheet } from '../../components/subtitles/SubtitleSheet';
import { useSubtitleAvailability } from '../../components/subtitles/useSubtitleEntry';
import { useSubtitleStateVersion } from '../../components/subtitles/useSubtitleStates';
import { QuickActionsSheet } from '../../components/settings/QuickActionsSheet';
import { cardIconModel, type SubtitleTarget } from '../../components/subtitles/flow';
import { recallTarget, stateFor } from '../../components/subtitles/stateStore';
import { RefreshTrain, renderRefreshScroll } from '../../components/transfers/RefreshTrain';
import { WaveBand, WaveRefresh } from '../../components/transfers/WaveRefresh';
import { AddMenuSheet } from '../../components/add/AddMenuSheet';
import { reportDockScroll, setDockHidden } from '../../components/tabs/dockScroll';
import { TopFade } from '../../components/expressive/TopFade';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '../../components/motion/useReduceMotion';
import { useDockClearance } from '../../components/tabs/ExpressiveTabBar';
import { SPLIT_MIN_WIDTH } from '../../constants/layoutM3';
import { usePaneWidth } from '../../utils/prefs/paneWidth';
import { TabletPane, type PaneItem } from '../../components/layout/TabletPane';
import { useResponsive } from '../../hooks/useResponsive';
import { type StackPosition } from '../../components/transfers/ExpressiveCardFace';
import { setAddMenuOpen, useAddMenuOpen } from '../../components/add/addMenuStore';
import { ClearFinishedSheet } from '../../components/transfers/ClearFinishedSheet';
import { DeleteSheet } from '../../components/transfers/DeleteSheet';
import { playTorrentById } from '../../components/detail/playActions';
import { StopWaaverDialog } from '../../components/settings/StopWaaver';
import { TransfersMenuSheet } from '../../components/transfers/TransfersMenuSheet';
import { SortSheet } from '../../components/transfers/SortSheet';
import { TeachingEmptyState } from '../../components/transfers/TeachingEmptyState';
import { FILTERS, TransferFilter, countByFilter, debridMatchesFilter, downloadMatchesFilter, finishedTransfers, isHeldByFiles, magnetHash, matchesFilter, mergeTransfers, pinnedFirst, KIND_FILTERS, type KindFilter, sortTorrents, splitDebridChildren, type DebridRow, type TransferItem, groupWaves, waveGroupOf, type WaveEntry } from '../../components/transfers/model';
import { togglePin, usePins } from '../../utils/prefs/extras';
import { useRush } from '../../components/transfers/useRush';
import { QrSheet, type QrContent } from '../../components/transfers/QrSheet';
import { useKeepScreenOn } from '../../components/useKeepScreenOn';
import { buildMagnet } from '../../components/detail/magnet';
import { fileKind } from '../../utils/fileKind';
import { Button, EmptyBlock, IconButton, TextField } from '../../components/ui/index';
import { ProgressMotionContext, type ProgressMotion } from '../../components/ui/ProgressBar';
import { sameFields, steadyResolvingSecs } from '../../components/transfers/snapshots';
import { lowSpaceWarning, usableFreeOf, type LowSpaceWarning } from '../../components/transfers/lowSpace';
import { clockNow } from '../../components/transfers/messageBarModel';
import { guardReserveOf } from '../../components/transfers/freeSpace';
import { SPACE_RECHECK_MS } from '../../utils/useDownloadAdmission';
import { useForegroundPoll } from '../../utils/useForegroundPoll';
import { MessageBar, type Arrival } from '../../components/transfers/MessageBar';
import { useMessageBar } from '../../components/transfers/useMessageBar';
import { batchCanUndo, useVideoWork } from '../../components/transfers/useVideoWork';
import { WorkRows, filterRows, rowShown, useWorkRows } from '../../components/transfers/WorkRows';
import { TRAIN_MS } from '../../components/brand/BarTrain';
import { batchUndoWindowMs } from '../../utils/undoWindow';
import { BlockContextProvider, queueLimitOf, useActiveBlocks } from '../../utils/blocks/useActiveBlocks';
import * as DocumentPicker from 'expo-document-picker';
import { maglevEngine, openQuickShare, type DownloadSnapshot, type VideoQueue } from 'maglev-engine';
import { haptic } from '../../constants/haptics';
import { useEngineActions, useEngineState, useEngineTelemetry, type TransferTelemetry } from '../../context/EngineContext';
import { useSettings } from '../../context/SettingsContext';
import { PageTint, useTheme } from '../../context/ThemeContext';
import { ThemeColors, spacing, type } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { pickMainFile } from '../../utils/mainFile';
import { openWithHelp } from '../../utils/openFile';
import { takeNextShared } from '../../utils/shareQueue';
import type { DownloadAction } from '../../utils/downloadCopy';
import { BulkVerb, bulkSummary, selectionKey, splitSelection } from '../../utils/bulkSummary';
import { useSearchPrefs } from '../../utils/prefs/search';
import { TransferSort, loadTransferSort, saveTransferSort, useTransferNameLines } from '../../utils/prefs/transfers';
import { empty, messageBarCopy, notices, playCopy, queueCopy, transfersMenuCopy, wavesHomeCopy } from '../../constants/copy';
import { WavesTopBar } from '../../components/transfers/WavesTopBar';
import { WaveSectionHeader } from '../../components/transfers/WaveSectionHeader';
import { FinishedShelf, type ShelfEntry } from '../../components/transfers/FinishedShelf';
import { downloadCardGlyph, torrentCardGlyph } from '../../utils/cardIcon';
import { clipboardRoute, clipboardUsesCard } from '../../constants/clipboardCopy';
import { QuickChips, usePasteLink } from '../../components/transfers/QuickChips';
import { dismissClip, isDismissedClip } from '../../utils/prefs/clipboard';
import { openBrowser } from '../../utils/browser/openBrowser';

/** Classic wraps the list in the train's pull-to-refresh; Expressive hands the list a plain refresh control. */
function ListShell({ expressive, fade, fadeColor, onRefresh, children }: { expressive: boolean; fade: boolean; fadeColor?: string; onRefresh: () => Promise<unknown> | void; children: React.ReactNode }) {
  return expressive ? (
    <WaveRefresh onRefresh={onRefresh}>
      <View style={{ flex: 1 }}>
        {children}
        {fade ? <TopFade color={fadeColor} /> : null}
      </View>
    </WaveRefresh>
  ) : (
    <RefreshTrain onRefresh={onRefresh}>{children}</RefreshTrain>
  );
}
/** The hero's pages two tiles at a time, side by side. A last odd one takes the whole row. */
function pairUp(tiles: React.ReactElement[], pair: boolean): React.ReactNode[] {
  if (!pair) return tiles;
  const pages: React.ReactNode[] = [];
  for (let i = 0; i < tiles.length; i += 2) {
    pages.push(
      <View key={i} style={{ flexDirection: 'row' }}>
        {tiles.slice(i, i + 2).map((tile) => (
          <View key={tile.key} style={{ flex: 1 }}>
            {tile}
          </View>
        ))}
      </View>,
    );
  }
  return pages;
}
/** Page-wide paper behind the card's rounded top corners, so it joins the header. */
const TOP_FILL = 40; // design-exception: covers the card's top radius

/** The top of the page as a ticket: the tiles, a perforation, and the stub that rips off to pause, resume or paste. */
function HeroTicket({ roles, page, action, voyage, running, arrived, children }: { roles: ExpressiveRoles; page: string; action: TicketStubProps['action']; voyage: number; running: boolean; arrived: boolean; children: React.ReactNode }) {
  const r = heroTileRoles(roles);
  const { paste, note } = usePasteLink();
  const reduce = useReduceMotion();
  // Pausing never changes the height; swiping to a taller or shorter tile does, and the ticket glides there.
  const tall = useSharedValue(-1);
  const glide = useAnimatedStyle(() => (tall.value < 0 ? {} : { height: tall.value }));
  const settle = (h: number) => {
    tall.value = tall.value < 0 || reduce ? h : withTiming(h, { duration: 260 }); // design-exception: ticket resize
  };
  return (
    <View>
      <View style={{ backgroundColor: r.hero, overflow: 'hidden' }}>
        <Animated.View style={[{ overflow: 'hidden' }, glide]}>
          <View onLayout={(e) => settle(e.nativeEvent.layout.height)}>{children}</View>
        </Animated.View>
        <SailStrip progress={voyage} ink={r.heron} paper={r.hero} running={running} arrived={arrived} />
      </View>
      <TicketStub action={action} paste={{ label: note ?? 'Paste link', icon: 'clipboard', run: () => void paste() }} paper={r.hero} ink={r.heron} page={page} />
    </View>
  );
}
const Separator = () => <View style={{ height: useUiLayout() === 'compact' ? CARD_GAP_COMPACT : CARD_GAP }} />;
// Expressive: cards of one section sit a hair apart so they read as one list.
const GroupSeparator = ({ leadingItem, trailingItem }: { leadingItem?: { kind: string }; trailingItem?: { kind: string } }) => (
  <View style={{ height: leadingItem?.kind === 'section' || trailingItem?.kind === 'section' ? CARD_GAP : 3 }} />
);
const keyOfItem = (item: WaveEntry<TransferTelemetry>) => item.key;
const typeOfItem = (item: WaveEntry<TransferTelemetry>) => item.kind;
/**
 * Off: the list is re-sorted by live values (speed, progress), and FlashList's default anchoring
 * would scroll to follow whichever card was on top. FlatList never did that; neither does this.
 */
const NO_ANCHOR = { disabled: true } as const;

/** Space under the last card. It clears the floating add button. */
const LIST_END = 96;

/** How often free space is read while Transfers is on screen. */
const FREE_SPACE_EVERY_MS = 30_000;
/** A free-space reading is dropped after this many failed reads in a row, or once it is this old with no good read. */
const FREE_SPACE_MAX_FAILS = 3;
const FREE_SPACE_STALE_MS = 60_000;
// While the low-space banner shows, read as often as the add screens do so it clears soon after room comes back.
const FREE_SPACE_BANNER_EVERY_MS = SPACE_RECHECK_MS;

/** The arrival's line, rail and train last as long as the train's run (one glide, then standing at the dock), then the bar folds. */
const ARRIVAL_HOLD_MS = TRAIN_MS;

/** How long a "went in" toast without Undo stays; one with Undo stays for exactly what is left of the batch's window. */
const ADDED_TOAST_MS = 4000;
/** Less than this left of the batch's Undo window and the toast offers no Undo. */
const UNDO_TOAST_MIN_MS = 1000;

/** How far down the list may be scrolled and still count as at its top: the rows for links being added sit there. */
const AT_TOP_DP = 48;

/**
 * Tells Kotlin whether Transfers is what the person sees, so the adding progress, "Added …" and "N saved" notices
 * never repeat what the screen already shows (handbook/designs/message-bar.md). [shows] is false under another
 * filter, a name filter or a list scrolled down, since the rows and toasts may then be out of sight. Kotlin also
 * checks its process is in front, so a missed "false" never hides one, and it never skips a Needs you notice.
 */
function useTransfersOnScreen(shows: boolean) {
  useEffect(() => {
    const say = (state: string | null | undefined) => void maglevEngine.setTransfersOnScreen(shows && state === 'active').catch(() => {});
    say(AppState.currentState);
    const sub = AppState.addEventListener('change', say);
    return () => {
      sub.remove();
      void maglevEngine.setTransfersOnScreen(false).catch(() => {});
    };
  }, [shows]);
}

/**
 * Whether the move from the old Problems channel was told, for this app run: the native side gives the note once per
 * install, and this keeps a remount from asking again.
 */
let needsYouNoteAsked = false;

/**
 * The value as it was when the screen lost focus. Tabs stay mounted, so without this every
 * telemetry tick re-ran the list's filtering and sorting behind other tabs.
 */
function useHeldWhileBlurred<T>(value: T, focused: boolean): T {
  const held = useRef(value);
  if (focused) held.current = value;
  return held.current;
}

/** The row as the card shows it: the looking-for-peers time moves in steps, not every second. */
function steadyRow<T extends { resolvingSecs?: number | null }>(t: T): T {
  if (t.resolvingSecs == null) return t;
  const secs = steadyResolvingSecs(t.resolvingSecs);
  return secs === t.resolvingSecs ? t : { ...t, resolvingSecs: secs };
}

async function openStorageSettings() {
  try {
    await Linking.sendIntent('android.settings.INTERNAL_STORAGE_SETTINGS');
  } catch {
    await Linking.openSettings?.();
  }
}

export default function TransfersScreen() {
  const { colors, expressive, roles } = useTheme();
  // Expressive: the page below the hero wears a tint of the secondary colour.
  const pageBg = expressive ? colors.bg : undefined;
  // Text and icons that sit straight on that page use the secondary colour's own on-colour, so they stay readable.
  const pageInk = expressive ? colors.text : undefined;
  const reduceMotion = useReduceMotion();
  const dockClearance = useDockClearance();
  const styles = useMemo(() => makeStyles(colors, expressive, dockClearance), [colors, expressive, dockClearance]);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings } = useSettings();
  const [searchPrefs] = useSearchPrefs();
  const { telemetry: liveTelemetry, downloads: liveDownloads, debridJobs: liveJobs } = useEngineTelemetry();
  const { clipboardMagnet } = useEngineState();
  const {
    pauseTorrent,
    resumeTorrent,
    pauseAll,
    resumeAll,
    startQueued,
    resumeHeldNotice,
    deleteTorrent,
    removeTransfers,
    // The notice banner is drawn by the global toast host in the root layout; here we only raise notices.
    showNotice,
    clearClipboardMagnet,
    pauseDownload,
    resumeDownload,
    removeDownload,
    getFreeSpace,
    refreshTransfers,
  } = useEngineActions();
  // Starts the re-read at once; the train ends with it and never holds the list.
  const pullRefresh = useCallback(() => refreshTransfers(), [refreshTransfers]);
  const focused = useIsFocused();
  const downloadActions = useDownloadActions();
  const subtitleAvail = useSubtitleAvailability();
  const subtitleVersion = useSubtitleStateVersion();
  const [subtitleTarget, setSubtitleTarget] = useState<SubtitleTarget | null>(null);
  const onCardSubtitles = useCallback((ownerKey: string) => {
    const t = recallTarget(ownerKey);
    if (t) setSubtitleTarget(t);
  }, []);
  const onTorrentSubtitles = useCallback((id: string) => onCardSubtitles(`t:${id}`), [onCardSubtitles]);
  const onDownloadSubtitles = useCallback((id: string) => onCardSubtitles(`d:${id}`), [onCardSubtitles]);
  // The card icon needs the switch on and a source on, like every other entry point; the stored state does the rest.
  const subtitleIcon = useCallback(
    (ownerKey: string) => (subtitleAvail.master && subtitleAvail.sourcesOn > 0 ? cardIconModel(stateFor(ownerKey), Date.now()) : null),
    // The version changes when any subtitle state is written.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subtitleAvail, subtitleVersion],
  );
  const telemetry = useHeldWhileBlurred(liveTelemetry, focused);
  const downloads = useHeldWhileBlurred(liveDownloads, focused);
  const jobs = useHeldWhileBlurred(liveJobs, focused);
  const debrid = useDebridActions();
  // A debrid job is one row: the link downloads it started are folded into it, and only the rest stay rows of their own.
  const { rows: debridRows, plain: plainDownloads } = useMemo(() => splitDebridChildren(jobs, downloads), [jobs, downloads]);
  // The debrid row whose Remove sheet is open (from a swipe or its Remove button).
  const [removeJobId, setRemoveJobId] = useState<string | null>(null);
  const removeRow = useMemo(() => debridRows.find((r) => r.job.id === removeJobId) ?? null, [debridRows, removeJobId]);

  const [sort, setSort] = useState<TransferSort>(loadTransferSort);
  const [filter, setFilter] = useState<TransferFilter>('all');
  // An optional `filter` route param (from assistant links) is applied once, then cleared.
  const { filter: filterParam } = useLocalSearchParams<{ filter?: string }>();
  useEffect(() => {
    if (typeof filterParam !== 'string' || !filterParam) return;
    const wanted = FILTERS.find((f) => f.id === filterParam);
    if (wanted) setFilter(wanted.id);
    router.setParams({ filter: undefined });
  }, [filterParam, router]);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<any>(null);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const quickActionsRef = useRef<any>(null);
  const [stopOpen, setStopOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [clearOpen, setClearOpen] = useState(false);

  const all = telemetry.torrents;
  const hasDownloading = all.some((t) => t.state === 'DOWNLOADING') || downloads.some((d) => d.state === 'downloading');
  const cruising = focused && hasDownloading;
  // Link downloads obey the same filters and name filter as torrents, and share one sorted list with them.
  // Narrowing by what the file is, on top of the state chips. A kind with nothing left switches itself off.
  const [wantedKind, setKind] = useState<KindFilter | null>(null);
  const kindCounts = useMemo(() => {
    // Torrents counts transfers, whatever is inside them; the others count by the main file's type.
    const out: Record<KindFilter, number> = { torrent: all.length, video: 0, audio: 0, doc: 0, app: 0 };
    const names = [...all.map((t) => t.mainFile || t.name), ...plainDownloads.map((d) => d.name), ...debridRows.map((r) => r.job.name)];
    for (const name of names) {
      const k = fileKind(name);
      if (KIND_FILTERS.some((f) => f.id === k)) out[k as KindFilter] += 1;
    }
    return out;
  }, [all, plainDownloads, debridRows]);
  const kind = wantedKind && kindCounts[wantedKind] > 0 ? wantedKind : null;
  const ofKind = useCallback((name: string, torrent = false) => !kind || (kind === 'torrent' ? torrent : fileKind(name) === kind), [kind]);

  const shownDownloads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plainDownloads.filter((d) => downloadMatchesFilter(d, filter) && (!q || d.name.toLowerCase().includes(q)) && ofKind(d.name));
  }, [plainDownloads, filter, query, ofKind]);
  const shownDebrid = useMemo(() => {
    const q = query.trim().toLowerCase();
    return debridRows.filter((r) => debridMatchesFilter(r, filter) && (!q || r.job.name.toLowerCase().includes(q)) && ofKind(r.job.name));
  }, [debridRows, filter, query, ofKind]);
  // The card buttons run the same handlers as the download page. "Paste new link" opens the page.
  const onDownloadAction = useCallback((d: DownloadSnapshot, action: DownloadAction) => downloadActions.run(d, action), [downloadActions]);
  const selectionMode = selectedIds.size > 0;
  useEffect(() => {
    setDockHidden(selectionMode && focused);
    return () => setDockHidden(false);
  }, [selectionMode, focused]);
  const finished = useMemo(() => finishedTransfers(all, plainDownloads, debridRows), [all, plainDownloads, debridRows]);
  const finishedCount = finished.torrents.length + finished.downloads.length + finished.debrid.length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = all.filter((t) => matchesFilter(t, filter) && (!q || t.name.toLowerCase().includes(q)) && ofKind(t.mainFile || t.name, true));
    return sortTorrents(filtered, sort);
  }, [all, filter, query, sort, ofKind]);

  const anyRunning = useMemo(
    () =>
      all.some((t) => t.state === 'DOWNLOADING' || t.state === 'SEEDING' || t.state === 'QUEUED') ||
      downloads.some((d) => d.state === 'downloading' || d.state === 'queued'),
    [all, downloads],
  );
  const anyPaused = useMemo(
    () => all.some((t) => t.state === 'PAUSED') || downloads.some((d) => d.state === 'paused'),
    [all, downloads],
  );
  // Changes only when the list crosses the line, so scrolling doesn't re-render the screen.
  const [atTop, setAtTop] = useState(true);
  const onListScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setAtTop(e.nativeEvent.contentOffset.y <= AT_TOP_DP);
    reportDockScroll(e.nativeEvent.contentOffset.y);
  }, []);
  useTransfersOnScreen(focused && filter === 'all' && !query.trim() && atTop);
  useKeepScreenOn(focused && (all.some((t) => t.state === 'DOWNLOADING') || downloads.some((d) => d.state === 'downloading')), 'waves');

  // Someone who had blocked the old Problems channel hears once where those notices went now, with the way to mute it.
  useEffect(() => {
    if (!focused || needsYouNoteAsked) return;
    needsYouNoteAsked = true;
    void maglevEngine.takeNeedsYouNote().then((tell) => {
      if (!tell) return;
      showNotice(
        {
          message: messageBarCopy.notices.needsYou,
          actionLabel: messageBarCopy.openSettings,
          onAction: () => void maglevEngine.openNotificationSettings('problems'),
        },
        8000,
      );
    });
  }, [focused, showNotice]);

  // A batch or playlist where everything went in gets one toast, never a box; seen adding on the bar, it gets the train.
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const addingVisibleRef = useRef(false);
  // The toast's Undo goes through the same path as the bar's and the row's, so it says how it went.
  const undoRef = useRef<(id: string) => Promise<void>>(async () => {});
  const onAllAdded = useCallback(
    (q: VideoQueue, sawItAdding: boolean, endedInView: boolean, othersAdding: boolean) => {
      const now = Date.now();
      // The toast offers Undo for exactly what is left of the batch's window, and not at all when less than a second
      // is left: an Undo that ends before it can be tapped, or outlives the window, only ends in a refusal.
      const undoLeft = batchCanUndo(q, now) ? (q.createdAt as number) + batchUndoWindowMs() - now : 0;
      const canUndo = undoLeft >= UNDO_TOAST_MIN_MS;
      // One that ended out of sight with nothing left to undo was told by its notification (or by nobody asking):
      // a late toast for it would be news twice. One that ended between two reads while Transfers stayed in front
      // may have had its notice skipped for the screen, so the toast says it even though no read saw it adding.
      if (!sawItAdding && !canUndo && !endedInView) return;
      showNotice(
        canUndo
          ? {
              message: messageBarCopy.notices.added(q.total, !!q.batch),
              actionLabel: messageBarCopy.undo,
              onAction: () => void undoRef.current(q.id),
              expiresAt: now + undoLeft,
            }
          : { message: messageBarCopy.notices.added(q.total, !!q.batch) },
        canUndo ? undoLeft : ADDED_TOAST_MS,
      );
      // With Remove animations on the arrival still shows: the line with its check and the full rail, with no train.
      // Not while another batch is still adding: "All 8 links added" and a full rail would stand over its count.
      if (sawItAdding && !othersAdding && addingVisibleRef.current) setArrival({ id: Date.now(), label: messageBarCopy.arrived(q.total, !!q.batch) });
    },
    [showNotice],
  );
  // A swipe on the arrival's line ends it there: the train stops and the bar shows what else holds, or folds. It gives
  // no Undo of its own: the batch's "Added" toast already says it, and its Undo (of the batch) must keep its place.
  const dismissArrival = useCallback(() => setArrival(null), []);
  useEffect(() => {
    if (!arrival) return;
    const timer = setTimeout(() => setArrival(null), ARRIVAL_HOLD_MS);
    return () => clearTimeout(timer);
  }, [arrival]);
  const work = useVideoWork(onAllAdded);
  undoRef.current = work.undo;
  const allWorkRows = useWorkRows(work);
  const workRows = useMemo(() => filterRows(allWorkRows, filter, query), [allWorkRows, filter, query]);
  // The pills count the work rows too, so a failed shared video under Errors shows in that count and in All.
  const counts = useMemo(() => {
    const c = countByFilter(all, plainDownloads, debridRows);
    for (const f of FILTERS) c[f.id] += allWorkRows.filter((r) => rowShown(r.working, f.id)).length;
    return c;
  }, [all, plainDownloads, debridRows, allWorkRows]);

  const nothingHere = all.length === 0 && downloads.length === 0 && debridRows.length === 0 && allWorkRows.length === 0;
  const noTransfers = all.length === 0 && downloads.length === 0 && debridRows.length === 0;

  // Why transfers are held: one list for the banner and every card's line.
  const activeBlocks = useActiveBlocks();
  const queueLimit = queueLimitOf(settings.bandwidth.maxActiveDownloads);
  const blockCtx = useMemo(() => ({ blocks: activeBlocks, queueLimit }), [activeBlocks, queueLimit]);
  const hasUnfinished = useMemo(
    () => all.some((t) => !t.finished) || downloads.some((d) => d.state !== 'finished') || debridRows.some((r) => r.job.phase !== 'done'),
    [all, downloads, debridRows],
  );
  const hasSeedEligible = useMemo(() => all.some((t) => t.finished || t.state === 'SEEDING' || t.state === 'COMPLETED'), [all]);

  // Low-space banner. Free space and what unfinished downloads still need are read at the same
  // moment, so the numbers agree with each other (and the text changes every 30 s, not every tick).
  // Read again when the unfinished set changes. Free space never read shows nothing; a failed read keeps the last one.
  const [lowSpace, setLowSpace] = useState<LowSpaceWarning | null>(null);
  const bannerShownRef = useRef(false);
  bannerShownRef.current = lowSpace !== null;
  // Link downloads count too: see pendingNeedOf for which states and sizes.
  const allRef = useRef(all);
  allRef.current = all;
  const downloadsRef = useRef(downloads);
  downloadsRef.current = downloads;
  // The last good free-space reading, kept across failed reads (see read below).
  const lastFree = useRef<{ free: number; reserve: number; at: number; fails: number } | null>(null);
  const unfinishedKey = useMemo(
    () =>
      [...all.filter((t) => !t.finished).map((t) => t.id), ...downloads.filter((d) => d.state !== 'finished').map((d) => `d:${d.id}`)].join(','),
    [all, downloads],
  );
  const unfinishedKeyRef = useRef(unfinishedKey);
  unfinishedKeyRef.current = unfinishedKey;

  useEffect(() => {
    if (!unfinishedKey) {
      lastFree.current = null;
      bannerShownRef.current = false;
      setLowSpace((cur) => (cur === null ? cur : null));
    }
  }, [unfinishedKey]);

  const readFreeSpace = useCallback(
    async (isAlive: () => boolean) => {
      /*
       * A read that failed, or gave no free space, works on with the last good reading: clearing the warning for one
       * read would make the storage item leave and come back, and with it the bar. The warning is still worked out
       * again from that reading and the downloads now, so a download that finished or was removed clears it (the
       * storage item can't be swiped away, so a stale one would stay). A reading is dropped after a few failed reads
       * in a row or once it is a minute old: then the warning goes, as free space is unknown.
       */
      const apply = (good: { free: number; reserve: number } | null) => {
        if (!isAlive() || !unfinishedKeyRef.current) return;
        const at = clockNow();
        const prev = lastFree.current;
        if (good) lastFree.current = { ...good, at, fails: 0 };
        else if (prev) {
          const fails = prev.fails + 1;
          lastFree.current = fails >= FREE_SPACE_MAX_FAILS || at - prev.at >= FREE_SPACE_STALE_MS ? null : { ...prev, fails };
        }
        const l = lastFree.current;
        const next = l ? lowSpaceWarning(l.free, allRef.current, downloadsRef.current, l.reserve) : null;
        bannerShownRef.current = next !== null;
        setLowSpace((cur) => {
          if (cur === next) return cur;
          if (cur && next && sameFields(cur, next)) return cur;
          return next;
        });
      };
      try {
        const res = await getFreeSpace();
        if (!isAlive() || !unfinishedKeyRef.current) return;
        if (!res.ok) return apply(null);
        const free = usableFreeOf(res);
        // The line named is the storage guard's own reserve, from the total of the volume the guard reads.
        apply(free === null ? null : { free, reserve: guardReserveOf(res) });
      } catch {
        apply(null);
      }
    },
    [getFreeSpace],
  );

  useForegroundPoll(readFreeSpace, {
    enabled: focused && unfinishedKey.length > 0,
    intervalMs: () => (bannerShownRef.current ? FREE_SPACE_BANNER_EVERY_MS : FREE_SPACE_EVERY_MS),
    resetKey: unfinishedKey,
  });

  const clipboardIsNew = useMemo(() => {
    if (!clipboardMagnet || isDismissedClip(clipboardMagnet)) return false;
    const hash = magnetHash(clipboardMagnet);
    return !(hash && all.some((t) => t.id.toLowerCase() === hash));
  }, [clipboardMagnet, all]);

  // Drop selections that no longer exist (deleted or removed elsewhere).
  useEffect(() => {
    if (selectedIds.size === 0) return;
    const live = new Set([...all.map((t) => selectionKey('t', t.id)), ...plainDownloads.map((d) => selectionKey('d', d.id)), ...debridRows.map((r) => selectionKey('b', r.job.id))]);
    const next = new Set([...selectedIds].filter((key) => live.has(key)));
    if (next.size !== selectedIds.size) setSelectedIds(next);
  }, [all, plainDownloads, debridRows, selectedIds]);

  // The tab bar stays mounted and visible during selection. The bulk bar sits above it (the screen
  // ends where the tab bar begins), so no hide/show happens under the finger while a tap lands.
  // Hiding it used to re-show the bar in the same frame as the Pause tap, and the follow-up touch
  // reached the Search tab.

  // Android Back leaves selection mode before anything else.
  useEffect(() => {
    if (!selectionMode) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setSelectedIds(new Set());
      return true;
    });
    return () => sub.remove();
  }, [selectionMode]);

  const exitSelection = useCallback(() => setSelectedIds(new Set()), []);
  // Selection keys carry the kind ("t:" torrent, "d:" link download) so the two id spaces never collide.
  const toggleSelected = useCallback((key: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
  const startSelection = useCallback((id: string) => {
    haptic('select');
    setSelectedIds((prev) => (prev.has(selectionKey('t', id)) ? prev : new Set(prev).add(selectionKey('t', id))));
  }, []);
  const startDownloadSelection = useCallback((id: string) => {
    haptic('select');
    setSelectedIds((prev) => (prev.has(selectionKey('d', id)) ? prev : new Set(prev).add(selectionKey('d', id))));
  }, []);
  const startDebridSelection = useCallback((id: string) => {
    haptic('select');
    setSelectedIds((prev) => (prev.has(selectionKey('b', id)) ? prev : new Set(prev).add(selectionKey('b', id))));
  }, []);
  // Expressive: holding a card opens a sheet of figures and actions, so a hold never competes with scrolling.
  const [quick, setQuickRaw] = useState<{ kind: 't' | 'd' | 'b'; id: string } | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const setQuick = useCallback((q: { kind: 't' | 'd' | 'b'; id: string }) => {
    setQuickRaw(q);
    setQuickOpen(true);
  }, []);
  const holdTorrent = useCallback((id: string) => (expressive ? (haptic('select'), setQuick({ kind: 't', id })) : startSelection(id)), [expressive, startSelection, setQuick]);
  const holdDownload = useCallback((id: string) => (expressive ? (haptic('select'), setQuick({ kind: 'd', id })) : startDownloadSelection(id)), [expressive, startDownloadSelection, setQuick]);
  const holdDebrid = useCallback((id: string) => (expressive ? (haptic('select'), setQuick({ kind: 'b', id })) : startDebridSelection(id)), [expressive, startDebridSelection, setQuick]);
  const selectableCount = visible.length + shownDownloads.length + shownDebrid.length;
  const selectAll = useCallback(() => {
    setSelectedIds((prev) =>
      prev.size === selectableCount
        ? new Set()
        : new Set([
            ...visible.map((t) => selectionKey('t', t.id)),
            ...shownDownloads.map((d) => selectionKey('d', d.id)),
            ...shownDebrid.map((r) => selectionKey('b', r.job.id)),
          ]),
    );
  }, [visible, shownDownloads, shownDebrid, selectableCount]);

  // A tablet opens a transfer in the panel on the right; a phone opens its page.
  const { tablet, width: windowWidth } = useResponsive();
  const split = expressive && tablet;
  const wide = split && windowWidth >= SPLIT_MIN_WIDTH;
  const draggedPane = usePaneWidth(windowWidth);
  const paneWidth = wide ? draggedPane : Math.min(520, Math.round(windowWidth * 0.75));
  const [detail, setDetail] = useState<PaneItem | null>(null);
  const [heroHeight, setHeroHeight] = useState(0);
  const closeDetail = useCallback(() => setDetail(null), []);
  const openDetail = useCallback(
    (kind: PaneItem['kind'], id: string) => {
      if (split) setDetail({ kind, id });
      else router.push({ pathname: kind === 't' ? '/torrent/[id]' : kind === 'd' ? '/download/[id]' : '/debrid/[id]', params: { id } });
    },
    [split, router],
  );
  useFocusEffect(
    useCallback(() => {
      if (!detail) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        setDetail(null);
        return true;
      });
      return () => sub.remove();
    }, [detail]),
  );

  const onCardPress = useCallback(
    (id: string) => {
      if (selectionMode) toggleSelected(selectionKey('t', id));
      else openDetail('t', id);
    },
    [selectionMode, toggleSelected, openDetail],
  );
  const onDownloadPress = useCallback(
    (id: string) => {
      if (selectionMode) toggleSelected(selectionKey('d', id));
      // A tap on a link-download card opens its page.
      else openDetail('d', id);
    },
    [selectionMode, toggleSelected, openDetail],
  );
  const onDebridPress = useCallback(
    (id: string) => {
      if (selectionMode) toggleSelected(selectionKey('b', id));
      else openDetail('b', id);
    },
    [selectionMode, toggleSelected, openDetail],
  );
  const onDebridAction = useCallback(
    (row: DebridRow, kind: DebridRowActionKind) => {
      void debrid.run(row, kind);
    },
    [debrid],
  );
  const onResumeAnyway = useCallback(
    (id: string) => {
      void maglevEngine.resumeAnyway(id).then((res) => {
        if (!res.ok) showNotice({ message: res.debugMessage || notices.common.retryFailed });
        else if (res.held) resumeHeldNotice(res.forOthers);
      });
    },
    [showNotice, resumeHeldNotice],
  );
  // A finished card's Open: the main file when there is one clear choice, else the detail screen (several videos).
  const onOpenTorrent = useCallback(
    (id: string) => {
      const toDetail = () => router.push({ pathname: '/torrent/[id]', params: { id } });
      void maglevEngine
        .getDetail(id)
        .then((res) => {
          const main = res.ok ? pickMainFile(res.files).main : null;
          if (!main) return toDetail();
          return openWithHelp(() => maglevEngine.openFile(id, main.index), { showNotice, showFolder: () => maglevEngine.openFolder(id) }).then(() => undefined);
        })
        .catch(toDetail);
    },
    [router, showNotice],
  );
  // Play on a card: the file list is fetched, the largest video or audio file is picked, then it opens or streams.
  const playListRef = useRef(all);
  playListRef.current = all;
  const onPlay = useCallback(
    (id: string) => {
      const t = playListRef.current.find((x) => x.id === id);
      if (!t) return;
      void playTorrentById(id, t, () => resumeTorrent(id)).then((res) => {
        if (!res.ok) showNotice({ message: res.message || playCopy.failed });
        else if (res.resumed) showNotice({ message: playCopy.resumedToPlay });
      });
    },
    [resumeTorrent, showNotice],
  );
  const onPause = useCallback((id: string) => void pauseTorrent(id), [pauseTorrent]);
  const onResume = useCallback((id: string) => void resumeTorrent(id), [resumeTorrent]);
  // Swipe left and the Remove accessibility action: out of the list now, files kept, "Removed . Undo" for 5 seconds.
  const onSwipeRemove = useCallback((id: string) => removeTransfers([id], []), [removeTransfers]);
  const onSwipeRemoveDownload = useCallback((id: string) => removeTransfers([], [id]), [removeTransfers]);
  const swipeEnabled = settings.appearance.swipeActions;
  const showFileIcons = settings.appearance.showFileIcons;
  const [nameLines] = useTransferNameLines();
  // Clear the no_peers tag so the torrent looks for peers again.
  const onKeepTrying = useCallback(
    (id: string) => {
      void maglevEngine.setHealth(id, '').then((res) => {
        if (!res.ok) showNotice({ message: res.debugMessage || notices.common.retryFailed });
      });
    },
    [showNotice],
  );

  const changeSort = useCallback((next: TransferSort) => {
    setSort(next);
    saveTransferSort(next);
  }, []);

  const bulk = useCallback(
    async (
      verb: BulkVerb,
      torrentFn: (id: string) => Promise<boolean>,
      downloadFn: (id: string) => Promise<boolean>,
      skipTorrent?: (id: string) => boolean,
      debridFn?: (row: DebridRow) => Promise<boolean>,
    ) => {
      const { torrents: allTIds, downloads: dIds, debrid: bIds } = splitSelection(selectedIds);
      // Pause and resume reach only a job's files: a job with none still open (it waits on the service) is left out,
      // so it neither counts as done nor as failed.
      const touches = (r: DebridRow) => verb === 'Deleted' || r.children.some((d) => d.state !== 'finished');
      const bRows = debridFn ? debridRows.filter((r) => bIds.includes(r.job.id) && touches(r)) : [];
      const tIds = skipTorrent ? allTIds.filter((id) => !skipTorrent(id)) : allTIds;
      // Leave selection after the press has fully finished, never inside the onPress frame.
      setTimeout(exitSelection, 0);
      const results = await Promise.all([
        ...tIds.map((id) => torrentFn(id).catch(() => false)),
        ...dIds.map((id) => downloadFn(id).catch(() => false)),
        ...bRows.map((r) => debridFn!(r).catch(() => false)),
      ]);
      // One notice for the whole action. It replaces the per-row "Couldn't pause X" notices.
      const summary = bulkSummary(verb, results);
      if (summary) showNotice({ message: summary });
    },
    [selectedIds, exitSelection, showNotice, debridRows],
  );
  const selectedBytes = useMemo(
    () =>
      all.reduce((sum, t) => (selectedIds.has(selectionKey('t', t.id)) ? sum + (t.heldBytes ?? t.downloadedBytes) : sum), 0) +
      plainDownloads.reduce((sum, d) => (selectedIds.has(selectionKey('d', d.id)) ? sum + d.downloaded : sum), 0) +
      debridRows.reduce((sum, r) => (selectedIds.has(selectionKey('b', r.job.id)) ? sum + r.children.reduce((n, d) => n + d.downloaded, 0) : sum), 0),
    [all, plainDownloads, debridRows, selectedIds],
  );
  // Only downloads that failed before their first byte are known to have no file. Zero bytes on anything else may still be a preallocated or partial file.
  const selectedNoFiles = useMemo(() => {
    const { torrents, downloads, debrid } = splitSelection(selectedIds);
    if (torrents.length || debrid.length || !downloads.length) return false;
    return downloads.every((id) => {
      const d = plainDownloads.find((x) => x.id === id);
      return d != null && (d.state === 'error' || d.state === 'needs_link') && d.downloaded <= 0;
    });
  }, [selectedIds, plainDownloads]);
  // With exactly one card selected, the bar above Pause, Resume and Delete shows its whole name.
  const selectedName = useMemo(() => {
    if (selectedIds.size !== 1) return null;
    const { torrents: [tId], downloads: [dId], debrid: [bId] } = splitSelection(selectedIds);
    const name =
      tId !== undefined ? all.find((t) => t.id === tId)?.name : dId !== undefined ? plainDownloads.find((d) => d.id === dId)?.name : debridRows.find((r) => r.job.id === bId)?.job.name;
    return name || null;
  }, [selectedIds, all, plainDownloads, debridRows]);
  // The bar floats over the list and grows with that name, so the list's end clears whatever height it has.
  const [bulkBarHeight, setBulkBarHeight] = useState(0);
  const listContentStyle = useMemo(
    () => (selectionMode && bulkBarHeight + spacing.lg > LIST_END ? [styles.listContent, { paddingBottom: bulkBarHeight + spacing.lg }] : styles.listContent),
    [selectionMode, bulkBarHeight, styles.listContent],
  );
  const confirmDelete = useCallback(
    (deleteFiles: boolean) => {
      setDeleteOpen(false);
      if (deleteFiles) {
        void bulk('Deleted', (id) => deleteTorrent(id, true), (id) => removeDownload(id, true), undefined, (r) => debrid.remove(r, true));
      } else {
        // Keep files: rows leave now and the notice offers Undo for 5 seconds, torrents and links alike.
        // A debrid job can't be brought back (its copy comes off the service), so it goes at once with no Undo.
        const { torrents: tIds, downloads: dIds, debrid: bIds } = splitSelection(selectedIds);
        exitSelection();
        removeTransfers(tIds, dIds);
        void Promise.all(debridRows.filter((r) => bIds.includes(r.job.id)).map((r) => debrid.remove(r, false)));
      }
    },
    [bulk, deleteTorrent, removeTransfers, removeDownload, selectedIds, exitSelection, debrid, debridRows],
  );

  // Files shared together: when this screen is focused again (the add flow closed), open the next one.
  useFocusEffect(
    useCallback(() => {
      const next = takeNextShared();
      if (next) router.push({ pathname: '/add-torrent', params: { source: next } });
    }, [router]),
  );

  // + opens a menu of every way in (paste, type, file, Search, Browser), not the torrent screen directly.
  const addMenuOpen = useAddMenuOpen();
  const addFabRef = useRef<any>(null);
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const goAdd = useCallback(() => router.push('/add-torrent'), [router]);
  const addClipboard = useCallback((text?: string) => {
    // The Add menu passes what it read; the chip passes nothing (or a press event) and uses the detected link.
    const link = typeof text === 'string' && text ? text : clipboardMagnet;
    if (!link) return;
    dismissClip(link);
    clearClipboardMagnet();
    // A plain file link opens the same quick share card as a share from another app: one tap to Download.
    if (clipboardUsesCard(link) && openQuickShare(link)) return;
    router.push(clipboardRoute(link));
  }, [clipboardMagnet, clearClipboardMagnet, router]);
  const dismissClipboard = useCallback(() => {
    if (clipboardMagnet) dismissClip(clipboardMagnet);
    clearClipboardMagnet();
  }, [clipboardMagnet, clearClipboardMagnet]);
  const onFreeSpace = useCallback(() => void openStorageSettings(), []);

  // Everything that holds and is not one download, folded into the one bar above the list.
  const bar = useMessageBar({
    work,
    blocks: activeBlocks,
    hasTransfers: !noTransfers,
    hasUnfinished,
    hasDownloading,
    hasSeedEligible,
    lowSpace,
    onFreeSpace,
    oneConnection: downloads.some((d) => d.state === 'downloading' && d.boostOff === true),
    clip: clipboardMagnet && clipboardIsNew && !selectionMode ? clipboardMagnet : null,
    onAddClip: addClipboard,
    onDismissClip: dismissClipboard,
    arriving: !!arrival,
  });
  addingVisibleRef.current = focused && bar.shown && bar.addingVisible;
  const noMatchState = visible.length === 0 && shownDownloads.length === 0 && shownDebrid.length === 0 && workRows.length === 0;
  // Expressive: the speed card and the filters are the top of the list, so they scroll away with it and never cover a transfer.
  // A filter with no match stays inside the list (its empty state), so tapping a filter never rebuilds the page.
  const headInList = expressive && !nothingHere;
  // How far along everything that is downloading is, from the real byte counts. Nothing to show when none is running.
  const activeProgress = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const t of all) {
      if (t.state === 'DOWNLOADING' && t.totalSizeBytes > 0) {
        done += t.downloadedBytes;
        total += t.totalSizeBytes;
      }
    }
    for (const d of downloads) {
      if (d.state === 'downloading' && d.size != null && d.size > 0) {
        done += d.downloaded;
        total += d.size;
      }
    }
    if (total <= 0) return null;
    const frac = Math.min(1, done / total);
    return { frac, left: Math.max(0, total - done), text: `${Math.round(frac * 100)}%  ·  ${formatBytes(done)} / ${formatBytes(total)}` };
  }, [all, downloads]);
  // Expressive Waves: the hero runs full width from the very top of the screen and carries the header, so it scrolls away with the list.
  const bleed = expressive && !selectionMode && !bar.shown;
  const heroRoles = roles as ExpressiveRoles | null;
  // The line under the title, from the live counts and the real total speed.
  const wavesStatus =
    counts.downloading > 0
      ? wavesHomeCopy.status.running(counts.downloading, formatSpeed(telemetry.totalDownloadSpeedBytes))
      : counts.paused > 0
        ? wavesHomeCopy.status.paused(counts.paused)
        : counts.all > 0
          ? wavesHomeCopy.status.idle
          : wavesHomeCopy.status.empty;
  // The action row sits on the page itself, not inside the hero: the More, Sort and Search buttons.
  // The header wears the ticket's paper, so the two read as one sheet from the top of the screen.
  const heroPaper = heroRoles ? heroTileRoles(heroRoles) : null;
  const heroInk = heroPaper?.heron ?? colors.text;
  const heroTop =
    bleed && heroPaper ? (
      <View style={{ paddingTop: insets.top, backgroundColor: heroPaper.hero }}>
        <WavesTopBar title={wavesHomeCopy.title} status={wavesStatus} color={heroInk}>
          <PlainIconButtons.Provider value>
            <IconButton icon="sort" accessibilityLabel="Sort transfers" color={heroInk} onPress={() => setSortOpen(true)} />
            <IconButton icon="search" accessibilityLabel={searchOpen ? 'Close filter' : 'Filter transfers by name'} color={heroInk} selected={searchOpen} onPress={() => toggleSearch()} />
            <IconButton icon="more" accessibilityLabel="More options" color={heroInk} pressableRef={moreRef} onPress={() => setMoreOpen(true)} />
          </PlainIconButtons.Provider>
        </WavesTopBar>
      </View>
    ) : null;
  const filterBox =
    searchOpen && !selectionMode ? (
      <Animated.View style={styles.searchWrap} entering={expressive && !reduceMotion ? FadeIn.duration(140) : undefined}>
        <TextField
          leadingIcon="search"
          clearable
          clearLabel="Clear filter text"
          size="lg"
          placeholder="Filter by name"
          value={query}
          onChangeText={setQuery}
          autoFocus
          returnKeyType="search"
          accessibilityLabel="Filter transfers by name"
        />
      </Animated.View>
    ) : null;
  // The ship's voyage: what is downloading now; with nothing running, whatever is unfinished; all finished, it has arrived.
  const voyage = useMemo(() => {
    let done = 0;
    let total = 0;
    let open = 0;
    let closest: { name: string; frac: number; left: number } | null = null;
    const add = (name: string, got: number, size: number) => {
      open += 1;
      // A size not known yet cannot say how far along it is, so its bytes count for neither side.
      if (size <= 0) return;
      done += got;
      total += size;
      const frac = got / size;
      if (!closest || frac > closest.frac) closest = { name, frac, left: Math.max(0, size - got) };
    };
    for (const t of all) if (t.state !== 'SEEDING' && (t.totalSizeBytes <= 0 || t.downloadedBytes < t.totalSizeBytes)) add(t.name, t.downloadedBytes, t.totalSizeBytes);
    for (const d of downloads) if (d.state !== 'finished') add(d.name, d.downloaded, d.size ?? 0);
    const arrived = open === 0 && all.length + downloads.length > 0;
    const frac = total > 0 ? Math.min(1, done / total) : 0;
    return {
      arrived,
      frac: arrived ? 1 : activeProgress?.frac ?? frac,
      left: Math.max(0, total - done),
      closest: closest as { name: string; frac: number; left: number } | null,
      progress: total > 0 ? { frac, text: `${Math.round(frac * 100)}%  ·  ${formatBytes(done)} / ${formatBytes(total)}` } : null,
    };
  }, [all, downloads, activeProgress]);
  const speedProps = {
    downloadBytes: telemetry.totalDownloadSpeedBytes,
    uploadBytes: telemetry.totalUploadSpeedBytes,
    canPause: anyRunning && !selectionMode,
    canResume: !anyRunning && anyPaused && !selectionMode,
    onPauseAll: () => void pauseAll(),
    onResumeAll: () => void resumeAll(),
    // Nothing running: how far along everything unfinished is, so the line under the tile's number stays filled.
    progress: activeProgress ?? voyage.progress,
    waves: nothingHere ? undefined : { running: counts.downloading > 0, paused: counts.paused, done: counts.done, errors: counts.errors, left: activeProgress?.left ?? voyage.left, closest: voyage.closest },
  };
  // The same card without its own header, for inside the pager: the pager draws the header once and keeps it still.
  const speedHeroIn = <SpeedTelemetryHeader bleed={{ topInset: 0, header: null }} {...speedProps} canPause={false} canResume={false} />;
  const speedHero = (
    <SpeedTelemetryHeader
      downloadBytes={telemetry.totalDownloadSpeedBytes}
      uploadBytes={telemetry.totalUploadSpeedBytes}
      canPause={anyRunning && !selectionMode}
      canResume={!anyRunning && anyPaused && !selectionMode}
      onPauseAll={() => void pauseAll()}
      onResumeAll={() => void resumeAll()}
      progress={speedProps.progress}
      waves={speedProps.waves}
    />
  );
  const tilePrefs = useHeroTiles();
  const showShelf = useFinishedShelf();
  const allTiles = visibleHeroTiles(tilePrefs);
  // Beside the list, the other tiles live in the right panel, so the card at the top holds the speed only.
  const tileIds = wide ? allTiles.filter((id) => id === 'speed') : allTiles;
  const heroNode =
    bleed && heroRoles && tileIds.length > 0 ? (
      <HeroTicket
        roles={heroRoles}
        voyage={voyage.frac}
        running={counts.downloading > 0}
        arrived={voyage.arrived}
        page={colors.bg}
        action={speedProps.canPause ? { label: 'Pause all', icon: 'pause', run: speedProps.onPauseAll } : speedProps.canResume ? { label: 'Resume all', icon: 'play', run: speedProps.onResumeAll } : null}
      >
      <HeroPager
        variant="tile"
        pages={pairUp(
          tileIds.map((id) =>
            id === 'speed' ? (
              <React.Fragment key={id}>{speedHeroIn}</React.Fragment>
            ) : id === 'storage' ? (
              <StorageTile key={id} topInset={0} header={null} />
            ) : id === 'speedtest' ? (
              <SpeedTestTile key={id} topInset={0} header={null} />
            ) : (
              <TodayTile key={id} topInset={0} header={null} />
            ),
          ),
          // A tablet held upright has room for two tiles side by side, so none is stretched across the screen.
          split && !wide,
        )}
      />
      </HeroTicket>
    ) : (
      speedHero
    );
  // The quick chips sit above the wave speed tile only when real wave cards are in the list. With no waves, the tips
  // screen shows them itself, above the first tip card. They never sit above the top bar (More, Sort, Search).
  // They step aside while anything is unfinished: the + button by the dock is the way to add then. Paused counts too, or
  // the row would push the page down on Pause all and pull it back on Resume all.
  const quickChips = wide || counts.downloading > 0 || counts.paused > 0 ? null : <QuickChips noPaste={bleed && headInList && tileIds.length > 0} onScan={() => router.push('/scan-qr' as never)} onOpenFile={() => void openFile()} />;
  // A normal rounded card under the title, with the page showing round it, not a slab that runs to the top.
  const heroBlock = bleed && heroTop && heroPaper ? <View>{heroTop}<View style={styles.over}>{tileIds.length ? (<View style={[styles.topFill, { backgroundColor: heroPaper.hero }]} pointerEvents="none" />) : null}{heroNode}</View>{headInList ? quickChips : null}</View> : headInList ? <View>{quickChips}{heroNode}</View> : heroNode;
  // Everything added with Add to queue waits here for one tap.
  const queuedRows = [
    ...telemetry.torrents.filter((t) => t.notStarted).map((t) => ({ kind: 'torrent' as const, id: t.id })),
    ...downloads.filter((d) => d.notStarted).map((d) => ({ kind: 'download' as const, id: d.id })),
  ];
  const startAllRow = queuedRows.length ? (
    <View style={{ paddingHorizontal: spacing.lg }}>
      <Button label={`${queueCopy.groupTitle(queuedRows.length)}  ·  ${queueCopy.startAll}`} variant="secondary" fullWidth accessibilityLabel={queueCopy.startAllLabel(queuedRows.length)} onPress={() => void startQueued(queuedRows)} />
    </View>
  ) : null;
  const clearFinishedRow =
    filter === 'done' && finishedCount > 0 && !selectionMode ? (
      <View style={styles.clearRow}>
        <Text style={[styles.clearCount, expressive && roles ? { color: colors.text } : null]}>{transfersMenuCopy.finishedCount(finishedCount)}</Text>
        <Button label="Clear finished" icon="trash" variant="secondary" onPress={() => setClearOpen(true)} />
      </View>
    ) : null;
  const filtering = filter !== 'all' || query.trim().length > 0;
  const filterLabel = FILTERS.find((f) => f.id === filter)?.label ?? '';
  const emptyFilter = query.trim() ? empty.transfers.noMatch : empty.transfers.noneInFilter(filterLabel);
  const noMatchBlock = (
    <View style={styles.noMatch}>
      <EmptyBlock
        icon="filter"
        title={emptyFilter.title}
        body={emptyFilter.body}
        primary={
          filtering
            ? {
                label: 'Clear filters',
                onPress: () => {
                  setFilter('all');
                  setQuery('');
                },
              }
            : undefined
        }
      />
    </View>
  );
  // One list: torrents and link downloads, ordered by the current sort.
  const pins = usePins();
  const rush = useRush(all, plainDownloads);
  const [qr, setQr] = useState<QrContent | null>(null);
  const items = useMemo(() => pinnedFirst(mergeTransfers(visible, shownDownloads, sort, shownDebrid), pins), [visible, shownDownloads, sort, shownDebrid, pins]);
  // Expressive, with no filter: a header before each group. A filter already is one group, so it adds none.
  // Nothing running and something finished: the newest finished files move up to a shelf, and the list keeps the rest.
  const shelfItems = useMemo(() => {
    if (!(showShelf && expressive && headInList && filter === 'all' && !query.trim())) return [];
    if (items.some((i) => waveGroupOf(i) === 'active')) return [];
    return items.filter((i) => i.kind !== 'debrid' && waveGroupOf(i) === 'done').slice(0, 6);
  }, [showShelf, expressive, headInList, filter, query, items]);
  const listItems = useMemo(() => {
    if (!shelfItems.length) return items;
    const out = new Set(shelfItems.map((i) => i.key));
    return items.filter((i) => !out.has(i.key));
  }, [items, shelfItems]);
  const grouped = useMemo(() => (expressive && headInList && filter === 'all' ? groupWaves(listItems) : null), [expressive, headInList, filter, listItems]);
  const entries: WaveEntry<TransferTelemetry>[] = grouped ? grouped.entries : listItems;
  const shelfEntries = useMemo<ShelfEntry[]>(
    () =>
      shelfItems.flatMap((i): ShelfEntry[] =>
        i.kind === 'torrent'
          ? [{ key: i.key, name: i.torrent.name, sizeBytes: i.torrent.totalSizeBytes > 0 ? i.torrent.totalSizeBytes : null, glyph: torrentCardGlyph(i.torrent.name, i.torrent.mainFile ? [{ path: i.torrent.mainFile, length: 1 }] : null), torrent: true, onPress: () => onCardPress(i.torrent.id), onLongPress: () => holdTorrent(i.torrent.id) }]
          : i.kind === 'download'
            ? [{ key: i.key, name: i.download.name, sizeBytes: i.download.size != null && i.download.size > 0 ? i.download.size : null, glyph: downloadCardGlyph(i.download.name, !!i.download.stream), torrent: false, onPress: () => onDownloadPress(i.download.id), onLongPress: () => holdDownload(i.download.id) }]
            : [],
      ),
    [shelfItems, onCardPress, holdTorrent, onDownloadPress, holdDownload],
  );
  const listHeader = headInList ? (
    <View style={bleed ? undefined : styles.headTop}>
      {/* Header and ticket together: the details panel's top card is as tall as this. */}
      <View style={bleed ? styles.over : undefined} onLayout={(e) => setHeroHeight(Math.round(e.nativeEvent.layout.height))}>
        <PopIn from="above" grow={false} enabled={expressive}>{heroBlock}</PopIn>
      </View>
      {bleed ? filterBox : null}
      <PopIn index={1} grow={false} enabled={expressive}>
      <FilterPills value={filter} counts={counts} onChange={setFilter} fadeColor={pageBg} kindCounts={kindCounts} kind={kind} onKind={setKind} />
      </PopIn>
      {expressive ? <WaveBand /> : null}
      {shelfEntries.length ? <FinishedShelf entries={shelfEntries} title={wavesHomeCopy.shelf.title} /> : null}
      {startAllRow}
      {clearFinishedRow}
      {workRows.length ? <WorkRows rows={workRows} /> : null}
    </View>
  ) : workRows.length ? (
    <WorkRows rows={workRows} />
  ) : null;

  const openFile = useCallback(async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/x-bittorrent', 'application/octet-stream', '*/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      if (!/\.torrent$/i.test(asset.name)) {
        showNotice({ message: notices.inline.notTorrentFile });
        return;
      }
      router.push({ pathname: '/add-torrent', params: { source: asset.uri } });
    } catch {
      showNotice({ message: notices.inline.openFileFailed });
    }
  }, [router, showNotice]);

  const toggleSearch = useCallback(() => {
    setSearchOpen((open) => {
      if (open) setQuery('');
      return !open;
    });
  }, []);

  // The transfer open in the side panel is outlined in the list, like a selected row.
  const renderTorrent = useCallback(
    (item: TransferItem<TransferTelemetry> & { kind: 'torrent' }, stack: StackPosition) => (
      <TransferCard
        stack={expressive ? stack : undefined}
        torrent={steadyRow(item.torrent)}
        selectionMode={selectionMode}
        selected={selectedIds.has(selectionKey('t', item.torrent.id))}
        onPress={onCardPress}
        onLongPress={holdTorrent}
        onPause={onPause}
        onResume={onResume}
        onKeepTrying={onKeepTrying}
        onOpen={onOpenTorrent}
        onResumeAnyway={onResumeAnyway}
        onPlay={onPlay}
        onRemove={onSwipeRemove}
        swipeEnabled={swipeEnabled}
        subtitle={subtitleIcon(`t:${item.torrent.id}`)}
        onSubtitles={onTorrentSubtitles}
        showFileIcon={showFileIcons}
        nameLines={nameLines}
      />
    ),
    [selectionMode, selectedIds, onCardPress, holdTorrent, onPause, onResume, onKeepTrying, onOpenTorrent, onResumeAnyway, onPlay, onSwipeRemove, swipeEnabled, subtitleIcon, onTorrentSubtitles, showFileIcons, nameLines, expressive],
  );
  // Select… from the menu starts a selection on the top row, because selection mode here means "at least one row
  // chosen" and the bulk bar needs a row to act on; the person taps more rows or Select all from there.
  const selectFirstRow = useCallback(() => {
    const first = items[0];
    if (!first) return;
    if (first.kind === 'torrent') startSelection(first.torrent.id);
    else if (first.kind === 'download') startDownloadSelection(first.download.id);
    else startDebridSelection(first.row.job.id);
  }, [items, startSelection, startDownloadSelection, startDebridSelection]);
  // The folder new downloads go to, in the system file manager. A phone with no file manager gets a notice, not silence.
  const openDownloadFolder = useCallback(() => {
    void maglevEngine
      .openDefaultFolder()
      .then((res) => {
        if (!res.ok) showNotice({ message: transfersMenuCopy.openFolderFailed });
      })
      .catch(() => showNotice({ message: transfersMenuCopy.openFolderFailed }));
  }, [showNotice]);
  const renderCard = useCallback(
    (item: TransferItem<TransferTelemetry>, stack: StackPosition) =>
      item.kind === 'torrent' ? (
        renderTorrent(item, stack)
      ) : item.kind === 'debrid' ? (
        <DebridCard
          row={item.row}
          onPress={onDebridPress}
          onAction={onDebridAction}
          selectionMode={selectionMode}
          selected={selectedIds.has(selectionKey('b', item.row.job.id))}
          onLongPress={holdDebrid}
          onRemove={setRemoveJobId}
          swipeEnabled={swipeEnabled}
          showFileIcon={showFileIcons}
          nameLines={nameLines}
        />
      ) : (
        <DownloadCard
          stack={expressive ? stack : undefined}
          download={item.download}
          onPress={onDownloadPress}
          onAction={onDownloadAction}
          selectionMode={selectionMode}
          selected={selectedIds.has(selectionKey('d', item.download.id))}
          onLongPress={holdDownload}
          onRemove={onSwipeRemoveDownload}
          swipeEnabled={swipeEnabled}
          subtitle={subtitleIcon(`d:${item.download.id}`)}
          onSubtitles={onDownloadSubtitles}
          showFileIcon={showFileIcons}
          nameLines={nameLines}
        />
      ),
    // A new nameLines re-renders the list, so FlashList measures the new card heights in the same pass.
    [expressive, renderTorrent, onDownloadPress, onDownloadAction, onDebridPress, onDebridAction, holdDebrid, selectionMode, selectedIds, holdDownload, onSwipeRemoveDownload, swipeEnabled, subtitleIcon, onDownloadSubtitles, showFileIcons, nameLines],
  );
  const renderItem = useCallback(
    ({ item, index }: { item: WaveEntry<TransferTelemetry>; index: number }) => {
      if (item.kind === 'section') {
        return <WaveSectionHeader title={wavesHomeCopy.sections[item.group]} count={item.count} color={colors.text} animate={expressive} />;
      }
      // A group ends at the list's edge or at a section header.
      const top = index === 0 || entries[index - 1]?.kind === 'section';
      const bottom = index === entries.length - 1 || entries[index + 1]?.kind === 'section';
      return renderCard(item, top ? (bottom ? 'only' : 'first') : bottom ? 'last' : 'middle');
    },
    [renderCard, entries, heroRoles, colors.text, expressive],
  );
  const progressMotion = useMemo<ProgressMotion>(() => ({ active: focused, sweeps: null }), [focused]);

  // The held card's sheet. Select and Remove reuse the bulk bar and its delete sheet, so every way of removing goes through one path.
  const quickSheet = (() => {
    if (!quick) return null;
    const close = () => setQuickOpen(false);
    const common = (start: (id: string) => void): HoldAction[] => [
      { key: 'select', label: 'Select', icon: 'select', onPress: () => start(quick.id) },
      { key: 'remove', label: 'Remove', icon: 'trash', onPress: () => { start(quick.id); setDeleteOpen(true); } },
    ];
    const pinAction = (key: string): HoldAction => ({ key: 'pin', label: pins.includes(key) ? 'Unpin' : 'Pin to the top', icon: 'anchor', onPress: () => togglePin(key) });
    const qrAction = (content: QrContent): HoldAction => ({ key: 'qr', label: 'Show QR code', icon: 'link', onPress: () => setQr(content) });
    const nextAction = (id: string): HoldAction => ({ key: 'next', label: 'Download next', icon: 'download', onPress: () => void maglevEngine.startNext(id) });
    const rushAction = (key: string): HoldAction[] => (rush.canRush(key) ? [{ key: 'rush', label: 'Rush this one', icon: 'boost', primary: true, onPress: () => void rush.start([key]) }] : []);
    let title = '';
    let facts = '';
    let actions: HoldAction[] = [];
    if (quick.kind === 't') {
      const t = all.find((x) => x.id === quick.id);
      if (!t) return null;
      title = t.name;
      facts = [t.totalSizeBytes > 0 ? `${formatBytes(t.downloadedBytes)} of ${formatBytes(t.totalSizeBytes)}` : null, t.downloadSpeedBytes > 0 ? formatSpeed(t.downloadSpeedBytes) : null].filter(Boolean).join(' · ');
      actions = [
        { key: 'open', label: 'Details', icon: 'about', onPress: () => openDetail('t', t.id) },
        ...(t.state === 'QUEUED' ? [nextAction(t.id)] : []),
        ...rushAction(`t:${t.id}`),
        pinAction(`t:${t.id}`),
        qrAction({ name: t.name, text: buildMagnet(t.id, t.name) }),
        ...(t.state === 'DOWNLOADING' ? [{ key: 'pause', label: 'Pause', icon: 'pause' as const, onPress: () => onPause(t.id) }] : t.state === 'PAUSED' ? [{ key: 'resume', label: 'Resume', icon: 'play' as const, onPress: () => onResume(t.id) }] : []),
        ...common(startSelection),
      ];
    } else if (quick.kind === 'd') {
      const d = plainDownloads.find((x) => x.id === quick.id);
      if (!d) return null;
      title = d.name;
      facts = [d.size != null && d.size > 0 ? `${formatBytes(d.downloaded)} of ${formatBytes(d.size)}` : null, d.downBps > 0 ? formatSpeed(d.downBps) : null].filter(Boolean).join(' · ');
      actions = [
        { key: 'open', label: 'Details', icon: 'about', onPress: () => openDetail('d', d.id) },
        ...(d.state === 'queued' ? [nextAction(d.id)] : []),
        ...rushAction(`d:${d.id}`),
        pinAction(`d:${d.id}`),
        // A private debrid link is never shown or shared.
        ...(d.secretLink ? [] : [qrAction({ name: d.name, text: d.pageUrl ?? d.urlDisplay, note: d.pageUrl ? undefined : 'Anything after a ? in the address is left out, so a few links will not open.' })]),
        ...(d.state === 'downloading' ? [{ key: 'pause', label: 'Pause', icon: 'pause' as const, onPress: () => void pauseDownload(d.id) }] : d.state === 'paused' ? [{ key: 'resume', label: 'Resume', icon: 'play' as const, onPress: () => void resumeDownload(d.id) }] : []),
        ...common(startDownloadSelection),
      ];
    } else {
      const row = debridRows.find((r) => r.job.id === quick.id);
      if (!row) return null;
      title = row.job.name;
      actions = [{ key: 'open', label: 'Details', icon: 'about', onPress: () => openDetail('b', row.job.id) }, ...common(startDebridSelection)];
    }
    return <HoldSheet visible={quickOpen} onClose={close} title={title} facts={facts} actions={actions} />;
  })();


  const view = (
    <BlockContextProvider value={blockCtx}>
    <PageTint>
    <View style={[styles.root, pageBg ? { backgroundColor: pageBg } : null, { paddingTop: bleed ? 0 : insets.top }]}>
      {bleed ? null : <HeaderBar
        cruising={cruising}
        selection={
          selectionMode
            ? {
                count: selectedIds.size,
                allSelected: selectedIds.size === selectableCount,
                onClose: exitSelection,
                onSelectAll: selectAll,
              }
            : undefined
        }
        actions={
          <>
            <IconButton icon="sort" accessibilityLabel="Sort transfers" color={pageInk} onPress={() => setSortOpen(true)} />
            <IconButton
              icon="search"
              accessibilityLabel={searchOpen ? 'Close filter' : 'Filter transfers by name'}
              selected={searchOpen}
              color={searchOpen ? colors.accentText : pageInk}
              onPress={toggleSearch}
            />
            <IconButton icon="more" accessibilityLabel="More options" color={pageInk} pressableRef={moreRef} onPress={() => setMoreOpen(true)} />
          </>
        }
      />}


      {bleed ? null : filterBox}

      <MessageBar shown={bar.shown} items={bar.items} lead={bar.lead} rail={bar.rail} arrival={arrival} onDismiss={bar.dismiss} onDismissArrival={dismissArrival} />

      {/* The speed hero is part of the Expressive Waves composition; Classic keeps the optional totals setting. */}
      {!headInList && !(expressive && nothingHere) && (expressive || (settings.appearance.showSpeedTotals && !noTransfers)) ? (expressive ? heroBlock : speedHero) : null}
      {bleed && !headInList ? filterBox : null}

      {nothingHere ? (
        <TeachingEmptyState onAdd={goAdd} onOpenFile={openFile} onSearch={() => router.navigate('/search')} onBrowse={() => openBrowser(router)} onScan={() => router.push('/scan-qr' as never)} searchSources={searchPrefs.enabled.length} header={expressive ? heroBlock : undefined} />
      ) : (
        <ProgressMotionContext.Provider value={progressMotion}>
          {headInList ? null : <FilterPills value={filter} counts={counts} onChange={setFilter} fadeColor={pageBg} kindCounts={kindCounts} kind={kind} onKind={setKind} />}
          {headInList ? null : startAllRow}
          {headInList ? null : clearFinishedRow}
          {/* With the hero and pills inside the list, "no match" is the list's own empty state, so picking a filter never
              tears the page down: only the wave cards change. Classic and the pager layout keep them outside, so there it swaps. */}
          {noMatchState && !headInList ? (
            noMatchBlock
          ) : (
            <ListShell expressive={expressive} fade={!bleed} fadeColor={pageBg} onRefresh={pullRefresh}>
            <FlashList showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} overScrollMode="always" bounces
              renderScrollComponent={renderRefreshScroll}
              data={entries}
              keyExtractor={keyOfItem}
              getItemType={typeOfItem}
              renderItem={renderItem}
              extraData={selectedIds}
              onScrollBeginDrag={closeOpenSwipe}
              // Classic: the pull is the train's own gesture (no platform spinner); its scroll view lets it start at the top.
              onScroll={onListScroll}
              scrollEventThrottle={100}
              ItemSeparatorComponent={expressive ? GroupSeparator : Separator}
              ListHeaderComponent={listHeader}
              ListHeaderComponentStyle={bleed ? styles.over : undefined}
              ListEmptyComponent={noMatchState ? noMatchBlock : undefined}
              contentContainerStyle={listContentStyle}
              maintainVisibleContentPosition={NO_ANCHOR}
            />
            </ListShell>
          )}
        </ProgressMotionContext.Provider>
      )}

      {selectionMode ? (
        <BulkBar
          disabled={false}
          name={expressive ? null : selectedName}
          onHeight={setBulkBarHeight}
          onPause={() => void bulk('Paused', pauseTorrent, pauseDownload, undefined, (r) => debrid.setPaused(r, true))}
          onResume={() =>
            // A torrent held by a file health tag needs Recheck, so Resume skips it.
            void bulk('Resumed', resumeTorrent, resumeDownload, (id) => {
              const t = all.find((x) => x.id === id);
              return !!t && isHeldByFiles(t);
            }, (r) => debrid.setPaused(r, false))
          }
          onDelete={() => setDeleteOpen(true)}
          onRush={() => {
            void rush.start([...selectedIds]);
            exitSelection();
          }}
        />
      ) : (
        <>
          {expressive ? null : <FloatingActionButton buttonRef={addFabRef} onPress={() => setAddMenuOpen(true)} />}
          <AddMenuSheet
            visible={addMenuOpen}
            returnFocusRef={addFabRef}
            onClose={() => setAddMenuOpen(false)}
            clipboard={clipboardMagnet ?? undefined}
            onPaste={addClipboard}
            onType={goAdd}
            onAddMultiple={() => router.push({ pathname: '/add-torrent', params: { multiple: '1' } })}
            onOpenFile={() => void openFile()}
            onSearch={() => router.navigate('/search')}
            onBrowse={() => openBrowser(router)}
            onScan={() => router.push('/scan-qr' as never)}
            onSurprise={() => setSurpriseOpen(true)}
          />
          <SurpriseSheet visible={surpriseOpen} onClose={() => setSurpriseOpen(false)} />
        </>
      )}

      {quickSheet}
      <QrSheet content={qr} onClose={() => setQr(null)} />
      <SubtitleSheet target={subtitleTarget} onClose={() => setSubtitleTarget(null)} />
      <ClearFinishedSheet
        visible={clearOpen}
        count={finishedCount}
        onClose={() => setClearOpen(false)}
        onConfirm={() => {
          setClearOpen(false);
          removeTransfers(finished.torrents, finished.downloads);
          void debrid.clearFinished(debridRows.filter((r) => finished.debrid.includes(r.job.id)));
        }}
      />
      <TransfersMenuSheet
        visible={moreOpen}
        onClose={() => setMoreOpen(false)}
        returnFocusRef={moreRef}
        canPause={anyRunning}
        canResume={anyPaused}
        canSelect={items.length > 0}
        finishedCount={finishedCount}
        hiddenMessages={bar.hiddenCount}
        onShowHidden={bar.showHidden}
        onPauseAll={() => void pauseAll()}
        onResumeAll={() => void resumeAll()}
        onSelect={selectFirstRow}
        onClearFinished={() => setClearOpen(true)}
        onOpenFolder={openDownloadFolder}
        onQuickActions={() => setQuickActionsOpen(true)}
        onStop={() => setStopOpen(true)}
      />
      <QuickActionsSheet
        visible={quickActionsOpen}
        onClose={() => setQuickActionsOpen(false)}
        returnFocusRef={quickActionsRef}
      />
      <StopWaaverDialog visible={stopOpen} onClose={() => setStopOpen(false)} />
      <SortSheet
        visible={sortOpen}
        sort={sort}
        onChange={changeSort}
        onClose={() => setSortOpen(false)}
        finishedCount={finishedCount}
        onClearFinished={() => {
          setSortOpen(false);
          setClearOpen(true);
        }}
      />
      <DeleteSheet visible={deleteOpen} count={selectedIds.size} bytes={selectedBytes} noFiles={selectedNoFiles} onClose={() => setDeleteOpen(false)} onConfirm={confirmDelete} />
      <DeleteSheet
        visible={!!removeRow}
        count={1}
        bytes={removeRow ? removeRow.children.reduce((n, d) => n + d.downloaded, 0) : 0}
        note={removeRow ? debridRemoveNote(removeRow.job) : null}
        onClose={() => setRemoveJobId(null)}
        onConfirm={(deleteFiles) => {
          const row = removeRow;
          setRemoveJobId(null);
          if (row) void debrid.remove(row, deleteFiles);
        }}
      />
    </View>
    </PageTint>
    </BlockContextProvider>
  );
  // Behind another page the last drawn tree is handed back as it is, so live ticks never redraw it and slow that page.
  // The first hidden pass still draws, to stop the animations.
  const wasFocused = useRef(focused);
  useEffect(() => {
    wasFocused.current = focused;
  }, [focused]);
  const held = useHeldWhileBlurred(view, focused || wasFocused.current);
  if (!split) return held;
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ flex: 1 }}>{held}</View>
      <TabletPane
        item={detail}
        onClose={closeDetail}
        wide={wide}
        width={paneWidth}
        heroHeight={wide ? heroHeight : 0}
        tiles={allTiles.filter((id) => id !== 'speed')}
        actions={<QuickChips onScan={() => router.push('/scan-qr' as never)} onOpenFile={() => void openFile()} />}
      />
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean, dockClearance: number) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    pageHeading: {
      minHeight: 84,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    pageTitle: { ...type.heading, fontSize: type.size.display, lineHeight: type.size.display * 1.15, color: c.text, letterSpacing: -0.5 },
    activePill: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: expressive ? M3Radius.cookie8 : spacing.md,
      backgroundColor: c.surfaceRaised,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
    },
    activeCount: { ...type.monoBold, fontSize: type.size.md, color: c.accentText },
    activeLabel: { ...type.bodyStrong, fontSize: type.size.sm, color: c.textMuted },
    clearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
    clearCount: { ...type.body, flexShrink: 1, fontSize: type.size.md, color: c.textMuted },
    searchWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
    noMatch: { flex: 1, justifyContent: 'center' },
    heroHead: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
    // Above the chips and the first cards.
    over: { zIndex: 2 },
    topFill: { position: 'absolute', top: 0, left: 0, right: 0, height: TOP_FILL },
    heroActions: { flexDirection: 'row', alignItems: 'center' },
    headTop: { paddingTop: 24 }, // design-exception: clears the top fade at rest
    listContent: { paddingTop: expressive ? 0 : spacing.xs, paddingBottom: expressive ? dockClearance + spacing.lg : LIST_END },
  });

export { ErrorBoundary } from '../../components/ErrorScreen';
