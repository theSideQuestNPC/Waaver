import { useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { setShareColors } from '../modules/maglev-engine/src/MaglevQuickShare';

const HEX = /^#[0-9a-f]{6}$/i;

/** Keeps the share card, its bar and the notification accent on the app's current colours. */
export function useShareColorSync(): void {
  const { colors, roles } = useTheme();
  const accent = roles?.a ?? colors.accent;
  const onAccent = roles?.aon ?? colors.onAccent;
  const { surface, surfaceRaised, text, textMuted } = colors;
  useEffect(() => {
    const picked: Record<string, string> = {};
    const put = (name: string, value: string | undefined) => {
      if (value && HEX.test(value)) picked[name] = value;
    };
    put('accent', accent);
    put('onAccent', onAccent);
    put('card', surface);
    put('raised', surfaceRaised);
    put('text', text);
    put('muted', textMuted);
    setShareColors(picked);
  }, [accent, onAccent, surface, surfaceRaised, text, textMuted]);
}
