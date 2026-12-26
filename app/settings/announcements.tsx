import React, { useEffect, useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { ListRow, SectionHeader } from '../../components/ui';
import { Card, SettingsPage } from '../../components/settings/SettingsParts';
import { useHasUpdate } from '../../components/settings/updates/useHasUpdate';
import { ANNOUNCEMENTS } from '../../constants/announcements';
import { announcementIds, getSeenAnnouncements, markAnnouncementsSeen } from '../../utils/prefs/announcements';

const INSTALLED = Constants.expoConfig?.version ?? '';

/** The news behind the horn in Settings: a version waiting to be installed, what Waaver has to say, and the release notes. */
export default function AnnouncementsSettings() {
  const router = useRouter();
  const { hasUpdate, version } = useHasUpdate();
  const waiting = hasUpdate ? version ?? null : null;
  // What was already seen when the page opened, so the rows keep their "New" while the dot goes away.
  const [before] = useState(getSeenAnnouncements);
  useEffect(() => markAnnouncementsSeen(announcementIds(INSTALLED, waiting)), [waiting]);
  const mark = (id: string) => (before.includes(id) ? undefined : 'New');
  const go = (route: string) => () => router.push(route as never);

  return (
    <SettingsPage title="Announcements">
      <Stack.Screen options={{ headerShown: false }} />
      {waiting ? (
        <>
          <SectionHeader title="Ready to install" />
          <Card>
            <ListRow icon="download" title={`Waaver ${waiting} is here`} subtitle="Tap to see what changed and install it." value={mark(`update:${waiting}`)} onPress={go('/settings/updates')} />
          </Card>
        </>
      ) : null}
      <SectionHeader title="From Waaver" />
      <Card>
        {ANNOUNCEMENTS.map((a) => (
          <ListRow key={a.id} icon={a.icon} title={a.title} subtitle={a.body} value={mark(a.id)} onPress={go(a.route)} />
        ))}
      </Card>
      <SectionHeader title="This version" />
      <Card>
        <ListRow icon="card-text" title="Release notes" subtitle={`Everything that changed in ${INSTALLED}.`} value={mark(`notes:${INSTALLED}`)} onPress={go('/settings/whats-new')} />
      </Card>
    </SettingsPage>
  );
}
