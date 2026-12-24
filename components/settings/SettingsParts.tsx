import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, StyleProp, ViewStyle, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { SETTINGS_INDEX } from '../../utils/settingsIndex';
import { FocusAnchor, SettingsFocusProvider, rowKey } from './settingsFocus';
import { PopIn } from '../motion/PopIn';
import { SettingsTheme, useTheme } from '../../context/ThemeContext';
import { ThemeColors, radius, spacing, type } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { Button, Chip, Screen, SectionHeader, Sheet, TextField } from '../ui';
import type { TextFieldRef } from '../ui/TextField';
import { mixHex, type ExpressiveRoles } from '../../constants/expressivePalette';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { ListGroupContext } from '../ui/ListRow';
import { SettingHead, SettingTone, groupColor, useSettingAccent } from './SettingBadge';

/** Sub-screen shell: header with back, scrolling body, instant-apply content. */
export function SettingsPage({
  title,
  children,
  scrollToRef,
  onScrollBeginDrag,
}: {
  title: string;
  children: React.ReactNode;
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
  // The page's own route names its colour, such as `browser-privacy`.
  const tone = usePathname().split('/').filter(Boolean).pop() ?? null;
  const { width } = useWindowDimensions();
  const pageStyle = useMemo(() => makePageStyle(expressive, width >= 840), [expressive, width]);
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
  return (
    <SettingTone.Provider value={tone}>
    <SettingsTheme accent={tone ? groupColor(tone) : null}>
    <Screen title={expressive ? undefined : title} onBack={() => router.back()} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} overScrollMode="always" bounces ref={scrollRef} style={pageFill} keyboardShouldPersistTaps="handled" onScrollBeginDrag={onScrollBeginDrag}>
        <View ref={contentRef} collapsable={false} style={pageStyle}>
          {expressive ? <SettingsHero title={title} /> : null}
          <SettingsFocusProvider target={target} contentRef={contentRef} scrollTo={scrollTo} onDone={onDone}>
            {expressive ? React.Children.toArray(children).map((child, i) => (
              <PopIn key={i} index={i} grow={false}>{child}</PopIn>
            )) : children}
          </SettingsFocusProvider>
        </View>
      </ScrollView>
    </Screen>
    </SettingsTheme>
    </SettingTone.Provider>
  );
}

const HERO_ICONS: [RegExp, WaaverIconName][] = [
  [/appearance/i, 'interface'], [/sound|haptic/i, 'alarm'], [/download|adding|finishing/i, 'download'], [/browser|pop-?up|ad /i, 'browser'], [/network|wi-?fi/i, 'wifi'],
  [/notif|alert/i, 'bell'], [/speed|bandwidth|limit/i, 'bandwidth'], [/power|battery/i, 'power'], [/search/i, 'search'], [/assistant/i, 'assistant'],
  [/about/i, 'about'], [/update/i, 'download'], [/backup|restore/i, 'upload'], [/storage|folder/i, 'folder'], [/schedul/i, 'schedule'],
  [/subtitle/i, 'subtitles'], [/video/i, 'file-video'], [/feed|auto/i, 'feeds'], [/watch|radar/i, 'radar'], [/debrid/i, 'cloud'],
];
const HERO_SHAPES: SoftShapeKind[] = ['burst', 'c9', 'c7', 'c8'];

/** The big header of an Expressive settings page: a soft badge with the page's icon, then the page's name large. */
function SettingsHero({ title }: { title: string }) {
  const { roles, colors } = useTheme();
  const accent = useSettingAccent();
  const r = roles as ExpressiveRoles | null;
  if (!r) return null;
  const icon = HERO_ICONS.find(([re]) => re.test(title))?.[1] ?? 'settings';
  const shape = HERO_SHAPES[title.length % HERO_SHAPES.length];
  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.xs }}>
      <SoftShape spin kind={shape} size={76} fill={accent?.hex ?? r.a}>
        <WaaverIcon name={icon} size={34} color={accent?.onHex ?? r.aon} />
      </SoftShape>
      <Text accessibilityRole="header" style={{ ...type.heading, fontSize: 34, // design-exception: sheet page title 34
        lineHeight: 38, letterSpacing: -0.6, color: colors.text }}>
        {title}
      </Text>
    </View>
  );
}

const pageFill: StyleProp<ViewStyle> = { flex: 1 };
const makePageStyle = (expressive: boolean, wide: boolean): StyleProp<ViewStyle> => ({
  width: '100%',
  maxWidth: wide ? 840 : undefined,
  alignSelf: wide ? 'center' : 'stretch',
  paddingHorizontal: expressive ? spacing.xxl : spacing.lg,
  paddingTop: expressive ? spacing.xl : spacing.lg,
  gap: expressive ? spacing.xxl : spacing.lg,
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
  if (pad) return <View style={[s.card, s.padded]}>{children}</View>;
  if (!expressive) return <View style={s.card}>{children}</View>;
  const rows = padCaptions(flattenRows(children), s.captionBlock);
  return (
    <ListGroupContext.Provider value={true}>
      <View style={s.tiles}>
        {rows.map((child, i) =>
          ownTiles(child) ? (
            <React.Fragment key={i}>{child}</React.Fragment>
          ) : (
            <View key={i} style={s.tile} testID="setting-tile">
              {child}
            </View>
          ),
        )}
      </View>
    </ListGroupContext.Provider>
  );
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
  return <Text style={[s.caption, group && inGroup ? { color: group.ink } : null, tone === 'warning' && { color: colors.warning }]}>{children}</Text>;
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
