/**
 * Every setting wears its own icon in a soft circle, in the colour of the settings group it belongs to (Appearance blue,
 * Sounds purple and so on). The group comes from `SettingTone`, set by each settings page and by each row of the main
 * Settings list. Expressive only: with no tone, or in Classic, nothing here draws.
 */
import React, { createContext, useContext } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { alpha, spacing, type } from '../../constants/theme';
import { mixHex } from '../../constants/expressivePalette';
import { SETTINGS_ACCENTS, SETTINGS_BLACK, SETTINGS_SHAPES, SETTINGS_WHITE } from '../../constants/settingsAccents';
import { ensureContrast, boldenHex, contrastRatio } from '../../utils/color';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { GoogleIcon, ROW_ICONS } from '../WaaverIcon';

/**
 * The settings route a row belongs to, such as `interface` or `browser-privacy`. `settings`, the main list, takes the
 * theme's own colour: group colours show only on each group's own page.
 */
export const SettingTone = createContext<string | null>(null);

const FAMILY: [RegExp, string][] = [
  [/^browser/, 'browser'], [/subtitle/, 'subtitles'], [/^network/, 'network'], [/^video-sites/, 'video-sites'],
  [/^saved-folders/, 'storage'], [/^whats-new|^announcements/, 'updates'], [/^licenses/, 'about'],
];

/** A title's icon: the first pattern that matches, most specific first. */
const BY_TITLE: [RegExp, PixelIconName][] = [
  [/pure black|dark|night|^mode$/, 'moon'], [/colou?r|preset|palette|wallpaper|contrast|bold/, 'sun'], [/font|text|language/, 'text-size'],
  [/theme|look|layout|density|appearance|preview|icon/, 'interface'], [/animat|motion/, 'boost'], [/vibrat|haptic|gesture|swipe/, 'select'],
  [/sound|volume/, 'alarm'], [/notif|alert|remind/, 'bell'], [/error|fail|warn/, 'warning'], [/finish|complete|done/, 'check'],
  [/paus|resum/, 'pause'], [/remov|delet|clear|clean|forget|stop/, 'trash'], [/retry/, 'retry'], [/wi-?fi|mobile data|metered/, 'wifi'],
  [/password|key|sign.?in|account|encrypt/, 'lock'], [/priva|block|\bads?\b|https|safe|protect/, 'shield'], [/tracker/, 'tracker'],
  [/peer/, 'peers'], [/ratio/, 'ratio'], [/seed|upload|shar/, 'upload'], [/part|piece/, 'pieces'], [/queue|at once|active/, 'queue'],
  [/speed|limit|bandwidth|boost/, 'bandwidth'], [/batter|power|charg|background|awake/, 'power'], [/schedul|time|hour|history|recent|keep/, 'clock'],
  [/folder|save|location|storage|space|where/, 'folder'], [/clipboard|paste/, 'clipboard'], [/link|magnet/, 'link'], [/subtitle/, 'subtitles'],
  [/search|source|engine|provider/, 'search'], [/bookmark/, 'bookmark'], [/pop.?up|redirect|site|page|tab|browser/, 'browser'],
  [/port|proxy|vpn|connect|network|dns/, 'network'], [/backup|export/, 'upload'], [/update|version|download|restore|import/, 'download'],
  [/video|quality/, 'file-video'], [/audio|music/, 'file-audio'], [/sort|order/, 'sort'], [/licen|open.?source|code/, 'code'],
  [/tip|guide|help|what/, 'card-text'], [/support|donate/, 'heart'], [/stats/, 'grid'], [/add|start|new/, 'plus'],
];

export interface SettingAccent {
  slug: string;
  /** The lighter fill behind an explanation, and the words on it. */
  tip: string;
  onTip: string;
  /** The group's colour at full strength, for the page's big icon, and the ink that reads on it. */
  hex: string;
  onHex: string;
  /** A pale step of it, and the ink on it: chips and small buttons. */
  fill: string;
  onFill: string;
  /** The fill of the chosen one of a row of them. */
  chosen: string;
  /** The page's own shape. */
  shape: (typeof SETTINGS_SHAPES)[keyof typeof SETTINGS_SHAPES];
  /** The circle's fill. */
  bg: string;
  /** The icon on it. */
  fg: string;
  /** Descriptions under a setting, readable on the tile. */
  ink: string;
}

