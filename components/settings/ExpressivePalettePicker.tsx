import { getSystemAccents } from '../../utils/systemAccents';
import { DISPLAY_FONT } from '../../constants/fontStyles';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { windowMetrics } from '../../constants/layoutM3';
import { useBaseTheme, useTheme } from '../../context/ThemeContext';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { ThemeColors, spacing, touch, type } from '../../constants/theme';
import { SEED_SWATCHES, isHexColor, presetSeeds, type ExpressivePreset, PALETTE_PRESETS } from '../../constants/themeM3';
import { PressableScale } from '../ui/PressableScale';
import { Button, Sheet, TextField } from '../ui';
import { SoftShape } from '../expressive/SoftShape';
import { PixelIcon } from '../PixelIcon';
import { WaaverIcon } from '../WaaverIcon';
import { ColorWheel } from './ColorWheel';
import { SettingBadge, SettingHead } from './SettingBadge';
import { PaletteShape } from './PaletteShape';
import { ensureContrast } from '../../utils/color';
import { deleteColorPreset, saveColorPreset, useColorPresets } from '../../utils/prefs/colorPresets';
import { haptic } from '../../constants/haptics';
import { TILE_INNER_RADIUS } from './SettingsParts';

type Slot = 'primary' | 'secondary' | 'tertiary';
const SLOTS: readonly { id: Slot; label: string }[] = [
  { id: 'primary', label: 'Primary' },
  { id: 'secondary', label: 'Secondary' },
  { id: 'tertiary', label: 'Tertiary' },
];
const PRESETS = PALETTE_PRESETS;
const SLOT = 88;

const SWATCH = 42; // design-exception: the many-sided colour swatch

