import React, { useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { AccentName, AppearanceMode } from 'maglev-engine';
import { useSettings } from '../../context/SettingsContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, accents, radius, spacing, touch, type } from '../../constants/theme';
import { PixelIcon } from '../../components/PixelIcon';
import { SettingHead, useSettingAccent } from '../../components/settings/SettingBadge';
import { ListRow, PressableScale, RadioCard, SegmentedControl, Toggle } from '../../components/ui';
import { Card, Caption, ChipGroup, SettingsPage } from '../../components/settings/SettingsParts';
import { setHeroTiles, useHeroTiles, type HeroTileId } from '../../utils/prefs/heroTiles';
import { setMotionPrefs, useMotionPrefs } from '../../utils/prefs/motionPrefs';
import { setFinishedShelf, useFinishedShelf } from '../../utils/prefs/finishedShelf';
import { setSwipePrefs, useSwipePrefs } from '../../utils/prefs/swipePrefs';
import { useSpeedUnit, type SpeedUnit } from '../../utils/prefs/speedUnit';
import { useFileNameLines, useTransferNameLines, type NameLines } from '../../utils/prefs/transfers';
import { FontStyle, TelemetryDensity } from 'maglev-engine';
import { fontFamilies, resolveFontStyle } from '../../constants/fontStyles';
import { fontStyleCopy, tabsCopy } from '../../constants/copy';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { PALETTE_PRESETS, presetSeeds, type ExpressivePreset, type ContrastLevel } from '../../constants/themeM3';
import { setHapticsEnabled } from '../../constants/haptics';
import { DensityThumb } from '../../components/settings/DensityThumb';
import { DensitySheet } from '../../components/settings/DensitySheet';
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
// The row's second line and its spoken label, one pair per layout.
const DENSITY_ROW: Record<TelemetryDensity, { line: string; spoken: string }> = {
  COMPACT: { line: 'Compact: speed and time left', spoken: 'Download page look, Compact, speed and time left' },
  VERBOSE: { line: 'Detailed: adds amounts, connections and timing', spoken: 'Download page look, Detailed, adds amounts, connections and timing' },
};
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

// UI only: the cards read it directly and it never reaches the engine.
const TRANSFER_LINE_CHOICES: readonly { value: NameLines; label: string }[] = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 0, label: 'Full name' },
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

const EXPRESSIVE_PRESETS: { value: ExpressivePreset; label: string }[] = PALETTE_PRESETS.map((p) => ({ value: p.id, label: p.label }));

const SPEED_UNIT_OPTIONS: { value: SpeedUnit; label: string }[] = [
  { value: 'bytes', label: 'MB/s' },
  { value: 'bits', label: 'Mbps' },
  { value: 'binary', label: 'MiB/s' },
];

const CONTRAST_LEVELS: { value: ContrastLevel; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

function Sections({ children }: { children: React.ReactNode }) {
  return <View style={{ gap: spacing.xxl }}>{children}</View>;
}

/** Expressive: a big heading and its own card for each group of settings. Classic keeps one card with no headings. */
function Sect({ title, children }: { title: string; children: React.ReactNode }) {
  const m3 = useThemeM3();
  const { colors } = useTheme();
  const sectStyles = useMemo(() => makeSectStyles(colors), [colors]);
  if (m3.themeSystem !== 'expressive') return <>{children}</>;
  return (
    <View style={sectStyles.wrap}>
      <Text style={sectStyles.title} accessibilityRole="header">{title}</Text>
      <Card>{children}</Card>
    </View>
  );
}

const makeSectStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: spacing.sm },
    title: { ...type.heading, fontSize: 24, lineHeight: 30, color: c.text, paddingHorizontal: spacing.sm }, // design-exception: section title 24
  });

const TILE_ICON = { speed: 'bandwidth', storage: 'storage', speedtest: 'network', today: 'calendar' } as const;
const TILE_LABEL: Record<HeroTileId, string> = { speed: 'Wave speed', storage: 'Storage', speedtest: 'Speed test', today: 'Today' };
const TILE_SUB: Record<HeroTileId, string> = {
  speed: 'Current speed and the last minute. Always on.',
  storage: 'Free and used space on this device.',
  speedtest: 'Ping, jitter, download and upload. Runs only when you tap Run.',
  today: 'Downloaded today, finished and your streak.',
};
const tileStyles = StyleSheet.create({
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pair: { gap: 2 },
  move: { width: 40, height: 30, borderRadius: 6, alignItems: 'center', justifyContent: 'center' }, // design-exception: a stacked pair of connected buttons
  up: { borderTopLeftRadius: 15, borderTopRightRadius: 15 }, // design-exception: the pair's round outer end
  down: { borderBottomLeftRadius: 15, borderBottomRightRadius: 15 }, // design-exception: the pair's round outer end
  off: { opacity: 0.35 },
});

