import React, { memo, useMemo } from 'react';
import { useUiLayout } from '../../utils/prefs/uiLayout';
import { StyleSheet, Text, View, useWindowDimensions, type ViewStyle } from 'react-native';
import type { DetailFile } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';
import { SPEED_FONT } from '../../constants/fontStyles';
import { Figures } from '../ui/Figures';

import { ThemeColors, radius, spacing, touch, type } from '../../constants/theme';
import { formatBytes } from '../../constants/format';
import { fileGlyph } from '../../utils/fileKind';
import { fileNameTextProps, useFileNameLines } from '../../utils/prefs/transfers';
import { PixelIcon } from '../PixelIcon';
import { WavyProgress } from '../expressive/WavyProgress';
import { PressableScale, ProgressBar } from '../ui';
import { Checkbox } from './Checkbox';

interface Props {
  file: DetailFile;
  /** What the card calls the file: just its name inside a folder, or its folder path in search results. Default: its path. */
  label?: string;
  /** Multi-select mode: the leading glyph becomes a checkbox and tap toggles. */
  selecting: boolean;
  selected: boolean;
  /** True for finished or playable files that have Open / Share. */
  hasActions: boolean;
  /** The torrent is paused: unfinished files show the paused colour and label. */
  paused?: boolean;
  /** The file was deleted outside Maglev. */
  missing?: boolean;
  /** Where the row sits in a grouped list. */
  shape?: ViewStyle;
  /** The only file: it gets a big card. Several files are slim rows. */
  roomy?: boolean;
  onPress: (file: DetailFile) => void;
  onLongPress: (file: DetailFile) => void;
  onOpenActions: (file: DetailFile) => void;
}

/**
 * One file in the Files tab. The progress bar sits on its own line across the full card width so a
 * finished file reads as 100%, with the options button above it.
 */
