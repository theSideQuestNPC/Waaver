import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, alpha, type } from '../../constants/theme';
import { DISPLAY_FONT } from '../../constants/fontStyles';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { SiteMarkForUrl, siteMarkFor } from '../brand/SiteMark';
import { ProgressBar } from '../ui/ProgressBar';
import { SoftShape } from '../expressive/SoftShape';
import { WavyProgress } from '../expressive/WavyProgress';
import type { TransferCardPalette } from './cardPalette';

/**
 * Cards sit one below the other, never overlapping. Each card is 132 high and fully rounded, with badge, name, percent,
 * wave and status.
 */
export const STACK_CARD_HEIGHT = 132;
export const STACK_OVERLAP = 0;
export const STACK_STRIP = STACK_CARD_HEIGHT - STACK_OVERLAP;

export type StackPosition = 'first' | 'middle' | 'last' | 'only';

/** Every card is rounded on all four corners now that cards no longer stack. */
export function stackCorners(_pos?: StackPosition) {
  void _pos;
  const radius = 32; // design-exception: card radius 32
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
}

/** What a stacked transfer card shows: badge, name, percent, the wave and the status line. */
export function ExpressiveCardFace({ palette, glyph, siteUrl, showFileIcon, selectionMode, selected, name, meta, pct, indeterminate, active, status, actionSlot = true }: ExpressiveCardFaceProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const fg = palette?.foreground ?? colors.text;
  return (
    <View style={styles.face}>
      <View style={styles.top}>
        {selectionMode ? (
          <View style={styles.badge}>
            <PixelIcon name={selected ? 'select' : 'checkbox-empty'} size={24} color={fg} />
          </View>
        ) : showFileIcon ? (
          <View style={styles.badge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <SoftShape spin={active} kind={palette?.shape ?? 'burst'} size={48} fill={palette?.iconBackground ?? colors.accentText}>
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
          <WavyProgress progress={pct / 100} color={fg} active={active} />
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
    badge: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    titles: { flex: 1, minWidth: 0 },
    name: { ...type.heading, fontSize: 17, lineHeight: 22 }, // design-exception: card title 17
    metaPill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 1, marginTop: 3 }, // design-exception: card detail chip
    meta: { ...type.bodyStrong, fontSize: 12, lineHeight: 16 }, // design-exception: card detail 12
    pct: { fontFamily: DISPLAY_FONT, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 }, // design-exception: card percent in the display face
    sign: { fontSize: 14, lineHeight: 18, letterSpacing: 0 }, // design-exception: percent sign 14
    wave: { marginTop: 6, height: 28, justifyContent: 'center', marginRight: PAUSE_SLOT },
    bottom: { marginTop: 2, height: 18, justifyContent: 'center', marginRight: 18 },
  });
