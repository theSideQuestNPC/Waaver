import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Pressable, ScrollView, StyleSheet, Text, View, StyleProp, ViewStyle, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SETTINGS_INDEX } from '../../utils/settingsIndex';
import { FocusAnchor, SettingsFocusProvider, rowKey } from './settingsFocus';
import { PopIn } from '../motion/PopIn';
import { SettingsTheme, useTheme } from '../../context/ThemeContext';
import { ThemeColors, radius, spacing, type } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { Button, Chip, IconButton, Screen, SectionHeader, Sheet, TextField } from '../ui';
import type { TextFieldRef } from '../ui/TextField';
import { mixHex, type ExpressiveRoles } from '../../constants/expressivePalette';
import { SoftShape } from '../expressive/SoftShape';
import { CornerGlow } from './CornerGlow';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { ListGroupContext } from '../ui/ListRow';
import { SettingHead, SettingTone, groupColor, useSettingAccent, onShape } from './SettingBadge';

/** Sub-screen shell: header with back, scrolling body, instant-apply content. */
export function SettingsPage({
  title,
  children,
  scrollToRef,
  onScrollBeginDrag,
  maxWidth = 960,
}: {
  title: string;
  children: React.ReactNode;
  /** The column's width on a wide screen. A page with its own columns asks for more. */
  maxWidth?: number;
  /** Filled with the page's scroll function, so a control on the page can bring another part into view. */
  scrollToRef?: React.MutableRefObject<((y: number, animated: boolean) => void) | null>;
  /** The page's own scroll started a drag. */
  onScrollBeginDrag?: () => void;
}) {
  const router = useRouter();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const contentRef = useRef<React.ComponentRef<typeof View>>(null);
  // The search result's index entry says which row title and section to look for on this page.
  const target = useMemo(() => {
    const entry = focus ? SETTINGS_INDEX.find((e) => e.id === focus) : null;
    return entry ? { title: entry.title, section: entry.section } : null;
  }, [focus]);
  const { expressive } = useTheme();
  const insets = useSafeAreaInsets();
  // Expressive: the whole page scrolls, and the back button floats over it once it has moved.
  const [floating, setFloating] = useState(false);
  // The page's own route names its colour, such as `browser-privacy`.
  const pathname = usePathname();
  const [tone] = useState(() => pathname.split('/').filter(Boolean).pop() ?? null);
  const { width, height } = useWindowDimensions();
  const compact = useUiLayout() === 'compact';
  // A wide screen keeps the page in a centred column; the corner glow then belongs to the screen, or the column would cut it off.
  const wide = width >= 840;
  const pageStyle = useMemo(() => makePageStyle(expressive, wide, compact, maxWidth), [expressive, wide, compact, maxWidth]);
  const scrollTo = useCallback((y: number, animated: boolean) => scrollRef.current?.scrollTo({ y, animated }), []);
  useEffect(() => {
    if (!scrollToRef) return;
    scrollToRef.current = scrollTo;
    return () => {
      scrollToRef.current = null;
    };
  }, [scrollToRef, scrollTo]);
  // Clear the param so coming back to this page does not scroll again.
  // A cold start can still be mounting the root navigator when the highlight ends; setParams then throws and closed the
  // app (on a phone, "Attempted to navigate before mounting the Root Layout", stack top setParams). Clearing the
  // param only stops a second scroll on return, so skipping it once is harmless.
  const onDone = useCallback(() => {
    try {
      router.setParams({ focus: undefined } as never);
    } catch {
      // Not mounted yet.
    }
  }, [router]);
  // A long page shows its top at once and draws the rest after the slide, unless search is sending you further down.
  const [whole, setWhole] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setWhole(true), REST_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <SettingTone.Provider value={tone}>
    <SettingsTheme accent={null}>
    <Screen title={expressive ? undefined : title} onBack={expressive ? undefined : () => router.back()} edges={expressive ? ['left', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom']}>
      <View style={pageFill}>
      {expressive && wide ? <CornerGlow /> : null}
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} overScrollMode="always" bounces ref={scrollRef} style={pageFill} keyboardShouldPersistTaps="handled" onScrollBeginDrag={onScrollBeginDrag} scrollEventThrottle={32} onScroll={expressive ? (e) => setFloating(e.nativeEvent.contentOffset.y > 12) : undefined}>
        <View ref={contentRef} collapsable={false} style={[pageStyle, expressive && { paddingTop: insets.top + BACK_ROOM }]}>
          {expressive && !wide ? <CornerGlow /> : null}
          {expressive ? <SettingsHero title={title} /> : null}
          <SettingsFocusProvider target={target} contentRef={contentRef} scrollTo={scrollTo} onDone={onDone}>
            {expressive ? joinHeadings(children, compact).slice(0, whole || target ? undefined : FIRST_GROUPS).map((child, i) => (
              <PopIn key={i} index={i} grow={false}>{child}</PopIn>
            )) : children}
          </SettingsFocusProvider>
        </View>
      </ScrollView>
      {expressive ? <FloatingBack top={insets.top} floating={floating} onPress={() => router.back()} /> : null}
      </View>
    </Screen>
    </SettingsTheme>
    </SettingTone.Provider>
  );
}

