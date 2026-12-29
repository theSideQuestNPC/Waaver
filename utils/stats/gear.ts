/**
 * The world the boat moves through: environments, the rides that suit their ground, the landmark at the far end and the
 * pal that turns up. Medals unlock them. Pure data, so scripts/test-medals.js can check it; the drawing is in
 * components/expressive/Scene.tsx.
 */
export type EnvId = 'day' | 'night' | 'grass' | 'autumn' | 'sunny' | 'sunset' | 'snow' | 'forest' | 'swamp' | 'desert' | 'storm' | 'galaxy' | 'volcano' | 'abyss' | 'skyisle' | 'neon';
/** `deep` is the sea floor, `cloud` a sea of clouds, `city` a road and `space` a moon; only `water` is sailed on. */
export type Terrain = 'water' | 'snow' | 'sand' | 'grass' | 'deep' | 'cloud' | 'city' | 'space';
export type LandRide = 'sled' | 'snowboard' | 'snowmobile' | 'buggy' | 'sandboard' | 'rover' | 'bike' | 'minisub' | 'bathy' | 'manta' | 'plane' | 'blimp' | 'jet' | 'lightbike' | 'starship' | 'saucer' | 'shuttle'
  | 'windrunner' | 'cloudrail' | 'skywhale' | 'breezeboard' | 'shardrunner' | 'prismrail' | 'glowglider' | 'crystalcart'
  | 'emberstrider' | 'ashrail' | 'cinderwing' | 'magmarover' | 'scooter' | 'logcart';
export type WaterExtra = 'jetski' | 'surf';
export type PropId =
  | 'lighthouse' | 'palm' | 'pier' | 'lantern' | 'buoy' | 'rod' | 'wreck' | 'umbrella' | 'coral' | 'tower'
  | 'iceberg' | 'pine' | 'igloo' | 'cabin' | 'cactus' | 'arch' | 'oasis' | 'ruin'
  | 'barn' | 'windmill' | 'haystack' | 'maple' | 'pumpkin' | 'scarecrow' | 'rocket' | 'saturn' | 'crater' | 'moai' | 'clam' | 'balloon' | 'isle' | 'skyline' | 'portal'
  | 'treehouse' | 'tent' | 'mushroom' | 'stilthouse' | 'deadtree' | 'reeds' | 'snowman' | 'observatory'
  | 'waterfall' | 'skygate' | 'crystal' | 'geode' | 'obsidian' | 'lavafall' | 'temple' | 'mirror'
  | 'elderbloom' | 'cloudspire' | 'rings' | 'mirrorwater' | 'shatteredtemple' | 'prismbridge' | 'ashencrossing';
/** Chosen by the environment, never by hand. */
export type PalId = 'gull' | 'jelly' | 'whale' | 'shark' | 'dolphin' | 'penguin' | 'fox' | 'rabbit' | 'squirrel' | 'butterfly' | 'owl' | 'frog' | 'bear' | 'ufo' | 'dragon' | 'angler'
  | 'cloudfox' | 'skydrift' | 'breezeling' | 'nimbusram' | 'shardfox' | 'glimmerkin' | 'prismback' | 'luminmoth'
  | 'cinderling' | 'magmahorn' | 'ashwing' | 'obsidiancub';

export interface Env {
  id: EnvId;
  name: string;
  terrain: Terrain;
  pal: PalId;
  /** The landmarks that belong here. The first is free. */
  props: readonly PropId[];
}

const CALM: readonly PropId[] = ['lighthouse', 'palm', 'pier', 'lantern'];
export const ENVS: readonly Env[] = [
  { id: 'day', name: 'Day', terrain: 'water', pal: 'gull', props: ['palm', 'lighthouse', 'pier', 'lantern'] },
  { id: 'night', name: 'Night', terrain: 'water', pal: 'jelly', props: CALM },
  { id: 'sunny', name: 'Sunny', terrain: 'water', pal: 'dolphin', props: ['palm', 'umbrella', 'coral', 'tower'] },
  { id: 'sunset', name: 'Sunset', terrain: 'water', pal: 'whale', props: CALM },
  { id: 'snow', name: 'Snow', terrain: 'snow', pal: 'penguin', props: ['iceberg', 'pine', 'igloo', 'cabin', 'snowman', 'observatory'] },
  { id: 'forest', name: 'Forest', terrain: 'grass', pal: 'owl', props: ['treehouse', 'tent', 'mushroom'] },
  { id: 'swamp', name: 'Swamp', terrain: 'water', pal: 'frog', props: ['stilthouse', 'deadtree', 'reeds'] },
  { id: 'desert', name: 'Desert', terrain: 'sand', pal: 'fox', props: ['cactus', 'arch', 'oasis', 'ruin'] },
  { id: 'storm', name: 'Storm', terrain: 'water', pal: 'shark', props: ['lighthouse', 'buoy', 'rod', 'wreck'] },
  { id: 'galaxy', name: 'Crystal Expanse', terrain: 'space', pal: 'shardfox', props: ['crystal', 'mirrorwater', 'shatteredtemple', 'prismbridge'] },
  { id: 'abyss', name: 'Drowned Reef', terrain: 'deep', pal: 'angler', props: ['temple', 'clam', 'ruin', 'coral'] },
];
export const envById = (id: EnvId): Env => ENVS.find((e) => e.id === id) ?? ENVS[0];

