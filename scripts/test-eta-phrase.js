#!/usr/bin/env node
// The time-left sentence and the speed bars. Pure functions, no engine.
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
}
async function main() {
  const { etaPhrase } = await import('../utils/rates.ts');
  const { speedBars } = await import('../utils/speedBars.ts');
  const MB = 1024 * 1024;
  const p = (o) => etaPhrase({ remainingBytes: 600 * MB, smoothedBps: 1 * MB, running: true, ...o });
  check('paused says nothing', p({ running: false }) === null);
  check('finished says nothing', p({ remainingBytes: 0 }) === null);
  check('size unknown: calculating', p({ remainingBytes: null }) === 'Calculating…');
  check('no speed yet: calculating', p({ smoothedBps: 0 }) === 'Calculating…');
  check('speed under 1 KB/s: calculating', p({ smoothedBps: 500 }) === 'Calculating…');
  check('no bytes for 30 s: waiting for data, not a guess', p({ idleSecs: 31 }) === 'Waiting for data');
  check('a short gap still gives a time', p({ idleSecs: 5 }) === '10 minutes remaining', p({ idleSecs: 5 }));
  check('under 10 s: almost complete', p({ remainingBytes: 5 * MB }) === 'Almost complete');
  check('under a minute', p({ remainingBytes: 40 * MB }) === 'Less than a minute remaining');
  check('one minute is singular', p({ remainingBytes: 60 * MB }) === '1 minute remaining', p({ remainingBytes: 60 * MB }));
  check('12 minutes', p({ remainingBytes: 12 * 60 * MB }) === '12 minutes remaining', p({ remainingBytes: 12 * 60 * MB }));
  check('about 1 hour 20 minutes', p({ remainingBytes: 80 * 60 * MB }) === 'About 1 hour 20 minutes', p({ remainingBytes: 80 * 60 * MB }));
  check('whole hours', p({ remainingBytes: 120 * 60 * MB }) === 'About 2 hours', p({ remainingBytes: 120 * 60 * MB }));
  check('over a day', p({ remainingBytes: 30 * 3600 * MB }) === 'More than a day remaining');
  // A small wobble in speed keeps the same words (hysteresis on the previous label).
  check('a 5% change keeps the words', etaPhrase({ remainingBytes: 600 * MB, smoothedBps: 1.05 * MB, running: true, prevLabel: '10 min' }) === '10 minutes remaining');
  // The upload speed never enters: only the download rate is a parameter.
  check('same inputs, same words', p({}) === p({}));

  const now = 100_000;
  const bars = speedBars([{ at: now - 59_000, value: 5 }, { at: now - 58_500, value: 9 }, { at: now - 500, value: 3 }, { at: now - 90_000, value: 99 }], now, 60_000, 6);
  check('bars: one slot per slice, the fastest reading wins', bars.length === 6 && bars[0] === 9 && bars[5] === 3);
  check('bars: an empty slice is null, not zero', bars[2] === null && bars[3] === null);
  check('bars: readings outside the window are ignored', !bars.includes(99));
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\neta-phrase: all passed');
}
main();

// The speed graph: nothing to draw and all-zero speeds are a flat line, never NaN.
import('../utils/speedGraph.ts').then(({ graphPaths }) => {
  const flat = graphPaths([{ at: 59_000, value: 0 }, { at: 60_000, value: 0 }], 60_000, 60_000, 100, 40);
  const none = graphPaths([], 0, 60_000, 100, 40);
  const all = JSON.stringify([flat, none]);
  if (/NaN|Infinity/.test(all) || !none.download || flat.tip.y !== 38) {
    console.error('speed graph: FAILED', all);
    process.exit(1);
  }
  console.log('speed graph: flat and empty ok');
});
