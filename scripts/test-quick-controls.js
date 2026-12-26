#!/usr/bin/env node
// Settings: the saved list of quick controls, that every control is wired, and the dot on the announcements horn.
process.removeAllListeners('warning');
const fs = require('fs');
const path = require('path');
const { registerHooks } = require('node:module');
const kv = new Map();
globalThis.__kv = kv;
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === './kv.ts') return { url: 'stub:kv', shortCircuit: true };
    if (spec === 'react') return { url: 'stub:react', shortCircuit: true };
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url === 'stub:kv') return { format: 'module', shortCircuit: true, source: 'export const kvGet = (k) => globalThis.__kv.get(k) ?? null; export const kvSet = (k, v) => void globalThis.__kv.set(k, v);' };
    if (url === 'stub:react') return { format: 'module', shortCircuit: true, source: 'export const useSyncExternalStore = (_s, get) => get();' };
    return next(url, ctx);
  },
});
let failed = 0;
const check = (name, cond) => {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}`); }
};
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
async function main() {
  const c = await import('../constants/quickControls.ts');
  const p = await import('../utils/prefs/quickControls.ts');
  const n = await import('../utils/prefs/announcements.ts');

  check('a new install starts with the first set', p.getQuickControls().ids.join() === c.DEFAULT_QUICK_CONTROLS.join());
  p.setQuickControls({ ids: ['dark', 'dark', 'nope', 'boost'] });
  check('repeated and unknown ids are dropped, the order is kept', p.getQuickControls().ids.join() === 'dark,boost');
  p.setQuickControls({ lastLimit: 5_000_000 });
  p.resetQuickControlsCache();
  check('the list and the last limit are saved', p.getQuickControls().ids.join() === 'dark,boost' && p.getQuickControls().lastLimit === 5_000_000);
  p.setQuickControls({ ids: [] });
  p.resetQuickControlsCache();
  check('taking every control out stays that way', p.getQuickControls().ids.length === 0);
  kv.set(p.QUICK_CONTROLS_KEY, '{broken');
  p.resetQuickControlsCache();
  check('a broken save falls back to the first set', p.getQuickControls().ids.length === c.DEFAULT_QUICK_CONTROLS.length && p.getQuickControls().lastLimit === p.FIRST_LIMIT);
  check('no limit of zero is ever remembered', p.normaliseQuickControls({ lastLimit: 0 }).lastLimit === p.FIRST_LIMIT);

  const src = read('components/settings/QuickControls.tsx');
  const missing = c.QUICK_CONTROL_IDS.filter((id) => !new RegExp(`\\b${id}: `).test(src));
  check(`every control is wired${missing.length ? ` (missing ${missing})` : ''}`, missing.length === 0);
  const pages = [...src.matchAll(/open\('\/([\w-]+)'/g)].map((m) => m[1]);
  check('every screen a control opens exists', pages.length > 2 && pages.every((r) => fs.existsSync(path.join(__dirname, `../app/${r}.tsx`))));
  check('names are unique', new Set(c.QUICK_CONTROL_IDS.map((id) => c.QUICK_CONTROLS[id].title)).size === c.QUICK_CONTROL_IDS.length);

  const now = n.announcementIds('0.9.0');
  const unseen = (ids) => ids.filter((id) => !n.getSeenAnnouncements().includes(id));
  check('news and the version notes are new until opened', unseen(now).length === now.length && now.includes('notes:0.9.0'));
  n.markAnnouncementsSeen(now);
  n.resetAnnouncementsCache();
  check('opening them clears the dot, and that is saved', unseen(now).length === 0);
  check('a waiting update turns the dot on again', unseen(n.announcementIds('0.9.0', '1.0.0')).join() === 'update:1.0.0');
  check('so does an installed update', unseen(n.announcementIds('1.0.0')).join() === 'notes:1.0.0');
  n.markAnnouncementsSeen(Array.from({ length: 80 }, (_, i) => `x${i}`));
  check('the saved list stays short', n.getSeenAnnouncements().length === 60);
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nquick controls: all passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
