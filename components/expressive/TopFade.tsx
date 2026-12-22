import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';

const FADE_HEIGHT = 28; // design-exception: soft edge, not a bar

/** A soft fade from the screen colour at the top edge of a scrolling list, so content slides away cleanly under the header. */
export function TopFade({ color }: { color?: string } = {}) {
  const { colors, expressive } = useTheme();
  const edge = color ?? colors.bg;
  if (!expressive) return null;
  return (
    <View pointerEvents="none" style={styles.fade}>
      <Svg width="100%" height={FADE_HEIGHT + 2}>
        <Defs>
          <LinearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={edge} stopOpacity={1} />
            <Stop offset="1" stopColor={edge} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={FADE_HEIGHT + 2} fill="url(#topFade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // Starts 2 px above the edge so the opaque top overlaps it and no row of content shows there unfaded.
  fade: { position: 'absolute', top: -2, left: 0, right: 0, height: FADE_HEIGHT + 2 },
});