const FIRST_GROUPS = 2;
const REST_AFTER_MS = 250;

/** Room the floating back button takes above the page's own content. */
const BACK_ROOM = 64; // design-exception: a 48 button with 8 above and below

/** Back, over the page: a bare arrow, never a circle. Once the page moves, the page colour fades down behind it. */
function FloatingBack({ top, floating, onPress }: { top: number; floating: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <>
      {floating ? (
        <View pointerEvents="none" style={[floatStyles.fade, { height: top + BACK_ROOM }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="wvBack" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0.65" stopColor={colors.bg} stopOpacity={1} />
                <Stop offset="1" stopColor={colors.bg} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#wvBack)" />
          </Svg>
        </View>
      ) : null}
      <View style={[floatStyles.back, { top: top + spacing.sm }]}>
        <IconButton icon="back" bare onPress={onPress} accessibilityLabel="Go back" />
      </View>
    </>
  );
}

const floatStyles = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0, top: 0 },
  back: { position: 'absolute', left: spacing.md },
});

/** A section heading and the block under it move as one, so the page's wide gap falls above the heading, not below. */
function joinHeadings(children: React.ReactNode, compact: boolean): React.ReactNode[] {
  const kids = React.Children.toArray(children);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < kids.length; i++) {
    const kid = kids[i];
    // A fragment's blocks get the page's own gap, or its cards and tips sit flush against each other.
    if (React.isValidElement<{ children?: React.ReactNode }>(kid) && kid.type === React.Fragment) {
      out.push(<View key={kid.key} style={compact ? compactGroup : groupStyle}>{joinHeadings(kid.props.children, compact)}</View>);
    } else if (React.isValidElement(kid) && kid.type === SectionHeader && i + 1 < kids.length) {
      out.push(
        <View key={kid.key} style={sectionStyle}>
          {kid}
          {kids[++i]}
        </View>,
      );
    } else out.push(kid);
  }
  return out;
}

const HERO_ICONS: [RegExp, WaaverIconName][] = [
  [/announce/i, 'announcement'], [/profile|medal/i, 'anchor'],
  [/appearance/i, 'interface'], [/sound|haptic/i, 'alarm'], [/download|adding|finishing/i, 'download'], [/browser|pop-?up|ad /i, 'browser'], [/network|wi-?fi/i, 'wifi'],
  [/notif|alert/i, 'bell'], [/speed|bandwidth|limit/i, 'bandwidth'], [/power|battery/i, 'power'], [/search/i, 'search'], [/assistant/i, 'assistant'],
  [/about/i, 'about'], [/update/i, 'download'], [/backup|restore/i, 'upload'], [/storage|folder/i, 'folder'], [/schedul/i, 'schedule'],
  [/subtitle/i, 'subtitles'], [/video/i, 'file-video'], [/feed|auto/i, 'feeds'], [/watch|radar/i, 'radar'], [/debrid/i, 'cloud'],
];

/** The big header of an Expressive settings page: a soft badge with the page's icon, then the page's name large. */
function SettingsHero({ title }: { title: string }) {
  const { roles, colors } = useTheme();
  const accent = useSettingAccent();
  const r = roles as ExpressiveRoles | null;
  if (!r) return null;
  const icon = HERO_ICONS.find(([re]) => re.test(title))?.[1] ?? 'settings';
  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.xs }}>
      <SoftShape spin kind={accent?.shape ?? 'circle'} size={76} fill={accent?.hex ?? r.a}>
        <WaaverIcon name={icon} size={34} color={accent?.onHex ?? onShape(r.a)} />
      </SoftShape>
      <Text accessibilityRole="header" style={{ ...type.heading, fontSize: 34, // design-exception: sheet page title 34
        lineHeight: 38, letterSpacing: -0.6, color: colors.text }}>
        {title}
      </Text>
    </View>
  );
}

