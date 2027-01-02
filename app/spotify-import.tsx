import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File as FsFile } from 'expo-file-system';
import { maglevEngine } from 'maglev-engine';
import { useTheme } from '../context/ThemeContext';
import { spacing, type } from '../constants/theme';
import { spotifyCopy as C } from '../constants/copy';
import { haptic } from '../constants/haptics';
import { Button, Screen, TextField } from '../components/ui';
import { videoSiteErrorMessage } from '../utils/videoSites';
import { findOnYouTube, parseTrackList, spotifyTrackLink, spotifyTrackTitle, trackName } from '../utils/spotifyImport';

const MAX_BYTES = 10 * 1024 * 1024;
const AT_ONCE = 4;
/** The most one video queue takes. */
const PER_QUEUE = 500;

/** Saves a Spotify library: reads the song names, finds each on YouTube and queues them as audio. */
export default function SpotifyImportScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const [fileText, setFileText] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);
  const tracks = useMemo(() => parseTrackList(fileText ?? text), [fileText, text]);
  // Opened from a song link: put its name in the box. The person still starts the lookup.
  const { link } = useLocalSearchParams<{ link?: string }>();
  useEffect(() => {
    if (!link) return;
    const song = spotifyTrackLink(link);
    // An album, a playlist or a short link names no song, so say what does work.
    if (!song) return setNote(C.linkHasNoSong);
    void spotifyTrackTitle(song).then((title) => {
      if (!alive.current) return;
      if (title) setText((now) => now || title);
      else setNote(C.cantReadLink);
    });
  }, [link]);

  const choose = async () => {
    haptic('tap');
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/*'], copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) return;
      if ((res.assets[0].size ?? 0) > MAX_BYTES) return setNote(C.tooBig);
      const body = await new FsFile(res.assets[0].uri).text();
      setFileText(body);
      setNote(parseTrackList(body).length ? '' : C.noSongs);
    } catch {
      setNote(C.cantRead);
    }
  };

  const start = async () => {
    haptic('tap');
    setBusy(true);
    const found: { id: string; title: string; url: string }[] = [];
    let next = 0;
    let done = 0;
    await Promise.all(
      Array.from({ length: AT_ONCE }, async () => {
        while (alive.current && next < tracks.length) {
          const i = next++;
          const url = await findOnYouTube(tracks[i]);
          if (url) found.push({ id: `s${i}`, title: trackName(tracks[i]), url });
          if (alive.current) setNote(C.finding(++done, tracks.length));
        }
      }),
    );
    if (!alive.current) return;
    if (!found.length) {
      setBusy(false);
      return setNote(C.noneFound);
    }
    for (let at = 0; at < found.length; at += PER_QUEUE) {
      const res = await maglevEngine.videoQueueStart({ title: C.folder, pageUrl: 'https://music.youtube.com/', quality: 'audio', subfolder: C.folder, signIn: 'off', entries: found.slice(at, at + PER_QUEUE) });
      if (!alive.current) return;
      if (!res.ok) {
        setBusy(false);
        return setNote(C.refused(at, videoSiteErrorMessage(res.code)));
      }
    }
    haptic('done');
    router.dismissTo('/' as never);
  };

  return (
    <Screen title={C.title} onBack={() => router.back()}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        <Text style={[type.body, { color: colors.text }]}>{C.how}</Text>
        <Button label={C.choose} icon="file" variant="secondary" fullWidth disabled={busy} onPress={() => void choose()} />
        {fileText === null ? <TextField label={C.paste} value={text} onChangeText={setText} multiline autoCapitalize="none" autoCorrect={false} /> : null}
        <View accessibilityLiveRegion="polite">
          <Text style={[type.bodyStrong, { color: colors.text }]}>{note || (tracks.length ? C.songs(tracks.length) : '')}</Text>
        </View>
        <Button label={C.start} icon="download" variant="primary" size="lg" fullWidth loading={busy} disabled={!tracks.length} onPress={() => void start()} />
        <Text style={[type.body, { color: colors.textMuted }]}>{C.rights}</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { padding: spacing.lg, gap: spacing.md } });