/** Up and down as one connected pair, stacked, so the row's words keep their width. */
function MovePair({ first, last, name, onMove }: { first: boolean; last: boolean; name: string; onMove: (by: -1 | 1) => void }) {
  const { colors } = useTheme();
  const group = useSettingAccent();
  const fill = group?.fill ?? colors.accent;
  const ink = group?.onFill ?? colors.onAccent;
  const button = (by: -1 | 1, disabled: boolean) => (
    <PressableScale
      onPress={() => onMove(by)}
      disabled={disabled}
      haptic="select"
      hitSlop={by < 0 ? { top: 12, left: 6, right: 6 } : { bottom: 12, left: 6, right: 6 }}
      accessibilityRole="button"
      accessibilityLabel={`Move ${name} ${by < 0 ? 'up' : 'down'}`}
      accessibilityState={{ disabled }}
      style={[tileStyles.move, by < 0 ? tileStyles.up : tileStyles.down, { backgroundColor: fill }, disabled && tileStyles.off]}
    >
      <PixelIcon name={by < 0 ? 'arrow-up' : 'arrow-down'} size={16} color={ink} />
    </PressableScale>
  );
  return (
    <View style={tileStyles.pair}>
      {button(-1, first)}
      {button(1, last)}
    </View>
  );
}

