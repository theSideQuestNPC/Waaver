import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, type } from '../../constants/theme';
import { SPEED_FONT } from '../../constants/fontStyles';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { SiteMarkForUrl, siteMarkFor } from '../brand/SiteMark';
import { ProgressBar } from '../ui/ProgressBar';
import { SoftShape } from '../expressive/SoftShape';
import { WavyProgress } from '../expressive/WavyProgress';
import { badgeShapeFor, type TransferCardPalette } from './cardPalette';

/** Cards in a section join into one list, like the rows on a detail page: badge, name and status, then the wave. */
export const STACK_CARD_HEIGHT = 108;
/** A finished card holds only a tick, a name and a size, so it sits lower. */
export const DONE_CARD_HEIGHT = 72;

export type StackPosition = 'first' | 'middle' | 'last' | 'only';

/** Round on the outside of a group, tight where two cards meet. */
export function stackCorners(pos: StackPosition = 'only') {
  const top = pos === 'middle' || pos === 'last' ? 6 : 28; // design-exception: group corners 28 / 6
  const bottom = pos === 'middle' || pos === 'first' ? 6 : 28; // design-exception: group corners 28 / 6
  return { borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom };
}
/** Room kept free on the right of the wave and status rows for the card's round Pause/Resume button. */
const PAUSE_SLOT = 104;

export interface ExpressiveCardFaceProps {
  palette: TransferCardPalette | null;
  glyph: PixelIconName;
  /** The link the transfer came from: a known social or video site shows its own logo instead of the file glyph. */
  siteUrl?: string | null;
  showFileIcon: boolean;
  selectionMode: boolean;
  selected: boolean;
  name: string;
  /** Shown on a finished card only. */
  meta: string;
  pct: number;
  indeterminate: boolean;
  /** True only while bytes arrive: the wave moves. Paused, queued and done stay flat. */
  active: boolean;
  status: React.ReactNode;
  /** False when the card has no button on the wave row (a swipe pauses and resumes), so the wave runs the full width. */
  actionSlot?: boolean;
  /** Bytes per second while it runs. A faster transfer gets a taller, quicker wave. */
  speed?: number;
  /** Finished: tick, name and size only. No percent, bar or status line. */
  done?: boolean;
  /** Paused or queued: the badge rests as a circle. Only a running transfer wears a star-like shape. */
  waiting?: boolean;
}

/** What a stacked transfer card shows: badge, name, percent, the wave and the status line. */
export function ExpressiveCardFace({ palette, glyph, siteUrl, showFileIcon, selectionMode, selected, name, meta, pct, indeterminate, active, status, actionSlot = true, speed, done, waiting }: ExpressiveCardFaceProps) {
  const { colors, roles, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const fg = palette?.foreground ?? colors.text;
  // 10 KB/s reads as calm, about 20 MB/s as flat out; the log scale keeps the middle of the range useful.
  const energy = active && speed && speed > 0 ? Math.max(0, Math.min(1, (Math.log10(speed + 1) - 4) / 3.3)) : undefined;
  // The tertiary yellow vanishes on a pale card, so light mode runs the wave in the primary.
  const wave = active && roles ? (dark ? roles.c : roles.a) : colors.textMuted;
  if (done) {
    return (
      <View style={styles.doneFace}>
        <View style={[styles.tick, { backgroundColor: palette?.iconBackground ?? colors.accentText }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <PixelIcon name={selectionMode ? (selected ? 'select' : 'checkbox-empty') : 'check'} size={24} color={palette?.iconForeground ?? colors.surface} />
        </View>
        <View style={styles.titles}>
          <Text style={[styles.name, { color: fg }]} numberOfLines={1} ellipsizeMode="middle">{name}</Text>
          {meta ? <Text style={[styles.meta, { color: fg }]} numberOfLines={1}>{meta}</Text> : null}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.face}>
      <View style={styles.top}>
        {selectionMode ? (
          <View style={styles.badge}>
            <PixelIcon name={selected ? 'select' : 'checkbox-empty'} size={24} color={fg} />
          </View>
        ) : showFileIcon ? (
          <View style={styles.badge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <SoftShape spin={active} kind={waiting ? 'circle' : palette ? badgeShapeFor(glyph) : 'burst'} size={44} fill={palette?.iconBackground ?? colors.accentText}>
              {siteMarkFor(siteUrl) ? (
                <SiteMarkForUrl url={siteUrl} size={24} color={palette?.iconForeground ?? colors.textMuted} />
              ) : (
                <PixelIcon name={glyph} size={24} color={palette?.iconForeground ?? colors.textMuted} />
              )}
            </SoftShape>
          </View>
        ) : null}
        <View style={styles.titles}>
          <Text style={[styles.name, { color: fg }]} numberOfLines={1} ellipsizeMode="tail">
            {name}
          </Text>
          <View style={styles.status}>{status}</View>
        </View>
      </View>
      <View style={styles.bottom}>
        <View style={styles.wave}>
          {indeterminate ? (
            <ProgressBar indeterminate decorative tint={wave} />
          ) : (
            <WavyProgress progress={pct / 100} color={wave} active={active} energy={energy} />
          )}
        </View>
        {actionSlot ? (
          <View style={styles.slot} />
        ) : (
          <Text style={[styles.pct, { color: active && roles ? wave : fg }]}>
            {Math.round(pct)}
            <Text style={styles.sign}>%</Text>
          </Text>
        )}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    face: { flex: 1, paddingTop: 12, paddingHorizontal: 16 }, // design-exception: card padding 12 / 16
    top: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 44 },
    doneFace: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 }, // design-exception: finished card row
    tick: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, // design-exception: soft square tick badge
    badge: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    titles: { flex: 1, minWidth: 0 },
    name: { ...type.heading, fontSize: 17, lineHeight: 22 }, // design-exception: card title 17
    meta: { ...type.bodyStrong, fontSize: 12, lineHeight: 16 }, // design-exception: card detail 12
    pct: { fontFamily: SPEED_FONT, fontSize: 32, lineHeight: 34, minWidth: 44, textAlign: 'right' }, // design-exception: card percent in the speed face
    sign: { fontSize: 16, lineHeight: 20 }, // design-exception: percent sign 16
    status: { height: 18, justifyContent: 'center' },
    bottom: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6, height: 34 },
    wave: { flex: 1, height: 28, justifyContent: 'center' },
    slot: { width: PAUSE_SLOT - 12 },
  });
