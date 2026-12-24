import { OwnColors } from '../../context/ThemeContext';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { maglevEngine, type DownloadNoticeMode } from 'maglev-engine';
import { spacing } from '../../constants/theme';
import { useEngineActions, useEngineState } from '../../context/EngineContext';
import { useSettings } from '../../context/SettingsContext';
import { ListRow, SegmentedControl, Toggle } from '../../components/ui';
import { Card, ChipGroup, SettingsPage } from '../../components/settings/SettingsParts';
import { NotificationPreview } from '../../components/settings/NotificationPreview';
import { notificationsCopy as copy } from '../../constants/copy';

/** Live Updates (promoted notifications) exist from Android 16 (API 36). */
const LIVE_UPDATES_API = 36;

/** The choices are plain settings, so the page shows them everywhere the app runs (the browser preview too). Only the Android system links below stay Android-only. */
const SHOW_CHOICES = Platform.OS === 'android' || Platform.OS === 'web';

const s = StyleSheet.create({ pick: { gap: spacing.md } });

const CHOICES: readonly { value: DownloadNoticeMode; label: string }[] = [
  { value: 'summary', label: copy.summaryTitle },
  { value: 'each', label: copy.eachTitle },
];

export default function NotificationSettings() {
  const { permissionStatus } = useEngineState();
  const { openLiveUpdateSettings } = useEngineActions();
  const showLiveUpdates = Platform.OS === 'android' && Number(Platform.Version) >= LIVE_UPDATES_API;
  const liveUpdatesOn = permissionStatus?.liveUpdates === 'granted';
  const { settings, updateSettings } = useSettings();
  const notices = settings.notifications;
  const setNotices = (p: Partial<typeof notices>) => updateSettings((prev) => ({ notifications: { ...prev.notifications, ...p } }));

  return (
    <SettingsPage title="Notifications">
      <Stack.Screen options={{ headerShown: false }} />
      {SHOW_CHOICES ? (
        <>
          <Card>
            <ChipGroup
              label={copy.downloadsTitle}
              caption={notices.downloads === 'each' ? copy.eachBody : copy.summaryBody}
              control={
                <View style={s.pick}>
                  <OwnColors><NotificationPreview kind={notices.downloads === 'each' ? 'each' : 'summary'} bigOwn={notices.downloads !== 'each' && notices.bigOwn} /></OwnColors>
                  <SegmentedControl<DownloadNoticeMode>
                    options={CHOICES}
                    value={notices.downloads === 'each' ? 'each' : 'summary'}
                    onChange={(downloads) => setNotices({ downloads })}
                    accessibilityLabel={copy.downloadsTitle}
                    testID="download-notices-choice"
                  />
                </View>
              }
            />
          </Card>
          {notices.downloads !== 'each' ? (
            <Card>
              <ListRow
                title={copy.bigTitle}
                subtitle={copy.bigBody}
                accessory={<Toggle value={notices.bigOwn} onValueChange={(bigOwn) => setNotices({ bigOwn })} accessibilityLabel={copy.bigTitle} />}
               icon="bell"/>
            </Card>
          ) : null}
        </>
      ) : null}
      {SHOW_CHOICES ? (
        <Card>
          <ListRow
            title={copy.finishedTitle}
            subtitle={copy.finishedBody}
            accessory={<Toggle value={notices.finished} onValueChange={(finished) => setNotices({ finished })} accessibilityLabel={copy.finishedTitle} />}
           icon="download"/>
          <ListRow
            title={copy.errorsTitle}
            subtitle={copy.errorsBody}
            accessory={<Toggle value={notices.errors} onValueChange={(errors) => setNotices({ errors })} accessibilityLabel={copy.errorsTitle} />}
           icon="warning"/>
          <ListRow
            title={copy.feedsTitle}
            subtitle={copy.feedsBody}
            accessory={<Toggle value={notices.feeds} onValueChange={(feeds) => setNotices({ feeds })} accessibilityLabel={copy.feedsTitle} />}
           icon="feeds"/>
          <ListRow
            title={copy.storageTitle}
            subtitle={copy.storageBody}
            accessory={<Toggle value={notices.storage} onValueChange={(storage) => setNotices({ storage })} accessibilityLabel={copy.storageTitle} />}
           icon="storage"/>
          <ListRow
            title={copy.remindersTitle}
            subtitle={copy.remindersBody}
            accessory={<Toggle value={notices.reminders} onValueChange={(reminders) => setNotices({ reminders })} accessibilityLabel={copy.remindersTitle} />}
           icon="alarm"/>
        </Card>
      ) : null}
      {Platform.OS === 'android' ? (
        <Card>
          <ListRow
            title="Finished-download alerts"
            subtitle="Choose sound and banners in Android settings."
            onPress={() => void maglevEngine.openNotificationSettings('completed')}
            accessibilityHint="Opens Android settings"
           icon="check"/>
        </Card>
      ) : null}
      {showLiveUpdates ? (
        <Card>
          <ListRow
            title="Live progress in status bar"
            subtitle="Shows download progress at the top of your screen."
            value={liveUpdatesOn ? 'On' : 'Off'}
            onPress={() => void openLiveUpdateSettings()}
            accessibilityHint="Opens Android settings"
           icon="interface"/>
        </Card>
      ) : null}
    </SettingsPage>
  );
}
