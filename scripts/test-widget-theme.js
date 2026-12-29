#!/usr/bin/env node
// The colours sent to the home-screen widgets: complete, plain hex, readable, and the names Kotlin reads.
process.removeAllListeners('warning');
const fs = require('node:fs');
const path = require('node:path');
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
  const { widgetTheme } = await import('../utils/widgetTheme.ts');
  const { contrastRatio } = await import('../utils/color.ts');
  const kt = path.join(__dirname, '../modules/maglev-engine/android/src/main/java/com/maglev/engine');
  const theme = fs.readFileSync(path.join(kt, 'widget/WidgetTheme.kt'), 'utf8');
  const names = [...new Set([...theme.matchAll(/"(\w+)" to "#/g)].map((m) => m[1]))].sort().join();
  const pairs = [['ink', 'paper'], ['cink', 'card'], ['cink', 'water'], ['sink', 'sel'], ['sink', 'selfill'], ['dink', 'dock'], ['donei', 'done'], ['con', 'c'], ['paper', 'acc'], ['erro', 'err']];
  for (const preset of ['ocean', 'lagoon', 'fern', 'rose', 'plum', 'coral', 'abyss', 'seaglass', 'pearl']) {
    for (const pureBlack of [false, true]) {
      const t = JSON.parse(widgetTheme('system', (dark) => ({ preset, dark, contrast: 'standard', pureBlack, scheme: undefined, seeds: undefined })));
      for (const m of ['light', 'dark']) {
        const id = `${preset} ${m}${pureBlack ? ' oled' : ''}`;
        check(`${id}: the names Kotlin reads, all plain hex`, Object.keys(t[m]).sort().join() === names && Object.values(t[m]).every((v) => /^#[0-9A-F]{6}$/i.test(v)));
        const low = pairs.filter(([f, b]) => contrastRatio(t[m][f], t[m][b]) < 4.5).map(([f, b]) => `${f} on ${b} ${contrastRatio(t[m][f], t[m][b]).toFixed(2)}`);
        check(`${id}: words read on their colour (4.5:1)`, low.length === 0, low.join(', '));
      }
    }
  }
  const routes = new RegExp(/val ROUTES = Regex\("(.+)"\)/.exec(fs.readFileSync(path.join(kt, 'share/ShareHandoff.kt'), 'utf8'))[1].replace(/\\\\/g, '\\'));
  const views = fs.readFileSync(path.join(kt, 'widget/WidgetViews.kt'), 'utf8');
  const opens = [...views.matchAll(/open\("([^"]+)"\)/g)].map((m) => m[1]);
  check('every page a widget opens is one the card may carry', opens.length >= 7 && opens.every((r) => routes.test('maglev://' + r)), opens.join());
  check('and nothing next to them is', ['add-download?url=https://a.b', 'add-download?paste=1&url=x', 'scan-qr?x=1', 'settings/debug'].every((r) => !routes.test('maglev://' + r)));
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
}
main();
