/** The captain's emblem on a soft sea shape. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SeaIcon } from '../WaaverIcon';
import { useTheme } from '../../context/ThemeContext';
import { SoftShape } from '../expressive/SoftShape';
import type { Emblem } from '../../utils/stats/medals';

export function Avatar({ emblem, size, fill, ink }: { emblem: Emblem; size: number; fill?: string; ink?: string }) {
  const { colors, roles } = useTheme();
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SoftShape kind="c8" size={size} fill={fill ?? roles?.a ?? colors.accent} />
      <View style={styles.centre}>
        <SeaIcon name={emblem} size={size * 0.5} color={ink ?? roles?.aon ?? colors.bg} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' } });