export const PROP_NAMES: Record<PropId, string> = {
  lighthouse: 'Lighthouse', palm: 'Palm', pier: 'Pier', lantern: 'Lantern post', buoy: 'Warning buoy', rod: 'Lightning rod', wreck: 'Wreck',
  umbrella: 'Beach umbrella', coral: 'Coral', tower: 'Lifeguard tower', iceberg: 'Iceberg', pine: 'Pine tree', igloo: 'Igloo', cabin: 'Cabin',
  cactus: 'Cactus', arch: 'Dune arch', oasis: 'Oasis palm', ruin: 'Ruin pillar', barn: 'Barn', windmill: 'Windmill', haystack: 'Haystack',
  maple: 'Maple', pumpkin: 'Pumpkin', scarecrow: 'Scarecrow', rocket: 'Rocket', saturn: 'Ringed planet', crater: 'Volcano', moai: 'Stone head', clam: 'Pearl clam', balloon: 'Hot-air balloon', isle: 'Floating isle', skyline: 'Skyline', portal: 'Portal',
  treehouse: 'Tree house', tent: 'Camp', mushroom: 'Toadstools', stilthouse: 'Stilt house', deadtree: 'Old snag', reeds: 'Cattails',
  snowman: 'Snowman', observatory: 'Observatory',
  waterfall: 'The Skyfall', skygate: 'Cloud gate', crystal: 'The Grand Prism', geode: 'Glowing geode', obsidian: 'Obsidian Keep', lavafall: 'The Molten Veil', temple: 'Sunken temple', mirror: 'Glass monolith',
  elderbloom: 'Elderbloom', cloudspire: 'The Cloudspire', rings: 'The Celestial Rings', mirrorwater: 'Mirrorwater', shatteredtemple: 'The Shattered Temple', prismbridge: 'The Prism Bridge', ashencrossing: 'The Ashen Crossing',
};
export const PAL_NAMES: Record<PalId, string> = {
  gull: 'Seagull', jelly: 'Glowing jellyfish', whale: 'Whale', shark: 'Shark', dolphin: 'Dolphin', penguin: 'Penguin', fox: 'Fennec fox', rabbit: 'Rabbit', squirrel: 'Squirrel', butterfly: 'Butterfly', owl: 'Owl', frog: 'Frog', bear: 'Polar bear', ufo: 'Little saucer', dragon: 'Dragon', angler: 'Anglerfish',
  cloudfox: 'Cloudfox', skydrift: 'Skydrift', breezeling: 'Breezeling', nimbusram: 'Nimbus Ram', shardfox: 'Shardfox', glimmerkin: 'Glimmerkin', prismback: 'Prismback', luminmoth: 'Luminmoth',
  cinderling: 'Cinderling', magmahorn: 'Magmahorn', ashwing: 'Ashwing', obsidiancub: 'Obsidian Cub',
};

export const SNOW_RIDES: readonly LandRide[] = ['sled', 'snowboard', 'snowmobile'];
export const SAND_RIDES: readonly LandRide[] = ['buggy', 'sandboard', 'rover'];
export const GRASS_RIDES: readonly LandRide[] = ['bike', 'buggy', 'scooter', 'logcart'];
/** What can cross each kind of ground other than open water. The first is the default. */
export const RIDES: Record<Exclude<Terrain, 'water'>, readonly LandRide[]> = {
  snow: SNOW_RIDES,
  sand: SAND_RIDES,
  grass: GRASS_RIDES,
  deep: ['minisub', 'bathy', 'manta'],
  cloud: ['windrunner', 'cloudrail', 'skywhale', 'breezeboard'],
  city: ['lightbike', 'jet'],
  space: ['shardrunner', 'prismrail', 'glowglider', 'crystalcart'],
};
export const WATER_EXTRAS: readonly WaterExtra[] = ['jetski', 'surf'];

