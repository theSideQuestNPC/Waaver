// Rush: what is held, and when it is let go.
const assert = require('assert');

(async () => {
  const R = await import('../utils/rush.ts');
  const rows = [{ key: 'd:a', state: 'waiting' }, { key: 'd:b', state: 'running' }, { key: 't:c', state: 'paused' }, { key: 'd:e', state: 'done' }];
  const rush = R.planRush(['d:a'], rows);
  assert.deepStrictEqual(rush, { keys: ['d:a'], held: ['d:b'] });
  const set = (a, b) => [{ key: 'd:a', state: a }, { key: 'd:b', state: b }];
  const live = { ...rush, live: true };
  assert.strictEqual(R.rushStep(live, set('running', 'paused')), null);
  assert.deepStrictEqual(R.rushStep(live, set('done', 'paused')), ['d:b']);
  assert.deepStrictEqual(R.rushStep(live, set('failed', 'running')), [], 'already resumed by hand');
  assert.strictEqual(R.rushStep(rush, set('paused', 'paused')), null, 'not started yet: an old reading ends nothing');
  assert.deepStrictEqual(R.rushStep(live, set('paused', 'paused')), [], 'you paused it: nothing restarts');
  assert.deepStrictEqual(R.rushStep(live, [{ key: 'd:b', state: 'paused' }]), ['d:b'], 'removed');

  const two = { ...R.planRush(['d:a', 't:c'], rows), live: true };
  assert.deepStrictEqual(two.held, ['d:b']);
  const three = (a, c) => [...set(a, 'paused'), { key: 't:c', state: c }];
  assert.strictEqual(R.rushStep(two, three('done', 'running')), null, 'one of the two is still going');
  assert.deepStrictEqual(R.rushStep(two, three('done', 'done')), ['d:b']);
  console.log('rush: all checks passed');
})().catch((e) => { console.error(e.message); process.exit(1); });
