import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { spacing, type, type ThemeColors } from '../constants/theme';
import { downloadNow, installNow, openInstallPermission, useUpdateState } from '../utils/update';
import { WaaverMark } from './brand/WaaverMark';
import { MorphShape } from './expressive/MorphShape';
import { Button } from './ui';

/** Release notes as plain lines: the marks Markdown uses are noise here. */
const plain = (notes: string) =>
  notes
    .replace(/\r/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/**
 * The full page that offers a new version: the mark in a morphing shape, which version you have and which you get, what
 * changed, and one button. "Later" puts it away until the app is next opened.
 */
export function UpdatePrompt() {
  const { colors, roles, expressive } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const state = useUpdateState();
  const [later, setLater] = useState<string | null>(null);
  /** The button was tapped, so the install follows the download by itself. */
  const [wanted, setWanted] = useState(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') setLater(null);
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!wanted || (state.kind !== 'ready' && state.kind !== 'readyAsk')) return;
    setWanted(false);
    void installNow();
  }, [wanted, state.kind]);

  if (!('info' in state) || state.kind === 'done' || later === state.info.version) return null;
  const { info } = state;
  const have = Constants.expoConfig?.version ?? '';
  const part = state.kind === 'downloading' && state.total > 0 ? Math.min(1, state.bytes / state.total) : null;
  const main =
    state.kind === 'downloading'
      ? { label: part == null ? 'Downloading' : `Downloading ${Math.round(part * 100)}%`, busy: true, run: () => {} }
      : state.kind === 'installing'
        ? { label: 'Installing', busy: true, run: () => {} }
        : state.kind === 'ready' || state.kind === 'readyAsk' || state.kind === 'needsUser' || state.kind === 'installFailed'
          ? { label: 'Install now', busy: false, run: () => void installNow() }
          : state.kind === 'needsPermission'
            ? { label: 'Allow installing', busy: false, run: () => void openInstallPermission() }
            : {
                label: state.kind === 'downloadFailed' ? 'Try again' : 'Download and install',
                busy: false,
                run: () => {
                  setWanted(true);
                  void downloadNow();
                },
              };
  const note =
    state.kind === 'waitingForWifi' ? 'Waiting for Wi-Fi.' : state.kind === 'downloadFailed' ? 'The download did not finish.' : state.kind === 'installFailed' ? 'The install did not finish.' : null;
  const close = () => {
    setWanted(false);
    setLater(info.version);
  };
  const a = expressive && roles ? roles.a : colors.accent;
  const aon = expressive && roles ? roles.aon : colors.onAccent;
  return (
    <Modal visible animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={[s.page, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg }]} accessibilityViewIsModal>
        <MorphShape size={156} fill={a} ink={aon}>
          {(ink) => <WaaverMark size={84} bare arrow={ink} wave={ink} />}
        </MorphShape>
        <Text style={s.title} accessibilityRole="header">A new Waaver is here</Text>
        <View style={s.versions} accessible accessibilityLabel={`Version ${have} to ${info.version}`}>
          <Text style={s.old}>{have}</Text>
          <Text style={s.old}>→</Text>
          <Text style={[s.new, { backgroundColor: a, color: aon }]}>{info.version}</Text>
        </View>
        <ScrollView style={s.card} contentContainerStyle={s.cardBody}>
          <Text style={s.cardTitle}>What's new</Text>
          <Text style={s.notes}>{plain(info.notes) || 'Fixes and small improvements.'}</Text>
        </ScrollView>
        {note ? <Text style={s.note}>{note}</Text> : null}
        <Button label={main.label} fullWidth loading={main.busy} onPress={main.run} />
        <Button label="Later" variant="secondary" fullWidth onPress={close} />
      </View>
    </Modal>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl, backgroundColor: c.bg },
    title: { ...type.heading, textAlign: 'center', color: c.text },
    versions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    old: { ...type.bodyStrong, color: c.textMuted },
    new: { ...type.bodyStrong, borderRadius: 14, overflow: 'hidden', paddingHorizontal: spacing.md, paddingVertical: spacing.xs }, // design-exception: version chip
    card: { alignSelf: 'stretch', flexGrow: 0, flexShrink: 1, borderRadius: 28, backgroundColor: c.surface }, // design-exception: notes card
    cardBody: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl },
    cardTitle: { ...type.bodyStrong, color: c.text, textAlign: 'center' },
    notes: { ...type.body, color: c.text, textAlign: 'center' },
    note: { ...type.body, color: c.textMuted, textAlign: 'center' },
  });