export default function InterfaceSettings() {
  const { settings, updateSettings } = useSettings();
  const { colors, dark } = useTheme();
  const m3 = useThemeM3();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const a = settings.appearance;
  const boldness = useBoldness();
  const contrastMap = useContrastMap();
  const fontStyle = resolveFontStyle(a.fontStyle);
  const [densityOpen, setDensityOpen] = useState(false);
  const [speedUnit, setUnit] = useSpeedUnit();
  const [transferNameLines, setTransferNameLines] = useTransferNameLines();
  const [fileNameLines, setFileNameLines] = useFileNameLines();
  const set = (patch: Partial<typeof a>) => updateSettings((prev) => ({ appearance: { ...prev.appearance, ...patch } }));
  const expressiveTheme = m3.themeSystem === 'expressive';
  const motionPrefs = useMotionPrefs();
  const finishedShelf = useFinishedShelf();
  const swipePrefs = useSwipePrefs();
  const heroTiles = useHeroTiles();
  const moveTile = (i: number, by: -1 | 1) => {
    const order = [...heroTiles.order];
    const j = i + by;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setHeroTiles({ ...heroTiles, order });
  };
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
        <Sect title="Waves">
        {expressiveTheme ? (
          <ListRow
            icon="check"
            title="Recently finished"
            subtitle="Shows your newest finished downloads as a carousel on Waves when nothing is running."
            accessory={<Toggle value={finishedShelf} onValueChange={setFinishedShelf} accessibilityLabel="Recently finished" />}
          />
        ) : null}
        {/* The "Waves" heading, then the Download page look row (the old Transfer details control is gone). */}
        {expressiveTheme ? null : (
          <Text style={s.sectionLabel} accessibilityRole="header">
            Transfers
          </Text>
        )}
        <ListRow
          title="Download page look"
          subtitle={DENSITY_ROW[a.telemetryDensity].line}
          accessory={
            <View style={s.thumbWrap}>
              <DensityThumb density={a.telemetryDensity} />
              <PixelIcon name="chevron-right" size={16} color={colors.textFaint} />
            </View>
          }
          onPress={() => setDensityOpen(true)}
          accessibilityLabel={DENSITY_ROW[a.telemetryDensity].spoken}
          accessibilityHint="Opens the choice with previews"
          testID="download-page-row"
         icon="interface"/>
        <ChipGroup
          label="Transfer name lines"
          caption="How many lines a long name can use on each card in Waves. Full name shows all of it."
          options={TRANSFER_LINE_CHOICES}
          value={transferNameLines}
          onChange={setTransferNameLines}
          minChipWidth={touch.min}
        />
        <ChipGroup
          label="File name lines"
          caption="How many lines a long name can use in a torrent's file list. Full name shows all of it."
          options={TRANSFER_LINE_CHOICES}
          value={fileNameLines}
          onChange={setFileNameLines}
          minChipWidth={touch.min}
        />
        <ListRow
          title="Speed totals"
          subtitle="Shows total speeds above transfers in Classic. Expressive always shows the Waves speed hero."
          accessory={
            <Toggle
              value={a.showSpeedTotals}
              onValueChange={(showSpeedTotals) => set({ showSpeedTotals })}
              accessibilityLabel="Speed totals"
            />
          }
         icon="bandwidth"/>
        </Sect>
        {expressiveTheme ? (
          <Sect title="Wave tiles">
            <View style={s.block}>
              <SettingHead title="Top tiles" icon="forward" />
              <Caption>Swipe the top of Waves left and right to move between these tiles. Move them up or down to set the order.</Caption>
            </View>
            {heroTiles.order.map((id, i) => (
              <ListRow
                key={id}
                icon={TILE_ICON[id]}
                title={TILE_LABEL[id]}
                subtitle={TILE_SUB[id]}
                accessory={
                  <View style={tileStyles.controls}>
                    <MovePair first={i === 0} last={i === heroTiles.order.length - 1} name={TILE_LABEL[id]} onMove={(by) => moveTile(i, by)} />
                    <Toggle
                      value={!heroTiles.hidden.includes(id)}
                      disabled={id === 'speed'}
                      onValueChange={(on) => setHeroTiles({ ...heroTiles, hidden: on ? heroTiles.hidden.filter((h) => h !== id) : [...heroTiles.hidden, id] })}
                      accessibilityLabel={`Show ${TILE_LABEL[id]}`}
                    />
                  </View>
                }
              />
            ))}
          </Sect>
        ) : null}
        {expressiveTheme ? (
          <Sect title="Motion">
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
        <Sect title="Behavior">
        <ListRow
          icon="forward"
          title="Swipe to pause or remove"
          subtitle="Swipe a download right to pause or resume it, or left to remove it from the list. Files are kept."
          accessory={
            <Toggle
              value={a.swipeActions}
              onValueChange={(swipeActions) => set({ swipeActions })}
              accessibilityLabel="Swipe to pause or remove"
            />
          }
        />
        {a.swipeActions ? (
          <>
            <ChipGroup
              label="Swipe right"
              caption="A finished wave is removed instead, with Undo. Files are kept."
              options={[
                { value: 'toggle', label: 'Pause or resume' },
                { value: 'remove', label: 'Remove' },
                { value: 'off', label: 'Nothing' },
              ]}
              value={swipePrefs.right}
              onChange={(right) => setSwipePrefs({ right })}
            />
            <ChipGroup
              label="Swipe left"
              options={[
                { value: 'remove', label: 'Remove' },
                { value: 'off', label: 'Nothing' },
              ]}
              value={swipePrefs.left}
              onChange={(left) => setSwipePrefs({ left })}
            />
          </>
        ) : null}
        <ListRow
          icon="alarm"
          title="Vibration"
          subtitle="Short buzzes when you tap, start a download or finish one. Notification vibration is set in Android."
          accessory={
            <Toggle
              value={a.vibration}
              silent
              onValueChange={(vibration) => {
                set({ vibration });
                setHapticsEnabled(vibration);
              }}
              accessibilityLabel="Vibration"
            />
          }
        />
        <View style={s.block}>
          <SettingHead title="Speed units" plain={s.label} />
          <SegmentedControl<SpeedUnit> options={SPEED_UNIT_OPTIONS} value={speedUnit} onChange={setUnit} accessibilityLabel="Speed units" />
          <Caption>Bytes count in megabytes, bits in megabits, and binary in mebibytes. Every speed in the app follows this.</Caption>
        </View>
        <ListRow
          icon="file-video"
          title="Show file type icons in Waves"
          subtitle="Show an icon for the kind of file on each download."
          accessory={
            <Toggle
              value={a.showFileIcons}
              onValueChange={(showFileIcons) => set({ showFileIcons })}
              accessibilityLabel="Show file type icons in Waves"
            />
          }
        />
        </Sect>
      </Wrap>
      {/* Tapping a card saves at once and the sheet stays open. */}
      <DensitySheet
        visible={densityOpen}
        onClose={() => setDensityOpen(false)}
        value={a.telemetryDensity}
        onChange={(telemetryDensity) => set({ telemetryDensity })}
      />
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
    sectionLabel: { ...type.bodyStrong, fontSize: type.size.base, color: c.textMuted, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xs },
    label: { ...type.bodyStrong, fontSize: type.size.base, color: c.text },
    // Two rows of four: each item is a quarter of the row, so 8 swatches fit a 360dp screen.
    thumbWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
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