/** Three source colours, a swatch row and the presets: the sheet's Appearance screen. */
export function ExpressivePalettePicker() {
  // Swatches and preview show the person's own palette; the tiles themselves sit on the page's surfaces like every other row.
  const { colors, roles } = useBaseTheme();
  const page = useTheme();
  const m3 = useThemeM3();
  const surface = (page.roles as { s1?: string } | null)?.s1 ?? page.colors.surface;
  // A tablet's card is wide: the choices sit together in its middle instead of spreading to its edges.
  const { width, height } = useWindowDimensions();
  const { tablet } = windowMetrics(width, height);
  const styles = useMemo(() => makeStyles({ ...colors, surface, surfaceRaised: page.colors.surfaceRaised }, tablet), [colors, surface, page.colors.surfaceRaised, tablet]);
  const [slot, setSlot] = useState<Slot>('primary');
  const [customOpen, setCustomOpen] = useState(false);
  const [hex, setHex] = useState('#');
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const saved = useColorPresets();
  const wallpaper = useMemo(() => getSystemAccents(), []);
  if (!roles) return null;
  const seeds = m3.expressiveTheme.seeds;
  // The tick on a picked palette, and the colour its name takes.
  const tick = { bg: roles.pill, fg: roles.pillOn };
  const picked = ensureContrast(page.colors.accent, surface, 4.5);
  const roleFor: Record<Slot, { fill: string; on: string }> = {
    primary: { fill: roles.a, on: roles.aon },
    secondary: { fill: roles.b, on: roles.bon },
    tertiary: { fill: roles.c, on: roles.con },
  };
  const setSeed = (color: string) => m3.setExpressiveTheme({ preset: 'custom', seeds: { ...seeds, [slot]: color } });

  return (
    <>
    <View style={styles.tile}>
      <SettingHead title="Your three colors" icon="sun" plain={styles.sectionTitle} />
      <Text style={styles.sectionHint}>Pick a slot, then a colour. Everything else in the app is built from these three.</Text>
      <View style={styles.slots} accessibilityRole="radiogroup" accessibilityLabel="Source colour">
        {SLOTS.map((s) => {
          const on = slot === s.id;
          return (
            <PressableScale
              key={s.id}
              onPress={() => setSlot(s.id)}
              accessibilityRole="radio"
              accessibilityLabel={`${s.label} colour`}
              accessibilityState={{ selected: on, checked: on }}
              containerStyle={styles.slotOuter}
              style={[styles.slot, !on && styles.slotOff]}
            >
              <SoftShape kind="sunny" size={SLOT} fill={roleFor[s.id].fill}>{on ? <WaaverIcon name="check" size={28} color={roleFor[s.id].on} /> : null}</SoftShape>
              <Text style={styles.slotTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{s.label}</Text>
            </PressableScale>
          );
        })}
      </View>

      <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel={`${slot} colour options`}>
        {SEED_SWATCHES.map((c) => {
          const on = seeds[slot].toLowerCase() === c.toLowerCase();
          return (
            <PressableScale
              key={c}
              onPress={() => setSeed(c)}
              accessibilityRole="radio"
              accessibilityLabel={`Colour ${c}`}
              accessibilityState={{ selected: on, checked: on }}
              style={styles.swatchRing}
            >
              <View style={on && styles.swatchOn}>
                <SoftShape kind="sunny" size={SWATCH} fill={c}>{on ? <WaaverIcon name="check" size={20} color={colors.bg} /> : null}</SoftShape>
              </View>
            </PressableScale>
          );
        })}
        <PressableScale onPress={() => { setHex(seeds[slot]); setCustomOpen(true); }} accessibilityRole="button" accessibilityLabel="Custom colour" style={styles.swatchRing}>
          <SoftShape kind="sunny" size={SWATCH} fill={page.colors.surfaceRaised}><WaaverIcon name="plus" size={20} color={colors.textMuted} /></SoftShape>
        </PressableScale>
      </View>
    </View>

    <View style={styles.tile}>
      <SettingHead title="Presets" icon="grid" plain={styles.sectionTitle} />
      <View style={styles.presets} accessibilityRole="radiogroup" accessibilityLabel="Preset">
        {PRESETS.map((p) => {
          const on = m3.expressiveTheme.preset === p.id;
          const sd = presetSeeds[p.id];
          return (
            <PressableScale
              key={p.id}
              onPress={() => m3.setExpressiveTheme({ preset: p.id, seeds: { ...sd } })}
              accessibilityRole="radio"
              accessibilityLabel={p.label}
              accessibilityState={{ selected: on, checked: on }}
              containerStyle={styles.presetOuter}
              style={styles.preset}
            >
              <PaletteShape colors={[sd.primary, sd.secondary, sd.tertiary]} tick={on ? tick : undefined} />
              <Text style={[styles.presetLabel, on && { color: picked }]} numberOfLines={1} adjustsFontSizeToFit>{p.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>

    <View style={styles.tile}>
      <SettingHead title="Your presets" icon="bookmark" plain={styles.sectionTitle} />
      <View style={styles.savedGrid}>
        {saved.map((p) => {
          const on = seeds.primary.toUpperCase() === p.primary && seeds.secondary.toUpperCase() === p.secondary && seeds.tertiary.toUpperCase() === p.tertiary;
          return (
            <View key={p.id} style={styles.savedOuter}>
              <PressableScale
                onPress={() => m3.setExpressiveTheme({ preset: 'custom', seeds: { primary: p.primary, secondary: p.secondary, tertiary: p.tertiary } })}
                accessibilityRole="radio"
                accessibilityLabel={`${p.name} preset`}
                accessibilityState={{ selected: on, checked: on }}
                style={styles.saved}
              >
                <PaletteShape colors={[p.primary, p.secondary, p.tertiary]} tick={on ? tick : undefined} />
                <Text style={[styles.presetLabel, on && { color: picked }]} numberOfLines={1}>{p.name}</Text>
              </PressableScale>
              <PressableScale
                onPress={() => { haptic('warn'); deleteColorPreset(p.id); }}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${p.name} preset`}
                containerStyle={styles.savedDelete}
                style={styles.savedDeleteInner}
              >
                <WaaverIcon name="close" size={14} color={colors.textMuted} />
              </PressableScale>
            </View>
          );
        })}
        <View style={styles.savedOuter}>
          <PressableScale
            onPress={() => { setPresetName(''); setSaveOpen(true); }}
            accessibilityRole="button"
            accessibilityLabel="Save these colours as a preset"
            style={[styles.saved, styles.savedAdd]}
          >
            <WaaverIcon name="plus" size={22} color={colors.textMuted} />
            <Text style={styles.presetLabel}>Save these</Text>
          </PressableScale>
        </View>
      </View>
    </View>

    <View style={styles.tile}>
      <PressableScale
        onPress={() => {
          if (wallpaper) m3.setExpressiveTheme({ preset: 'custom', seeds: { ...wallpaper } });
        }}
        disabled={!wallpaper}
        accessibilityRole="button"
        accessibilityLabel="Use my wallpaper colours"
        accessibilityState={{ disabled: !wallpaper }}
        style={[styles.wallpaper, !wallpaper && styles.wallpaperOff]}
      >
        <SettingBadge title="Wallpaper colours" icon="file-image" />
        {wallpaper ? <PaletteShape size={44} colors={[wallpaper.primary, wallpaper.secondary, wallpaper.tertiary]} /> : null}
        <View style={styles.wallpaperText}>
          <Text style={styles.wallpaperLabel}>Wallpaper colours</Text>
          <Text style={styles.wallpaperHint}>
            {wallpaper ? "Takes the three colours from your phone's wallpaper." : 'Needs Android 12 or later, in the installed Waaver app. Expo Go cannot read your wallpaper.'}
          </Text>
        </View>
      </PressableScale>

      <Sheet visible={saveOpen} onClose={() => setSaveOpen(false)} title="Save preset">
        <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <PaletteShape size={44} colors={[seeds.primary, seeds.secondary, seeds.tertiary]} />
          <Text style={styles.previewName}>Your three colours, as they are now</Text>
        </View>
        <TextField label="Name" value={presetName} onChangeText={setPresetName} maxLength={24} onSurface />
        <View style={styles.sheetAction}>
          <Button label="Save preset" variant="primary" size="lg" fullWidth onPress={() => { saveColorPreset(presetName, { primary: seeds.primary.toUpperCase(), secondary: seeds.secondary.toUpperCase(), tertiary: seeds.tertiary.toUpperCase() }); haptic('done'); setSaveOpen(false); }} />
        </View>
      </Sheet>

      <Sheet visible={customOpen} onClose={() => setCustomOpen(false)} title="Custom colour">
        <ColorWheel value={isHexColor(hex) ? hex : seeds[slot]} onChange={(c) => setHex(c)} />
        <TextField label="Colour as six hex digits" mono value={hex} onChangeText={setHex} autoCapitalize="characters" maxLength={7} onSurface error={hex.length > 1 && !isHexColor(hex) ? 'Use six digits after #.' : undefined} />
        <View style={styles.sheetAction}>
          <Button label="Use this colour" variant="primary" size="lg" fullWidth disabled={!isHexColor(hex)} onPress={() => { setSeed(hex.toUpperCase()); setCustomOpen(false); }} />
        </View>
      </Sheet>
    </View>
    </>
  );
}

// Each topic here is its own tile in the settings group around it.
ExpressivePalettePicker.ownTiles = true;

const makeStyles = (c: ThemeColors, tablet: boolean) =>
  StyleSheet.create({
    tile: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, backgroundColor: c.surface, borderRadius: TILE_INNER_RADIUS },
    sectionTitle: { ...type.heading, fontSize: 20, lineHeight: 26, color: c.text }, // design-exception: section title 20
    sectionHint: { ...type.body, fontSize: type.size.base, color: c.textMuted, marginTop: -spacing.sm },
    preview: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 32, borderBottomLeftRadius: 12, padding: spacing.lg, backgroundColor: c.accentText }, // design-exception: sheet preview card 32 / 12
    previewName: { ...type.heading, fontSize: type.size.lg, color: c.bg },
    slots: { flexDirection: 'row', gap: spacing.sm, ...(tablet ? { width: 384, alignSelf: 'center' as const } : null) }, // design-exception: three slots held together on a tablet
    slotOuter: { flex: 1 },
    slot: { alignItems: 'center', gap: spacing.xs },
    slotOff: { opacity: 0.62 }, // design-exception: unselected slot dims
    slotTitle: { ...type.heading, fontSize: type.size.md, color: c.text },
    swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, justifyContent: tablet ? 'center' : 'flex-start' },
    swatchRing: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }, // design-exception: 52 dp touch target around a swatch
    swatchOn: { transform: [{ scale: 1.22 }] }, // design-exception: the chosen swatch grows
    presets: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md, justifyContent: tablet ? 'center' : 'flex-start' },
    presetOuter: { width: tablet ? 128 : '33.33%' }, // design-exception: three presets to a row on a phone, a tight grid on a tablet
    wallpaper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm }, // flush, so its icon lines up with the ones above
    wallpaperOff: { opacity: 0.6 },
    wallpaperText: { flex: 1, gap: 2 }, // design-exception: tight text stack
    wallpaperLabel: { ...type.heading, fontSize: type.size.md, lineHeight: 22, color: c.text }, // design-exception: bolder label
    wallpaperHint: { ...type.body, fontSize: type.size.sm, lineHeight: 18, color: c.textMuted }, // design-exception: compact hint
    preset: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
    savedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: tablet ? 'center' : 'flex-start' },
    savedOuter: tablet ? { width: 108 } : { width: '31%', flexGrow: 1 }, // design-exception: three to a row
    saved: { paddingVertical: spacing.xs, alignItems: 'center', gap: spacing.sm },
    savedAdd: { borderRadius: 28, justifyContent: 'center', backgroundColor: c.surfaceRaised, paddingVertical: spacing.lg }, // design-exception: add tile
    savedDelete: { position: 'absolute', top: 2, right: 2 }, // design-exception: delete sits on the tile corner
    savedDeleteInner: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
    presetLabel: { ...type.bodyStrong, fontSize: type.size.sm, color: c.textMuted },
    sheetAction: { marginTop: spacing.lg },
  });
