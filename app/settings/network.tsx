import React from 'react';
import { Stack, useRouter } from 'expo-router';
import { useSettings } from '../../context/SettingsContext';
import { ListRow, Toggle } from '../../components/ui';
import { Card, SettingsPage } from '../../components/settings/SettingsParts';
import { NetworkRestartBanner, useNetworkStatus } from '../../components/settings/NetworkRestartBanner';
import { networkAdvancedCopy as advanced } from '../../constants/copy';
import { mobileAsk } from '../../utils/prefs/extras';

export default function NetworkSettings() {
  const { settings, updateSettings } = useSettings();
  const router = useRouter();
  const { restartPending, busy, restart } = useNetworkStatus();
  const n = settings.network;
  const askFirst = mobileAsk.use();

  const set = (patch: Partial<typeof n>) => updateSettings((prev) => ({ network: { ...prev.network, ...patch } }));
  const sw = (label: string, value: boolean, onValueChange: (v: boolean) => void) => (
    <Toggle value={value} onValueChange={onValueChange} accessibilityLabel={label} />
  );

  return (
    <SettingsPage title="Network">
      <Stack.Screen options={{ headerShown: false }} />
      <NetworkRestartBanner restartPending={restartPending} busy={busy} onRestart={() => void restart()} />

      <Card>
        <ListRow
          title="Wi-Fi only"
          subtitle="Pause downloads on mobile data."
          accessory={sw('Wi-Fi only', n.wifiOnly, (v) => set({ wifiOnly: v }))}
         icon="wifi"/>
        <ListRow
          title="Ask before big downloads"
          subtitle="On mobile data, check first when a download is 200 MB or more."
          accessory={sw('Ask before big downloads', askFirst, mobileAsk.set)}
         icon="wifi"/>
        <ListRow
          title="Share on mobile data"
          subtitle="Off: finished torrents stop uploading until you're on Wi-Fi."
          accessory={sw('Share on mobile data', n.seedOnMobileData, (v) => set({ seedOnMobileData: v }))}
         icon="network"/>
        <ListRow
          title="Only download over a VPN"
          subtitle="Pauses when no VPN is connected."
          accessory={sw('Only download over a VPN', n.vpnOnly, (v) => set({ vpnOnly: v }))}
         icon="lock"/>
      </Card>

      <Card>
        <ListRow
          title={advanced.rowTitle}
          subtitle={advanced.rowSubtitle}
          onPress={() => router.push('/settings/network-advanced' as never)}
         icon="filter"/>
      </Card>
    </SettingsPage>
  );
}