const pageFill: StyleProp<ViewStyle> = { flex: 1 };

const makePageStyle = (expressive: boolean, wide: boolean, compact: boolean, maxWidth: number): StyleProp<ViewStyle> => ({
  width: '100%',
  maxWidth: wide ? maxWidth : undefined,
  alignSelf: wide ? 'center' : 'stretch',
  paddingHorizontal: expressive ? (compact ? spacing.md : spacing.xxl) : spacing.lg,
  paddingTop: expressive ? (compact ? spacing.sm : spacing.xl) : spacing.lg,
  gap: expressive ? (compact ? spacing.md : spacing.xxl) : compact ? spacing.md : spacing.lg,
  paddingBottom: spacing.xxxl,
});

/** The corner a tile keeps where it meets its neighbour; the group's own two ends are round. */
export const TILE_INNER_RADIUS = 6; // design-exception: grouped tiles meet with a small corner

/**
 * A group of related controls. Classic draws it as a bordered card. Expressive gives every row its own tile, 3 apart,
 * with the group's first and last corners round and no lines between; ListRows inside lose their own corner. A
 * component with `ownTiles = true` draws several tiles itself and is left unwrapped.
 */
export function Card({ children, pad = false }: { children: React.ReactNode; /** For your own content (text, fields, buttons) instead of rows: keeps it clear of the rounded corners. */ pad?: boolean }) {
  const { colors, expressive, roles } = useTheme();
  const s = useMemo(() => makeStyles(colors, expressive, roles), [colors, expressive, roles]);
  const group = useSettingAccent();
  if (pad) return <View style={[s.card, s.padded]}>{children}</View>;
  if (!expressive) return <View style={s.card}>{children}</View>;
  const flat = flattenRows(children);
  const rows: React.ReactNode[] = group ? flat : padCaptions(flat, s.captionBlock);
  return (
    <ListGroupContext.Provider value={true}>
      <View style={s.tiles}>
        {rows.map((child, i) => {
          if (ownTiles(child)) return <React.Fragment key={i}>{child}</React.Fragment>;
          const { row, tips } = group ? splitTips(child) : { row: child, tips: [] };
          return (
            <React.Fragment key={i}>
              {row ? (
                <View style={s.tile} testID="setting-tile">
                  {row}
                </View>
              ) : null}
              {tips.length ? <TipTile tips={tips} /> : null}
            </React.Fragment>
          );
        })}
      </View>
    </ListGroupContext.Provider>
  );
}

/** A setting's explanation as its own slice of the group, in the group's colour, between its setting and the next. */
export function TipTile({ tips }: { tips: React.ReactNode[] }) {
  const { colors, expressive, roles } = useTheme();
  const s = useMemo(() => makeStyles(colors, expressive, roles), [colors, expressive, roles]);
  const group = useSettingAccent();
  if (!group) return <View style={s.captionBlock}>{tips.map((t, i) => <Caption key={i}>{t}</Caption>)}</View>;
  return (
    <View style={[s.tile, s.tipTile, { backgroundColor: group.tip }]}>
      {tips.map((t, i) => (
        <Text key={i} style={[s.caption, { color: group.onTip }]}>{t}</Text>
      ))}
    </View>
  );
}

/** Takes the explanation out of a row, so it can have a slice of its own. Warnings stay where they are. */
function splitTips(row: React.ReactNode): { row: React.ReactNode; tips: React.ReactNode[] } {
  type Props = { children?: React.ReactNode; caption?: unknown; tone?: string };
  const plain = (n: React.ReactNode): n is React.ReactElement<Props> => React.isValidElement<Props>(n) && n.type === Caption && !n.props.tone;
  if (plain(row)) return { row: null, tips: [row.props.children] };
  if (!React.isValidElement<Props>(row)) return { row, tips: [] };
  if (typeof row.props.caption === 'string') return { row: React.cloneElement(row, { caption: undefined }), tips: [row.props.caption] };
  if (row.type === View) {
    const kids = React.Children.toArray(row.props.children);
    const tips = kids.filter(plain).map((c) => (c as React.ReactElement<Props>).props.children);
    if (tips.length) return { row: React.cloneElement(row, undefined, ...kids.filter((k) => !plain(k))), tips };
  }
  return { row, tips: [] };
}

