#!/usr/bin/env node
// A transfer page's swipe tiles compare with the person's own history, and dev mode's made-up stats go through the real reader.
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
}

async function main() {
  const { tileFacts } = await import('../utils/stats/tileFacts.ts');
  const day = 20_000;
  const key = (n) => new Date(n * 86_400_000).toISOString().slice(0, 10);
  const facts = tileFacts({
    rows: [{ activeSecs: 10, sessionBytes: 1000 }, { activeSecs: 30, sessionBytes: 7000 }, { activeSecs: 1, sessionBytes: 999999 }],
    best: {},
    dailyAll: [{ day: key(day), downloaded: 5 }, { day: key(day - 6), downloaded: 3 }, { day: key(day - 7), downloaded: 100 }],
  }, day);
  check('usual speed is all timed bytes over all timed seconds, one-second bursts left out', facts.usual === 200, String(facts.usual));
  check('the week is the last seven days, today last', facts.week === 8 && facts.today === 5 && facts.days[0] === 3 && facts.days[6] === 5);
  check('no history: no usual speed', tileFacts({ rows: [], best: {}, dailyAll: [] }, day).usual === null);

  const dev = await import('../utils/stats/devMode.ts');
  check('dev mode starts off and the code flips it', !dev.isDevMode() && dev.toggleDevMode() === true && dev.toggleDevMode() === false);
  const { mockSlice } = await import('../utils/stats/mock.ts');
  const { dayKey, dayNumber } = await import('../utils/stats/time.ts');
  const today = dayNumber(dayKey(Date.now()));
  const s = await mockSlice({ kind: 'all', start: 0, end: today });
  check('made-up stats fill the reader: rows, days, records', s.rows.length > 50 && s.dailyAll.length === 150 && s.best.fastest && s.best.biggest);
  check('made-up stats hold still between reads', (await mockSlice({ kind: 'all', start: 0, end: today })).rows[0] && (await mockSlice({ kind: 'all', start: 0, end: today })).rows.length === s.rows.length);
  if (failed) { console.error(`${failed} failed`); process.exit(1); }
}
main();
