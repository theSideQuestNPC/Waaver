#!/usr/bin/env node
// Up next: order, schedule, persistence and the rules for starting a held transfer. The engine is a stub.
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
  const q = await import('../utils/upNext.ts');
  const r = await import('../utils/upNextRunner.ts');
  const ids = () => q.loadUpNext().map((x) => x.id).join();
  q.addUpNext({ id: 'a', kind: 'torrent', name: 'A' }, 1);
  q.addUpNext({ id: 'b', kind: 'download', name: 'B' }, 2);
  q.addUpNext({ id: 'c', kind: 'download', name: 'C', startAt: 5000 }, 3);
  check('added in order', ids() === 'a,b,c');
  check('a timed entry is scheduled, a plain one waiting', q.loadUpNext()[2].state === 'scheduled' && q.loadUpNext()[0].state === 'waiting');
  q.moveUpNext('c', -1);
  check('move up swaps with the one before', ids() === 'a,c,b');
  q.moveUpNext('a', -1);
  check('the first cannot move up', ids() === 'a,c,b');
  q.moveUpNext('b', 1);
  check('the last cannot move down', ids() === 'a,c,b');
  q.addUpNext({ id: 'a', kind: 'torrent', name: 'A2' }, 9);
  check('adding an id again keeps its place and never duplicates', ids() === 'a,c,b' && q.loadUpNext()[0].name === 'A2');
  q.resetUpNextCache();
  check('reloads from storage after a restart', ids() === 'a,c,b');
  check('nothing is due before its time', q.dueUpNext(q.loadUpNext(), 4999).length === 0);
  check('due at its time, only scheduled ones', q.dueUpNext(q.loadUpNext(), 5000).map((x) => x.id).join() === 'c');
  q.setUpNextTime('c', 9000);
  check('editing the time moves it', q.dueUpNext(q.loadUpNext(), 5000).length === 0 && q.dueUpNext(q.loadUpNext(), 9000).length === 1);
  q.setUpNextTime('c', null);
  check('clearing the time makes it a plain entry', q.loadUpNext()[1].state === 'waiting' && q.loadUpNext()[1].startAt === null);
  q.setUpNextTime('c', 100);

  const calls = [];
  const engine = (res) => ({ resume: async (id) => { calls.push(['t', id]); return res; }, resumeDownload: async (id) => { calls.push(['d', id]); return res; } });
  let n = await r.runDueUpNext(200, engine({ ok: true }));
  check('a due download is resumed through the engine and leaves the list', n === 1 && calls.length === 1 && calls[0].join() === 'd,c' && ids() === 'a,b');
  n = await r.runDueUpNext(200, engine({ ok: true }));
  check('it is not started twice', n === 0 && calls.length === 1);
  q.addUpNext({ id: 'e', kind: 'torrent', name: 'E', startAt: 50 }, 4);
  n = await r.runDueUpNext(200, engine({ ok: true, held: true }));
  check('held for space: not started, kept, with the reason', n === 0 && q.loadUpNext().find((x) => x.id === 'e').state === 'failed' && /free space/.test(q.loadUpNext().find((x) => x.id === 'e').error));
  n = await r.runDueUpNext(200, engine({ ok: true }));
  check('a failed entry is not retried by the timer', n === 0);
  const o = await r.startUpNextItem(q.loadUpNext().find((x) => x.id === 'e'), engine({ ok: false, code: 'NETWORK', message: 'Offline' }));
  check('a refusal keeps the entry with a plain reason', o === 'failed' && /couldn't start/.test(q.loadUpNext().find((x) => x.id === 'e').error));
  const g = await r.startUpNextItem(q.loadUpNext().find((x) => x.id === 'e'), engine({ ok: false, code: 'NOT_FOUND' }));
  check('a transfer removed meanwhile leaves the list', g === 'gone' && !ids().includes('e'));
  const t = await r.startUpNextItem(q.loadUpNext().find((x) => x.id === 'a'), { resume: async () => { throw new Error('boom'); }, resumeDownload: async () => ({ ok: true }) });
  check('an engine error never throws out of the runner', t === 'failed' && /couldn't start/.test(q.loadUpNext().find((x) => x.id === 'a').error));
  const T = await import('../utils/upNextTime.ts');
  const base = new Date(2026, 11, 19, 10, 0, 0).getTime();
  check('when: today', T.formatWhen(new Date(2026, 11, 19, 23, 5).getTime(), base) === 'Today 23:05');
  check('when: tomorrow', T.formatWhen(new Date(2026, 11, 20, 7, 0).getTime(), base) === 'Tomorrow 07:00');
  check('when: later date', T.formatWhen(new Date(2026, 11, 22, 19, 30).getTime(), base) === 'Tue 22 Dec, 19:30', T.formatWhen(new Date(2026, 11, 22, 19, 30).getTime(), base));
  check('until: minutes, hours, days', T.untilWhen(base + 25 * 60_000, base) === 'in 25 minutes' && T.untilWhen(base + 3 * 3600_000, base) === 'in 3 hours' && T.untilWhen(base + 72 * 3600_000, base) === 'in 3 days' && T.untilWhen(base - 5000, base) === 'now');
  check('atLocal builds from calendar fields', new Date(T.atLocal(base, 1, 7, 15)).getDate() === 20 && new Date(T.atLocal(base, 1, 7, 15)).getHours() === 7);
  check('quick times are all in the future and in order', T.quickTimes(base).every((q, i, a) => q.at > base && (i === 0 || q.at >= a[i - 1].at)));
  check('nudge never goes into the past', T.nudge(base + 120_000, -60, base) === base + 60_000);
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nup-next: all passed');
}
main();
