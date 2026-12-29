import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { TelemetryDensity } from 'maglev-engine';
import { useSettings } from '../../context/SettingsContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, alpha, spacing, touch, type } from '../../constants/theme';
import { PixelIcon } from '../../components/PixelIcon';
import { SettingHead, useSettingAccent } from '../../components/settings/SettingBadge';
import { ListRow, PressableScale, SegmentedControl, Toggle } from '../../components/ui';
import { Card, Caption, ChipGroup, SettingsPage } from '../../components/settings/SettingsParts';
import { Sect, Sections } from '../../components/settings/SettingsSect';
import { setHeroTiles, useHeroTiles, type HeroTileId } from '../../utils/prefs/heroTiles';
import { setFinishedShelf, useFinishedShelf } from '../../utils/prefs/finishedShelf';
import { setSwipePrefs, useSwipePrefs } from '../../utils/prefs/swipePrefs';
import { cardPictures } from '../../utils/prefs/extras';
import { BoatPicker } from '../../components/settings/BoatPicker';
import { useSpeedUnit, type SpeedUnit } from '../../utils/prefs/speedUnit';
import { useFileNameLines, useTransferNameLines, type NameLines } from '../../utils/prefs/transfers';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { setHapticsEnabled } from '../../constants/haptics';
import { setUiLayout, useUiLayout, type UiLayout } from '../../utils/prefs/uiLayout';
import { DensityThumb } from '../../components/settings/DensityThumb';
import { DensitySheet } from '../../components/settings/DensitySheet';

const LAYOUTS: { value: UiLayout; title: string }[] = [
  { value: 'classic', title: 'Classic' },
  { value: 'compact', title: 'Compact' },
];

const LAYOUT_NOTE = 'Compact tightens every list, tile, and card: rows, quick action badges, and status lines condense for maximum visibility.';

/** The picture of a layout: Classic stacks three roomy cards, Compact stacks five thin rows. Both fill the same box. */
function LayoutPreview({ value }: { value: UiLayout }) {
  const { colors, roles } = useTheme();
  const accent = roles?.a ?? colors.accent;
  if (value === 'compact') {
    return (
      <View style={lp.stack}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={[lp.thin, { backgroundColor: colors.surface }]}>
            <View style={[lp.iconSmall, { backgroundColor: colors.surfaceRaised }]}>
              <View style={[lp.iconInner, { backgroundColor: accent }]} />
            </View>
            <View style={[lp.rule, { backgroundColor: colors.surfaceRaised }]} />
            <View style={[lp.pill, { backgroundColor: colors.surfaceRaised }]} />
            <View style={[lp.dot, { backgroundColor: colors.textFaint }]} />
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={lp.stack}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[lp.card, { backgroundColor: colors.surface }]}>
          <View style={[lp.iconBox, { backgroundColor: colors.surfaceRaised }]}>
            <View style={[lp.iconInner, { backgroundColor: accent }]} />
          </View>
          <View style={lp.lines}>
            <View style={[lp.longRule, { backgroundColor: colors.surfaceRaised }]} />
            <View style={[lp.shortRule, { backgroundColor: colors.surfaceRaised }]} />
            <View style={[lp.progress, { backgroundColor: colors.surfaceRaised }]} />
          </View>
          <View style={[lp.dot, { backgroundColor: colors.textFaint }]} />
        </View>
      ))}
    </View>
  );
}

const lp = StyleSheet.create({
  stack: { flex: 1, justifyContent: 'center', gap: 6 },
  thin: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 26, borderRadius: 8, paddingHorizontal: 6 }, // design-exception: compact preview row
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 12, paddingHorizontal: 8 }, // design-exception: classic preview card
  iconSmall: { width: 14, height: 14, borderRadius: 4, alignItems: 'center', justifyContent: 'center' }, // design-exception: compact preview icon
  iconBox: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, // design-exception: classic preview icon
  iconInner: { width: 12, height: 12, borderRadius: 3 }, // design-exception: preview icon inside
  rule: { flex: 1, height: 4, borderRadius: 2 }, // design-exception: preview rule
  pill: { width: 28, height: 6, borderRadius: 3 }, // design-exception: preview status pill
  dot: { width: 8, height: 8, borderRadius: 4 }, // design-exception: preview dot
  lines: { flex: 1, gap: 5 },
  longRule: { height: 5, width: '70%', borderRadius: 3 }, // design-exception: preview rule
  shortRule: { height: 4, width: '45%', borderRadius: 2 }, // design-exception: preview rule
  progress: { height: 3, width: '60%', borderRadius: 2 }, // design-exception: preview progress
});

