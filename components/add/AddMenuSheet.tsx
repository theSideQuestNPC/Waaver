import * as Clipboard from 'expo-clipboard';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sheet, PressableScale } from '../ui';
import { alpha, spacing, type } from '../../constants/theme';
import type { ThemeColors } from '../../constants/theme';
import { M3Radius } from '../../constants/shapesM3';
import { useTheme } from '../../context/ThemeContext';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { addMenu } from '../../constants/copy';
import { AddMenuPills } from './AddMenuPills';

export interface AddMenuSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Text on the clipboard, if any. A web link or magnet enables Paste link. */
  clipboard?: string;
  onPaste: (text?: string) => void;
  onType: () => void;
  onAddMultiple: () => void;
  onOpenFile: () => void;
  onSearch: () => void;
  onBrowse: () => void;
  /** Opens the QR scanner (Expressive menu). */
  onScan?: () => void;
  /** Opens Surprise me (Expressive menu). */
  onSurprise?: () => void;
  /** The + button, so screen reader focus returns to it when the menu closes. */
  returnFocusRef?: React.RefObject<any>;
}

const expressiveActionIcons: Partial<Record<PixelIconName, WaaverIconName>> = {
  clipboard: 'clipboard',
  link: 'link',
  queue: 'queue',
  file: 'file',
  search: 'search',
  network: 'browser',
};

/** "example.com" for a web link, "Magnet link" for a magnet, null when the text is neither. */
function clipboardHint(clip?: string): string | null {
  const t = (clip ?? '').trim();
  if (!t) return null;
  if (/^magnet:/i.test(t)) return addMenu.magnet;
  if (!/^https?:\/\//i.test(t)) return null;
  try {
    return new URL(t).host.replace(/^www\./, '');
  } catch {
    return t.length > 40 ? `${t.slice(0, 40)}…` : t;
  }
}

/** What the + button opens: six ways to add something, one tap each. */
export function AddMenuSheet({ visible, onClose, clipboard, onPaste, onType, onAddMultiple, onOpenFile, onSearch, onBrowse, onScan, onSurprise, returnFocusRef }: AddMenuSheetProps) {
  // Read when the menu opens: the passed value only ever holds a magnet, which left Paste grey with a web link copied.
  const [read, setRead] = React.useState('');
  React.useEffect(() => {
    if (!visible) return;
    Clipboard.getStringAsync().then((s) => setRead(s.trim()), () => setRead(''));
  }, [visible]);
  const link = clipboardHint(read) ? read : clipboard;
  const hint = clipboardHint(link);
  const { colors, expressive } = useTheme();
  const styles = React.useMemo(() => makeStyles(colors), [colors]);
  // Close first so the sheet slides away while the next screen opens.
  const pick = (fn: () => void) => () => {
    onClose();
    fn();
  };
  if (expressive) {
    return (
      <AddMenuPills
        visible={visible}
        onClose={onClose}
        // The two icon buttons share the top row; the rest stack one to a row, with Paste and Type nearest the button.
        pills={[
          ...(onSurprise ? [{ key: 'surprise', icon: 'surprise' as const, label: 'Surprise me', iconOnly: true, onPress: onSurprise }] : []),
          ...(onScan ? [{ key: 'scan', icon: 'qr' as const, label: 'Scan a QR code', iconOnly: true, onPress: onScan }] : []),
          { key: 'search', icon: 'search', label: 'Search', onPress: onSearch },
          { key: 'browse', icon: 'browser', label: 'Browser', onPress: onBrowse },
          { key: 'multi', icon: 'queue', label: 'Many links', onPress: onAddMultiple },
          { key: 'file', icon: 'file', label: '.torrent file', onPress: onOpenFile },
          { key: 'paste', icon: 'clipboard', label: 'Paste link', hint: hint ?? addMenu.copyFirst, disabled: !hint, onPress: () => onPaste(link) },
          { key: 'type', icon: 'link', label: 'Type a link', onPress: onType },
        ]}
      />
    );
  }
  return (
    <Sheet visible={visible} onClose={onClose} title={addMenu.title} testID="add-menu-sheet" returnFocusRef={returnFocusRef}>
      <View style={styles.stack}>
        <AddAction icon="clipboard" title="Paste link" subtitle={hint ?? addMenu.copyFirst} disabled={!hint} onPress={pick(() => onPaste(link))} />
        <AddAction icon="link" title="Type a link" subtitle={addMenu.typeHint} onPress={pick(onType)} />
        <AddAction icon="queue" title={addMenu.multipleTitle} subtitle={addMenu.multipleHint} onPress={pick(onAddMultiple)} />
        <AddAction icon="file" title="Open a .torrent file" subtitle={addMenu.fileHint} onPress={pick(onOpenFile)} />
        <AddAction icon="search" title="Find on Search" subtitle={addMenu.searchHint} onPress={pick(onSearch)} />
        <AddAction icon="network" title="Open the browser" subtitle={addMenu.browseHint} onPress={pick(onBrowse)} />
      </View>
    </Sheet>
  );
}

function AddAction({ icon, title, subtitle, disabled, onPress }: { icon: PixelIconName; title: string; subtitle: string; disabled?: boolean; onPress: () => void }) {
  const { colors, expressive } = useTheme();
  const styles = React.useMemo(() => makeStyles(colors), [colors]);
  const expressiveIcon = expressiveActionIcons[icon];
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      accessibilityState={{ disabled: !!disabled }}
      style={(pressed) => [styles.action, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <View style={styles.iconTile}>
        {expressive && expressiveIcon ? <WaaverIcon name={expressiveIcon} color={colors.accentText} /> : <PixelIcon name={icon} size={24} color={colors.accentText} />}
      </View>
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
      </View>
      {expressive ? <WaaverIcon name="chevron-right" size={20} color={colors.textFaint} /> : <PixelIcon name="chevron-right" size={16} color={colors.textFaint} />}
    </PressableScale>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    stack: { gap: spacing.sm },
    action: {
      minHeight: 68,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: M3Radius.full,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surfaceRaised,
    },
    pressed: { backgroundColor: c.surface },
    disabled: { opacity: 0.48 },
    iconTile: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: M3Radius.cookie8,
      backgroundColor: alpha(c.accent, 0.14),
    },
    copy: { flex: 1, minWidth: 0 },
    title: { ...type.bodyStrong, fontSize: type.size.md, color: c.text },
    subtitle: { ...type.body, fontSize: type.size.xs, color: c.textMuted, marginTop: 2 },
  });
