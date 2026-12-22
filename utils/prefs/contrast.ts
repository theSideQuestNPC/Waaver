/** How strongly text stands out from its colour, 0 to 100, kept for each palette on its own. UI only; kept in the backup with the settings. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export const CONTRAST_KEY = 'waaver.theme.contrast.v1';
export const DEFAULT_CONTRAST = 55;
export const CONTRAST_PALETTES = ['violet', 'mono', 'ocean', 'lime', 'sunset', 'rose', 'mint', 'amber', 'berry', 'custom'] as const;
export type ContrastPalette = (typeof CONTRAST_PALETTES)[number];
export type ContrastMap = Record<ContrastPalette, number>;

const listeners = new Set<() => void>();
let cache: ContrastMap | null = null;
const FALLBACK: ContrastMap = { violet: DEFAULT_CONTRAST, mono: DEFAULT_CONTRAST, ocean: DEFAULT_CONTRAST, lime: DEFAULT_CONTRAST, sunset: DEFAULT_CONTRAST, rose: DEFAULT_CONTRAST, mint: DEFAULT_CONTRAST, amber: DEFAULT_CONTRAST, berry: DEFAULT_CONTRAST, custom: DEFAULT_CONTRAST };

export function clampContrast(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : DEFAULT_CONTRAST;
}

export function normaliseContrast(raw: unknown): ContrastMap {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return { violet: clampContrast(o.violet), mono: clampContrast(o.mono), ocean: clampContrast(o.ocean), lime: clampContrast(o.lime), sunset: clampContrast(o.sunset), rose: clampContrast(o.rose), mint: clampContrast(o.mint), amber: clampContrast(o.amber), berry: clampContrast(o.berry), custom: clampContrast(o.custom) };
}

/** The lowest contrast ratio text may have against its colour: 4.5 (the usual floor for reading) at 0, up to 12 at 100. */
export function minContrastRatio(level: number): number {
  return 4.5 + (clampContrast(level) / 100) * 7.5;
}

export function getContrastMap(): ContrastMap {
  if (cache === null) {
    try {
      const raw = kvGet(CONTRAST_KEY);
      cache = normaliseContrast(typeof raw === 'string' ? JSON.parse(raw) : null);
    } catch {
      cache = normaliseContrast(null);
    }
  }
  return cache;
}

export function setPaletteContrast(palette: ContrastPalette, value: number): void {
  cache = { ...getContrastMap(), [palette]: clampContrast(value) };
  try {
    kvSet(CONTRAST_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function resetContrastCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useContrastMap(): ContrastMap {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getContrastMap,
    () => FALLBACK,
  );
}

/** The saved level for the palette in use. */
export function useContrastLevel(palette: string): number {
  const map = useContrastMap();
  return (map as Record<string, number>)[palette] ?? DEFAULT_CONTRAST;
}
