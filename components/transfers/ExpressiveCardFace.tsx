import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, alpha, type } from '../../constants/theme';
import { SPEED_FONT } from '../../constants/fontStyles';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { SiteMarkForUrl, siteMarkFor } from '../brand/SiteMark';
import { ProgressBar } from '../ui/ProgressBar';
import { SoftShape } from '../expressive/SoftShape';
import { WavyProgress } from '../expressive/WavyProgress';
import { badgeShapeFor, type TransferCardPalette } from './cardPalette';

/**
 * Cards sit one below the other, never overlapping. Each card is 132 high and fully rounded, with badge, name, percent,
 * wave and status.
 */
export const STACK_CARD_HEIGHT = 132;
/** A finished card holds only a tick, a name and a size, so it sits lower. */
export const DONE_CARD_HEIGHT = 84;

export type StackPosition = 'first' | 'middle' | 'last' | 'only';

/** Every card is rounded on all four corners now that cards no longer stack. A running card is the roundest, a finished one the squarest. */
export function cardRadius(state: 'live' | 'paused' | 'done'): number {
  return state === 'done' ? 20 : state === 'paused' ? 26 : 34; // design-exception: corner radius by state
}

export function stackCorners(_pos?: StackPosition, radius = 32) { // design-exception: card radius 32 while running
  void _pos;
  return { borderTopLeftRadius: radius, borderTopRightRadius: radius, borderBottomLeftRadius: radius, borderBottomRightRadius: radius };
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
  /** A torrent wears its own badge shape; anything else takes the shape of its file type. */
  torrent?: boolean;
  /** Finished: tick, name and size only. No percent, bar or status line. */
  done?: boolean;
  /** Paused or queued: the badge rests as a circle. Only a running transfer wears a star-like shape. */
  waiting?: boolean;
}

/** What a stacked transfer card shows: badge, name, percent, the wave and the status line. */
export function ExpressiveCardFace({ palette, glyph, siteUrl, showFileIcon, selectionMode, selected, name, meta, pct, indeterminate, active, status, actionSlot = true, speed, torrent, done, waiting }: ExpressiveCardFaceProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const fg = palette?.foreground ?? colors.text;
  // 10 KB/s reads as calm, about 20 MB/s as flat out; the log scale keeps the middle of the range useful.
  const energy = active && speed && speed > 0 ? Math.max(0, Math.min(1, (Math.log10(speed + 1) - 4) / 3.3)) : undefined;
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
            <SoftShape spin={active} kind={waiting ? 'circle' : palette ? badgeShapeFor(glyph, torrent) : 'burst'} size={48} fill={palette?.iconBackground ?? colors.accentText}>
              {siteMarkFor(siteUrl) ? (
                <SiteMarkForUrl url={siteUrl} size={30} />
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
          <View style={[styles.metaPill, { backgroundColor: alpha(fg, 0.14) }]}>
            <Text style={[styles.meta, { color: fg }]} numberOfLines={1}>{meta}</Text>
          </View>
        </View>
        <Text style={[styles.pct, { color: fg }]}>
          {Math.round(pct)}
          <Text style={styles.sign}>%</Text>
        </Text>
      </View>
      <View style={[styles.wave, !actionSlot && { marginRight: 0 }]}>
        {indeterminate ? (
          <ProgressBar indeterminate decorative tint={fg} />
        ) : (
          <WavyProgress progress={pct / 100} color={fg} active={active} energy={energy} />
        )}
      </View>
      <View style={styles.bottom}>{status}</View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    face: { flex: 1, paddingTop: 14, paddingLeft: 20 }, // design-exception: card padding 12 / 18
    top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 18, height: 48 },
    doneFace: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 }, // design-exception: finished card row
    tick: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, // design-exception: soft square tick badge
    badge: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    titles: { flex: 1, minWidth: 0 },
    name: { ...type.heading, fontSize: 17, lineHeight: 22 }, // design-exception: card title 17
    metaPill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 1, marginTop: 3 }, // design-exception: card detail chip
    meta: { ...type.bodyStrong, fontSize: 12, lineHeight: 16 }, // design-exception: card detail 12
    pct: { fontFamily: SPEED_FONT, fontSize: 48, lineHeight: 52, letterSpacing: 0.5 }, // design-exception: card percent in the speed face, the same as the wave speed number
    sign: { fontSize: 22, lineHeight: 26, letterSpacing: 0 }, // design-exception: percent sign 22
    wave: { marginTop: 6, height: 28, justifyContent: 'center', marginRight: PAUSE_SLOT },
    bottom: { marginTop: 2, height: 18, justifyContent: 'center', marginRight: 18 },
  });
