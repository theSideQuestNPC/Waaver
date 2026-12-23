import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Chip } from '../ui';
import { spacing } from '../../constants/theme';
import { extractLinks } from '../../utils/linkBatch';
import { clipboardRoute } from '../../constants/clipboardCopy';

/** Four small chips in one row. Paste reads the clipboard and starts the first link it finds, right away, with the usual defaults. */
export function QuickChips({ onScan, onOpenFile }: { onScan?: () => void; onOpenFile: () => void }) {
  const router = useRouter();
  const [note, setNote] = useState<string | null>(null);
  const paste = async () => {
    let text = '';
    try {
      text = await Clipboard.getStringAsync();
    } catch {
      text = '';
    }
    const first = extractLinks(text)[0];
    if (!first) {
      setNote('No link');
      setTimeout(() => setNote(null), 1800); // design-exception: how long the hint stays
      return;
    }
    const url = first.kind === 'hash' ? `magnet:?xt=urn:btih:${first.url}` : first.url;
    const r = clipboardRoute(url);
    router.push({ pathname: r.pathname, params: { ...r.params, autostart: '1' } } as never);
  };
  return (
    <View style={quickChipStyles.row}>
      <Chip label={note ?? 'Paste'} icon="clipboard" selected={false} onPress={() => void paste()} />
      {onScan ? <Chip label="Scan" icon="qr" onPress={onScan} /> : null}
      <Chip label="File" icon="file" onPress={onOpenFile} />
      <Chip label="Link insp" icon="search" onPress={() => router.push('/link-inspector' as never)} />
    </View>
  );
}

const quickChipStyles = StyleSheet.create({
  // Chips keep their own width and wrap when the row is too narrow; on wide screens they stay together on the left.
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: spacing.lg, paddingTop: spacing.lg }, // design-exception: chip gap 6
});
