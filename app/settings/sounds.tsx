import React from 'react';
import { Stack } from 'expo-router';
import { Caption, Card, ChipGroup, SettingsPage } from '../../components/settings/SettingsParts';
import { ListRow, Toggle } from '../../components/ui';
import { useSettings } from '../../context/SettingsContext';
import { setHapticsEnabled } from '../../constants/haptics';
import { SOUND_EVENTS, SOUND_PACKS, soundPackName, type SoundEvent, type SoundPackId } from '../../utils/sounds/registry';
import { hasSoundFile, packFor, playSound, setSoundPrefs, useSoundPrefs } from '../../utils/sounds';

const LABEL: Record<SoundEvent, { title: string; sub: string }> = {
  touch: { title: 'Touches', sub: 'A tap or a selection' },
  toggle: { title: 'Switches', sub: 'A switch turning on or off' },
  start: { title: 'Download added', sub: 'When a download or torrent starts' },
  finished: { title: 'Download finished', sub: 'When a download completes' },
  removed: { title: 'Removed', sub: 'When something is deleted or dismissed' },
  error: { title: 'Errors', sub: 'When an action fails or is refused' },
  pause: { title: 'Paused', sub: 'When a transfer is paused' },
  resume: { title: 'Resumed', sub: 'When a transfer is resumed' },
  tear: { title: 'Ticket tear', sub: 'Paper ripping when you pull the ticket on Waves. Tap to hear it.' },
};

const EVENT_ICON = { touch: 'select', toggle: 'check', start: 'plus', finished: 'download', removed: 'trash', error: 'warning', pause: 'pause', resume: 'play', tear: 'file' } as const;

const VOLUMES = [
  { value: 0.35, label: 'Low' },
  { value: 0.65, label: 'Medium' },
  { value: 1, label: 'High' },
] as const;

/** Next pack in the list, so one tap on an event row moves it to the next pack and plays it. */
function nextPack(id: SoundPackId): SoundPackId {
  const at = SOUND_PACKS.findIndex((p) => p.id === id);
  return SOUND_PACKS[(at + 1) % SOUND_PACKS.length].id;
}

export default function SoundsSettings() {
  const prefs = useSoundPrefs();
  const { settings, updateSettings } = useSettings();
  const vibration = settings.appearance.vibration;
  const anySound = SOUND_EVENTS.some((e) => hasSoundFile(e));
  const manyPacks = SOUND_PACKS.length > 1;
  const volume = VOLUMES.reduce((best, v) => (Math.abs(v.value - prefs.volume) < Math.abs(best.value - prefs.volume) ? v : best), VOLUMES[1]).value;
  return (
    <SettingsPage title="Sounds and haptics">
      <Stack.Screen options={{ headerShown: false }} />
      <Caption>
        Each action can answer with a sound, a buzz, both or neither. They are separate switches.
        {anySound ? '' : ' No sounds are installed yet, so nothing plays until some are added.'}
      </Caption>
      <Card>
        <ListRow
          icon="alarm"
          title="Sounds"
          subtitle="Short sounds for added, finished, paused, removed and failed."
          accessory={<Toggle value={prefs.enabled} onValueChange={(enabled) => setSoundPrefs({ enabled })} accessibilityLabel="Sounds" />}
        />
        <ListRow
          title="Haptic feedback"
          subtitle="Short buzzes when you tap, start a download or finish one."
          accessory={
            <Toggle
              value={vibration}
              silent
              onValueChange={(on) => {
                updateSettings((prev) => ({ appearance: { ...prev.appearance, vibration: on } }));
                setHapticsEnabled(on);
              }}
              accessibilityLabel="Haptic feedback"
            />
          }
         icon="select"/>
      </Card>
      {/* The pack and the volume, a tile each. */}
      <Card>
        {manyPacks ? (
          <ChipGroup
            label="Sound pack"
            caption="The look of every sound. Pick another pack for a single event below."
            options={SOUND_PACKS.map((p) => ({ value: p.id, label: p.name }))}
            value={prefs.pack}
            onChange={(pack: SoundPackId) => {
              setSoundPrefs({ pack });
              playSound('finished');
            }}
          />
        ) : null}
        <ChipGroup
          label="Volume"
          options={VOLUMES.map((v) => ({ value: v.value, label: v.label }))}
          value={volume}
          onChange={(v: number) => {
            setSoundPrefs({ volume: v });
            playSound('start');
          }}
        />
      </Card>
      <Card>
        {/* Only the events this pack has a file for get a row. */}
        {SOUND_EVENTS.filter((e) => hasSoundFile(e)).map((e) => {
          const pack = packFor(e, prefs);
          const own = prefs.packs[e] !== undefined;
          const packed = manyPacks && e !== 'tear'; // the tear is the same in every pack
          return (
            <ListRow
              key={e}
              title={LABEL[e].title}
              subtitle={packed ? `${LABEL[e].sub}. ${soundPackName(pack)}${own ? ' (this event only)' : ''}. Tap to change.` : LABEL[e].sub}
              onPress={e === 'tear' ? () => playSound(e) : !packed ? undefined : () => {
                const next = nextPack(pack);
                // Back on the app-wide pack means no override, so a later pack change reaches this event again.
                setSoundPrefs({ packs: { [e]: next === prefs.pack ? null : next } });
                playSound(e);
              }}
              accessory={
                <Toggle
                  value={prefs.events[e]}
                  disabled={!prefs.enabled}
                  onValueChange={(on) => setSoundPrefs({ events: { [e]: on } })}
                  accessibilityLabel={LABEL[e].title}
                />
              }
             icon={EVENT_ICON[e]}/>
          );
        })}
      </Card>
    </SettingsPage>
  );
}
