import React, { useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, type Href } from 'expo-router';
import Constants from 'expo-constants';
import { maglevEngine } from 'maglev-engine';
import { ThemeColors, spacing, touch, type } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { Button, Dialog, ListRow, PressableScale } from '../../components/ui';
import { useMaglevEngine } from '../../context/EngineContext';
import { Card, Section, SettingsPage } from '../../components/settings/SettingsParts';
import { Wordmark } from '../../components/settings/Wordmark';
import { MaglevMark } from '../../components/brand/MaglevMark';
import { errorScreenCopy, updateCopy } from '../../constants/copy';
import { clearCrashLog, copyCrashReport, getCrashLog } from '../../utils/crashLog';
import * as Clipboard from 'expo-clipboard';
import { REPO_URL } from '../../components/settings/StarTicket';
import { PixelIcon } from '../../components/PixelIcon';
import { aboutExtrasCopy } from '../../constants/aboutCopy';
import { WaaverMark } from '../../components/brand/WaaverMark';
import { openBugReport } from '../../utils/update/reportBug';
import { useHasUpdate } from '../../components/settings/updates/useHasUpdate';

type Extra = { homepage?: string; privacyUrl?: string };

export default function AboutSettings() {
  const { colors, expressive } = useTheme();
  const router = useRouter();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const [crashCount, setCrashCount] = useState(() => getCrashLog().length);
  const [engine, setEngine] = useState<string>('—');
  const appVersion = Constants.expoConfig?.version ?? '—';
  const extra = (Constants.expoConfig?.extra ?? {}) as Extra;
  const { hasUpdate, version } = useHasUpdate();

  useEffect(() => {
    let alive = true;
    maglevEngine
      .version()
      .then((v) => {
        if (!alive) return;
        setEngine(v.engine === 'unavailable' || !v.version ? 'Unavailable' : `${v.engine} ${v.version}`);
      })
      .catch(() => alive && setEngine('Unavailable'));
    return () => {
      alive = false;
    };
  }, []);

  const openUpdates = () => router.push('/settings/updates');

  const { showNotice } = useMaglevEngine();
  const [logWarning, setLogWarning] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shareLog = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const made = await maglevEngine.exportDebugLog();
      if (!made.ok) throw new Error(made.code);
      const shared = await maglevEngine.shareDebugLog(made.uri);
      if (!shared.ok) throw new Error(shared.code);
    } catch {
      showNotice({ message: aboutExtrasCopy.debugLog.failed });
    } finally {
      setSharing(false);
      setLogWarning(false);
    }
  };

  const failedOpen = () => showNotice({ message: aboutExtrasCopy.openFailed });
  const openLink = (url: string) => void Linking.openURL(url).catch(failedOpen);
  const external = <PixelIcon name="external" size={16} color={colors.textFaint} />;
  const dev = aboutExtrasCopy.developer;
  const developer = (
    <View style={s.developer}>
    <Section title={dev.title}>
      <Card>
        <View style={s.bioBlock}>
          {dev.bio.map((line) => (
            <Text key={line} style={s.bio}>{line}</Text>
          ))}
        </View>
        <ListRow title={aboutExtrasCopy.developer.watchwave.title} subtitle={dev.watchwave.subtitle} icon="link" accessory={external} onPress={() => openLink(dev.watchwave.url)} accessibilityHint={dev.watchwave.hint} />
      </Card>
    </Section>
    </View>
  );

  return (
    <SettingsPage title="About" onScrollBeginDrag={undefined}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={s.brand}>
        {expressive ? <WaaverMark size={128} bare /> : <MaglevMark height={64} cruising tappable />}
        {expressive ? <Text style={s.name}>Waaver</Text> : <Wordmark />}
        <Text style={s.tagline}>{aboutExtrasCopy.tagline}</Text>
        {expressive ? <Text style={s.version}>{`Version ${appVersion} · ${engine}`}</Text> : null}
      </View>
      {expressive ? (
        <>
          {hasUpdate && version ? (
            <Card>
              <ListRow title={updateCopy.available(version)} icon="download" onPress={openUpdates} />
            </Card>
          ) : null}
          <Section title={aboutExtrasCopy.sections.help}>
            <Card>
              <ListRow title={aboutExtrasCopy.releaseNotes} value={appVersion} icon="clock" onPress={() => router.push('/settings/whats-new' as Href)} />
              <ListRow title={updateCopy.report.title} subtitle={updateCopy.report.subtitle} icon="github" onPress={() => void openBugReport().catch(failedOpen)} />
              <ListRow title={aboutExtrasCopy.debugLog.title} subtitle={aboutExtrasCopy.debugLog.subtitle} icon="copy" onPress={() => setLogWarning(true)} />
              {crashCount > 0 ? (
                <>
                  <ListRow title={errorScreenCopy.copy} subtitle={errorScreenCopy.about.subtitle} icon="copy" onPress={() => void copyCrashReport()} />
                  <ListRow
                    title={errorScreenCopy.about.clear}
                    subtitle={`${crashCount}`}
                    icon="trash"
                    onPress={() => {
                      clearCrashLog();
                      setCrashCount(0);
                    }}
                  />
                </>
              ) : null}
            </Card>
          </Section>
          {developer}
          <View style={{ paddingTop: spacing.md }}>
          <Section title="Project">
            <Card>
              <ListRow title={aboutExtrasCopy.licence.title} subtitle={aboutExtrasCopy.licence.value} icon="file" onPress={() => router.push('/settings/licenses' as Href)} />
              <ListRow title={aboutExtrasCopy.basedOn.title} subtitle={aboutExtrasCopy.basedOn.subtitle} icon="code" onPress={() => openLink(REPO_URL)} />
              {extra.privacyUrl ? (
                <ListRow title={aboutExtrasCopy.privacy.title} subtitle="Opens in your browser" icon="shield" onPress={() => openLink(extra.privacyUrl!)} />
              ) : null}
              <ListRow title="Updates" subtitle={`Version ${appVersion}`} icon="download" onPress={openUpdates} />
            </Card>
          </Section>
          </View>
        </>
      ) : (
        <>
          <Card>{hasUpdate && version ? <ListRow title={updateCopy.available(version)} icon="download" onPress={openUpdates} /> : null}</Card>
          <Section title={aboutExtrasCopy.sections.help}>
            <Card>
              <ListRow title={aboutExtrasCopy.releaseNotes} value={appVersion} icon="clock" onPress={() => router.push('/settings/whats-new' as Href)} />
              <ListRow title={updateCopy.report.title} subtitle={updateCopy.report.subtitle} icon="github" onPress={() => void openBugReport().catch(failedOpen)} />
              <ListRow title={aboutExtrasCopy.debugLog.title} subtitle={aboutExtrasCopy.debugLog.subtitle} icon="copy" onPress={() => setLogWarning(true)} />
              {crashCount > 0 ? (
                <>
                  <ListRow title={errorScreenCopy.copy} subtitle={errorScreenCopy.about.subtitle} icon="copy" onPress={() => void copyCrashReport()} />
                  <ListRow
                    title={errorScreenCopy.about.clear}
                    icon="trash"
                    onPress={() => {
                      clearCrashLog();
                      setCrashCount(0);
                    }}
                  />
                </>
              ) : null}
            </Card>
          </Section>
          {developer}
          <Section title={aboutExtrasCopy.sections.legal}>
            <Card>
              <ListRow title={aboutExtrasCopy.basedOn.title} subtitle={aboutExtrasCopy.basedOn.subtitle} icon="code" onPress={() => openLink(REPO_URL)} accessibilityHint="Opens the original Maglev source code on GitHub" />
              {extra.privacyUrl ? (
                <ListRow title={aboutExtrasCopy.privacy.title} icon="shield" accessory={external} onPress={() => openLink(extra.privacyUrl!)} accessibilityHint={aboutExtrasCopy.privacy.hint} />
              ) : null}
              <ListRow title={aboutExtrasCopy.licence.title} value={aboutExtrasCopy.licence.value} icon="file" onPress={() => router.push('/settings/licenses' as Href)} accessibilityHint={aboutExtrasCopy.licence.hint} />
            </Card>
          </Section>
        </>
      )}
      <PressableScale
        onPress={openUpdates}
        style={s.footer}
        accessibilityRole="button"
        accessibilityLabel={`Version ${appVersion}. Opens Updates`}
      >
        <Text style={s.footerText}>{`Version ${appVersion} · ${engine}`}</Text>
      </PressableScale>
      <Dialog
        visible={logWarning}
        onClose={() => setLogWarning(false)}
        title={aboutExtrasCopy.debugLog.dialogTitle}
        actions={
          <>
            <Button label={aboutExtrasCopy.debugLog.share} fullWidth loading={sharing} onPress={() => void shareLog()} />
            <Button
              label={aboutExtrasCopy.debugLog.cancel}
              variant="secondary"
              fullWidth
              onPress={() => setLogWarning(false)}
            />
          </>
        }
      >
        <Text style={s.dialogBody}>{aboutExtrasCopy.debugLog.dialogBody}</Text>
      </Dialog>
    </SettingsPage>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    brand: { alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.xxl },
    name: { ...type.heading, fontSize: 34, lineHeight: 40, color: c.text }, // design-exception: sheet screen title 34
    version: { ...type.mono, fontSize: type.size.sm, color: c.textMuted },
    tagline: { ...type.body, fontSize: type.size.base, color: c.textMuted, textAlign: 'center', paddingHorizontal: spacing.lg },
    footer: { minHeight: touch.min, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md },
    dialogBody: { ...type.body, color: c.textMuted },
    developer: { marginTop: spacing.lg },
    bioBlock: { padding: spacing.lg, gap: spacing.md },
    bio: { ...type.body, color: c.text },
    footerText: { ...type.mono, fontSize: type.size.md, color: c.textMuted, textAlign: 'center' },
  });
