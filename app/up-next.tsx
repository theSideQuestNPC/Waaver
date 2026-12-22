import React, { useMemo, useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { maglevEngine } from 'maglev-engine';
import { useTheme } from '../context/ThemeContext';
import { spacing, type } from '../constants/theme';
import { upNextCopy } from '../constants/copy';
import { Button, EmptyBlock } from '../components/ui';
import { SettingsPage } from '../components/settings/SettingsParts';
import { TimeSheet } from '../components/add/HoldChoice';
import { loadUpNext, moveUpNext, removeUpNext, setUpNextTime, subscribeUpNext, type UpNextItem } from '../utils/upNext';
import { startUpNextItem } from '../utils/upNextRunner';
import { formatWhen, quickTimes, untilWhen } from '../utils/upNextTime';

export default function UpNextScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const items = useSyncExternalStore(subscribeUpNext, loadUpNext, loadUpNext);
  const [editing, setEditing] = React.useState<UpNextItem | null>(null);
  return (
    <SettingsPage title={upNextCopy.title}>
      {items.length === 0 ? (
        <EmptyBlock icon="clock" title={upNextCopy.empty.title} body={upNextCopy.empty.body} />
      ) : (
        <View style={styles.list}>
          {items.map((it, i) => (
            <View key={it.id} style={styles.card}>
              <Text style={styles.name} numberOfLines={2}>{it.name}</Text>
              <Text style={styles.state}>
                {upNextCopy.state[it.state]}
                {it.startAt != null ? ` · ${formatWhen(it.startAt)} (${untilWhen(it.startAt)})` : ''}
              </Text>
              {it.error ? <Text style={styles.error}>{it.error}</Text> : null}
              <View style={styles.actions}>
                <Button label={upNextCopy.actions.startNow} compact disabled={it.state === 'starting'} onPress={() => void startUpNextItem(it, maglevEngine as never)} />
                <Button label={upNextCopy.actions.up} variant="secondary" compact disabled={i === 0} onPress={() => moveUpNext(it.id, -1)} />
                <Button label={upNextCopy.actions.down} variant="secondary" compact disabled={i === items.length - 1} onPress={() => moveUpNext(it.id, 1)} />
                <Button label={it.startAt != null ? upNextCopy.actions.edit : upNextCopy.actions.setTime} variant="secondary" compact onPress={() => setEditing(it)} />
                <Button label={upNextCopy.actions.remove} variant="ghost" compact onPress={() => removeUpNext(it.id)} />
              </View>
            </View>
          ))}
          <Text style={styles.note}>{upNextCopy.removeNote} {upNextCopy.limit}</Text>
        </View>
      )}
      <TimeSheet
        visible={editing != null}
        value={editing?.startAt ?? quickTimes()[0].at}
        onClose={() => setEditing(null)}
        onChange={(at) => { if (editing) { setUpNextTime(editing.id, at); setEditing({ ...editing, startAt: at }); } }}
      />
    </SettingsPage>
  );
}

const makeStyles = (c: import('../constants/theme').ThemeColors) =>
  StyleSheet.create({
    list: { gap: spacing.md },
    card: { backgroundColor: c.surface, borderRadius: 28, padding: spacing.md, gap: spacing.sm }, // design-exception: card radius 28
    name: { ...type.heading, fontSize: 17, color: c.text }, // design-exception: name 17
    state: { ...type.body, fontSize: 14, color: c.textMuted }, // design-exception: state 14
    error: { ...type.body, fontSize: 14, color: c.danger }, // design-exception: error 14
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    note: { ...type.body, fontSize: 13, lineHeight: 18, color: c.textMuted }, // design-exception: note 13
  });
