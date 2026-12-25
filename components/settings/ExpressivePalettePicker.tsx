import { getSystemAccents } from '../../utils/systemAccents';
import { DISPLAY_FONT } from '../../constants/fontStyles';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useBaseTheme, useTheme } from '../../context/ThemeContext';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { ThemeColors, spacing, touch, type } from '../../constants/theme';
import { SEED_SWATCHES, isHexColor, presetSeeds, type ExpressivePreset, PALETTE_PRESETS } from '../../constants/themeM3';
import { PressableScale } from '../ui/PressableScale';
import { Button, Sheet, TextField } from '../ui';
import { SoftShape } from '../expressive/SoftShape';
import { WavyProgress } from '../expressive/WavyProgress';
import { PixelIcon } from '../PixelIcon';
import { WaaverIcon } from '../WaaverIcon';
import { ColorWheel } from './ColorWheel';
import { SettingBadge, SettingHead } from './SettingBadge';
import { deleteColorPreset, saveColorPreset, useColorPresets } from '../../utils/prefs/colorPresets';
import { haptic } from '../../constants/haptics';
import { TILE_INNER_RADIUS } from './SettingsParts';

type Slot = 'primary' | 'secondary' | 'tertiary';
const SLOTS: readonly { id: Slot; label: string }[] = [
  { id: 'primary', label: 'Primary' },
  { id: 'secondary', label: 'Secondary' },
  { id: 'tertiary', label: 'Tertiary' },
];
// A different corner is square on each slot so the three read as a family, not three copies.
const SLOT_CORNERS = {
  primary: { borderBottomLeftRadius: 12 }, // design-exception: one square corner
  secondary: { borderTopLeftRadius: 12 }, // design-exception: one square corner
  tertiary: { borderBottomRightRadius: 12 }, // design-exception: one square corner
} as const;
const PRESETS = PALETTE_PRESETS;

