import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, type } from '../../constants/theme';
import { mixHex } from '../../constants/expressivePalette';
import { SPEED_FONT } from '../../constants/fontStyles';
import { Figures } from '../ui/Figures';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { SiteMarkForUrl, siteMarkFor } from '../brand/SiteMark';
import { ProgressBar } from '../ui/ProgressBar';
import { SoftShape } from '../expressive/SoftShape';
import { badgeShapeFor, type TransferCardPalette } from './cardPalette';
import { WaaverIcon } from '../WaaverIcon';
import { usePicture, usePinned } from '../../utils/prefs/extras';

/** Cards in a section join into one list. A running one is a small ticket that fills with colour as it downloads. */
export const STACK_CARD_HEIGHT = 108;
/** A finished card holds only a tick, a name and a size, so it sits lower. */
export const DONE_CARD_HEIGHT = 72;

export type StackPosition = 'first' | 'middle' | 'last' | 'only';

/** Round on the outside of a group, tight where two cards meet. A card alone in its group is shaped like a middle one. */
export function stackCorners(pos: StackPosition = 'only') {
  const top = pos === 'first' ? 28 : 6; // design-exception: group corners 28 / 6
  const bottom = pos === 'last' ? 28 : 6; // design-exception: group corners 28 / 6
  return { borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom };
}
/** The ticket stub on the right: the percent, past a tear line with a bite out of each end. */
const STUB_W = 82; // design-exception: ticket stub width
const NOTCH = 18; // design-exception: the bite at each end of the tear line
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
  /** True only while bytes arrive: the block takes its colour. Otherwise it is grey. */
  active: boolean;
  status: React.ReactNode;
  /** True when the card carries a button (Retry, Open...): it takes the stub's place. */
  actionSlot?: boolean;
  /** Finished: tick, name and size only. No percent, bar or status line. */
  done?: boolean;
  /** Paused or queued: the badge rests as a circle. Only a running transfer wears a star-like shape. */
  waiting?: boolean;
  /** The list key (`t:<id>` or `d:<id>`), for the pin and the picture. */
  pinKey?: string;
}

/** What a stacked transfer card shows: badge, name, percent, the wave and the status line. */
export function ExpressiveCardFace({ palette, glyph, siteUrl, showFileIcon, selectionMode, selected, name, meta, pct, indeterminate, active, status, actionSlot = false, done, waiting, pinKey }: ExpressiveCardFaceProps) {
  const { colors, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const fg = palette?.foreground ?? colors.text;
  // One solid block of the primary, as wide as the download is far. A still card goes grey.
  const under = palette?.background ?? colors.surface;
  const water = mixHex(under, active ? roles?.a ?? colors.accent : fg, active ? 0.4 : 0.12);
  const pinned = usePinned(pinKey);
  const picture = usePicture(pinKey);
  // Pinned cards wear a small anchor on their badge.
  const anchor = pinned ? (
    <View style={[styles.pin, { backgroundColor: fg }]} accessible accessibilityLabel="Pinned">
      <WaaverIcon name="anchor" size={13} color={under} />
    </View>
  ) : null;
  if (done) {
    return (
      <View style={styles.doneFace}>
        <View style={[styles.tick, { backgroundColor: palette?.iconBackground ?? colors.accentText }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {picture && !selectionMode ? <Image source={{ uri: picture }} style={styles.picture} resizeMode="cover" /> : <PixelIcon name={selectionMode ? (selected ? 'select' : 'checkbox-empty') : 'check'} size={24} color={palette?.iconForeground ?? colors.surface} />}
          {anchor}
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
      {indeterminate ? null : <View style={[styles.fill, { width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: water }]} />}
      <View style={[styles.main, actionSlot && styles.mainAction]}>
        {selectionMode ? (
          <View style={styles.badge}>
            <PixelIcon name={selected ? 'select' : 'checkbox-empty'} size={24} color={fg} />
          </View>
        ) : showFileIcon ? (
          <View style={styles.badge}>
            {picture ? <Image source={{ uri: picture }} style={styles.picture} resizeMode="cover" /> : <SoftShape spin={active} kind={waiting ? 'circle' : palette ? badgeShapeFor(glyph) : 'burst'} size={44} fill={palette?.iconBackground ?? colors.accentText}>
              {siteMarkFor(siteUrl) ? (
                <SiteMarkForUrl url={siteUrl} size={24} color={palette?.iconForeground ?? colors.textMuted} />
              ) : (
                <PixelIcon name={glyph} size={24} color={palette?.iconForeground ?? colors.textMuted} />
              )}
            </SoftShape>}
            {anchor}
          </View>
        ) : null}
        <View style={styles.titles}>
          <Text style={[styles.name, { color: fg }]} numberOfLines={actionSlot ? 1 : 2} ellipsizeMode="tail">
            {name}
          </Text>
          <View style={styles.status}>{status}</View>
          {indeterminate ? <ProgressBar indeterminate decorative tint={roles?.a ?? colors.accent} /> : null}
        </View>
      </View>
      {actionSlot ? null : (
        <View style={styles.stub}>
          <Svg width={2} height={STACK_CARD_HEIGHT - NOTCH} style={styles.tear}>
            <Line x1={1} y1={4} x2={1} y2={STACK_CARD_HEIGHT - NOTCH - 4} stroke={fg} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="5 6" strokeLinecap="round" />
          </Svg>
          <View style={[styles.notch, styles.notchTop]} />
          <View style={[styles.notch, styles.notchBottom]} />
          <Figures value={indeterminate ? '…' : String(Math.round(pct))} suffix={indeterminate ? null : '%'} style={[styles.pct, { color: fg }]} suffixStyle={styles.sign} />
        </View>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    face: { flex: 1, flexDirection: 'row', overflow: 'hidden' },
    fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
    main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 8 }, // design-exception: card padding 14 / 8
    // With a button on the card, the text keeps to the top and leaves the bottom row to it.
    mainAction: { alignItems: 'flex-start', paddingTop: 12, paddingRight: 16 }, // design-exception: card padding 12 / 16
    stub: { width: STUB_W, alignItems: 'center', justifyContent: 'center' },
    tear: { position: 'absolute', left: -1, top: NOTCH / 2 },
    notch: { position: 'absolute', left: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: c.bg },
    notchTop: { top: -NOTCH / 2 },
    notchBottom: { bottom: -NOTCH / 2 },
    doneFace: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 }, // design-exception: finished card row
    tick: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, // design-exception: soft square tick badge
    badge: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    picture: { width: 46, height: 46, borderRadius: 14 }, // design-exception: card picture, same as the badge
    pin: { position: 'absolute', right: -6, top: -6, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, // design-exception: pin badge 20
    titles: { flex: 1, minWidth: 0 },
    name: { ...type.heading, fontSize: 17, lineHeight: 22 }, // design-exception: card title 17
    meta: { ...type.bodyStrong, fontSize: 12, lineHeight: 16 }, // design-exception: card detail 12
    pct: { fontFamily: SPEED_FONT, fontSize: 46, lineHeight: 52 }, // design-exception: card percent in the speed face
    sign: { fontSize: 22, lineHeight: 26 }, // design-exception: percent sign 22
    status: { height: 18, justifyContent: 'center', marginTop: 4 }, // design-exception: status 4 under the name
  });
