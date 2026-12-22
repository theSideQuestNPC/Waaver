#!/usr/bin/env node
// Window size classes: phone, small phone, sideways phone, tablet. Also that no settings tile keeps a status pill.
const fs = require('node:fs');
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
}
require('node:module').registerHooks({
  resolve(spec, ctx, next) {
    try { return next(spec, ctx); } catch (e) {
      if (/^\.\.?\//.test(spec) && !/\.\w+$/.test(spec)) return next(spec + '.ts', ctx);
      throw e;
    }
  },
});
async function main() {
  const { windowMetrics, RESPONSIVE } = await import('../constants/layoutM3.ts');
  const ref = windowMetrics(375, 812);
  check('375 x 812 is the reference: not narrow, not short, not a tablet', !ref.tablet && !ref.narrow && !ref.short && !ref.tiny && ref.dockHeight === 64);
  const small = windowMetrics(320, 640);
  check('320 x 640 is a tiny phone with the shorter dock', small.narrow && small.short && small.tiny && !small.tablet && small.dockHeight === RESPONSIVE.dockHeightShort);
  check('360 x 800 is narrow only when under 360', !windowMetrics(360, 800).narrow && windowMetrics(359, 800).narrow);
  check('a phone turned sideways never gets the tablet rail', !windowMetrics(844, 390).tablet && windowMetrics(844, 390).landscape);
  check('a 10 inch tablet held upright (800 x 1280) gets the rail', windowMetrics(800, 1280).tablet);
  check('an 8 inch tablet (600 x 960) gets the rail', windowMetrics(600, 960).tablet);
  check('a tablet is never narrow or short', !windowMetrics(800, 1280).narrow && !windowMetrics(1280, 800).short);
  const tiles = fs.readFileSync(require('node:path').join(__dirname, '../components/settings/SettingsTiles.tsx'), 'utf8');
  check('settings tiles no longer draw status pills; only the palette dots remain', !/chips/.test(tiles) && /dots\?/.test(tiles));
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nresponsive: all passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
