import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { spacing, type } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { placeMenu, rightClickPoint, type Point } from '../../utils/rightClick';
import { Button, ListRow, Sheet } from '../ui';
import type { PixelIconName } from '../PixelIcon';

export interface HoldAction {
  key: string;
  label: string;
  icon: PixelIconName;
  onPress: () => void;
  /** Drawn as a filled button above the rows. */
  primary?: boolean;
}

export interface HoldSheetProps {
  visible: boolean;
  onClose: () => void;
  /** The transfer's name. */
  title: string;
  /** What the engine knows about it right now, in one line. */
  facts: string;
  actions: HoldAction[];
}

/**
 * Opened by holding a transfer card. It shows the transfer's name and its figures, and the things to do with it,
 * so a hold never has to start a drag and the list keeps scrolling under a finger.
 * A mouse right-click shows the same things in a menu at the pointer.
 */
export function HoldSheet({ visible, onClose, title, facts, actions }: HoldSheetProps) {
  const { colors } = useTheme();
  const win = useWindowDimensions();
  // Read once as it opens, so later presses cannot turn an open menu into a sheet.
  const [seen, setSeen] = useState(false);
  const [at, setAt] = useState<Point | null>(null);
  const [height, setHeight] = useState(0);
  if (visible !== seen) {
    setSeen(visible);
    if (visible) setAt(rightClickPoint());
  }
  const rows = (
    <>
      {actions.filter((a) => a.primary).map((a) => (
        <Button
          key={a.key}
          label={a.label}
          icon={a.icon}
          variant="primary"
          fullWidth
          onPress={() => {
            onClose();
            a.onPress();
          }}
        />
      ))}
      {actions.filter((a) => !a.primary).map((a) => (
        <ListRow
          key={a.key}
          icon={a.icon}
          title={a.label}
          onPress={() => {
            onClose();
            a.onPress();
          }}
        />
      ))}
    </>
  );
  if (!at) {
    return (
      <Sheet visible={visible} onClose={onClose} title={title} subtitle={facts} subtitleBreakAnywhere>
        {rows}
      </Sheet>
    );
  }
  const width = Math.min(320, win.width - spacing.lg);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} accessibilityLabel="Close menu" />
      <View
        style={[styles.menu, { width, maxHeight: win.height - spacing.lg, backgroundColor: colors.surface }, placeMenu(at, { width, height }, win)]}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={[type.bodyStrong, { color: colors.text }]} numberOfLines={2}>{title}</Text>
          {facts ? <Text style={[type.body, { color: colors.textMuted }]}>{facts}</Text> : null}
          <View style={styles.rows}>{rows}</View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menu: { position: 'absolute', padding: spacing.md, borderRadius: M3Radius.extraLarge },
  rows: { paddingTop: spacing.sm, gap: spacing.xs },
});
