import React, { useMemo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { AccentName, AppearanceMode } from 'maglev-engine';
import { useSettings } from '../../context/SettingsContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, accents, radius, spacing, touch, type } from '../../constants/theme';
import { PixelIcon } from '../../components/PixelIcon';
import { SettingHead } from '../../components/settings/SettingBadge';
import { ListRow, PressableScale, RadioCard, SegmentedControl, Toggle } from '../../components/ui';
import { Card, Caption, ChipGroup, SettingsPage } from '../../components/settings/SettingsParts';
import { Sect, Sections } from '../../components/settings/SettingsSect';
import { setMotionPrefs, useMotionPrefs } from '../../utils/prefs/motionPrefs';
import { FontStyle } from 'maglev-engine';
import { fontFamilies, resolveFontStyle } from '../../constants/fontStyles';
import { fontStyleCopy, tabsCopy } from '../../constants/copy';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { PALETTE_PRESETS, type ContrastLevel } from '../../constants/themeM3';
import { ExpressivePalettePicker } from '../../components/settings/ExpressivePalettePicker';
import { SliderSetting } from '../../components/settings/SliderSetting';
import { setBoldness, useBoldness } from '../../utils/prefs/boldness';
import { setPaletteContrast, useContrastMap, type ContrastPalette } from '../../utils/prefs/contrast';
import { TabsSection } from '../../components/tabs/TabsSection';
import { AppIconSection } from '../../components/settings/AppIconSection';
import type { PixelIconName } from '../../components/PixelIcon';

const MODES = [
  { value: 'oled', label: 'OLED' },
  { value: 'dim', label: 'Dim' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
] as const;
const ACCENTS: { name: AccentName; label: string }[] = [
  { name: 'lime', label: 'Lime' },
  { name: 'cyan', label: 'Cyan' },
  { name: 'pink', label: 'Pink' },
  { name: 'orange', label: 'Orange' },
  { name: 'violet', label: 'Violet' },
  { name: 'blue', label: 'Blue' },
  { name: 'amber', label: 'Amber' },
  { name: 'mint', label: 'Mint' },
];

const FONT_ICONS: Record<FontStyle, PixelIconName> = { clean: 'interface', retro: 'grid', mono: 'file', expressive: 'grid-3x2' };

const THEME_SYSTEMS = [
  { value: 'classic', label: 'Classic' },
  { value: 'expressive', label: 'Expressive' },
] as const;

const BOLDNESS_STOPS = [0, 25, 50, 75, 100] as const;
const BOLDNESS_LABELS = ['Soft', 'Calm', 'As set', 'Bold', 'Vivid'] as const;
const boldnessWord = (v: number) => BOLDNESS_LABELS[BOLDNESS_STOPS.indexOf(v as (typeof BOLDNESS_STOPS)[number])] ?? `${v}%`;

const CONTRAST_LABELS = ['Soft', 'Standard', 'Clear', 'High', 'Max'] as const;
const contrastWord = (v: number) => CONTRAST_LABELS[BOLDNESS_STOPS.indexOf(v as (typeof BOLDNESS_STOPS)[number])] ?? `${v}%`;
const PALETTE_NAMES: Partial<Record<string, string>> = { ...Object.fromEntries(PALETTE_PRESETS.map((p) => [p.id, p.label])), custom: 'your own colours' };

const EXPRESSIVE_MODES = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
] as const;

const CONTRAST_LEVELS: { value: ContrastLevel; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

/** Colours, mode and type. Names, tiles and behaviour live under Settings > Interface. */
export default function InterfaceSettings() {
  const { settings, updateSettings } = useSettings();
  const { colors, dark, expressive } = useTheme();
  const m3 = useThemeM3();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const a = settings.appearance;
  const boldness = useBoldness();
  const contrastMap = useContrastMap();
  const fontStyle = resolveFontStyle(a.fontStyle);
  const set = (patch: Partial<typeof a>) => updateSettings((prev) => ({ appearance: { ...prev.appearance, ...patch } }));
  const expressiveTheme = m3.themeSystem === 'expressive';
  const motionPrefs = useMotionPrefs();
  // Each headed group needs clear room above it; directly in a fragment they sat flush against the card before.
  const Wrap = expressiveTheme ? Sections : Card;

  return (
    <SettingsPage title="Appearance">
      <Stack.Screen options={{ headerShown: false }} />
      <Wrap>
        <Sect title="Look">
        <View style={s.block}>
          <SettingHead title="Theme" plain={s.label} />
          <SegmentedControl
            options={THEME_SYSTEMS}
            value={m3.themeSystem}
            onChange={(themeSystem) => m3.setThemeSystem(themeSystem)}
            accessibilityLabel="Theme"
          />
          <Caption>
            {m3.themeSystem === 'expressive'
              ? 'Expressive uses generated colour palettes with rounded shapes.'
              : 'Classic is the original look with hand-picked accents.'}
          </Caption>
        </View>
        {m3.themeSystem === 'expressive' ? (
          <>
            <View style={s.block}>
              <SettingHead title="Mode" plain={s.label} />
              <SegmentedControl
                options={EXPRESSIVE_MODES}
                value={m3.expressiveTheme.mode}
                onChange={(mode) => m3.setExpressiveTheme({ mode })}
                accessibilityLabel="Expressive mode"
              />
            </View>
            <ExpressivePalettePicker />
            <SliderSetting
              label="Colour boldness"
              caption="How vivid the palette looks. Soft mutes the colours, Vivid makes them stronger. It applies to every palette, including yours."
              stops={BOLDNESS_STOPS}
              value={boldness}
              format={boldnessWord}
              onChange={setBoldness}
              stopLabels={BOLDNESS_LABELS}
              exactPosition
            />
            <SliderSetting
              label="Text contrast"
              caption={`How strongly text stands out from its colour. Saved for ${PALETTE_NAMES[m3.expressiveTheme.preset as ContrastPalette] ?? 'this palette'} only, so each palette keeps its own.`}
              stops={BOLDNESS_STOPS}
              value={contrastMap[m3.expressiveTheme.preset as ContrastPalette] ?? 55}
              format={contrastWord}
              onChange={(v) => setPaletteContrast(m3.expressiveTheme.preset as ContrastPalette, v)}
              stopLabels={CONTRAST_LABELS}
              exactPosition
            />
              <ChipGroup
                label="Contrast"
                options={CONTRAST_LEVELS}
                value={m3.expressiveTheme.contrast}
                onChange={(contrast) => m3.setExpressiveTheme({ contrast })}
              />
            <ListRow
              title="Pure black"
              subtitle="Uses true black for the darkest surfaces in dark mode."
              accessory={
                <Toggle
                  value={m3.expressiveTheme.oledMode}
                  onValueChange={(oledMode) => m3.setExpressiveTheme({ oledMode })}
                  accessibilityLabel="Pure black"
                />
              }
             icon="moon"/>
          </>
        ) : null}
        {m3.themeSystem === 'classic' ? (<>
        <View style={s.block}>
          <SettingHead title="Mode" plain={s.label} />
          <SegmentedControl<AppearanceMode>
            options={MODES}
            value={a.mode}
            onChange={(mode) => set({ mode })}
            accessibilityLabel="Mode"
          />
          <Caption>System follows your phone's dark or light setting.</Caption>
        </View>
        <View style={s.block}>
          <SettingHead title="Accent" plain={s.label} />
          <View style={s.swatches} accessibilityRole="radiogroup" accessibilityLabel="Accent">
            {ACCENTS.map(({ name, label }) => {
              const selected = a.accent === name;
              const fill = dark ? accents[name].bright : accents[name].deep;
              return (
                <PressableScale
                  key={name}
                  onPress={() => !selected && set({ accent: name })}
                  accessibilityRole="radio"
                  accessibilityLabel={label}
                  accessibilityState={{ selected, checked: selected }}
                  style={s.swatchItem}
                >
                  <View style={[s.swatchRing, selected && { borderColor: colors.text }]}>
                    <View style={[s.swatch, { backgroundColor: fill }]}>
                      {selected ? <PixelIcon name="check" size={16} color={colors.onAccent} /> : null}
                    </View>
                  </View>
                  <Text style={[s.swatchLabel, selected && { color: colors.text }]}>{label}</Text>
                </PressableScale>
              );
            })}
          </View>
        </View>
        <View style={s.block} accessibilityRole="radiogroup" accessibilityLabel={fontStyleCopy.label}>
          <SettingHead title={fontStyleCopy.label} plain={s.label} />
          {fontStyleCopy.options.map((o) => {
            const fonts = fontFamilies[o.value];
            return (
              <RadioCard
                key={o.value}
                title={o.title}
                icon={FONT_ICONS[o.value]}
                selected={fontStyle === o.value}
                onPress={() => fontStyle !== o.value && set({ fontStyle: o.value })}
                accessibilityLabel={`${o.title}. ${o.description}`}
                description={
                  <>
                    {o.description}
                    {'\n'}
                    <Text style={{ fontFamily: fonts.mono, fontVariant: ['tabular-nums'], color: colors.text }}>
                      {fontStyleCopy.sampleName} · {fontStyleCopy.sampleSize}
                    </Text>
                  </>
                }
              />
            );
          })}
          <Caption>{fontStyleCopy.hint}</Caption>
        </View>
        </>) : null}
        </Sect>
        {expressiveTheme ? (
          <Sect title="Motion">
            <ListRow
              icon="play"
              title="Opening animation"
              subtitle="The arrow that dives into the sea when Waaver opens."
              accessory={<Toggle value={motionPrefs.splash} onValueChange={(splash) => setMotionPrefs({ splash })} accessibilityLabel="Opening animation" />}
            />
            <ListRow
              icon="play"
              title="Animations"
              subtitle="Turn every animation in the app off or on. Off is the same as Android's remove animations."
              accessory={<Toggle value={motionPrefs.animations} onValueChange={(animations) => setMotionPrefs({ animations })} accessibilityLabel="Animations" />}
            />
            <ListRow
              icon="recheck"
              title="Turning shapes"
              subtitle="Badges and empty-state shapes turn slowly."
              accessory={<Toggle value={motionPrefs.spin} onValueChange={(spin) => setMotionPrefs({ spin })} accessibilityLabel="Turning shapes" />}
            />
            <ListRow
              icon="play"
              title="Pop-in animations"
              subtitle="Cards, tiles and buttons spring into place whenever a screen opens."
              accessory={<Toggle value={motionPrefs.popIn} onValueChange={(popIn) => setMotionPrefs({ popIn })} accessibilityLabel="Pop-in animations" />}
            />
            <ListRow
              icon="move"
              title="Dock shrinks while scrolling"
              subtitle="The dock gets a little smaller while you scroll down and returns when you scroll up."
              accessory={<Toggle value={motionPrefs.dockShrink} onValueChange={(dockShrink) => setMotionPrefs({ dockShrink })} accessibilityLabel="Dock shrinks while scrolling" />}
            />
          </Sect>
        ) : null}
      </Wrap>
      <Card>
        <View style={s.block}>
          <SettingHead title={tabsCopy.label} plain={s.label} />
        </View>
        <TabsSection />
      </Card>
      {Platform.OS === 'android' ? (
        <Card>
          <AppIconSection />
        </Card>
      ) : null}
    </SettingsPage>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    block: { padding: spacing.lg, gap: spacing.sm },
    label: { ...type.bodyStrong, fontSize: type.size.base, color: c.text },
    // Two rows of four: each item is a quarter of the row, so 8 swatches fit a 360dp screen.
    swatches: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
    swatchItem: { width: '25%', alignItems: 'center', gap: spacing.xs },
    swatchLabel: { ...type.body, fontSize: type.size.sm, color: c.textMuted },
    // 44px outer target; the ring sits inside it so the swatch itself is 34px.
    swatchRing: {
      width: touch.min,
      height: touch.min,
      borderRadius: radius.md + 2, // design-exception: concentric with the 44 px swatch ring, 2 px over radius.md
      borderWidth: 2,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    swatch: { width: 34, height: 34, borderRadius: radius.md - 2, alignItems: 'center', justifyContent: 'center' }, // design-exception: swatch sits inside the 2 px ring, radius is concentric (radius.md - 2)
  });
