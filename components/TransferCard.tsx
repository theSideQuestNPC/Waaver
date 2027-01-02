import React, { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useUiLayout } from '../utils/prefs/uiLayout';
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import type { TransferTelemetry } from "../context/EngineContext";
import { M3Radius } from '../constants/shapesM3';
import { ThemeColors, alpha, isFinishTransition, motion, radius, spacing, touch, type } from "../constants/theme";
import { formatBytes } from "../constants/format";
import { StatusLine } from "./transfers/StatusLine";
import { FinishFlip } from "./transfers/FinishFlip";
import { useStatusOpts } from "./transfers/useStatusOpts";
import { formatEta } from "../utils/rates";
import { PixelIcon } from "./PixelIcon";
import { IconButton, PressableScale, ProgressBar, ProgressTone } from "./ui";
import { useMotion } from "./ui/useMotion";
import { hasMissingFiles, torrentBoosting, torrentCardAction, torrentProgressPercent, torrentStatus, type TorrentCardAction } from "./transfers/model";
import { useBlockContext } from "../utils/blocks/useActiveBlocks";
import { cardCanPlay } from "./detail/play";
import { playCopy } from "../constants/copy";
import { maglevEngine } from "maglev-engine";
import { useRouter } from "expo-router";
import { SwipeRow } from "./transfers/SwipeRow";
import { swipePlan, SELECT_HOLD_MS } from "./transfers/swipe";
import { useSwipePrefs } from "../utils/prefs/swipePrefs";
import { SubtitleCardIcon } from "./subtitles/SubtitleCardIcon";
import { sameCardIcon, type CardIconModel } from "./subtitles/flow";
import { torrentCardGlyph } from "../utils/cardIcon";
import { DEFAULT_NAME_LINES, type NameLines } from "../utils/prefs/transfers";
import { useSettings } from "../context/SettingsContext";
import { friendlySavePath, rootFolderLeaf } from "../utils/sortDestination";
import { ThemeM3Context } from "../context/ThemeM3Provider";
import { cardIconPalette } from "./transfers/cardPalette";
import { ExpressiveCardFace, STACK_CARD_HEIGHT, DONE_CARD_HEIGHT, stackCorners, type StackPosition } from './transfers/ExpressiveCardFace';
import { SoftShape } from './expressive/SoftShape';
import { WavyProgress } from './expressive/WavyProgress';
import { ExpressiveWaveProgress } from "./transfers/ExpressiveWaveProgress";

const PAUSE_ACTION: TorrentCardAction = { icon: "pause", label: "Pause", kind: "pause" };

/**
 * Name (two lines by default), one bar, one status line. At the default font size the height never changes
 * between states. It is a minimum, not a fixed height: at large font scales the card grows so text never clips.
 */
export const CARD_HEIGHT = 104;
export const CARD_GAP = 8;
/** The gap between cards in Compact. */
export const CARD_GAP_COMPACT = 4; // design-exception: compact card gap
/** One line of a card's name (the name style's lineHeight). */
export const NAME_LINE = 18;

/**
 * Minimum heights for the name row and the card at a "Transfer name lines" value. A short name keeps the
 * space of the chosen line count, so cards stay one height, and at 1 line nothing is reserved for a second.
 * Full name (0) reserves one line and lets each card grow to its whole name.
 */
export function cardMinHeights(nameLines: NameLines): { card: number; name: number } {
  const lines = nameLines === 0 ? 1 : nameLines;
  return { card: CARD_HEIGHT + (lines - 2) * NAME_LINE, name: lines * NAME_LINE };
}

export interface TransferCardProps {
  torrent: TransferTelemetry;
  selectionMode: boolean;
  selected: boolean;
  onPress: (id: string) => void;
  onLongPress: (id: string) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  /** Clears the no_peers tag so the torrent looks for peers again. */
  onKeepTrying?: (id: string) => void;
  /** A finished card's button: opens the file (the detail screen when there are several). */
  onOpen?: (id: string) => void;
  /** Runs a paused torrent once although a rule (Wi-Fi only, battery, charger, schedule) paused it. */
  onResumeAnyway?: (id: string) => void;
  /** Play button: streams or opens the torrent's video or audio file. Shown only when the card can tell it is playable. */
  onPlay?: (id: string) => void;
  /** Swipe left: remove from the list, files kept, with Undo. Also the Remove accessibility action. */
  onRemove?: (id: string) => void;
  /** The "Swipe to pause or remove" setting. Off: the card has no swipe wrapper at all. */
  swipeEnabled?: boolean;
  /** Subtitle icon, top right: only after the user asked for subtitles on this item. */
  subtitle?: CardIconModel | null;
  /** Taps the subtitle icon: opens the subtitle sheet. */
  onSubtitles?: (id: string) => void;
  /** The "Show file type icons in Transfers" setting. The icon shares the slot of the selection checkbox. */
  showFileIcon?: boolean;
  /** The "Transfer name lines" setting: lines before the name ends in "…", 0 for the whole name. */
  nameLines?: NameLines;
  /** Expressive: where the card sits in the column, which decides which corners are rounded. */
  stack?: StackPosition;
}

