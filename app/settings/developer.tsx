/** Dev mode's own page: each made-up thing has a switch. It opens from the main list once 1221 is typed in its search. */
import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Card, Caption, SettingsPage } from '../../components/settings/SettingsParts';
import { ListRow, Toggle } from '../../components/ui';
import { devModeCopy as C } from '../../constants/copy';
import { DEV_FLAGS, devOff, isDevMode, setDevFlag, subscribeDevMode, toggleDevMode } from '../../utils/stats/devMode';

/** The pretend engine only exists here; a release build on a phone has the real one. */
const SIMULATED = __DEV__ || Platform.OS === 'web';
const ENGINE_FLAGS: readonly string[] = ['downloads', 'speed', 'storage'];

export default function DeveloperSettings() {
  const [, setTick] = useState(0);
  useEffect(() => subscribeDevMode(() => setTick((n) => n + 1)), []);
  const on = isDevMode();
  const row = (title: string, subtitle: string, value: boolean, change: (v: boolean) => void) => (
    <ListRow key={title} title={title} subtitle={subtitle} icon="code" accessory={<Toggle value={value} onValueChange={change} accessibilityLabel={title} />} />
  );
  return (
    <SettingsPage title={C.title}>
      <Card>{row(C.master[0], C.master[1], on, toggleDevMode)}</Card>
      {on ? <Card>{DEV_FLAGS.filter((f) => SIMULATED || !ENGINE_FLAGS.includes(f)).map((f) => row(C.flags[f][0], C.flags[f][1], !devOff(f), (v) => setDevFlag(f, v)))}</Card> : null}
      {SIMULATED ? null : <Caption>{C.previewOnly}</Caption>}
    </SettingsPage>
  );
}
