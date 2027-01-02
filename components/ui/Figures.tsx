import React from 'react';
import { PixelRatio, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

/** The widest League Gothic digit, as a share of the font size (726 of 2000 units). */
const SLOT = 0.37;

/**
 * A changing number in the speed face, which has no tabular figures: every digit gets the same slot, so the number and
 * what follows it hold still as it counts.
 */
export function Figures({ value, suffix, style, suffixStyle }: { value: string; suffix?: string | null; style: StyleProp<TextStyle>; suffixStyle?: StyleProp<TextStyle> }) {
  const size = StyleSheet.flatten(style)?.fontSize ?? 14;
  const width = Math.ceil(size * SLOT * PixelRatio.getFontScale());
  return (
    <View style={styles.row} accessible accessibilityRole="text" accessibilityLabel={`${value}${suffix ?? ''}`}>
      {Array.from(value).map((c, i) => (
        <Text key={i} style={[style, c >= '0' && c <= '9' ? { width, textAlign: 'center' } : null]}>{c}</Text>
      ))}
      {suffix ? <Text style={[style, suffixStyle]}>{suffix}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'baseline' } });
