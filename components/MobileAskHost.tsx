import React, { useSyncExternalStore } from 'react';
import { Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { formatBytes } from '../constants/format';
import { type } from '../constants/theme';
import { mobileQuestion, subscribeMobileAsk } from '../utils/mobileAsk';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';

/** The dialog behind askMobile. Mounted once, at the root. */
export function MobileAskHost() {
  const { colors } = useTheme();
  const q = useSyncExternalStore(subscribeMobileAsk, mobileQuestion, () => null);
  return (
    <Dialog
      visible={q !== null}
      onClose={() => q?.answer(false)}
      title="Use mobile data?"
      icon="wifi"
      actions={
        <>
          <Button label="Start download" onPress={() => q?.answer(true)} fullWidth />
          <Button label="Not now" variant="secondary" onPress={() => q?.answer(false)} fullWidth />
        </>
      }
    >
      <Text style={[type.body, { color: colors.text }]}>{q ? `This is ${formatBytes(q.bytes)} and you are not on Wi-Fi.` : ''}</Text>
    </Dialog>
  );
}