function ownTiles(n: React.ReactNode): boolean {
  return React.isValidElement(n) && !!(n.type as { ownTiles?: boolean }).ownTiles;
}

/**
 * A Caption placed straight in the card has no padding of its own, so the rounded corner clips it. Consecutive Captions
 * get one padded box: room above the words and clear of the corner.
 */
function padCaptions(rows: React.ReactNode[], style: ViewStyle): React.ReactNode[] {
  const isCaption = (n: React.ReactNode) => React.isValidElement(n) && n.type === Caption;
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < rows.length) {
    const row = rows[i];
    if (isCaption(row)) {
      const group: React.ReactNode[] = [];
      while (i < rows.length && isCaption(rows[i])) group.push(rows[i++]);
      const box = <View key={`caption-${out.length}`} style={style}>{group}</View>;
      const above = out[out.length - 1];
      if (above && !ownTiles(above)) out[out.length - 1] = <View key={`with-caption-${out.length}`}>{above}{box}</View>;
      else out.push(box);
    } else {
      out.push(row);
      i++;
    }
  }
  return out;
}

/** Opens fragments so every row inside a group gets its own tile. */
function flattenRows(node: React.ReactNode): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  React.Children.forEach(node, (child) => {
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
      out.push(...flattenRows(child.props.children));
    } else if (child !== null && child !== undefined && typeof child !== 'boolean') {
      out.push(child);
    }
  });
  return out;
}

/** Small muted explanation under a control. */
export function Caption({ children, tone }: { children: React.ReactNode; tone?: 'warning' }) {
  const { colors, expressive } = useTheme();
  const s = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const group = useSettingAccent();
  const inGroup = React.useContext(ListGroupContext);
  // A tip on a settings page is its own filled block in the group's colour, in a card or under it.
  if (group && !tone) {
    return (
      <View style={[s.tip, !inGroup && s.tipTile, { backgroundColor: group.tip }]}>
        <Text style={[s.caption, { color: group.onTip }]}>{children}</Text>
      </View>
    );
  }
  return <Text style={[s.caption, tone === 'warning' && { color: colors.warning }]}>{children}</Text>;
}

/** SectionHeader, then one or more cards, then an optional caption directly under them. Same spacing as the Settings root. */
export function Section({ title, caption, children }: { title: string; caption?: string; children: React.ReactNode }) {
  return (
    <View style={sectionStyle}>
      <SectionHeader title={title} />
      {children}
      {caption ? <Caption>{caption}</Caption> : null}
    </View>
  );
}

const sectionStyle: StyleProp<ViewStyle> = { gap: spacing.sm };
const groupStyle: StyleProp<ViewStyle> = { gap: spacing.xxl };
const compactGroup: StyleProp<ViewStyle> = { gap: spacing.md }; // design-exception: the compact gap between groups

/** A labelled group of Chips for picking one value. */
export function ChipGroup<T extends string | number>({
  label,
  caption,
  options = [],
  value = null,
  onChange,
  minChipWidth,
  control,
}: {
  label: string;
  caption?: string;
  options?: readonly { value: T; label: string }[];
  value?: T | null;
  onChange?: (v: T) => void;
  /** Replaces the chips with another control under the same label (the one-line Direct / Debrid choice). */
  control?: React.ReactNode;
  /** A floor for each chip's width. A one-character label ("1") leaves a chip narrower than the 44 dp touch target. */
  minChipWidth?: number;
}) {
  const { colors, expressive } = useTheme();
  const s = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  return (
    <FocusAnchor anchorKey={rowKey(label)}>
      <View style={s.group} accessibilityRole={control ? undefined : "radiogroup"} accessibilityLabel={control ? undefined : label}>
        <SettingHead title={label} plain={s.groupLabel} />
        {control ?? (
          <View style={s.chips}>
          {options.map((o) => {
            const chip = <Chip key={String(o.value)} label={o.label} selected={o.value === value} onPress={() => onChange?.(o.value)} />;
            // The wrapper sets the floor and the chip stretches to it.
            return minChipWidth ? (
              <View key={String(o.value)} style={{ minWidth: minChipWidth }}>
                {chip}
              </View>
            ) : (
              chip
            );
          })}
          </View>
        )}
        {caption ? <Caption>{caption}</Caption> : null}
      </View>
    </FocusAnchor>
  );
}

export interface InputSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  initial: string;
  unit?: string;
  numeric?: boolean;
  decimal?: boolean;
  secure?: boolean;
  placeholder?: string;
  /** Returns an error message, or null when the value is acceptable. */
  validate: (raw: string) => string | null;
  onClose: () => void;
  onSubmit: (raw: string) => void;
  submitLabel?: string;
}

