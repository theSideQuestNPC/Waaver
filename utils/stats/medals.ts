/**
 * Medals: what each one asks for, how far the local stats have got, and what it unlocks. Pure, no React and no storage,
 * so scripts/test-medals.js can check it. Every number comes from the stats tables on this phone.
 */
import type { Slice } from './slice.ts';
import { dayNumber } from './time.ts';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';
export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
export type Metric = 'hauled' | 'finished' | 'day' | 'batch' | 'speed' | 'streak' | 'clean' | 'biggest' | 'shared';
export type Vessel = 'skiff' | 'trawler' | 'clipper' | 'icebreaker' | 'dreadnought';

export const EMBLEMS = ['anchor', 'compass', 'ship-wheel', 'lighthouse', 'dolphin', 'turtle', 'jellyfish', 'shark-fin', 'diving-helmet', 'treasure-chest', 'skull-crossbones', 'crown'] as const;
export type Emblem = (typeof EMBLEMS)[number];
/** Free from the start. The others are medal rewards. */
export const FREE_EMBLEMS: readonly Emblem[] = ['anchor', 'compass', 'ship-wheel', 'lighthouse', 'dolphin'];

/** Boat gear a medal also unlocks is listed in gear.ts. */
export type Reward = { vessel: Vessel } | { emblem: Emblem };

export interface Medal {
  id: string;
  name: string;
  metric: Metric;
  /** In the metric's own unit: bytes, a count, days, or bytes a second. */
  target: number;
  rarity: Rarity;
  reward?: Reward;
}

const GB = 1024 ** 3;
const MB = 1024 ** 2;
const m = (id: string, name: string, metric: Metric, target: number, rarity: Rarity, reward?: Reward): Medal => ({ id, name, metric, target, rarity, reward });

export const MEDALS: readonly Medal[] = [
  m('h10', 'Cast Off', 'hauled', 5 * GB, 'common', { vessel: 'skiff' }),
  m('h100', 'Deep Hold', 'hauled', 50 * GB, 'rare', { vessel: 'trawler' }),
  m('h500', 'Heavy Freight', 'hauled', 200 * GB, 'epic'),
  m('h1t', 'Great Tide', 'hauled', 500 * GB, 'mythic', { vessel: 'dreadnought' }),
  m('f50', 'Regular Run', 'finished', 25, 'common'),
  m('f500', 'Busy Harbor', 'finished', 200, 'rare', { emblem: 'turtle' }),
  m('f2000', 'Full Warehouse', 'finished', 750, 'epic', { emblem: 'treasure-chest' }),
  m('d10', 'Convoy', 'day', 5, 'common'),
  m('d25', 'Flotilla', 'day', 12, 'rare', { emblem: 'jellyfish' }),
  m('d60', 'Armada', 'day', 30, 'epic'),
  m('b10', 'Full Net', 'batch', 5, 'uncommon'),
  m('b50', 'Whole Shoal', 'batch', 20, 'epic', { emblem: 'diving-helmet' }),
  m('s5', 'Fair Wind', 'speed', 3 * MB, 'common'),
  m('s25', 'Gale Force', 'speed', 10 * MB, 'rare', { emblem: 'shark-fin' }),
  m('s60', 'Tsunami', 'speed', 30 * MB, 'legendary'),
  m('k3', 'Tide In', 'streak', 3, 'common'),
  m('k14', 'Week Watch', 'streak', 7, 'uncommon'),
  m('k30', 'Long Passage', 'streak', 14, 'legendary', { vessel: 'clipper' }),
  m('k100', 'Endless Voyage', 'streak', 30, 'mythic', { emblem: 'crown' }),
  m('c50', 'Calm Waters', 'clean', 20, 'uncommon'),
  m('c250', 'Ice Cold', 'clean', 100, 'epic', { vessel: 'icebreaker' }),
  m('c1000', 'Unsinkable', 'clean', 300, 'mythic'),
  m('g4', 'Big Catch', 'biggest', 2 * GB, 'uncommon'),
  m('g25', 'Leviathan', 'biggest', 10 * GB, 'rare'),
  m('g80', 'Kraken', 'biggest', 30 * GB, 'legendary', { emblem: 'skull-crossbones' }),
  m('u10', 'Good Neighbour', 'shared', 5 * GB, 'uncommon'),
  m('u100', 'Lightkeeper', 'shared', 50 * GB, 'rare'),
  m('u1t', 'Harbor Legend', 'shared', 250 * GB, 'legendary'),
];

