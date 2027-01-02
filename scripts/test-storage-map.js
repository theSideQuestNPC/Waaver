#!/usr/bin/env node
// The storage map's blocks: every value gets a block, areas follow the values, and nothing leaves the box.
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}`); }
}
async function main() {
  const { treemap } = await import('../components/transfers/treemap.ts');
  const values = [500, 300, 120, 50, 20, 7, 3];
  const blocks = treemap(values, 360, 220);
  const total = values.reduce((a, b) => a + b, 0);
  check('one block per value', blocks.map((b) => b.i).sort((a, b) => a - b).join() === values.map((_, i) => i).join());
  check('areas follow the values', blocks.every((b) => Math.abs(b.w * b.h - (values[b.i] / total) * 360 * 220) < 1e-6));
  check('nothing leaves the box', blocks.every((b) => b.x >= 0 && b.y >= 0 && b.x + b.w <= 360 + 1e-6 && b.y + b.h <= 220 + 1e-6));
  const over = blocks.some((a) => blocks.some((b) => a.i < b.i && a.x + a.w - b.x > 1e-6 && b.x + b.w - a.x > 1e-6 && a.y + a.h - b.y > 1e-6 && b.y + b.h - a.y > 1e-6));
  check('no two blocks overlap', !over);
  check('one value fills the box', treemap([9], 100, 50)[0].w === 100 && treemap([9], 100, 50)[0].h === 50);
  check('nothing to draw draws nothing', treemap([], 100, 50).length === 0 && treemap([1], 0, 50).length === 0);
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nall passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
