import React, { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Chip } from '../ui';
import { spacing } from '../../constants/theme';
import { extractLinks } from '../../utils/linkBatch';
import { clipboardRoute } from '../../constants/clipboardCopy';

/** Reads the clipboard and starts the first link it finds, right away, with the usual defaults. `note` says when there is none. */
export function usePasteLink() {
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
  return { paste, note };
}

/** Small chips in one row. `noPaste` when the ticket above already offers it. */
export function QuickChips({ onScan, onOpenFile, noPaste }: { onScan?: () => void; onOpenFile: () => void; noPaste?: boolean }) {
  const router = useRouter();
  const { paste, note } = usePasteLink();
  // Four chips share one row on every phone: tighter below 400 wide, labels only below 340.
  const { width } = useWindowDimensions();
  const tight = width < 400; // design-exception: chip row breakpoints
  const bare = width < 340; // design-exception: chip row breakpoints
  return (
    <View style={quickChipStyles.row}>
      {noPaste ? null : <Chip compact={tight} tertiary label={note ?? 'Paste'} icon={bare ? undefined : 'clipboard'} selected onPress={() => void paste()} />}
      {onScan ? <Chip compact={tight} label="Scan" icon={bare ? undefined : 'qr'} onPress={onScan} /> : null}
      <Chip compact={tight} label="File" icon={bare ? undefined : 'file'} onPress={onOpenFile} />
      <Chip compact={tight} label="Inspect" icon={bare ? undefined : 'search'} onPress={() => router.push('/link-inspector' as never)} />
    </View>
  );
}

const quickChipStyles = StyleSheet.create({
  // Four compact chips share one row; on a very narrow phone they wrap rather than squeeze.
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.lg, paddingTop: spacing.lg }, // design-exception: chip gap 6
});
