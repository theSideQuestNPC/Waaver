import React, { useMemo } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { DetailPeer, DetailTracker } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';

import { ThemeColors, alpha, radius, spacing, type } from '../../constants/theme';
import { formatSpeed } from '../../constants/format';
import { PressableScale } from '../ui/PressableScale';
import { WaaverIcon } from '../WaaverIcon';
import { PixelIcon } from '../PixelIcon';
import { FactBadge } from './factRow';


export function PeerRow({ peer, shape }: { peer: DetailPeer; shape?: ViewStyle }) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  return (
    <View style={[styles.listItem, expressive && styles.peerRich, shape]} accessible accessibilityLabel={`${peer.addr}, ${peer.client || 'unknown client'}`}>
      {expressive ? <FactBadge icon="peers" /> : null}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{peer.addr}</Text>
        <Text style={styles.meta} numberOfLines={1}>{peer.client || 'Unknown client'}</Text>
        <View style={styles.speeds}>
          <Text style={[styles.speed, { color: colors.download }]}>↓ {formatSpeed(peer.downBps)}</Text>
          <Text style={[styles.speed, { color: colors.upload }]}>↑ {formatSpeed(peer.upBps)}</Text>
        </View>
      </View>
    </View>
  );
}

export function TrackerRow({ tracker, onRemove, shape }: { tracker: DetailTracker; onRemove?: (tracker: DetailTracker) => void; shape?: ViewStyle }) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  return (
    <View style={[styles.trackerItem, shape]}>
      {expressive ? <FactBadge icon="tracker" /> : null}
      <Text style={styles.trackerUrl} selectable numberOfLines={2} ellipsizeMode="middle">{tracker.url}</Text>
      {onRemove ? (
        <PressableScale
          onPress={() => onRemove(tracker)}
          haptic="tap"
          accessibilityRole="button"
          accessibilityLabel={`Remove tracker ${tracker.url}`}
          containerStyle={styles.trackerRemoveWrap}
          style={styles.trackerRemove}
        >
          {expressive ? <WaaverIcon name="trash" size={20} color={colors.danger} /> : <PixelIcon name="trash" size={20} color={colors.danger} />}
        </PressableScale>
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: expressive ? M3Radius.large : radius.md,
      marginBottom: spacing.sm,
      paddingLeft: spacing.xs,
    },
    press: { flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingRight: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
    body: { flex: 1 },
    name: { ...type.mono, fontSize: type.size.md, color: c.text },
    skipped: { color: c.textMuted },
    meta: { ...type.mono, fontSize: type.size.xs, color: c.textMuted, marginTop: 2 },
    bar: { marginTop: spacing.sm },
    listItem: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: expressive ? M3Radius.large : radius.md,
      marginBottom: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
    },
    trackerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: c.surface,
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      borderRadius: expressive ? 28 : radius.md, // design-exception: tile radius 28
      marginBottom: spacing.sm,
      paddingLeft: expressive ? spacing.sm : spacing.md,
      paddingRight: spacing.sm,
      minHeight: 60,
    },
    peerRich: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    trackerRemoveWrap: { width: 40, height: 40, flexShrink: 0 },
    trackerRemove: { width: 40, height: 40, borderRadius: 20, backgroundColor: alpha(c.danger, 0.12), alignItems: 'center', justifyContent: 'center' }, // design-exception: round remove button 40
    trackerUrl: { ...type.mono, fontSize: expressive ? type.size.lg : type.size.md, textAlign: 'center', color: c.text, flex: 1, minWidth: 0, paddingVertical: spacing.sm },
    speeds: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.xs },
    speed: { ...type.mono, fontSize: type.size.sm },
  });
