#!/usr/bin/env node
// Wave tiles (order, hidden, repair) and the sound slots (silent with no file, saved switches).
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
}
const mem = new Map();
globalThis.__kv = mem;
const stubs = {
  'expo-sqlite/kv-store': `export default { getItemSync: (k) => globalThis.__kv.has(k) ? globalThis.__kv.get(k) : null, setItemSync: (k, v) => { globalThis.__kv.set(k, v); } };`,
};
require('node:module').registerHooks({
  resolve(spec, ctx, next) {
    if (stubs[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(stubs[spec]), shortCircuit: true, format: 'module' };
    try { return next(spec, ctx); } catch (e) {
      if (/^\.\.?\//.test(spec) && !/\.\w+$/.test(spec)) return next(spec + '.ts', ctx);
      throw e;
    }
  },
});
async function main() {
  const t = await import('../utils/prefs/heroTiles.ts');
  check('default order is every tile, none hidden', t.getHeroTiles().order.join() === 'speed,storage,overview,speedtest,today' && t.getHeroTiles().hidden.length === 0);
  const fixed = t.normaliseHeroTiles({ order: ['overview', 'bogus', 'overview', 'speed'], hidden: ['speed', 'storage', 'nope'] });
  check('unknown and repeated ids are dropped, missing ones appended', fixed.order.join() === 'overview,speed,storage,speedtest,today', fixed.order.join());
  check('the speed tile can never be hidden', !fixed.hidden.includes('speed') && fixed.hidden.join() === 'storage');
  check('visible tiles keep order and skip hidden', t.visibleHeroTiles(fixed).join() === 'overview,speed,speedtest,today');
  check('speed is always visible', t.visibleHeroTiles({ order: ['storage'], hidden: [] }).includes('speed'));
  t.setHeroTiles({ order: ['storage', 'speed', 'overview', 'speedtest'], hidden: ['overview'] });
  t.resetHeroTilesCache();
  check('the order is saved and read back', t.getHeroTiles().order.join() === 'storage,speed,overview,speedtest,today' && t.getHeroTiles().hidden.join() === 'overview');

  const st = await import('../utils/speedTest.ts');
  check('ping is the median, jitter the mean change', JSON.stringify(st.summarisePings([20, 30, 25, 100, 22])) === JSON.stringify({ pingMs: 25, jitterMs: 42 }), JSON.stringify(st.summarisePings([20, 30, 25, 100, 22])));
  check('no samples gives zeros, never NaN', JSON.stringify(st.summarisePings([])) === JSON.stringify({ pingMs: 0, jitterMs: 0 }));
  check('bad samples are ignored', st.summarisePings([NaN, -5, 40]).pingMs === 40);
  check('speed is bytes per second', st.bytesPerSecond(10_000_000, 2000) === 5_000_000 && st.bytesPerSecond(5, 0) === 0);
  check('the test starts idle with no result', st.getSpeedTest().phase === 'idle' && st.getSpeedTest().result === null);

  const s = await import('../utils/sounds/index.ts');
  const reg = await import('../utils/sounds/registry.ts');
  check('every event has a file name hint', reg.SOUND_EVENTS.every((e) => e in reg.SOUND_FILE_HINT));
  check('the default pack is a real pack', reg.isSoundPack(reg.DEFAULT_SOUND_PACK) && reg.SOUND_PACKS.length >= 1);
  check('sounds start on the default pack with no per-event choice', s.getSoundPrefs().pack === reg.DEFAULT_SOUND_PACK && Object.keys(s.getSoundPrefs().packs).length === 0);
  const first = reg.SOUND_PACKS[0].id;
  const second = reg.SOUND_PACKS[1] ? reg.SOUND_PACKS[1].id : null;
  if (second) {
    s.setSoundPrefs({ pack: second, packs: { finished: first } });
    s.resetSoundPrefsCache();
    check('an event can use another pack than the app', s.packFor('finished') === first && s.packFor('pause') === second);
    s.setSoundPrefs({ packs: { finished: null } });
    check('clearing a per-event choice falls back to the app pack', s.packFor('finished') === second);
  }
  s.setSoundPrefs({ pack: 'nope', packs: { pause: 'nope' } });
  check('an unknown pack is ignored', s.packFor('pause') === s.getSoundPrefs().pack && reg.isSoundPack(s.getSoundPrefs().pack));
  s.setSoundPrefs({ pack: reg.DEFAULT_SOUND_PACK });
  check('no sound files ship yet, so every event is silent', reg.SOUND_EVENTS.every((e) => !s.hasSoundFile(e)));
  let threw = false;
  try { for (const e of reg.SOUND_EVENTS) s.playSound(e); } catch { threw = true; }
  check('playing an empty slot is silent and never throws', !threw);
  check('sounds default to on at 80% volume, every event on', s.getSoundPrefs().enabled && s.getSoundPrefs().volume === 0.8 && reg.SOUND_EVENTS.every((e) => s.getSoundPrefs().events[e]));
  s.setSoundPrefs({ enabled: false, events: { touch: false } });
  s.resetSoundPrefsCache();
  check('switches are saved and read back', !s.getSoundPrefs().enabled && s.getSoundPrefs().events.touch === false && s.getSoundPrefs().events.error === true);
  for (const v of ['select', 'tap', 'commit', 'done', 'warn', 'fail']) {
    let ok = true;
    try { s.playSoundForVerb(v); } catch { ok = false; }
    check(`haptic verb ${v} maps to a sound without throwing`, ok);
  }
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nall passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
