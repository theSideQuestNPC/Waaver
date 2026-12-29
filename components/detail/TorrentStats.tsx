import React from 'react';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { spacing, type } from '../../constants/theme';
import { formatBytes, formatEta, formatSpeed } from '../../constants/format';
import { networkCopy } from '../../constants/copy';
import type { TimingInput } from '../../utils/stats/format';
import { StatGrid } from './StatGrid';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { TimingRow } from './TimingRow';

export interface TorrentStatsProps {
  downBps: number;
  upBps: number;
  etaSecs: number;
  ratio: number;
  peersLive: number;
  peersSeen: number | null;
  /** Of `peersLive`, peers on mobile data for Boost. */
  peersMobile?: number;
  totalBytes: number;
  timing: TimingInput;
}

/**
 * The torrent page's Detailed numbers (the six boxes and the Timing row), as one component so the
 * page and the preview in the Download page look sheet draw the same thing. The row sits under the grid with the grid's own gap.
 */
export function TorrentStats(p: TorrentStatsProps) {
  const compact = useUiLayout() === 'compact';
  const { colors, expressive, roles, dark } = useTheme();
  const peers = p.peersSeen == null ? `${p.peersLive}` : `${p.peersLive}/${p.peersSeen}`;
  const mobile = p.peersMobile ?? 0;
  // Expressive: the wave card above already shows the download speed, time left and size as its top tiles, so
  // the Detailed boxes add only what is not up there: upload, ratio and peers.
  const box = (label: string) => !expressive || label === 'Upload' || label === 'Ratio' || label === 'Peers';
  const tiles: { label: string; value: string; icon: WaaverIconName; note?: string }[] = [
    { label: 'Upload', value: formatSpeed(p.upBps), icon: 'upload' },
    { label: 'Ratio', value: p.ratio >= 0 ? p.ratio.toFixed(2) : '—', icon: 'refresh' },
    { label: 'Peers', value: peers, icon: 'peers', note: mobile > 0 ? networkCopy.boost.connectionsOnMobile(mobile) : undefined },
  ];
  return (
    <View style={styles.wrap}>
      {roles ? (
        // Expressive: three joined tiles, like the section picker above, but they only show numbers.
        <View style={styles.tiles}>
          {tiles.map((x, i) => (
            <View key={x.label} style={styles.slot}>
            <View style={[styles.tile, compact && styles.tileCompact, i === 0 && styles.tileFirst, i === tiles.length - 1 && styles.tileLast, { backgroundColor: colors.surfaceRaised }]} accessible accessibilityLabel={`${x.label} ${x.value}${x.note ? ` ${x.note}` : ''}`}>
              <WaaverIcon name={x.icon} size={24} color={dark ? roles.c : roles.a} />
              <Text style={[type.heading, styles.value, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>{x.value}</Text>
              <Text style={[type.body, styles.label, { color: colors.textMuted }]} numberOfLines={1}>{x.label}</Text>
              {x.note ? <Text style={[type.body, styles.note, { color: colors.textMuted }]} numberOfLines={2}>{x.note}</Text> : null}
            </View>
            </View>
          ))}
        </View>
      ) : (
      <StatGrid
        stats={[
          { label: 'Download', value: formatSpeed(p.downBps), tint: colors.download },
          { label: 'Upload', value: formatSpeed(p.upBps), tint: colors.upload },
          { label: 'ETA', value: p.etaSecs > 0 ? formatEta(p.etaSecs) : '—' },
          { label: 'Ratio', value: p.ratio >= 0 ? p.ratio.toFixed(2) : '—' },
          { label: 'Peers', value: peers, note: mobile > 0 ? networkCopy.boost.connectionsOnMobile(mobile) : undefined },
          { label: 'Size', value: p.totalBytes > 0 ? formatBytes(p.totalBytes) : '—' },
        ].filter((s) => box(s.label))}
      />
      )}
      <TimingRow timing={p.timing} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  tiles: { flexDirection: 'row', gap: 3 },
  slot: { flex: 1 },
  // Compact draws the tile shorter; the default keeps it at 148.
  tileCompact: { minHeight: 112 }, // design-exception: compact tile, shorter than the default 148
  tile: { minHeight: 148, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs, paddingVertical: spacing.md, borderRadius: 6 }, // design-exception: joined tile, tight inner corners
  tileFirst: { borderTopLeftRadius: 32, borderBottomLeftRadius: 32 }, // design-exception: round outer end
  tileLast: { borderTopRightRadius: 32, borderBottomRightRadius: 32 }, // design-exception: round outer end
  value: { fontSize: 20, lineHeight: 26 }, // design-exception: tile numeral
  label: { fontSize: 14 }, // design-exception: tile label 14
  note: { fontSize: 11, textAlign: 'center' }, // design-exception: tile note 11
});