/** One layout as a card with its picture, a radio and its name. Tapping it switches the whole app. */
function LayoutChoice({ title, value, selected, recommended, onPress }: { title: string; value: UiLayout; selected: boolean; recommended?: boolean; onPress: () => void }) {
  const { colors, roles } = useTheme();
  const accent = roles?.a ?? colors.accent;
  return (
    <PressableScale haptic="select" scaleTo={0.97} onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={title} style={styles.choice}>
      <View style={[styles.choiceCard, { backgroundColor: selected ? alpha(accent, 0.12) : colors.surface, borderColor: selected ? accent : colors.surfaceRaised }]}>
        <View style={[styles.stage, { backgroundColor: colors.bg }]}>
          <LayoutPreview value={value} />
        </View>
        <View style={styles.radioRow}>
          <View style={[styles.radio, { borderColor: selected ? accent : colors.textMuted }]}>
            {selected ? <View style={[styles.radioDot, { backgroundColor: accent }]} /> : null}
          </View>
          <Text style={[type.bodyStrong, { color: colors.text }]}>{title}</Text>
          {recommended ? (
            <View style={[styles.tag, { backgroundColor: alpha(accent, 0.2) }]}>
              <Text style={[type.body, styles.tagText, { color: colors.text }]}>Recommended</Text>
            </View>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}

// The row's second line and its spoken label, one pair per layout.
const DENSITY_ROW: Record<TelemetryDensity, { line: string; spoken: string }> = {
  COMPACT: { line: 'Compact: speed and time left', spoken: 'Download page look, Compact, speed and time left' },
  VERBOSE: { line: 'Detailed: adds amounts, connections and timing', spoken: 'Download page look, Detailed, adds amounts, connections and timing' },
};

// UI only: the cards read it directly and it never reaches the engine.
const TRANSFER_LINE_CHOICES: readonly { value: NameLines; label: string }[] = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 0, label: 'Full name' },
];

const SPEED_UNIT_OPTIONS: { value: SpeedUnit; label: string }[] = [
  { value: 'bytes', label: 'MB/s' },
  { value: 'bits', label: 'Mbps' },
  { value: 'binary', label: 'MiB/s' },
];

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

/** Where the Waves cards look: names, tiles, what a swipe does. Split out of Appearance, which keeps the colours and motion. */
export default function InterfaceWaves() {
  const { settings, updateSettings } = useSettings();
  const { colors, dark, expressive } = useTheme();
  const m3 = useThemeM3();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const a = settings.appearance;
  const [densityOpen, setDensityOpen] = useState(false);
  const [speedUnit, setUnit] = useSpeedUnit();
  const [transferNameLines, setTransferNameLines] = useTransferNameLines();
  const [fileNameLines, setFileNameLines] = useFileNameLines();
  const set = (patch: Partial<typeof a>) => updateSettings((prev) => ({ appearance: { ...prev.appearance, ...patch } }));
  const expressiveTheme = m3.themeSystem === 'expressive';
  const uiLayout = useUiLayout();
  const finishedShelf = useFinishedShelf();
  const pictures = cardPictures.use();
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
    <SettingsPage title="Interface">
      <Stack.Screen options={{ headerShown: false }} />
      <Wrap>
        <Sect title="Layout">
          <View style={styles.choices}>
            {LAYOUTS.map((o) => (
              <LayoutChoice key={o.value} title={o.title} value={o.value} selected={uiLayout === o.value} onPress={() => uiLayout !== o.value && setUiLayout(o.value)} />
            ))}
          </View>
          <Caption>{LAYOUT_NOTE}</Caption>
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
        {expressiveTheme ? (
          <>
            <ListRow
              icon="file-image"
              title="Pictures on cards"
              subtitle="Shows the video site's picture, or the photo itself, on a download's card."
              accessory={<Toggle value={pictures} onValueChange={cardPictures.set} accessibilityLabel="Pictures on cards" />}
            />
            <BoatPicker />
          </>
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
              {/* The little drawing is Classic's; Expressive keeps the row clean. */}
              {expressive ? null : <DensityThumb density={a.telemetryDensity} />}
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
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.sm },
  choice: { flex: 1 },
  // Both cards share one height, so the two pictures sit level.
  choiceCard: { height: 250, borderRadius: 28, borderWidth: 2, padding: spacing.sm, gap: spacing.md }, // design-exception: layout card, the picture's corners
  stage: { flex: 1, borderRadius: 20, padding: spacing.sm }, // design-exception: layout picture panel
  radioRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, rowGap: 6, paddingHorizontal: spacing.xs },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, // design-exception: radio
  radioDot: { width: 10, height: 10, borderRadius: 5 }, // design-exception: radio dot
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }, // design-exception: recommended tag
  tagText: { fontSize: 12, lineHeight: 16 }, // design-exception: recommended tag text
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    thumbWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    block: { padding: spacing.lg, gap: spacing.sm },
    sectionLabel: { ...type.bodyStrong, fontSize: type.size.base, color: c.textMuted, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xs },
    label: { ...type.bodyStrong, fontSize: type.size.base, color: c.text },
  });
