import React, { useState } from 'react';
import { Text } from 'react-native';
import { Stack } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { type } from '../../constants/theme';
import { medalCopy as C } from '../../constants/copy';
import { SettingsPage } from '../../components/settings/SettingsParts';
import { MedalGrid } from '../../components/medals/MedalGrid';
import { MedalSheet } from '../../components/medals/MedalSheet';
import { useMedals } from '../../components/medals/useMedals';

export default function MedalsSettings() {
  const { colors } = useTheme();
  const { states } = useMedals();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <SettingsPage title={C.title}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={[type.body, { color: colors.textMuted }]}>{C.count(states.filter((s) => s.earned).length, states.length)}</Text>
      <MedalGrid states={states} onPick={(m) => setOpen(m.id)} />
      <MedalSheet medal={states.find((s) => s.id === open) ?? null} onClose={() => setOpen(null)} />
    </SettingsPage>
  );
}