/** A settings route's group colour. */
export function groupColor(slug: string): string {
  return boldenHex(SETTINGS_ACCENTS[slug] ?? SETTINGS_ACCENTS[FAMILY.find(([re]) => re.test(slug))?.[1] ?? 'about'], 0.72);
}

/** Pure white or black for a glyph on a coloured shape: whichever the shape's colour can carry, never a grey. */
export function onShape(hex: string): string {
  return contrastRatio(SETTINGS_WHITE, hex) >= 3 ? SETTINGS_WHITE : SETTINGS_BLACK;
}

export function useSettingAccent(): SettingAccent | null {
  const slug = useContext(SettingTone);
  const { colors, expressive, dark } = useTheme();
  if (!expressive || !slug) return null;
  const main = slug === 'settings';
  // Every settings page wears the palette's own accent, the same as the presets, not a colour of its own.
  const hex = colors.accent;
  const bg = mixHex(hex, dark ? SETTINGS_BLACK : SETTINGS_WHITE, dark ? 0.62 : 0.8);
  const solid = ensureContrast(hex, SETTINGS_WHITE, 4.5);
  // Tonal, as Material 3 Expressive draws choices: a pale wash of the group's colour, the chosen one a step stronger.
  const fill = dark ? mixHex(solid, SETTINGS_BLACK, 0.68) : mixHex(hex, SETTINGS_WHITE, 0.82);
  const chosen = dark ? mixHex(solid, SETTINGS_BLACK, 0.3) : mixHex(hex, SETTINGS_WHITE, 0.55);
  const onFill = dark ? SETTINGS_WHITE : ensureContrast(mixHex(hex, SETTINGS_BLACK, 0.5), chosen, 4.5);
  const family = slug in SETTINGS_SHAPES ? slug : (FAMILY.find(([re]) => re.test(slug))?.[1] ?? 'about');
  const shape = SETTINGS_SHAPES[family as keyof typeof SETTINGS_SHAPES] ?? 'circle';
  // The explanation slice is the group colour seen through: a quiet wash with the theme's own words on it.
  const tip = dark ? alpha(hex, 0.24) : alpha(boldenHex(hex, 1.3), 0.22);
  return { slug, shape, tip, onTip: colors.text, fill, onFill, chosen, hex, onHex: onShape(hex), bg, fg: ensureContrast(hex, bg, 4.5), ink: main ? colors.textMuted : dark ? ensureContrast(hex, colors.surface, 4.5) : mixHex(hex, SETTINGS_BLACK, 0.7) };
}

export function settingIcon(title: string, slug: string): PixelIconName {
  const t = title.toLowerCase();
  return BY_TITLE.find(([re]) => re.test(t))?.[1] ?? BY_TITLE.find(([re]) => re.test(slug))?.[1] ?? 'settings';
}

export function SettingBadge({ title, icon }: { title: string; icon?: PixelIconName }) {
  const accent = useSettingAccent();
  if (!accent) return null;
  return (
    <View style={[styles.circle, { backgroundColor: accent.bg }]} testID="setting-badge">
      {ROW_ICONS[title] ? (
        <GoogleIcon name={ROW_ICONS[title]} size={20} color={accent.fg} />
      ) : (
        <PixelIcon name={icon ?? settingIcon(title, accent.slug)} size={20} color={accent.fg} />
      )}
    </View>
  );
}

/** The heading line of a setting that holds its own controls: its circle, then its name. */
export function SettingHead({ title, icon, plain }: { title: string; icon?: PixelIconName; /** The heading's style where no circle is drawn (Classic). */ plain?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  const accent = useSettingAccent();
  if (!accent) return plain ? <Text style={plain}>{title}</Text> : null;
  return (
    <View style={styles.head}>
      <SettingBadge title={title} icon={icon} />
      <Text style={[type.bodyStrong, styles.title, { color: colors.text, fontSize: type.size.lg }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, // design-exception: setting icon circle 40
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1 },
});