export type Metrics = Record<Metric, number>;

/** The longest run of back-to-back days with a finished download. */
function longestRun(days: readonly number[]): number {
  let best = 0;
  let run = 0;
  let last = Number.NaN;
  for (const d of days) {
    run = d === last + 1 ? run + 1 : 1;
    last = d;
    if (run > best) best = run;
  }
  return best;
}

/** `slice` must be the All range, so the rows and records cover everything. */
export function metricsOf(slice: Pick<Slice, 'dailyAll' | 'rows' | 'best'>): Metrics {
  const daily = [...slice.dailyAll].sort((a, b) => (a.day < b.day ? -1 : 1));
  let hauled = 0;
  let shared = 0;
  let finished = 0;
  let day = 0;
  let clean = 0;
  let cleanRun = 0;
  for (const d of daily) {
    hauled += d.downloaded;
    shared += d.uploaded;
    finished += d.finished;
    day = Math.max(day, d.finished);
    // A day with a failure ends the run; days with nothing on them do not.
    cleanRun = d.failed > 0 ? 0 : cleanRun + d.finished;
    clean = Math.max(clean, cleanRun);
  }
  const batches = new Map<string, number>();
  for (const r of slice.rows) if (r.batch) batches.set(r.batch, (batches.get(r.batch) ?? 0) + 1);
  return {
    hauled,
    shared,
    finished,
    day,
    clean,
    batch: Math.max(0, ...batches.values()),
    speed: slice.best.fastest?.value ?? 0,
    biggest: slice.best.biggest?.value ?? 0,
    streak: longestRun(daily.filter((d) => d.finished > 0).map((d) => dayNumber(d.day))),
  };
}

export interface MedalState extends Medal {
  have: number;
  earned: boolean;
  /** 0 to 1. */
  progress: number;
}

/** A medal stays earned once stamped, even when old records are later folded away. */
export const medalStates = (metrics: Metrics, stamps: Readonly<Record<string, number>>): MedalState[] =>
  MEDALS.map((x) => {
    const have = metrics[x.metric];
    const earned = x.id in stamps || have >= x.target;
    return { ...x, have, earned, progress: earned ? 1 : Math.max(0, Math.min(1, have / x.target)) };
  });

const POINTS: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 3, epic: 5, legendary: 8, mythic: 12 };
export const RANKS = [
  { at: 0, name: 'Deckhand' },
  { at: 5, name: 'Navigator' },
  { at: 16, name: 'Harbor Master' },
  { at: 34, name: 'Deep-Sea Captain' },
  { at: 60, name: 'Admiral' },
] as const;

export function rankOf(states: readonly MedalState[]): { name: string; points: number; next: { name: string; at: number } | null; progress: number } {
  const points = states.reduce((a, s) => a + (s.earned ? POINTS[s.rarity] : 0), 0);
  let i = 0;
  while (i + 1 < RANKS.length && points >= RANKS[i + 1].at) i++;
  const next = RANKS[i + 1] ?? null;
  return { name: RANKS[i].name, points, next, progress: next ? (points - RANKS[i].at) / (next.at - RANKS[i].at) : 1 };
}

/** The medal that hands out a vessel or emblem, so a locked one can say how to get it. */
export const medalFor = (reward: { vessel: string } | { emblem: string }): Medal | undefined =>
  MEDALS.find((x) => x.reward && ('vessel' in reward ? 'vessel' in x.reward && x.reward.vessel === reward.vessel : 'emblem' in x.reward && x.reward.emblem === reward.emblem));
