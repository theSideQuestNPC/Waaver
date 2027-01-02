import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemeM3 } from '../../context/ThemeM3Provider';
import { spacing } from '../../constants/theme';
import { SectionHeader } from '../ui/SectionHeader';
import { Card } from './SettingsParts';

/** The gap between the headed groups of an Expressive page. */
export function Sections({ children }: { children: React.ReactNode }) {
  return <View style={{ gap: spacing.xxl }}>{children}</View>;
}

/** Expressive: a big heading and its own card for each group of settings. Classic keeps one card with no headings. */
export function Sect({ title, children }: { title: string; children: React.ReactNode }) {
  const m3 = useThemeM3();
  if (m3.themeSystem !== 'expressive') return <>{children}</>;
  return (
    <View style={sectStyles.wrap}>
      <SectionHeader title={title} />
      <Card>{children}</Card>
    </View>
  );
}

const sectStyles = StyleSheet.create({ wrap: { gap: spacing.sm } });