function toneFor(t: TransferTelemetry): ProgressTone {
  // Files deleted outside Maglev: the bar still counts the bytes checked before the delete, so it never shows the
  // finished colour while it waits for the fix.
  if (hasMissingFiles(t)) return "paused";
  switch (t.state) {
    case "SEEDING":
    case "COMPLETED":
      return "seed";
    case "PAUSED":
      return "paused";
    case "ERROR":
      return "error";
    default:
      return "download";
  }
}

function TransferCardImpl({
  torrent: t,
  selectionMode,
  selected,
  onPress,
  onLongPress,
  onPause,
  onResume,
  onKeepTrying,
  onOpen,
  onResumeAnyway,
  onPlay,
  onRemove,
  swipeEnabled = false,
  subtitle = null,
  onSubtitles,
  showFileIcon = true,
  nameLines = DEFAULT_NAME_LINES,
  stack,
}: TransferCardProps) {
  const router = useRouter();
  const { colors, expressive, roles } = useTheme();
  const m3 = useContext(ThemeM3Context);
  const { settings } = useSettings();
  const rootName = rootFolderLeaf(settings.downloadFolder?.displayName ?? friendlySavePath(t.outputFolder ?? ''));
  const modern = useUiLayout() === 'compact';
  const styles = useMemo(() => makeStyles(colors, expressive, modern), [colors, expressive, modern]);
  const cardGlyph = torrentCardGlyph(t.name, t.mainFile ? [{ path: t.mainFile, length: 1 }] : null);
  // A finished card always wears the preset's primary (tone 0).
  const doneCard = expressive && t.state === "COMPLETED";
  const tilePalette = expressive && m3?.themeSystem === 'expressive' ? cardIconPalette(cardGlyph, m3.colors, roles, doneCard ? 'done' : 'live') : null;
  const m = useMotion();
  // The time left only changes label when it moves more than 10% or crosses a step.
  // Keyed by id: FlashList recycles cards, and the hysteresis must not carry one torrent's label to another.
  const etaRef = useRef<{ id: string; label: string } | null>(null);
  const prevEta = etaRef.current && etaRef.current.id === t.id ? etaRef.current.label : null;
  const etaLabel = formatEta(t.state === "DOWNLOADING" ? t.etaSeconds : -1, prevEta);
  etaRef.current = etaLabel === "—" ? null : { id: t.id, label: etaLabel };
  const blockCtx = useBlockContext();
  // A resume you just tapped offers Pause at once, so a quick second tap undoes it (a tapped pause
  // already shows the row as paused, with Resume).
  const action = t.pendingAction === "resume" ? PAUSE_ACTION : torrentCardAction(t, blockCtx);
  // Expressive cards pause and resume by swipe, so they carry no button for it; Open, Retry and the fixes keep theirs.
  const showActionChip = !!action && !doneCard && !(expressive && (action.icon === "pause" || action.icon === "play"));
  // Play sits left of the state button; the card has no file list, so it needs a media file name (cardCanPlay).
  const showPlay = !!onPlay && !selectionMode && cardCanPlay(t);
  const statusOpts = useStatusOpts(t.id, t.state === "DOWNLOADING" && !t.lastKnown ? t.downloadSpeedBytes : 0, {
    hasRail: selectionMode || showFileIcon,
    hasPlay: showPlay,
    hasAction: !!action && !selectionMode,
  }, t.state === "DOWNLOADING" && !t.lastKnown);
  const baseStatus = torrentStatus(t, etaLabel, blockCtx, { ...statusOpts, rootName });
  // Boosting right now: bytes are arriving and some peers run over mobile data, as for a link download.
  const boosting = torrentBoosting(t);
  const status = boosting && baseStatus.slot === "speed" ? { ...baseStatus, bolt: true } : baseStatus;
  const indeterminate = t.state === "INITIALIZING" || t.state === "CHECKING";
  const moving = t.state === "MOVING";
  const pct = Math.min(
    100,
    Math.max(0, moving ? (t.moveProgress ?? 0) * 100 : torrentProgressPercent(t)),
  );
  // Finish moment: only for this torrent going from downloading to done while its row is shown.
  // A recycled row (another id) resets instead of playing.
  const seen = useRef<{ id: string; state: string; pausedBy?: string | null } | null>(null);
  const [finishing, setFinishing] = useState(false);
  useEffect(() => {
    const next = { id: t.id, state: t.state, pausedBy: t.pausedBy };
    const prev = seen.current;
    seen.current = next;
    if (prev && prev.id !== t.id) {
      setFinishing(false);
      return;
    }
    if (isFinishTransition(prev, next) && !selectionMode) setFinishing(true);
  }, [t.id, t.state, t.pausedBy, selectionMode]);
  const endFinish = useCallback(() => setFinishing(false), []);

  // Optimistic action in flight (or the saved list before the engine answers): the button dims
  // and stops taking presses. No spinner, no fake progress; the next engine update settles it.
  const actionBusy = !!t.pending || !!t.lastKnown;
  // Pause and Resume keep taking taps while one is in flight: the last tap wins (EngineContext queues it).
  const tapAction = action?.kind === "pause" || action?.kind === "resume";
  const buttonBusy = tapAction ? !!t.lastKnown : actionBusy;
  const canAct = !!action && !selectionMode && !buttonBusy;
  const playRight = spacing.sm + (action ? touch.min : 0);
  const a11yActions = [
    { name: "activate", label: selectionMode ? (selected ? "Deselect" : "Select") : "Open" },
    ...(canAct && action ? [{ name: action.kind, label: action.label }] : []),
    // Remove from the list (files kept, Undo) is always offered to screen readers, whatever the swipe setting says.
    ...(onRemove && !selectionMode && !actionBusy && !moving ? [{ name: "remove", label: "Remove" }] : []),
  ];
  const swipePrefs = useSwipePrefs();
  const swipe = swipePlan({ action, busy: actionBusy, moving, selectionMode, enabled: swipeEnabled, prefs: swipePrefs });
  const onSwipeRight = useCallback((kind: "pause" | "resume" | "remove" | "open") => (kind === "remove" ? onRemove?.(t.id) : kind === "open" ? onOpen?.(t.id) : kind === "pause" ? onPause(t.id) : onResume(t.id)), [onPause, onResume, onRemove, onOpen, t.id]);
  const onSwipeLeft = useCallback(() => onRemove?.(t.id), [onRemove, t.id]);
  const heights = useMemo(() => cardMinHeights(nameLines), [nameLines]);
  const expressiveMeta = [
    'Torrent',
    t.totalSizeBytes > 0 ? formatBytes(t.totalSizeBytes) : null,
    typeof t.peersTotal === 'number' && t.peersTotal > 0 ? `${t.peersTotal.toLocaleString('en-US')} ${t.peersTotal === 1 ? 'peer' : 'peers'}` : null,
  ].filter(Boolean).join(' · ');
  const a11yLabel = `${t.name}, ${status.text}, ${pct.toFixed(0)} percent${expressive ? `, ${expressiveMeta}` : ''}${selectionMode && selected ? ", selected" : ""}`;

  const runAction = action
    ? () => {
                    switch (action.kind) {
                      case "pause":
                        return onPause(t.id);
                      case "keepTrying":
                        return onKeepTrying?.(t.id);
                      case "open":
                        return onOpen?.(t.id);
                      case "resumeAnyway":
                        return onResumeAnyway?.(t.id);
                      case "freeSpace":
                        return router.push("/free-space");
                      case "choose":
                        return router.push({ pathname: "/torrent/[id]", params: { id: t.id } });
                      case "setting":
                        return action.route ? router.push(action.route as never) : undefined;
                      case "cancelCheck":
                        return void maglevEngine.cancelTakeOver(t.id);
                      default:
                        return onResume(t.id);
                    }
                  }
    : undefined;
  const card = (
    <View
      style={[
        styles.card,
        expressive && tilePalette && { backgroundColor: tilePalette.background },
        expressive ? { height: doneCard ? DONE_CARD_HEIGHT : STACK_CARD_HEIGHT, ...stackCorners(stack) } : { minHeight: heights.card },
        selected && (expressive ? { borderWidth: 2, borderColor: tilePalette?.foreground ?? colors.accent } : styles.cardSelected),
      ]}
    >
      <PressableScale
        onPress={() => onPress(t.id)}
        onLongPress={() => onLongPress(t.id)}
        delayLongPress={SELECT_HOLD_MS}
        scaleTo={0.99}
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        testID="transfer-card"
        accessibilityActions={a11yActions}
        onAccessibilityAction={(e) => {
          switch (e.nativeEvent.actionName) {
            case "activate":
              onPress(t.id);
              break;
            case "pause":
              onPause(t.id);
              break;
            case "resume":
              onResume(t.id);
              break;
            case "keepTrying":
              onKeepTrying?.(t.id);
              break;
            case "open":
              onOpen?.(t.id);
              break;
            case "resumeAnyway":
              onResumeAnyway?.(t.id);
              break;
            case "remove":
              onRemove?.(t.id);
              break;
            case "freeSpace":
              router.push("/free-space");
              break;
            case "choose":
              router.push({ pathname: "/torrent/[id]", params: { id: t.id } });
              break;
            case "setting":
              if (action?.route) router.push(action.route as never);
              break;
          }
        }}
        accessibilityState={{ selected: selectionMode ? selected : undefined }}
        style={[styles.press, expressive && styles.pressExpressive, showPlay && !expressive && { paddingRight: touch.min + playRight }]}
      >
        {expressive ? (
          <ExpressiveCardFace
            pinKey={`t:${t.id}`}
            actionSlot={showActionChip}
            palette={tilePalette}
            glyph={cardGlyph}
            showFileIcon={showFileIcon}
            selectionMode={selectionMode}
            selected={selected}
            name={t.name}
            meta={t.totalSizeBytes > 0 ? formatBytes(t.totalSizeBytes) : ""}
            done={doneCard}
            waiting={t.state === "PAUSED"}
            pct={pct}
            indeterminate={indeterminate}
            active={action?.kind === 'pause'}
            status={<StatusLine status={showActionChip ? status : { ...status, pct: undefined, amount: undefined }} textColor={tilePalette?.foreground} mutedColor={tilePalette?.foreground} />}
          />
        ) : (
        <>
        {selectionMode ? (
          <View style={styles.rail}>
            <PixelIcon
              name={selected ? "select" : "checkbox-empty"}
              size={24}
              color={expressive ? tilePalette?.foreground ?? colors.accentText : selected ? colors.accentText : colors.textMuted}
            />
          </View>
        ) : showFileIcon ? (
          <View style={[styles.rail, expressive && styles.iconMarkWrap]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {expressive ? (
              <>
                <SoftShape kind={tilePalette?.shape ?? 'burst'} size={52} fill={tilePalette?.iconBackground ?? colors.accentText}>
                  <PixelIcon name={cardGlyph} size={24} color={tilePalette?.iconForeground ?? colors.textMuted} />
                </SoftShape>
              </>
            ) : (
              <PixelIcon name={cardGlyph} size={24} color={colors.textMuted} />
            )}
          </View>
        ) : null}
        <View style={styles.body}>
        <View style={[styles.nameRow, { minHeight: heights.name }]}>
          <Text
            style={[styles.name, tilePalette && { color: tilePalette.foreground }]}
            numberOfLines={nameLines === 0 ? undefined : nameLines}
            ellipsizeMode="tail"
          >
            {t.name}
          </Text>
          {expressive ? <Text style={[styles.percentage, tilePalette && { color: tilePalette.foreground }]}>{Math.round(pct)}<Text style={styles.percentSign}>%</Text></Text> : null}
        </View>
        {expressive ? <Text style={[styles.metadata, tilePalette && { color: tilePalette.foreground }]} numberOfLines={1}>{expressiveMeta}</Text> : null}
        {expressive && !indeterminate ? (
          <WavyProgress progress={pct / 100} color={tilePalette?.foreground ?? colors.text} active={action?.kind === 'pause'} />
        ) : (
          <ProgressBar
            progress={pct / 100}
            tone={toneFor(t)}
            indeterminate={indeterminate}
            decorative
            resetKey={t.id}
            flow={boosting ? "boost" : null}
          />
        )}
        <StatusLine status={status} textColor={tilePalette?.foreground} mutedColor={tilePalette?.foreground} />
        </View>
        </>
        )}
      </PressableScale>
      {subtitle && onSubtitles && !selectionMode ? (
        <View style={styles.subtitleAnchor}>
          <SubtitleCardIcon
            model={subtitle}
            onPress={() => onSubtitles(t.id)}
            foregroundColor={tilePalette?.foreground}
            backgroundColor={tilePalette?.background}
          />
        </View>
      ) : null}
      {showPlay ? (
        <View style={[styles.actionAnchor, expressive && !doneCard && !showActionChip ? styles.playInStub : { right: playRight }]}>
          <IconButton
            icon="file-video"
            color={tilePalette?.foreground ?? colors.text}
            disabled={actionBusy}
            accessibilityLabel={playCopy.a11y(t.name)}
            onPress={() => onPlay?.(t.id)}
          />
        </View>
      ) : null}
      {((action && showActionChip) || finishing) && !selectionMode ? (
        <View style={styles.actionAnchor}>
          {action && showActionChip ? (
            expressive ? (
              <PressableScale
                haptic="tap"
                disabled={buttonBusy}
                accessibilityRole="button"
                accessibilityLabel={`${action.label} ${t.name}`}
                hitSlop={4}
                style={[styles.actionChip, { backgroundColor: tilePalette?.iconBackground ?? colors.surfaceRaised }]}
                onPress={runAction}
              >
                <Text style={[styles.actionChipText, { color: tilePalette?.iconForeground ?? colors.text }]} numberOfLines={1}>{action.label}</Text>
                <PixelIcon name={action.icon} size={20} color={tilePalette?.iconForeground ?? colors.text} />
              </PressableScale>
            ) : (
              <IconButton
              icon={action.icon}
              fill={tilePalette?.iconBackground}
              color={tilePalette?.iconForeground ?? colors.text}
              disabled={buttonBusy}
              accessibilityLabel={`${action.label} ${t.name}`}
              onPress={() => {
                switch (action.kind) {
                  case "pause":
                    return onPause(t.id);
                  case "keepTrying":
                    return onKeepTrying?.(t.id);
                  case "open":
                    return onOpen?.(t.id);
                  case "resumeAnyway":
                    return onResumeAnyway?.(t.id);
                  case "freeSpace":
                    return router.push("/free-space");
                  case "choose":
                    return router.push({ pathname: "/torrent/[id]", params: { id: t.id } });
                  case "setting":
                    return action.route ? router.push(action.route as never) : undefined;
                  case "cancelCheck":
                    return void maglevEngine.cancelTakeOver(t.id);
                  default:
                    return onResume(t.id);
                }
              }}
            />
            )
          ) : null}
          {finishing ? (
            <FinishFlip
              key={t.id}
              color={tilePalette?.foreground ?? colors.accentText}
              cover={tilePalette?.background ?? colors.surface}
              onDone={endFinish}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
  return swipeEnabled ? (
    <SwipeRow id={t.id} right={swipe.right?.kind === "remove" && !onRemove ? null : swipe.right} left={swipe.left && !!onRemove} enabled={!selectionMode} onRight={onSwipeRight} onLeft={onSwipeLeft}>
      {card}
    </SwipeRow>
  ) : (
    card
  );
}

function sameCard(a: TransferCardProps, b: TransferCardProps): boolean {
  const x = a.torrent;
  const y = b.torrent;
  return (
    a.selectionMode === b.selectionMode &&
    a.selected === b.selected &&
    a.onPress === b.onPress &&
    a.onLongPress === b.onLongPress &&
    a.onPause === b.onPause &&
    a.onResume === b.onResume &&
    a.onKeepTrying === b.onKeepTrying &&
    a.onOpen === b.onOpen &&
    a.onResumeAnyway === b.onResumeAnyway &&
    a.onPlay === b.onPlay &&
    a.onRemove === b.onRemove &&
    a.swipeEnabled === b.swipeEnabled &&
    a.onSubtitles === b.onSubtitles &&
    sameCardIcon(a.subtitle, b.subtitle) &&
    a.showFileIcon === b.showFileIcon &&
    a.nameLines === b.nameLines &&
    a.stack === b.stack &&
    x.id === y.id &&
    x.name === y.name &&
    x.mainFile === y.mainFile &&
    x.outputFolder === y.outputFolder &&
    x.state === y.state &&
    x.pausedBy === y.pausedBy &&
    x.copyFailed === y.copyFailed &&
    x.health === y.health &&
    x.resolvingSecs === y.resolvingSecs &&
    x.peersTotal === y.peersTotal &&
    x.peersConnected === y.peersConnected &&
    (x.peersMobile ?? 0) > 0 === (y.peersMobile ?? 0) > 0 &&
    x.error?.message === y.error?.message &&
    x.downloadSpeedBytes === y.downloadSpeedBytes &&
    x.uploadSpeedBytes === y.uploadSpeedBytes &&
    x.progressPercent === y.progressPercent &&
    x.moveProgress === y.moveProgress &&
    x.downloadedBytes === y.downloadedBytes &&
    x.includedBytes === y.includedBytes &&
    x.totalSizeBytes === y.totalSizeBytes &&
    x.etaSeconds === y.etaSeconds &&
    x.pending === y.pending &&
    x.pendingAction === y.pendingAction &&
    x.lastKnown === y.lastKnown &&
    // The rest of what the row's text reads (components/transfers/model.ts): the held line comes from the error code,
    // the seeding line from the ratio, and "Done in …" from the timing fields.
    x.error?.code === y.error?.code &&
    x.ratio === y.ratio &&
    x.finished === y.finished &&
    x.addedAt === y.addedAt &&
    x.activeSecs === y.activeSecs &&
    x.readyFiles?.ready === y.readyFiles?.ready &&
    x.takingOver === y.takingOver &&
    x.allSkipped === y.allSkipped &&
    x.missingFiles === y.missingFiles &&
    x.finishedAt === y.finishedAt
  );
}

export const TransferCard = memo(TransferCardImpl, sameCard);

const makeStyles = (c: ThemeColors, expressive: boolean, modern: boolean) =>
  StyleSheet.create({
    card: {
      minHeight: CARD_HEIGHT,
      marginHorizontal: spacing.lg,
      backgroundColor: expressive ? c.surfaceRaised : c.surface,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      borderRadius: expressive ? 36 : radius.lg, // design-exception: sheet card radius 36
      overflow: "hidden",
    },
    // A row: the left rail (file icon or selection box, full card height) and the text column.
    press: {
      flexGrow: 1,
      flexDirection: "row",
      gap: spacing.md,
      paddingLeft: spacing.lg,
      paddingRight: touch.min + spacing.sm,
      paddingVertical: modern ? spacing.xs : spacing.md,
    },
    playInStub: { right: 17, top: 66 }, // design-exception: under the percent in the ticket stub
    pressExpressive: { padding: 0, paddingLeft: 0, paddingRight: 0, paddingVertical: 0, gap: 0 },
    rail: { width: expressive ? 52 : 24, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
    iconMarkWrap: { width: 52, height: 52, alignSelf: "center", position: 'relative' },
    iconMarkGlyph: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
    body: { flex: 1, gap: spacing.sm, justifyContent: "space-between" },
    // Expressive: the round Pause/Resume button sits on the wave row, at the card's right edge (sheet geometry).
    actionChip: { flexDirection: "row", alignItems: "center", gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 12 }, // design-exception: assist chip 36 high, 12 corners
    actionChipText: { ...type.bodyStrong, fontSize: 13 }, // design-exception: chip label 13
    actionAnchor: expressive
      ? { position: "absolute", right: 14, top: 62, height: 36 } // design-exception: sheet card chip 36 on the wave row
      : { position: "absolute", right: spacing.sm, top: "50%", marginTop: -22, width: touch.min, height: touch.min },
    // Over the top of the action column (44 wide, right spacing.sm), above the button's own area.
    subtitleAnchor: { position: "absolute", right: spacing.sm + 8, top: 4, width: 28, height: 28 },
    cardSelected: {
      borderColor: c.accent,
      backgroundColor: alpha(c.accent, 0.08),
    },
    nameRow: {
      flexDirection: "row",
      alignItems: expressive ? "center" : "flex-start",
      gap: spacing.sm,
    },
    name: {
      ...(expressive ? type.heading : type.mono),
      fontSize: expressive ? 17 : type.size.md, // design-exception: sheet card title 17
      lineHeight: expressive ? type.size.md * 1.25 : NAME_LINE,
      color: c.text,
      flex: 1,
    },
    percentage: {
      ...type.monoBold,
      fontSize: expressive ? 40 : type.size.xl, // design-exception: sheet card percent 40
      lineHeight: expressive ? 42 : type.size.xl * 1.15,
      color: c.accentText,
    },
    percentSign: { fontSize: 16, lineHeight: 20 }, // design-exception: sheet percent sign 16
    metadata: { ...type.mono, fontSize: type.size.xs, color: c.textMuted, letterSpacing: 0.6 },
  });
