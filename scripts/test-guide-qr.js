#!/usr/bin/env node
// QR scanner validation, Surprise me and the Waaver Guide: every shortcut points at a real screen, nothing fake.
const fs = require('node:fs');
const path = require('node:path');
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
const app = path.join(__dirname, '..', 'app');
/** A route like /settings/interface is real when app/settings/interface.tsx (or a folder index, or a tab) exists. */
function routeExists(route) {
  const r = route.replace(/^\//, '');
  if (r === '') return true;
  const candidates = [`${r}.tsx`, path.join(r, 'index.tsx'), path.join('(tabs)', `${r}.tsx`), path.join('(tabs)', r, 'index.tsx')];
  return candidates.some((c) => fs.existsSync(path.join(app, c)));
}
async function main() {
  const { classifyQr } = await import('../utils/qrLink.ts');
  check('a magnet link is accepted', classifyQr('magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567&dn=x').kind === 'magnet');
  check('a magnet link with a v2 hash is accepted', classifyQr('magnet:?xt=urn:btmh:1220abcdef').kind === 'magnet');
  const web = classifyQr('https://www.example.com/file.zip?x=1');
  check('a web link is accepted and the host is shown without www', web.kind === 'web' && web.host === 'example.com');
  check('plain text is unsupported', classifyQr('hello there').kind === 'unsupported');
  check('a link with spaces is unsupported', classifyQr('https://a.com/a b').kind === 'unsupported');
  check('other schemes are unsupported (tel, sms, intent, javascript, file)', ['tel:123', 'sms:123', 'intent://x#Intent;end', 'javascript:alert(1)', 'file:///x'].every((t) => classifyQr(t).kind === 'unsupported'));
  check('empty and missing text are unsupported', classifyQr('').kind === 'unsupported' && classifyQr(null).kind === 'unsupported' && classifyQr(undefined).kind === 'unsupported');
  check('a huge payload is unsupported', classifyQr('https://a.com/' + 'x'.repeat(5000)).kind === 'unsupported');

  const { SURPRISES, pickSurprise } = await import('../utils/surprise.ts');
  check('Surprise me has several entries with unique ids', SURPRISES.length >= 8 && new Set(SURPRISES.map((s) => s.id)).size === SURPRISES.length);
  const badSurprise = SURPRISES.filter((s) => !routeExists(s.route)).map((s) => `${s.id}:${s.route}`);
  check('every Surprise me route is a real screen', badSurprise.length === 0, badSurprise.join(', '));
  check('Surprise me never opens a website', SURPRISES.every((s) => s.route.startsWith('/') && !/^https?:/i.test(s.route)));
  check('Another one never repeats the card on screen', SURPRISES.every((s) => pickSurprise(s.id, () => 0).id !== s.id && pickSurprise(s.id, () => 0.999).id !== s.id));

  const { GUIDE } = await import('../constants/guideCopy.ts');
  check('the guide has 6 to 8 categories with unique ids', GUIDE.length >= 6 && GUIDE.length <= 8 && new Set(GUIDE.map((c) => c.id)).size === GUIDE.length);
  check('every category has its own icon', new Set(GUIDE.map((c) => c.icon)).size === GUIDE.length);
  check('every category has a heading, an intro and items', GUIDE.every((c) => c.heading && c.intro && c.items.length >= 4));
  const badGuide = GUIDE.flatMap((c) => c.items.filter((i) => i.route && !routeExists(i.route)).map((i) => `${c.id}:${i.route}`));
  check('every guide shortcut is a real screen', badGuide.length === 0, badGuide.join(', '));
  const icons = fs.readFileSync(path.join(__dirname, '..', 'components', 'WaaverIcon.tsx'), 'utf8');
  const missing = GUIDE.flatMap((c) => [c.icon, ...c.items.map((i) => i.icon)]).filter((n) => !new RegExp(`'${n}':`).test(icons));
  check('every guide icon exists in the icon set', missing.length === 0, [...new Set(missing)].join(', '));
  const text = JSON.stringify(GUIDE);
  check('the guide never calls the app Maglev', !/maglev/i.test(text.replace(/a Maglev folder/g, '')));

  const layout = fs.readFileSync(path.join(app, '_layout.tsx'), 'utf8');
  check('the scanner screen is registered', /name="scan-qr"/.test(layout));
  const manifest = require('../app.json').expo;
  const cam = (manifest.plugins || []).find((p) => Array.isArray(p) && p[0] === 'expo-camera');
  check('expo-camera is a plugin that does not ask for the microphone', !!cam && cam[1].recordAudioAndroid === false);
  const scan = fs.readFileSync(path.join(app, 'scan-qr.tsx'), 'utf8');
  check('a scan only routes to the add screens, it never starts a download itself', /clipboardRoute\(/.test(scan) && !/maglevEngine|startDownload|addDownload\(/.test(scan));

  console.log(failed ? `\n${failed} check(s) failed` : '\nguide + qr: all checks passed');
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
