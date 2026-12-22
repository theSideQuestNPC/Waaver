/** Colour presets the person saved: a name and the three source colours. UI only; kept in the backup with the settings. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export interface ColorPreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  tertiary: string;
}

export const COLOR_PRESETS_KEY = 'waaver.colorPresets.v1';
/** More than this is more than anyone browses; the oldest goes when a new one is saved past it. */
export const MAX_COLOR_PRESETS = 12;

const HEX = /^#[0-9a-fA-F]{6}$/;
const EMPTY: ColorPreset[] = [];
const listeners = new Set<() => void>();
let idCounter = 0;
let cache: ColorPreset[] | null = null;

export function normaliseColorPresets(raw: unknown): ColorPreset[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ColorPreset[] = [];
  for (const p of raw) {
    if (!p || typeof p !== 'object') continue;
    const o = p as Record<string, unknown>;
    if (typeof o.id !== 'string' || seen.has(o.id)) continue;
    const { primary, secondary, tertiary } = o;
    if (typeof primary !== 'string' || typeof secondary !== 'string' || typeof tertiary !== 'string') continue;
    if (!HEX.test(primary) || !HEX.test(secondary) || !HEX.test(tertiary)) continue;
    const name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 24) : 'My colours';
    seen.add(o.id);
    out.push({ id: o.id, name, primary: primary.toUpperCase(), secondary: secondary.toUpperCase(), tertiary: tertiary.toUpperCase() });
  }
  return out.slice(-MAX_COLOR_PRESETS);
}

function read(): ColorPreset[] {
  try {
    const raw = kvGet(COLOR_PRESETS_KEY);
    return normaliseColorPresets(typeof raw === 'string' ? JSON.parse(raw) : null);
  } catch {
    return [];
  }
}

export function getColorPresets(): ColorPreset[] {
  if (cache === null) cache = read();
  return cache;
}

function commit(next: ColorPreset[]): void {
  cache = normaliseColorPresets(next);
  try {
    kvSet(COLOR_PRESETS_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

/** Saves the three colours under a name. The same three colours are not saved twice: the name is updated instead. */
export function saveColorPreset(name: string, input: { primary: string; secondary: string; tertiary: string }): ColorPreset {
  const colors = { primary: input.primary.toUpperCase(), secondary: input.secondary.toUpperCase(), tertiary: input.tertiary.toUpperCase() };
  const key = (c: { primary: string; secondary: string; tertiary: string }) => `${c.primary}${c.secondary}${c.tertiary}`.toUpperCase();
  const list = getColorPresets();
  const clean = name.trim().slice(0, 24) || 'My colours';
  const same = list.find((p) => key(p) === key(colors));
  if (same) {
    const renamed = { ...same, name: clean };
    commit(list.map((p) => (p.id === same.id ? renamed : p)));
    return renamed;
  }
  // A counter as well as the time: two saves in one millisecond must not share an id.
  const preset: ColorPreset = { id: `cp-${Date.now().toString(36)}-${(idCounter++).toString(36)}`, name: clean, ...colors };
  commit([...list, preset]);
  return preset;
}

export function deleteColorPreset(id: string): void {
  commit(getColorPresets().filter((p) => p.id !== id));
}

export function resetColorPresetsCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

export function useColorPresets(): ColorPreset[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getColorPresets,
    () => EMPTY,
  );
}
