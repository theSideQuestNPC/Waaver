import React from 'react';
import { Platform } from 'react-native';
import { type ThemeColors } from '../../constants/theme';
import { type ButtonVariant } from './Button';

/**
 * Real Material 3 buttons, drawn by Jetpack Compose through `@expo/ui`. They exist only on Android, where Expo Go and the
 * built app both carry the native side. Everywhere else (web preview, anything that fails to load) `composeButton` returns
 * null and the caller keeps the hand-built button, so a missing module never costs a screen its buttons.
 */
type Compose = typeof import('@expo/ui/jetpack-compose');
type Modifiers = typeof import('@expo/ui/jetpack-compose/modifiers');

let compose: Compose | null = null;
let modifiers: Modifiers | null = null;
if (Platform.OS === 'android') {
  try {
    compose = require('@expo/ui/jetpack-compose') as Compose;
    modifiers = require('@expo/ui/jetpack-compose/modifiers') as Modifiers;
  } catch {
    compose = null;
    modifiers = null;
  }
}

export const composeAvailable = compose != null && modifiers != null;

interface Args {
  label: string;
  variant: ButtonVariant;
  colors: ThemeColors;
  dark: boolean;
  tall: boolean;
  fullWidth: boolean;
  enabled: boolean;
  fontFamily: string | undefined;
  onPress?: () => void;
}

/** The Compose button for a Waaver button, or null when Compose is not available. */
export function composeButton({ label, variant, colors, dark, tall, fullWidth, enabled, fontFamily, onPress }: Args): React.ReactElement | null {
  if (!compose || !modifiers) return null;
  const { Host, Button, FilledTonalButton, TextButton, Text } = compose;
  const { fillMaxWidth, height } = modifiers;
  const mods = [...(fullWidth ? [fillMaxWidth()] : []), height(tall ? 52 : 44)];
  const filled = variant === 'primary' || variant === 'dangerFilled';
  const Kind = filled ? Button : variant === 'secondary' ? FilledTonalButton : TextButton;
  const container = variant === 'dangerFilled' ? colors.danger : filled ? colors.accent : colors.surfaceRaised;
  const content = variant === 'dangerFilled' ? colors.onAccent : filled ? colors.onAccent : variant === 'danger' ? colors.danger : variant === 'ghost' ? colors.accentText : colors.text;
  const buttonColors = filled || variant === 'secondary' ? { containerColor: container, contentColor: content } : { contentColor: content };
  return (
    <Host
      matchContents={fullWidth ? { vertical: true } : true}
      colorScheme={dark ? 'dark' : 'light'}
      style={fullWidth ? { alignSelf: 'stretch' } : undefined}
    >
      <Kind onClick={onPress} enabled={enabled} colors={buttonColors} modifiers={mods}>
        <Text style={{ typography: 'labelLarge', ...(fontFamily ? { fontFamily } : null) }}>{label}</Text>
      </Kind>
    </Host>
  );
}

/**
 * A real Material 3 slider from Jetpack Compose, for a stepped track: `last + 1` stops, thumb at `index`. Null when
 * Compose is not available (web preview), so the caller keeps its own slider. The stop labels stay the caller's.
 */
export function composeSlider({ index, last, colors, dark, enabled = true, onChange }: { index: number; last: number; colors: ThemeColors; dark: boolean; enabled?: boolean; onChange: (stop: number) => void }): React.ReactElement | null {
  if (!compose || !modifiers) return null;
  const { Host, Slider } = compose;
  const { fillMaxWidth } = modifiers;
  return (
    <Host matchContents={{ vertical: true }} colorScheme={dark ? 'dark' : 'light'} style={{ alignSelf: 'stretch' }}>
      <Slider
        value={index}
        min={0}
        max={last}
        steps={Math.max(last - 1, 0)}
        enabled={enabled}
        colors={{ thumbColor: colors.accent, activeTrackColor: colors.accent, inactiveTrackColor: colors.border === 'transparent' ? colors.surfaceRaised : colors.border, activeTickColor: colors.onAccent, inactiveTickColor: colors.textMuted }}
        modifiers={[fillMaxWidth()]}
        onValueChange={(v) => onChange(Math.round(v))}
      />
    </Host>
  );
}