/** Live preview, three source colours, a swatch row and the presets: the sheet's Appearance screen. */
export function ExpressivePalettePicker() {
  // Swatches and preview show the person's own palette; the tiles themselves sit on the page's surfaces like every other row.
  const { colors, roles } = useBaseTheme();
  const page = useTheme();
  const m3 = useThemeM3();
  const surface = (page.roles as { s1?: string } | null)?.s1 ?? page.colors.surface;
  const styles = useMemo(() => makeStyles({ ...colors, surface, surfaceRaised: page.colors.surfaceRaised }), [colors, surface, page.colors.surfaceRaised]);
  const [slot, setSlot] = useState<Slot>('primary');
  const [customOpen, setCustomOpen] = useState(false);
  const [hex, setHex] = useState('#');
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const saved = useColorPresets();
  const wallpaper = useMemo(() => getSystemAccents(), []);
  if (!roles) return null;
  const seeds = m3.expressiveTheme.seeds;
  const roleFor: Record<Slot, { fill: string; on: string }> = {
    primary: { fill: roles.a, on: roles.aon },
    secondary: { fill: roles.b, on: roles.bon },
    tertiary: { fill: roles.c, on: roles.con },
  };
  const setSeed = (color: string) => m3.setExpressiveTheme({ preset: 'custom', seeds: { ...seeds, [slot]: color } });

  return (
    <>
    <View style={styles.tile}>
      <SettingHead title="Live preview" icon="interface" plain={styles.sectionTitle} />
      <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <SoftShape kind="burst" size={44} fill={roles.pill}><WaaverIcon name="download" size={22} color={roles.pillOn} /></SoftShape>
        <View style={styles.previewBody}>
          <Text style={styles.previewName} numberOfLines={1}>ubuntu-24.04-desktop…</Text>
          <WavyProgress progress={0.6} color={roles.aon} />
        </View>
        <Text style={styles.previewPct}>68<Text style={styles.previewSign}>%</Text></Text>
      </View>
    </View>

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
              style={[styles.slot, { backgroundColor: roleFor[s.id].fill }, SLOT_CORNERS[s.id], !on && styles.slotOff]}
            >
              <View style={[styles.slotCheck, { backgroundColor: roleFor[s.id].on, opacity: on ? 1 : 0 }]}>
                <WaaverIcon name="check" size={16} color={roleFor[s.id].fill} />
              </View>
              <Text style={[styles.slotTitle, { color: roleFor[s.id].on }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{s.label}</Text>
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
              <View style={[styles.swatch, on && styles.swatchOn, { backgroundColor: c }]}>{on ? <WaaverIcon name="check" size={20} color={colors.bg} /> : null}</View>
            </PressableScale>
          );
        })}
        <PressableScale onPress={() => { setHex(seeds[slot]); setCustomOpen(true); }} accessibilityRole="button" accessibilityLabel="Custom colour" style={styles.swatchRing}>
          <View style={[styles.swatch, styles.custom]}><WaaverIcon name="plus" size={20} color={colors.textMuted} /></View>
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
              style={[styles.preset, on && { backgroundColor: roles.c }]}
            >
              <View style={styles.mark}>
                <View style={[styles.dot, { backgroundColor: sd.primary }]} />
                <View style={[styles.pill, { backgroundColor: sd.secondary }]} />
                <View style={[styles.leaf, { backgroundColor: sd.tertiary }]} />
              </View>
              <Text style={[styles.presetLabel, on && { color: roles.con }]}>{p.label}</Text>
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
                style={[styles.saved, on && { backgroundColor: roles.c }]}
              >
                <View style={styles.mark}>
                  <View style={[styles.dot, { backgroundColor: p.primary }]} />
                  <View style={[styles.pill, { backgroundColor: p.secondary }]} />
                  <View style={[styles.leaf, { backgroundColor: p.tertiary }]} />
                </View>
                <Text style={[styles.presetLabel, on && { color: roles.con }]} numberOfLines={1}>{p.name}</Text>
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
        <View style={styles.mark}>
          <View style={[styles.dot, { backgroundColor: wallpaper?.primary ?? roles.s2 }]} />
          <View style={[styles.pill, { backgroundColor: wallpaper?.secondary ?? roles.s2 }]} />
          <View style={[styles.leaf, { backgroundColor: wallpaper?.tertiary ?? roles.s2 }]} />
        </View>
        <View style={styles.wallpaperText}>
          <Text style={styles.wallpaperLabel}>Wallpaper colours</Text>
          <Text style={styles.wallpaperHint}>
            {wallpaper ? "Takes the three colours from your phone's wallpaper." : 'Needs Android 12 or later, in the installed Waaver app. Expo Go cannot read your wallpaper.'}
          </Text>
        </View>
      </PressableScale>

      <Sheet visible={saveOpen} onClose={() => setSaveOpen(false)} title="Save preset">
        <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.mark}>
            <View style={[styles.dot, { backgroundColor: seeds.primary }]} />
            <View style={[styles.pill, { backgroundColor: seeds.secondary }]} />
            <View style={[styles.leaf, { backgroundColor: seeds.tertiary }]} />
          </View>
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

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    tile: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, backgroundColor: c.surface, borderRadius: TILE_INNER_RADIUS },
    sectionTitle: { ...type.heading, fontSize: 20, lineHeight: 26, color: c.text }, // design-exception: section title 20
    sectionHint: { ...type.body, fontSize: type.size.base, color: c.textMuted, marginTop: -spacing.sm },
    preview: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 32, borderBottomLeftRadius: 12, padding: spacing.lg, backgroundColor: c.accentText }, // design-exception: sheet preview card 32 / 12
    previewBody: { flex: 1, gap: 6 }, // design-exception: tight stack in the preview
    previewName: { ...type.heading, fontSize: type.size.lg, color: c.bg },
    previewPct: { fontFamily: DISPLAY_FONT, fontSize: 40, lineHeight: 46, color: c.bg }, // design-exception: sheet card percent 40
    previewSign: { fontSize: 16 }, // design-exception: sheet percent sign 16
    slots: { flexDirection: 'row', gap: spacing.sm },
    slotOuter: { flex: 1 },
    slot: { height: 104, borderRadius: 32, paddingVertical: spacing.lg, paddingHorizontal: spacing.md, justifyContent: 'space-between' }, // design-exception: sheet source tile 32
    slotOff: { opacity: 0.62 }, // design-exception: unselected slot dims
    slotCheck: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, // design-exception: 28 check badge
    slotTitle: { ...type.heading, fontSize: type.size.lg },
    swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    swatchRing: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }, // design-exception: 52 dp touch target around a swatch
    swatch: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }, // design-exception: 38 swatch
    swatchOn: { transform: [{ scale: 1.22 }] }, // design-exception: the chosen swatch grows
    custom: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.textMuted },
    presets: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    presetOuter: { flexBasis: '30%', flexGrow: 1 }, // design-exception: three presets to a row
    wallpaper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 32, borderTopRightRadius: 12, padding: spacing.lg, backgroundColor: c.surfaceRaised }, // design-exception: sheet tile 32 / 12
    wallpaperOff: { opacity: 0.6 },
    wallpaperText: { flex: 1, gap: 2 }, // design-exception: tight text stack
    wallpaperLabel: { ...type.heading, fontSize: type.size.md, lineHeight: 22, color: c.text }, // design-exception: bolder label
    wallpaperHint: { ...type.body, fontSize: type.size.sm, lineHeight: 18, color: c.textMuted }, // design-exception: compact hint
    preset: { borderRadius: 32, paddingVertical: spacing.lg, alignItems: 'center', gap: spacing.md, backgroundColor: c.surfaceRaised }, // design-exception: sheet preset tile 32
    mark: { flexDirection: 'row', gap: 3 }, // design-exception: sheet three-colour mark
    dot: { width: 22, height: 22, borderRadius: 11 },
    pill: { width: 12, height: 22, borderRadius: 7 },
    leaf: { width: 16, height: 22, borderTopLeftRadius: 5, borderBottomRightRadius: 5, borderTopRightRadius: 10, borderBottomLeftRadius: 10 },
    savedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    savedOuter: { width: '31%', flexGrow: 1 }, // design-exception: three to a row
    saved: { borderRadius: 28, paddingVertical: spacing.lg, paddingHorizontal: spacing.sm, alignItems: 'center', gap: spacing.sm, backgroundColor: c.surfaceRaised }, // design-exception: saved preset tile 28
    savedAdd: { backgroundColor: c.bg },
    savedDelete: { position: 'absolute', top: 2, right: 2 }, // design-exception: delete sits on the tile corner
    savedDeleteInner: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
    presetLabel: { ...type.bodyStrong, fontSize: type.size.md, color: c.text },
    sheetAction: { marginTop: spacing.lg },
  });
