import React, { useMemo, useState } from 'react';
import { Button, ButtonPair, Dialog, ListRow, PressableScale } from '../ui';
import { StyleSheet, Text, View } from 'react-native';
import { SoftShape } from '../expressive/SoftShape';
import { WaaverIcon } from '../WaaverIcon';
import { haptic } from '../../constants/haptics';
import { maglevEngine } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { type } from '../../constants/theme';
import { notificationsCopy } from '../../constants/copy';

/** The Stop Maglev row. Used in Settings and in the Transfers menu. */
export function StopWaaverRow({ onPress }: { onPress: () => void }) {
  const { colors, expressive } = useTheme();
  const stopStyles = useMemo(makeStopStyles, []);
  // Expressive: a red card, so the one control that stops everything cannot be mistaken for a plain row.
  if (expressive) {
    return (
      <PressableScale
        onPress={() => {
          haptic('select');
          onPress();
        }}
        style={[stopStyles.card, { backgroundColor: colors.danger }]}
        accessibilityRole="button"
        accessibilityLabel={`${notificationsCopy.stopTitle}. ${notificationsCopy.stopBody}`}
      >
        <SoftShape kind="c8" size={52} fill={colors.bg}>
          <WaaverIcon name="stop" size={24} color={colors.danger} />
        </SoftShape>
        <View style={stopStyles.text}>
          <Text style={[stopStyles.title, { color: colors.bg }]}>{notificationsCopy.stopTitle}</Text>
          <Text style={[stopStyles.body, { color: colors.bg }]}>{notificationsCopy.stopBody}</Text>
        </View>
      </PressableScale>
    );
  }
  return (
    <ListRow
      icon="power-off"
      title={notificationsCopy.stopTitle}
      subtitle={notificationsCopy.stopBody}
      onPress={onPress}
    />
  );
}

const makeStopStyles = () =>
  StyleSheet.create({
    card: { borderRadius: 36, borderBottomLeftRadius: 12, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }, // design-exception: sheet card radius 36 with one corner 12
    text: { flex: 1, minWidth: 0 },
    title: { ...type.heading, fontSize: 18, lineHeight: 22 }, // design-exception: sheet tile title 18
    body: { ...type.body, fontSize: 13, lineHeight: 17, opacity: 0.9 }, // design-exception: tile caption 13
  });

/** Asks first, because the row sits in a scrolling list a tap away from stopping every download. */
export function StopWaaverDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const close = () => {
    setFailed(false);
    onClose();
  };
  // On a phone a successful stop closes the app; where it does not (web, the simulator) the dialog closes so the tap visibly did something. A failure keeps it open with a way to retry.
  const stop = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const r = await maglevEngine.stopMaglev();
      if (!r.ok) setFailed(true);
      else onClose();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      visible={visible}
      onClose={close}
      title={notificationsCopy.stopConfirmTitle}
      actions={
        <ButtonPair>
          <Button label={failed ? notificationsCopy.stopRetry : notificationsCopy.stopConfirmAction} variant="dangerFilled" fullWidth loading={busy} onPress={() => void stop()} />
          <Button label="Cancel" variant="secondary" fullWidth onPress={close} />
        </ButtonPair>
      }
    >
      <Text style={{ ...type.body, color: failed ? colors.danger : colors.textMuted }}>
        {failed ? notificationsCopy.stopFailed : notificationsCopy.stopConfirmBody}
      </Text>
    </Dialog>
  );
}
