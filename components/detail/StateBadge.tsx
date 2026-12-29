import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PausedBy, TorrentState } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';

import { ThemeColors, alpha, radius, spacing, type } from '../../constants/theme';
import { stateColor, stateLabel } from './torrentLabels';
import type { BlockContext } from '../../utils/blocks/reasons';

interface Props {
  state: TorrentState;
  pausedBy?: PausedBy | null;
  moveProgress?: number | null;
  /** "HH:MM" shown on a scheduled pause. */
  resumesAt?: string | null;
  /** Active blocks and queue size, so the label can say why a torrent is held. */
  blocks?: BlockContext;
  /** Set while a magnet looks for its metadata. */
  resolving?: { peersSeen: number | null; secs: number } | null;
  /** Replaces the state's own words, for example "All files skipped". */
  label?: string;
  /** The engine's finished flag: a paused seed-limit stop that is not finished reads as paused. */
  finished?: boolean;
}

export function StateBadge({ state, pausedBy, moveProgress, resumesAt, resolving, blocks, label, finished }: Props) {
  const { colors, expressive, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const tint = stateColor(state, colors);
  const words = label ?? stateLabel(state, pausedBy, { moveProgress, resumesAt, resolving, blocks, finished });
  // Expressive: a plain pause already shows in the speed and the Resume button. Other states say why.
  if (expressive && words === 'Paused') return null;
  return (
    <View style={[styles.badge, expressive && roles ? { backgroundColor: roles.bC } : { borderColor: tint, backgroundColor: alpha(tint, 0.12) }]}>
      <Text style={[styles.text, { color: expressive && roles ? roles.bCon : tint }]}>{words}</Text>
    </View>
  );
}

const makeStyles = (_c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    badge: {
      alignSelf: 'flex-start',
      paddingHorizontal: expressive ? spacing.md : spacing.sm,
      paddingVertical: expressive ? spacing.xs : 2,
      borderRadius: expressive ? M3Radius.full : radius.sm,
      borderWidth: expressive ? 0 : 1,
    },
    text: { ...type.bodyStrong, fontSize: type.size.sm },
  });
