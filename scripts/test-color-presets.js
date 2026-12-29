#!/usr/bin/env node
// Colour wheel maths and the saved colour presets.
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
}
globalThis.__kv = new Map();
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
  const c = await import('../utils/color.ts');
  const b = await import('../utils/prefs/boldness.ts');
  check('a colour gets stronger with a factor above 1 and softer below 1', c.hexToHsv(c.boldenHex('#C8B7FF', 1.3)).s > c.hexToHsv('#C8B7FF').s && c.hexToHsv(c.boldenHex('#C8B7FF', 0.5)).s < c.hexToHsv('#C8B7FF').s);
  check('a grey stays grey and a factor of 1 changes nothing', c.boldenHex('#9A9A9A', 1.6) === '#9A9A9A' && c.boldenHex('#5B33E8', 1) === '#5B33E8');
  const k = await import('../utils/prefs/contrast.ts');
  check('black on white is 21 to 1 and a colour on itself is 1 to 1', Math.abs(c.contrastRatio('#000000', '#FFFFFF') - 21) < 0.01 && Math.abs(c.contrastRatio('#FF8A3A', '#FF8A3A') - 1) < 0.001);
  const faint = c.ensureContrast('#E37A2E', '#FF8A3A', 7);
  check('faint text is pushed until it reads, and keeps reading when already fine', c.contrastRatio(faint, '#FF8A3A') >= 7 && c.ensureContrast('#000000', '#FF8A3A', 7) === '#000000');
  check('text that cannot reach the ratio goes to the best extreme, not past it', c.ensureContrast('#888888', '#777777', 21) === '#FFFFFF' || c.ensureContrast('#888888', '#777777', 21) === '#000000');
  check('contrast levels are kept per palette and clamped', k.normaliseContrast({ ocean: 200, plum: -3 }).ocean === 100 && k.normaliseContrast({ ocean: 200, plum: -3 }).plum === 0 && k.normaliseContrast(null).pearl === k.DEFAULT_CONTRAST && k.minContrastRatio(0) === 4.5 && k.minContrastRatio(100) === 12);
  const pal = await import('../constants/expressivePalette.ts');
  const col = await import('../utils/color.ts');
  for (const preset of ['ocean', 'lagoon', 'fern', 'rose', 'plum', 'coral', 'abyss', 'seaglass', 'pearl']) {
    for (const dark of [false, true]) {
      const r = pal.buildExpressiveRoles({ preset, dark, contrast: 'standard', pureBlack: false, scheme: undefined, seeds: undefined });
      const pairs = [[r.aon, r.a], [r.bon, r.b], [r.con, r.c], [r.ink, r.bg], [r.ink, r.s1], [r.pillOn, r.pill]];
      check(`${preset} ${dark ? 'dark' : 'light'}: text reads on its colours (4.5:1)`, pairs.every(([f, b]) => col.contrastRatio(f, b) >= 4.5));
      const cont = [[r.aCon, r.aC], [r.bCon, r.bC], [r.cCon, r.cC], [r.errOn, r.err], [r.errCon, r.errC]];
      check(`${preset} ${dark ? 'dark' : 'light'}: each container has its own readable ink (4.5:1)`, cont.every(([f, b]) => col.contrastRatio(f, b) >= 4.5), cont.map(([f, b]) => col.contrastRatio(f, b).toFixed(1)).join(' '));
      check(`${preset} ${dark ? 'dark' : 'light'}: a container is a different tone from its colour`, r.aC !== r.a && r.bC !== r.b && r.cC !== r.c);
    }
  }
  // Hue in OKLab, where equal steps look equally different to the eye.
  const oklab = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * bl), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * bl), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * bl);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const hue = (hex) => { const [, x, y] = oklab(hex); return (Math.atan2(y, x) * 180) / Math.PI; };
  for (const preset of ['ocean', 'lagoon', 'fern', 'rose', 'plum', 'coral', 'abyss', 'seaglass', 'pearl']) {
    for (const dark of [false, true]) {
      const r = pal.buildExpressiveRoles({ preset, dark, contrast: 'standard', pureBlack: false, scheme: undefined, seeds: undefined, boldness: b.boldnessFactor(b.DEFAULT_BOLDNESS), minContrast: k.minContrastRatio(k.DEFAULT_CONTRAST) });
      const d = Math.abs(hue(r.a) - hue(r.b)), gap = Math.min(d, 360 - d);
      check(`${preset} ${dark ? 'dark' : 'light'}: the second colour is a neighbour of the first, not the same hue`, gap >= 20 && gap <= 60, `${Math.round(gap)} degrees`);
      // The families keep their accents close (sea glass beside aqua), so they differ, without having to clash.
      const [p, q] = [oklab(r.b), oklab(r.c)];
      check(`${preset} ${dark ? 'dark' : 'light'}: the accent stands off the second colour`, Math.hypot(...p.map((v, i) => v - q[i])) >= 0.085);
    }
  }
  check('boldness is kept between 0 and 100, 50 is the palette as set', b.normaliseBoldness(150) === 100 && b.normaliseBoldness(-5) === 0 && b.normaliseBoldness('x') === b.DEFAULT_BOLDNESS && Math.abs(b.boldnessFactor(50) - 1) < 1e-9);
  check('red, green and blue come out right', c.hsvToHex({ h: 0, s: 1, v: 1 }) === '#FF0000' && c.hsvToHex({ h: 120, s: 1, v: 1 }) === '#00FF00' && c.hsvToHex({ h: 240, s: 1, v: 1 }) === '#0000FF');
  check('no saturation is a grey, no value is black', c.hsvToHex({ h: 200, s: 0, v: 1 }) === '#FFFFFF' && c.hsvToHex({ h: 200, s: 1, v: 0 }) === '#000000');
  check('hue wraps past 360 and below 0', c.hsvToHex({ h: 360, s: 1, v: 1 }) === '#FF0000' && c.hsvToHex({ h: -120, s: 1, v: 1 }) === '#0000FF');
  for (const hex of ['#5B33E8', '#0B6FA8', '#E4F24B', '#FFB3DA', '#10171D']) {
    const back = c.hsvToHex(c.hexToHsv(hex));
    const d = [1, 3, 5].map((i) => Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt(hex.slice(i, i + 2), 16)));
    check(`${hex} survives hex to hsv and back`, Math.max(...d) <= 1, back);
  }
  check('a bad hex reads as black, not NaN', JSON.stringify(c.hexToHsv('nope')) === JSON.stringify({ h: 0, s: 0, v: 0 }));

  const p = await import('../utils/prefs/colorPresets.ts');
  check('no presets to begin with', p.getColorPresets().length === 0);
  const a = p.saveColorPreset('Sunset', { primary: '#ff5500', secondary: '#FFB3DA', tertiary: '#E4F24B' });
  check('a saved preset is upper-cased and listed', p.getColorPresets().length === 1 && a.primary === '#FF5500' && p.getColorPresets()[0].name === 'Sunset', JSON.stringify(a));
  const again = p.saveColorPreset('Sunset 2', { primary: '#FF5500', secondary: '#FFB3DA', tertiary: '#E4F24B' });
  check('the same three colours are renamed, not saved twice', p.getColorPresets().length === 1 && again.id === a.id && p.getColorPresets()[0].name === 'Sunset 2');
  p.saveColorPreset('   ', { primary: '#111111', secondary: '#222222', tertiary: '#333333' });
  check('an empty name gets a default', p.getColorPresets()[1].name === 'My colours');
  p.resetColorPresetsCache();
  check('presets are read back from storage', p.getColorPresets().length === 2 && p.getColorPresets()[0].primary === '#FF5500');
  p.deleteColorPreset(a.id);
  check('a preset can be deleted', p.getColorPresets().length === 1 && p.getColorPresets()[0].name === 'My colours');
  const bad = p.normaliseColorPresets([{ id: 'x', name: 'n', primary: 'red', secondary: '#111111', tertiary: '#222222' }, { id: 'y', primary: '#111111', secondary: '#222222', tertiary: '#333333' }, null, 5, { id: 'y', primary: '#111111', secondary: '#222222', tertiary: '#333333' }]);
  check('bad or repeated entries are dropped', bad.length === 1 && bad[0].id === 'y' && bad[0].name === 'My colours');
  for (let i = 0; i < 20; i++) p.saveColorPreset(`n${i}`, { primary: `#0000${(i + 16).toString(16)}`.slice(0, 7).padEnd(7, '0'), secondary: '#222222', tertiary: '#333333' });
  check(`only the newest ${p.MAX_COLOR_PRESETS} are kept`, p.getColorPresets().length === p.MAX_COLOR_PRESETS);
  if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
  console.log('all passed');
}
main();
