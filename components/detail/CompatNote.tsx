import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { maglevEngine, type PlaybackSupport } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { type ExpressiveRoles, isNight } from '../../constants/expressivePalette';
import { radius, spacing, type } from '../../constants/theme';
import { checkPlayback, type VideoFacts } from '../../utils/videoCompat';
import { SoftShape } from '../expressive/SoftShape';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';

let cached: Promise<PlaybackSupport | null> | null = null;
/** The phone's decoders, asked once. null when the engine can't say. */
function phoneSupport(): Promise<PlaybackSupport | null> {
  if (!cached) cached = maglevEngine.getPlaybackSupport().catch(() => null);
  return cached;
}

const ICON: Record<string, WaaverIconName> = { compatible: 'check', issue: 'filter', unsupported: 'close', unknown: 'search' };

/** The card for a finished download, filled from the file itself. Nothing shows until the file has been read. */
export function FileCompatNote({ id, container, style }: { id: string; container: string | null; style?: StyleProp<ViewStyle> }) {
  const [facts, setFacts] = useState<VideoFacts | null>(null);
  useEffect(() => {
    let live = true;
    setFacts(null);
    maglevEngine.probeDownload(id).then((r) => {
      if (live && r.ok && r.codecs) setFacts({ codecs: r.codecs, height: r.height, container });
    }).catch(() => {}); // an older native build has no probe: the card stays away
    return () => {
      live = false;
    };
  }, [id, container]);
  if (!facts) return null;
  return (
    <View style={style}>
      <CompatNote facts={facts} />
    </View>
  );
}

/**
 * Says whether this phone is likely to play a video, from what is known about it. Never blocks anything: it informs.
 * `compact` is one line for a list; the default lists the reasons.
 */
export function CompatNote({ facts, compact = false }: { facts: VideoFacts; compact?: boolean }) {
  const { colors, expressive, roles } = useTheme();
  const [support, setSupport] = useState<PlaybackSupport | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void phoneSupport().then((s) => live && setSupport(s));
    return () => {
      live = false;
    };
  }, []);
  const r = roles as ExpressiveRoles | null;
  const night = r ? isNight(r.ink) : false;
  const styles = useMemo(() => makeStyles(colors, r), [colors, r]);
  const result = useMemo(() => (support === undefined ? null : checkPlayback(facts, support)), [facts, support]);
  // With nothing known about the format there is nothing to tell: no card, rather than one that says it can't say.
  if (!result || result.basis === 'none') return null;
  const tone =
    result.verdict === 'compatible' ? { bg: (night ? r?.cC : r?.c) ?? colors.accent, fg: (night ? r?.cCon : r?.con) ?? colors.onAccent }
    : result.verdict === 'unsupported' ? { bg: colors.danger, fg: colors.bg }
    : result.verdict === 'issue' ? { bg: (night ? r?.bC : r?.b) ?? colors.warning, fg: (night ? r?.bCon : r?.bon) ?? colors.bg }
    : { bg: r?.s2 ?? colors.surfaceRaised, fg: r?.ink ?? colors.text };
  const label = `${result.title}. ${result.reasons.join(' ')}`;
  return (
    <View style={styles.card} accessible accessibilityLabel={`Playback on this phone: ${label}`}>
      <View style={styles.head}>
        {expressive && r ? (
          <SoftShape kind="c9" size={40} fill={tone.bg}><WaaverIcon name={ICON[result.verdict]} size={20} color={tone.fg} /></SoftShape>
        ) : (
          <View style={[styles.dot, { backgroundColor: tone.bg }]}><WaaverIcon name={ICON[result.verdict]} size={16} color={tone.fg} /></View>
        )}
        <View style={styles.headText}>
          <Text style={styles.caption}>Playback on this phone</Text>
          <Text style={styles.title}>{result.title}</Text>
        </View>
      </View>
      {!compact && result.reasons.length > 0 ? (
        <View style={styles.reasons}>
          {result.reasons.map((x) => <Text key={x} style={styles.reason}>{x}</Text>)}
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (c: import('../../constants/theme').ThemeColors, r: ExpressiveRoles | null) =>
  StyleSheet.create({
    card: { borderRadius: r ? 28 : radius.md, backgroundColor: r ? r.s1 : c.surface, padding: spacing.md, gap: spacing.sm }, // design-exception: sheet tile radius 28
    head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    headText: { flex: 1, minWidth: 0 },
    dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, // design-exception: status dot 28
    caption: { ...type.body, fontSize: 12, color: c.textMuted }, // design-exception: caption 12
    title: { ...type.heading, fontSize: 17, lineHeight: 22, color: c.text }, // design-exception: verdict 17
    reasons: { gap: 6 },
    reason: { ...type.body, fontSize: 14, lineHeight: 20, color: c.textMuted }, // design-exception: reason 14
  });
