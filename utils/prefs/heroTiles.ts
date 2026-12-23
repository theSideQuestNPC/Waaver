/** Which tiles the Waves hero swipes through, and in what order. UI only. */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from './kv.ts';

export const HERO_TILES = ['speed', 'storage', 'overview', 'speedtest', 'today'] as const;
export type HeroTileId = (typeof HERO_TILES)[number];

export interface HeroTilePrefs {
  /** Every tile, in the order the person chose. */
  order: HeroTileId[];
  /** Tiles the person turned off. The speed tile can't be turned off. */
  hidden: HeroTileId[];
}

export const HERO_TILES_KEY = 'waaver.heroTiles.v1';
const DEFAULTS: HeroTilePrefs = { order: [...HERO_TILES], hidden: [] };

const listeners = new Set<() => void>();
let cache: HeroTilePrefs | null = null;

function isTile(v: unknown): v is HeroTileId {
  return typeof v === 'string' && (HERO_TILES as readonly string[]).includes(v);
}

/** A saved order is repaired: unknown ids dropped, missing ones appended, so a new tile in an update still shows up. */
export function normaliseHeroTiles(raw: unknown): HeroTilePrefs {
  const o = (raw && typeof raw === 'object' ? raw : {}) as { order?: unknown; hidden?: unknown };
  const order: HeroTileId[] = [];
  for (const id of Array.isArray(o.order) ? o.order : []) if (isTile(id) && !order.includes(id)) order.push(id);
  for (const id of HERO_TILES) if (!order.includes(id)) order.push(id);
  const hidden = (Array.isArray(o.hidden) ? o.hidden : []).filter((id): id is HeroTileId => isTile(id) && id !== 'speed');
  return { order, hidden: Array.from(new Set(hidden)) };
}

function read(): HeroTilePrefs {
  try {
    const raw = kvGet(HERO_TILES_KEY);
    return normaliseHeroTiles(typeof raw === 'string' ? JSON.parse(raw) : null);
  } catch {
    return normaliseHeroTiles(null);
  }
}

export function getHeroTiles(): HeroTilePrefs {
  if (cache === null) cache = read();
  return cache;
}

export function setHeroTiles(next: HeroTilePrefs): void {
  cache = normaliseHeroTiles(next);
  try {
    kvSet(HERO_TILES_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l());
}

export function resetHeroTilesCache(): void {
  cache = null;
  listeners.forEach((l) => l());
}

/** The tiles to show, in order, with hidden ones left out. The speed tile is always there. */
export function visibleHeroTiles(p: HeroTilePrefs): HeroTileId[] {
  const shown = p.order.filter((id) => !p.hidden.includes(id));
  return shown.includes('speed') ? shown : ['speed', ...shown];
}

export function useHeroTiles(): HeroTilePrefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getHeroTiles,
    () => DEFAULTS,
  );
}