export type UnlockKind = 'env' | 'ride' | 'prop';
export interface Unlock {
  kind: UnlockKind;
  id: EnvId | LandRide | WaterExtra | PropId;
  name: string;
  medal: string;
}

const u = (kind: UnlockKind, id: Unlock['id'], name: string, medal: string): Unlock => ({ kind, id, name, medal });
const prop = (id: PropId, medal: string) => u('prop', id, PROP_NAMES[id], medal);

/** Everything a medal opens beyond its boat or emblem. What is not listed here is free. */
export const UNLOCKS: readonly Unlock[] = [
  u('env', 'sunny', 'Sunny', 's5'),
  u('env', 'sunset', 'Sunset', 'k3'),
  u('env', 'snow', 'Snow', 'k14'),
  u('env', 'desert', 'Desert', 'h100'),
  u('env', 'storm', 'Storm', 'h500'),
  u('env', 'forest', 'Forest', 'f50'),
  u('env', 'swamp', 'Swamp', 'g4'),
  u('env', 'galaxy', 'Crystal Expanse', 'u100'),
  u('env', 'abyss', 'Drowned Reef', 'd25'),
  u('ride', 'sandboard', 'Sandboard', 'g4'),
  u('ride', 'surf', 'Surfboard', 'u10'),
  u('ride', 'snowboard', 'Snowboard', 'b10'),
  u('ride', 'jetski', 'Jet ski', 's25'),
  u('ride', 'rover', 'Rover', 'f2000'),
  u('ride', 'snowmobile', 'Snowmobile', 's60'),
  prop('pier', 'f50'),
  prop('umbrella', 'd10'),
  prop('pine', 'c50'),
  prop('arch', 'f500'),
  prop('coral', 'd25'),
  prop('buoy', 'g25'),
  prop('lantern', 'u100'),
  prop('oasis', 'd60'),
  prop('tower', 'b50'),
  prop('igloo', 'c250'),
  prop('rod', 'k30'),
  prop('wreck', 'g80'),
  prop('ruin', 'u1t'),
  prop('cabin', 'c1000'),
  prop('mushroom', 'c50'),
  prop('reeds', 'u10'),
  prop('observatory', 'd10'),
];

export const unlockOf = (kind: UnlockKind, id: string): Unlock | undefined => UNLOCKS.find((x) => x.kind === kind && x.id === id);
export const gearOfMedal = (medal: string): Unlock[] => UNLOCKS.filter((x) => x.medal === medal);

export interface Loadout {
  /** null follows the theme: day in light, night in dark. */
  env: EnvId | null;
  snow: LandRide;
  sand: LandRide;
  grass: LandRide;
  deep: LandRide;
  cloud: LandRide;
  city: LandRide;
  space: LandRide;
  props: Partial<Record<EnvId, PropId>>;
}

export const DEFAULT_LOADOUT: Loadout = { env: null, snow: 'sled', sand: 'buggy', grass: 'bike', deep: 'minisub', cloud: 'windrunner', city: 'lightbike', space: 'shardrunner', props: {} };

export const envOf = (l: Loadout, dark: boolean): EnvId => l.env ?? (dark ? 'night' : 'day');
export const propOf = (l: Loadout, env: EnvId): PropId => l.props[env] ?? envById(env).props[0];

/** Anything stored that does not fit falls back to the free choice. */
export function readLoadout(o: Record<string, unknown>): Loadout {
  const stored = (o.props && typeof o.props === 'object' ? o.props : {}) as Record<string, unknown>;
  const ride = (t: Exclude<Terrain, 'water'>) => ((RIDES[t] as readonly unknown[]).includes(o[t]) ? (o[t] as LandRide) : DEFAULT_LOADOUT[t]);
  return {
    // Aurora is part of Snow now.
    env: o.env === 'aurora' ? 'snow' : o.env !== 'day' && o.env !== 'night' && ENVS.some((e) => e.id === o.env) ? (o.env as EnvId) : null,
    snow: ride('snow'),
    sand: ride('sand'),
    grass: ride('grass'),
    deep: ride('deep'),
    cloud: ride('cloud'),
    city: ride('city'),
    space: ride('space'),
    props: Object.fromEntries(ENVS.flatMap((e) => ((e.props as readonly unknown[]).includes(stored[e.id]) ? [[e.id, stored[e.id]]] : []))) as Loadout['props'],
  };
}
