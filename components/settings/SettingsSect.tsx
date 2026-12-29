import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, spacing, type } from '../../constants/theme';
import { Card } from './SettingsParts';

/** The gap between the headed groups of an Expressive page. */
export function Sections({ children }: { children: React.ReactNode }) {
  return <View style={{ gap: spacing.xxl }}>{children}</View>;
}

/** Expressive: a big heading and its own card for each group of settings. Classic keeps one card with no headings. */
export function Sect({ title, children }: { title: string; children: React.ReactNode }) {
  const m3 = useThemeM3();
  const { colors } = useTheme();
  const sectStyles = useMemo(() => makeSectStyles(colors), [colors]);
  if (m3.themeSystem !== 'expressive') return <>{children}</>;
  return (
    <View style={sectStyles.wrap}>
      <Text style={sectStyles.title} accessibilityRole="header">{title}</Text>
      <Card>{children}</Card>
    </View>
  );
}

const makeSectStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: spacing.sm },
    title: { ...type.heading, fontSize: 24, lineHeight: 30, color: c.text, paddingHorizontal: spacing.sm }, // design-exception: section title 24
  });
