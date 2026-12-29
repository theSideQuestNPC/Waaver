#!/usr/bin/env node
// Medal rules: progress from daily rows, stamps that keep a medal earned, ranks and rewards.
(async () => {
  const M = await import('../utils/stats/medals.ts');
  let failed = 0;
  const check = (name, ok) => { if (!ok) { failed++; console.error('  FAIL', name); } };
  const day = (d, finished, extra = {}) => ({ day: d, downloaded: 0, uploaded: 0, finished, failed: 0, ...extra });
  const GB = 1024 ** 3;
  const slice = {
    dailyAll: [day('2026-12-01', 3, { downloaded: 6 * GB }), day('2026-12-02', 4, { downloaded: 5 * GB }), day('2026-12-03', 2, { failed: 1 }), day('2026-12-05', 6)],
    rows: [{ batch: 'a' }, { batch: 'a' }, { batch: null }, { batch: 'b' }],
    best: { fastest: { value: 7 * 1024 ** 2 }, biggest: { value: GB } },
  };
  const m = M.metricsOf(slice);
  check('hauled adds the days', m.hauled === 11 * GB);
  check('finished, best day', m.finished === 15 && m.day === 6);
  check('streak breaks on a gap', m.streak === 3);
  check('a failed day ends the clean run', m.clean === 7);
  check('largest batch', m.batch === 2);
  const s = M.medalStates(m, {});
  const by = (id, list = s) => list.find((x) => x.id === id);
  check('5 GB earned, 50 GB in progress', by('h10').earned && !by('h100').earned && Math.abs(by('h100').progress - 0.22) < 0.001);
  check('a stamp keeps a medal', by('g80', M.medalStates(m, { g80: 1 })).earned);
  check('ids are unique', new Set(M.MEDALS.map((x) => x.id)).size === M.MEDALS.length);
  check('every locked emblem has a medal', M.EMBLEMS.filter((e) => !M.FREE_EMBLEMS.includes(e)).every((e) => M.medalFor({ emblem: e })));
  check('every vessel has a medal', ['skiff', 'trawler', 'clipper', 'icebreaker', 'dreadnought'].every((v) => M.medalFor({ vessel: v })));
  check('rank starts at Deckhand', M.rankOf(M.medalStates(M.metricsOf({ dailyAll: [], rows: [], best: {} }), {})).name === 'Deckhand');
  check('all medals make an Admiral', M.rankOf(M.medalStates(m, Object.fromEntries(M.MEDALS.map((x) => [x.id, 1])))).name === 'Admiral');
  const G = await import('../utils/stats/gear.ts');
  check('every medal unlocks something', M.MEDALS.every((x) => x.reward || G.gearOfMedal(x.id).length > 0));
  check('unlocks point at real medals', G.UNLOCKS.every((x) => M.MEDALS.some((y) => y.id === x.medal)));
  check('every rarity is used', M.RARITIES.every((r) => M.MEDALS.some((x) => x.rarity === r)));
  check('day and night are free', !G.unlockOf('env', 'day') && !G.unlockOf('env', 'night'));
  check('every world has a free landmark first', G.ENVS.every((e) => !G.unlockOf('prop', e.props[0])));
  check('lighthouse and palm are free', !G.unlockOf('prop', 'lighthouse') && !G.unlockOf('prop', 'palm'));
  check('the first land rides are free', !G.unlockOf('ride', G.DEFAULT_LOADOUT.snow) && !G.unlockOf('ride', G.DEFAULT_LOADOUT.sand));
  check('the world follows the theme until picked', G.envOf(G.DEFAULT_LOADOUT, false) === 'day' && G.envOf(G.DEFAULT_LOADOUT, true) === 'night' && G.envOf({ ...G.DEFAULT_LOADOUT, env: 'snow' }, true) === 'snow');
  check('an unknown stored choice falls back', (() => {
    const l = G.readLoadout({ env: 'mars', snow: 'sled', sand: 'nope', props: { day: 'pier', snow: 'cactus' }, paint: 'gold' });
    return l.env === null && l.sand === 'buggy' && l.props.day === 'pier' && !l.props.snow && !('paint' in l);
  })());
  if (failed) process.exit(1);
  console.log('medals: all checks passed');
})();
