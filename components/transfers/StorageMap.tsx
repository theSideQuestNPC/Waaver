import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { spacing, type, type ThemeColors } from '../../constants/theme';
import { formatBytes } from '../../constants/format';
import { storageCopy } from '../../constants/copy';
import { fileKind, type FileKind } from '../../utils/fileKind';
import { PixelIcon } from '../PixelIcon';
import { MAP_BLOCKS, treemap } from './treemap';
import type { FinishedRow } from './freeSpace';

interface Props {
  rows: readonly FinishedRow[];
  height: number;
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onOpen: (row: FinishedRow) => void;
}

/** One tone per kind, from the preset's own colour pairs: [fill, ink]. */
function tones(roles: ReturnType<typeof useTheme>['roles'], c: ThemeColors): Record<FileKind, [string, string]> {
  const plain: [string, string] = [c.surfaceRaised, c.text];
  const t = (fill?: string, ink?: string): [string, string] => (fill && ink ? [fill, ink] : plain);
  return {
    video: t(roles?.a, roles?.aon),
    audio: t(roles?.c, roles?.con),
    disc: t(roles?.b, roles?.bon),
    archive: t(roles?.aC, roles?.aCon),
    image: t(roles?.cC, roles?.cCon),
    app: t(roles?.bC, roles?.bCon),
    doc: plain,
    other: plain,
  };
}

/** What takes the room: one block per finished download, its area its size, its colour its kind. */
export function StorageMap({ rows, height, selected, onToggle, onOpen }: Props) {
  const { colors, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [width, setWidth] = useState(0);
  const tone = tones(roles, colors);
  const sized = rows.filter((r): r is FinishedRow & { size: number } => r.size !== null);
  const shown = sized.slice(0, MAP_BLOCKS);
  const rest = sized.slice(MAP_BLOCKS);
  const restBytes = rest.reduce((n, r) => n + r.size, 0);
  // The "more" block is a sum, so it can outweigh a single file; the layout wants largest first.
  const items = [...shown.map((row) => ({ row, size: row.size })), ...(restBytes > 0 ? [{ row: null, size: restBytes }] : [])].sort((a, b) => b.size - a.size);
  const kinds = new Map<FileKind, number>();
  for (const r of sized) kinds.set(fileKind(r.name), (kinds.get(fileKind(r.name)) ?? 0) + r.size);

  if (sized.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {treemap(items.map((i) => i.size), width, height).map((b) => {
          const { row, size } = items[b.i];
          const [fill, ink] = tone[row ? fileKind(row.name) : 'other'];
          const on = row ? selected.has(row.id) : false;
          const name = row ? row.name : storageCopy.mapMore(rest.length);
          return (
            <Pressable
              key={row ? row.key : 'more'}
              disabled={!row}
              onPress={row ? () => onToggle(row.id) : undefined}
              onLongPress={row ? () => onOpen(row) : undefined}
              accessibilityRole={row ? 'checkbox' : 'text'}
              accessibilityState={row ? { checked: on } : undefined}
              accessibilityLabel={`${name}, ${formatBytes(size)}`}
              style={[styles.slot, { left: b.x, top: b.y, width: b.w, height: b.h }]}
            >
              <View style={[styles.block, on && styles.picked, { backgroundColor: fill }]}>
                {b.w > 72 && b.h > 34 ? (
                  <Text style={[styles.name, { color: ink }]} numberOfLines={b.h > 66 ? 2 : 1}>{name}</Text>
                ) : null}
                {b.w > 56 && b.h > 56 ? <Text style={[styles.size, { color: ink }]} numberOfLines={1}>{formatBytes(size)}</Text> : null}
                {on && b.w > 24 && b.h > 24 ? (
                  <View style={[styles.tick, { backgroundColor: ink }]}><PixelIcon name="check" size={16} color={fill} /></View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legend}>
        {[...kinds].sort((a, b) => b[1] - a[1]).map(([kind, bytes]) => (
          <View key={kind} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: tone[kind][0] }]} />
            <Text style={styles.legendText}>{`${storageCopy.kinds[kind]} ${formatBytes(bytes)}`}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.hint}>{storageCopy.mapHint}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: spacing.sm },
    slot: { position: 'absolute', padding: 2 }, // design-exception: gap between blocks
    block: { flex: 1, borderRadius: 16, padding: spacing.sm, overflow: 'hidden' }, // design-exception: block corner
    picked: { margin: 4, borderRadius: 24 }, // design-exception: a picked block draws in and rounds
    name: { ...type.bodyStrong, fontSize: type.size.xs },
    size: { ...type.mono, fontSize: type.size.xs },
    tick: { position: 'absolute', right: 8, bottom: 8, borderRadius: 99, padding: 2 }, // design-exception: tick badge
    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    dot: { width: 10, height: 10, borderRadius: 5 }, // design-exception: legend dot
    legendText: { ...type.mono, fontSize: type.size.xs, color: c.textMuted },
    hint: { ...type.body, fontSize: type.size.xs, color: c.textMuted },
  });