function FileListRowBase({ file, label = file.path, selecting, selected, hasActions, paused = false, missing = false, shape, roomy = false, onPress, onLongPress, onOpenActions }: Props) {
  const { colors, expressive, roles, dark } = useTheme();
  const { fontScale } = useWindowDimensions();
  // Android stores 1.3 as a float32 (1.2999999), so the comparison leaves a little room below 1.3.
  const largeText = fontScale >= 1.29;
  const compact = useUiLayout() === 'compact';
  const styles = useMemo(() => makeStyles(colors, expressive, compact), [colors, expressive, compact]);
  const [nameLines] = useFileNameLines();
  const skipped = file.priority === 'skip';
  const done = file.length > 0 && file.progressBytes >= file.length;
  const frac = file.length > 0 ? Math.min(1, file.progressBytes / file.length) : 0;
  const pct = Math.floor(frac * 100);
  const size = formatBytes(file.length);
  const iconColor = skipped ? colors.textFaint : done ? colors.success : paused ? colors.paused : colors.download;
  const priorityWord = file.priority === 'first' ? 'download first' : skipped ? 'skipped' : 'normal priority';

  if (expressive && roles) {
    const state = skipped ? 'Skipped' : missing ? 'Missing' : done ? 'Done' : paused ? 'Paused' : 'Downloading';
    // The accent is yellow here, which disappears on a pale card.
    const doneInk = dark ? colors.accent : roles.a;
    const tone = skipped || missing ? colors.textMuted : done ? doneInk : paused ? colors.paused : roles.c;
    const facts: [string, string][] = [
      ['Downloaded', formatBytes(file.progressBytes)],
      ['Left', formatBytes(Math.max(0, file.length - file.progressBytes))],
      ['Size', size],
    ];
    if (!roomy) {
      const amount = skipped ? `Skipped · ${size}` : missing ? `Missing · ${size}` : done ? size : `${paused ? 'Paused · ' : ''}${formatBytes(file.progressBytes)} of ${size}`;
      return (
        <View style={[styles.card, styles.row, shape, selected && styles.cardSelected]}>
          <PressableScale
            onPress={() => onPress(file)}
            onLongPress={() => onLongPress(file)}
            accessibilityRole={selecting ? 'checkbox' : 'button'}
            accessibilityLabel={`${label}, ${size}, ${skipped ? 'skipped' : missing ? 'missing' : `${pct} percent`}, ${priorityWord}`}
            accessibilityHint={selecting ? undefined : done && !skipped && !missing ? 'Show file options' : 'Change priority'}
            accessibilityState={selecting ? { checked: selected } : undefined}
            scaleTo={0.99}
            containerStyle={styles.main}
            style={[styles.top, skipped && styles.dim]}
          >
            {selecting ? (
              <Checkbox checked={selected} onChange={() => onPress(file)} accessibilityLabel={`Select ${label}`} />
            ) : (
              <View style={styles.lead}>
                {done || skipped || missing ? (
                  <PixelIcon name={done && !skipped ? 'check' : fileGlyph(file.path)} size={20} color={skipped || missing ? colors.textFaint : doneInk} />
                ) : (
                  <Text style={[styles.leadPct, { color: tone }]}>{`${pct}%`}</Text>
                )}
              </View>
            )}
            <View style={styles.main}>
              <Text style={[styles.name, styles.rowName]} {...fileNameTextProps(nameLines)}>
                {label}
              </Text>
              <Text style={[styles.meta, styles.rowMeta]} numberOfLines={1}>{file.priority === 'first' && !done ? `First · ${amount}` : amount}</Text>
            </View>
          </PressableScale>
          {hasActions && !selecting && !skipped ? (
            // Beside the row's own press target, not inside it: a button can't hold a button.
            <PressableScale onPress={() => onOpenActions(file)} accessibilityRole="button" accessibilityLabel={`File options for ${label}`} style={styles.kebab}>
              <PixelIcon name="more" size={20} color={colors.textMuted} />
            </PressableScale>
          ) : null}
        </View>
      );
    }
    return (
      <View style={[styles.card, styles.feature, { backgroundColor: roles.b }, shape, selected && styles.cardSelected]}>
        <PressableScale
          onPress={() => onPress(file)}
          onLongPress={() => onLongPress(file)}
          accessibilityRole={selecting ? 'checkbox' : 'button'}
          accessibilityLabel={`${label}, ${size}, ${skipped ? 'skipped' : missing ? 'missing' : `${pct} percent`}, ${priorityWord}`}
          accessibilityHint={selecting ? undefined : done && !skipped && !missing ? 'Show file options' : 'Change priority'}
          accessibilityState={selecting ? { checked: selected } : undefined}
          scaleTo={0.99}
          style={skipped && styles.dim}
        >
          <View style={styles.top}>
            {selecting ? <Checkbox checked={selected} onChange={() => onPress(file)} accessibilityLabel={`Select ${label}`} /> : null}
            <Text style={[styles.title, styles.main, { color: roles.bon }]} {...fileNameTextProps(nameLines)}>
              {label}
            </Text>
          </View>
          <View style={styles.figures}>
            <Figures value={missing ? '—' : String(pct)} suffix={missing ? null : '%'} style={[styles.big, { color: roles.bon }]} suffixStyle={styles.sign} />
            <View style={styles.side}>
              <Text style={[styles.state, { color: roles.bon }]}>{file.priority === 'first' && !done ? `${state} · First` : state}</Text>
            </View>
          </View>
          <WavyProgress progress={frac} color={roles.bon} active={!paused && !done && !skipped && !missing} stroke={6} />
          <View style={styles.facts}>
            {facts.map(([name, value], i) => (
              <View key={name} style={[styles.fact, { backgroundColor: colors.surface }, i === 0 && styles.factFirst, i === facts.length - 1 && styles.factLast]}>
                <Text style={styles.meta} numberOfLines={1}>{name}</Text>
                <Text style={styles.factValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
              </View>
            ))}
          </View>
        </PressableScale>
        {hasActions && !selecting && !skipped ? (
          // The preset's own third colour, not the washed tone a standard button takes.
          <PressableScale onPress={() => onOpenActions(file)} accessibilityRole="button" style={[styles.controls, styles.act, { backgroundColor: roles.c }]}>
            <Text style={[styles.actText, { color: roles.con }]}>{done ? 'Open or share' : 'Play options'}</Text>
          </PressableScale>
        ) : null}
      </View>
    );
  }

  return (
    <PressableScale
      onPress={() => onPress(file)}
      onLongPress={() => onLongPress(file)}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityLabel={`${label}, ${formatBytes(file.length)}, ${skipped ? 'skipped' : missing ? 'missing' : `${pct} percent`}, ${priorityWord}`}
      accessibilityHint={selecting ? undefined : done && !skipped && !missing ? 'Show file options' : 'Change priority'}
      accessibilityState={selecting ? { checked: selected } : undefined}
      scaleTo={0.99}
      style={[styles.card, skipped && styles.cardSkipped, shape, selected && styles.cardSelected]}
    >
      <View style={styles.top}>
        {selecting ? (
          <Checkbox checked={selected} onChange={() => onPress(file)} accessibilityLabel={`Select ${label}`} />
        ) : (
          <View style={styles.glyph}>
            <PixelIcon name={done && !skipped ? 'check' : fileGlyph(file.path)} size={20} color={iconColor} />
          </View>
        )}
        <View style={styles.main}>
          <Text style={[styles.name, skipped && styles.nameSkipped]} {...fileNameTextProps(nameLines)}>
            {label}
          </Text>
          <View style={styles.metaRow}>
            {file.priority === 'first' ? (
              <View style={styles.chipFirst}>
                <PixelIcon name="priority-first" size={16} color={colors.firstFg} />
                <Text style={styles.chipFirstText}>First</Text>
              </View>
            ) : null}
            <Text style={styles.meta} numberOfLines={largeText ? undefined : 1}>
              {skipped ? (
                `Skipped · ${size}`
              ) : missing ? (
                `Missing · ${size}`
              ) : done ? (
                <>
                  <Text style={styles.metaDone}>Done</Text>
                  {` · ${size}`}
                </>
              ) : paused ? (
                <>
                  {`${pct}% · `}
                  <Text style={styles.metaPaused}>Paused</Text>
                  {` · ${size}`}
                </>
              ) : (
                `${pct}% · ${size}`
              )}
            </Text>
          </View>
        </View>
        {hasActions && !selecting && !skipped ? (
          <PressableScale
            onPress={() => onOpenActions(file)}
            accessibilityRole="button"
            accessibilityLabel={`File options for ${label}`}
            style={styles.kebab}
          >
            <PixelIcon name="more" size={20} color={colors.textMuted} />
          </PressableScale>
        ) : null}
      </View>
      {!skipped && !done && !missing ? (
        <View style={styles.bar}>
          <ProgressBar progress={frac} tone={paused ? 'paused' : 'download'} resetKey={`${file.index}:${file.path}`} accessibilityLabel={`${pct} percent`} />
        </View>
      ) : null}
    </PressableScale>
  );
}

export const FileListRow = memo(FileListRowBase);

const makeStyles = (c: ThemeColors, expressive: boolean, compact: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: expressive ? M3Radius.large : radius.md,
      marginBottom: spacing.sm,
      paddingHorizontal: spacing.sm,
      paddingTop: spacing.xs,
      paddingBottom: spacing.sm,
      ...(expressive ? { paddingHorizontal: spacing.md, paddingVertical: compact ? spacing.xs : spacing.sm } : null),
    },
    cardSkipped: { backgroundColor: 'transparent', borderStyle: 'dashed', opacity: 0.6 },
    cardSelected: { borderColor: c.accent },
    top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: touch.min },
    glyph: { width: 28, alignItems: 'center', justifyContent: 'center' },
    main: { flex: 1, minWidth: 0 },
    name: { ...(expressive ? type.bodyStrong : type.mono), fontSize: type.size.md, color: c.text },
    nameSkipped: { color: c.textMuted },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm, rowGap: spacing.xs, marginTop: spacing.xs },
    meta: { ...(expressive ? type.body : type.mono), fontSize: type.size.xs, color: c.textMuted, flexShrink: 1 },
    metaDone: { color: c.success },
    metaPaused: { color: c.paused },
    chipFirst: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      borderWidth: 1,
      borderColor: c.firstBorder,
      backgroundColor: c.firstBg,
      borderRadius: expressive ? M3Radius.small : radius.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
    },
    chipFirstText: { ...type.mono, fontSize: type.size.xs, color: c.firstFg },
    kebab: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
    bar: { paddingHorizontal: spacing.xs, paddingTop: spacing.xs },
    feature: { borderRadius: 32, padding: spacing.lg }, // design-exception: file card radius 32, the same as the piece map card
    dim: { opacity: 0.6 },
    title: { ...type.heading, fontSize: type.size.md, color: c.text },
    figures: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.sm, marginBottom: spacing.xs },
    big: { fontFamily: SPEED_FONT, fontSize: 88, lineHeight: 92 }, // design-exception: file percent in the speed face
    sign: { fontSize: 28, lineHeight: 34 }, // design-exception: percent sign
    side: { alignItems: 'flex-end', flexShrink: 1, paddingBottom: spacing.sm },
    state: { ...type.bodyStrong, fontSize: type.size.md },
    facts: { flexDirection: 'row', gap: 3, marginTop: spacing.md }, // design-exception: connected group gap 3
    fact: { flex: 1, backgroundColor: c.surfaceRaised, borderRadius: 6, padding: spacing.md }, // design-exception: inner corner of a connected group
    factFirst: { borderTopLeftRadius: 20, borderBottomLeftRadius: 20 }, // design-exception: outer corner of a connected group
    factLast: { borderTopRightRadius: 20, borderBottomRightRadius: 20 }, // design-exception: outer corner of a connected group
    factValue: { ...type.heading, fontSize: type.size.md, color: c.text },
    controls: { marginTop: spacing.md },
    act: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }, // design-exception: primary pill is 52 high
    actText: { ...type.bodyStrong, fontSize: type.size.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    lead: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    leadPct: { ...type.bodyStrong, fontSize: type.size.base },
    rowName: { fontSize: type.size.xl },
    rowMeta: { fontSize: type.size.base },
  });