/** Sheet with one text or numeric field and inline validation. */
export function InputSheet({
  visible,
  title,
  subtitle,
  initial,
  unit,
  numeric,
  decimal,
  secure,
  placeholder,
  validate,
  onClose,
  onSubmit,
  submitLabel = 'Save',
}: InputSheetProps) {
  const { colors, expressive } = useTheme();
  const s = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const [text, setText] = useState(initial);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (visible) {
      setText(initial);
      setTouched(false);
    }
  }, [visible, initial]);
  // autoFocus runs while the sheet's window is still sliding in, and Android then focuses the field without raising
  // the keyboard. Focus by ref once the sheet reports it has finished opening. Closing blurs the field first, so the
  // keyboard leaves with the sheet.
  const fieldRef = useRef<TextFieldRef>(null);
  useEffect(() => {
    if (!visible) fieldRef.current?.blur();
  }, [visible]);
  const focusField = useCallback(() => fieldRef.current?.focus(), []);
  const error = validate(text.trim());
  const submit = () => {
    setTouched(true);
    if (error) return;
    onSubmit(text.trim());
  };
  return (
    <Sheet visible={visible} onClose={onClose} onOpened={focusField} title={title} subtitle={subtitle}>
      <TextField
        ref={fieldRef}
        onSurface
        value={text}
        onChangeText={(t) => {
          setText(t);
          setTouched(true);
        }}
        mono={numeric}
        keyboardType={numeric ? (decimal ? 'decimal-pad' : 'number-pad') : 'default'}
        secureTextEntry={secure}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={placeholder}
        trailing={unit ? <Text style={s.unit}>{unit}</Text> : undefined}
        error={touched && error ? error : undefined}
        onSubmitEditing={submit}
        returnKeyType="done"
        accessibilityLabel={title}
      />
      <View style={s.sheetActions}>
        <Button label="Cancel" variant="ghost" onPress={onClose} />
        <Button label={submitLabel} onPress={submit} disabled={!!error} />
      </View>
    </Sheet>
  );
}

/** Parses an integer in [min, max]; returns the number or null. */
export function parseIntIn(raw: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = parseInt(raw, 10);
  return n >= min && n <= max ? n : null;
}

/** Friendly path for display: drops the storage root. */
export function friendlyPath(path: string): string {
  return path.replace(/^\/storage\/emulated\/0\/?/, '').replace(/^\/sdcard\/?/, '') || path;
}

const MB = 1_048_576;
export function formatLimit(bytesPerSec: number): string {
  if (bytesPerSec <= 0) return 'Unlimited';
  const mb = bytesPerSec / MB;
  return mb >= 1 ? `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB/s` : `${Math.round(bytesPerSec / 1024)} KB/s`;
}
export const BYTES_PER_MB = MB;

const makeStyles = (c: ThemeColors, expressive: boolean, r: ExpressiveRoles | null = null) =>
  StyleSheet.create({
    card: {
      backgroundColor: expressive ? (r?.s1 ?? c.surface) : c.surface,
      borderRadius: expressive ? 24 : radius.lg, // design-exception: grouped settings card radius 24
      borderWidth: expressive ? 0 : 1,
      borderColor: c.border,
      paddingVertical: expressive ? 0 : spacing.xs,
      overflow: 'hidden',
    },
    padded: { padding: spacing.lg, paddingVertical: spacing.lg, gap: spacing.sm },
    tiles: { borderRadius: 28, overflow: 'hidden', gap: 3 }, // design-exception: grouped tiles, round ends, 3 apart
    tile: { backgroundColor: r?.s1 ?? c.surface, borderRadius: TILE_INNER_RADIUS, overflow: 'hidden' },
    caption: { ...type.body, fontSize: type.size.sm, lineHeight: 17, color: c.textMuted },
    tip: { borderRadius: 14, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }, // design-exception: a tip block, rounder than a row join, tighter than a card
    tipTile: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.xs },
    captionBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.xs },
    group: { padding: spacing.lg, gap: spacing.sm },
    groupLabel: { ...type.bodyStrong, fontSize: type.size.base, color: c.text },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    unit: { ...type.mono, fontSize: type.size.md, color: c.textMuted, paddingHorizontal: spacing.md },
    sheetActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: spacing.sm,
      marginTop: spacing.lg,
    },
  });
