/**
 * Launcher icons the user can pick (Settings > Appearance > App icon). Pure data, no imports, so node tests
 * can load it. The same ids, in the same order, live in scripts/build-app-icons.py, plugins/withAppIcons.js,
 * AppIconManager.kt and assets/app-icons/previews.ts; scripts/test-app-icons.js fails when they drift.
 */
export type AppIconGroup = 'train' | 'm' | 'extra';

export interface AppIconInfo {
  id: string;
  name: string;
  group: AppIconGroup;
}

export const DEFAULT_APP_ICON = 'teal';

/**
 * The icon that matches a colour palette, or null to leave the launcher alone. The default icon wears Aether (plum).
 * Only a Waaver icon follows the colours: one picked by hand from the other sets stays.
 */
export function iconForPreset(preset: string, current: string): string | null {
  if (current !== DEFAULT_APP_ICON && !current.startsWith('waaver-')) return null;
  const match = preset === 'plum' ? DEFAULT_APP_ICON : APP_ICONS.find((i) => i.id === `waaver-${preset}`)?.id;
  return match && match !== current ? match : null;
}

export const APP_ICONS: readonly AppIconInfo[] = [
  { id: 'teal', name: 'Waaver', group: 'train' },
  { id: 'waaver-ocean', name: 'Abyss', group: 'train' },
  { id: 'waaver-lagoon', name: 'Tidal', group: 'train' },
  { id: 'waaver-abyss', name: 'Pelagic', group: 'train' },
  { id: 'waaver-fern', name: 'Verdant', group: 'train' },
  { id: 'waaver-seaglass', name: 'Eucalyptus', group: 'train' },
  { id: 'waaver-rose', name: 'Canopy', group: 'train' },
  { id: 'waaver-pearl', name: 'Horizon', group: 'train' },
  { id: 'waaver-coral', name: 'Monsoon', group: 'train' },
  { id: 'all-dark', name: 'All Dark', group: 'train' },
  { id: 'lime', name: 'Lime', group: 'train' },
  { id: 'cyan', name: 'Cyan', group: 'train' },
  { id: 'mono', name: 'Mono', group: 'train' },
  { id: 'mono-black', name: 'Mono Black', group: 'train' },
  { id: 'mono-white', name: 'Mono White', group: 'train' },
  { id: 'mono-gray', name: 'Mono Gray', group: 'train' },
  { id: 'm-keycap-teal', name: 'M Keycap Teal', group: 'm' },
  { id: 'm-keycap-lime', name: 'M Keycap Lime', group: 'm' },
  { id: 'm-keycap-light', name: 'M Keycap Light', group: 'm' },
  { id: 'm-keycap-mono', name: 'M Keycap Mono', group: 'm' },
  { id: 'm-keycap-cyan', name: 'M Keycap Cyan', group: 'm' },
  { id: 'm-bare-lime', name: 'M Lime', group: 'm' },
  { id: 'm-bare-teal', name: 'M Teal', group: 'm' },
  { id: 'm-bare-mono', name: 'M Mono', group: 'm' },
  { id: 'nose', name: 'Nose', group: 'extra' },
  { id: 'dash', name: 'Dash', group: 'extra' },
  { id: 'crt', name: 'CRT', group: 'extra' },
  { id: 'amber', name: 'Amber', group: 'extra' },
];
