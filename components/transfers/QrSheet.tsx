import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import qrcode from 'qrcode-generator';
import { useTheme } from '../../context/ThemeContext';
import { QR_INK, QR_PAPER, spacing, type } from '../../constants/theme';
import { Sheet } from '../ui';

export interface QrContent {
  name: string;
  /** What the code says: a magnet link or a web address. */
  text: string;
  note?: string;
}

const SIZE = 240; // design-exception: code width
const QUIET = 2; // design-exception: blank squares round the code

/** One path for every dark square. Null when the text is too long for a QR code. */
function squares(text: string): { d: string; n: number } | null {
  try {
    const code = qrcode(0, 'M');
    code.addData(text);
    code.make();
    const n = code.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (code.isDark(r, c)) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
    return { d, n: n + QUIET * 2 };
  } catch {
    return null;
  }
}

/** A link as a QR code, for another phone to scan. Always dark on white, whatever the theme, so cameras read it. */
export function QrSheet({ content, onClose }: { content: QrContent | null; onClose: () => void }) {
  const { colors } = useTheme();
  const code = useMemo(() => (content ? squares(content.text) : null), [content]);
  return (
    <Sheet visible={content !== null} onClose={onClose} title="Scan to get it" subtitle={content?.name} subtitleBreakAnywhere>
      <View style={styles.body}>
        {code ? (
          <View style={styles.card} accessible accessibilityRole="image" accessibilityLabel="QR code">
            <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${code.n} ${code.n}`}>
              <Path d={code.d} fill={QR_INK} />
            </Svg>
          </View>
        ) : (
          <Text style={[type.body, { color: colors.text }]}>This link is too long for a QR code.</Text>
        )}
        <Text style={[type.body, styles.text, { color: colors.textMuted }]} numberOfLines={3}>{content?.text}</Text>
        {content?.note ? <Text style={[type.body, styles.text, { color: colors.textMuted }]}>{content.note}</Text> : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: spacing.md, paddingBottom: spacing.lg },
  card: { backgroundColor: QR_PAPER, padding: spacing.md, borderRadius: 24 }, // design-exception: code card
  text: { textAlign: 'center', paddingHorizontal: spacing.lg },
});
