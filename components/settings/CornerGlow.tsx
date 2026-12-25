import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { pointsFor } from '../expressive/SoftShape';
import { useSettingAccent } from './SettingBadge';

/** A large, faint piece of the page's own shape in its top corner, in the group's colour, fading into the page. */
export function CornerGlow() {
  const accent = useSettingAccent();
  const { dark } = useTheme();
  const { width } = useWindowDimensions();
  if (!accent) return null;
  const size = Math.min(width, 440) * 0.92; // design-exception: the corner shape's share of a phone's width
  const id = `glow-${accent.shape}`;
  return (
    <>
    {/* A wash of the same colour around the shape, so the corner glows and not only the shape. It ends before its own edges. */}
    <View style={styles.wash} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={width}>
        <Defs>
          <RadialGradient id={`${id}-wash`} cx={width} cy={0} r={width * 0.98} fx={width} fy={0} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent.hex} stopOpacity={dark ? 0.42 : 0.26} />
            <Stop offset="1" stopColor={accent.hex} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={width} fill={`url(#${id}-wash)`} />
      </Svg>
    </View>
    <View style={[styles.corner, { width: size, height: size, top: -size * 0.3, right: -size * 0.3 }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          {/* Strongest toward the corner, nothing where the shape meets the words, so it has no visible lower edge. */}
          <LinearGradient id={id} x1="72" y1="26" x2="22" y2="80" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent.hex} stopOpacity={dark ? 0.6 : 0.34} />
            <Stop offset="1" stopColor={accent.hex} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Polygon points={pointsFor(accent.shape)} fill={`url(#${id})`} />
      </Svg>
    </View>
    </>
  );
}

const styles = StyleSheet.create({ corner: { position: 'absolute' }, wash: { position: 'absolute', top: 0, right: 0 } });
