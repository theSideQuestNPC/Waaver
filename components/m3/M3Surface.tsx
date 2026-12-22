/**
 * Material 3 Expressive Surface Container Component
 * 
 * Provides Material 3 surface container levels:
 * - surfaceContainerLow
 * - surfaceContainer
 * - surfaceContainerHigh
 * - surfaceContainerHighest
 */

import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

export type M3SurfaceLevel = 'low' | 'medium' | 'high' | 'highest';

interface M3SurfaceProps {
  children: React.ReactNode;
  level?: M3SurfaceLevel;
  style?: ViewStyle;
}

export function M3Surface({ children, level = 'medium', style }: M3SurfaceProps) {
  // The app theme carries the page tint, so a surface on a tinted page is not a dark block in dark mode.
  const { colors } = useTheme();
  
  const getBackgroundColor = (): string => {
    switch (level) {
      case 'low':
      case 'medium':
        return colors.surface;
      case 'high':
      case 'highest':
        return colors.surfaceRaised;
      default:
        return colors.surface;
    }
  };
  
  return (
    <View style={[{ backgroundColor: getBackgroundColor() }, style]}>
      {children}
    </View>
  );
}
