/** The phone's wallpaper colours (Material You). Only the installed app on Android 12 or later has them; Expo Go answers null. */
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { isHexColor } from '../constants/themeM3';

export interface SystemAccents {
  primary: string;
  secondary: string;
  tertiary: string;
}

export function getSystemAccents(): SystemAccents | null {
  if (Platform.OS !== 'android') return null;
  try {
    const native = requireOptionalNativeModule<{ systemAccents?: () => Partial<SystemAccents> | null }>('MaglevEngine');
    const a = native?.systemAccents?.();
    if (a && isHexColor(a.primary ?? '') && isHexColor(a.secondary ?? '') && isHexColor(a.tertiary ?? '')) return a as SystemAccents;
  } catch {
    // No native module here.
  }
  return null;
}
