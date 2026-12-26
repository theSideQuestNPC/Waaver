#!/usr/bin/env node
// The ticket stub's tear: the paper stays one sheet of the same length, both sides mirror, and the ragged edge matches.
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
}
const points = (d) => d.replace(/Z/g, '').split(/[ML]/).filter(Boolean).map((p) => p.trim().split(' ').map(Number));
async function main() {
  const t = await import('../components/expressive/tearShape.ts');
  for (const w of [280, 327, 900]) {
    const stops = t.sheetStops(w);
    check(`${w}: the outline's stops run from end to end`, stops[0] === 0 && Math.abs(stops[stops.length - 1] - w) < 1e-6 && stops.every((u, i) => i === 0 || u >= stops[i - 1]));
    const rest = points(t.sheetPath(stops, w, 0, 1));
    check(`${w}: at rest the sheet is flat and fills the stub`, Math.max(...rest.map((p) => p[1])) === t.STUB_H && rest.every((p) => p[1] >= 0 && p[0] >= t.SIDE_ROOM && p[0] <= t.SIDE_ROOM + w));
    let length = 0;
    for (let u = 1; u <= w; u++) { const a = t.bend(u - 1, 0, w, w), b = t.bend(u, 0, w, w); length += Math.hypot(b.x - a.x, b.y - a.y); }
    check(`${w}: the paper bends but never stretches`, Math.abs(length - w) < 0.5, length.toFixed(2));
    const before = t.bend(99.99, 0, 100, w), after = t.bend(100.01, 0, 100, w);
    check(`${w}: no step where the tear has got to`, Math.hypot(after.x - before.x, after.y - before.y) < 0.05);
    const loose = points(t.sheetPath(stops, w, w, 1, 0.5));
    check(`${w}: a loose sheet stays inside the room drawn for it`, loose.every((p) => p[1] <= t.STUB_H + t.HANG && p[0] >= 0 && p[0] <= w + 2 * t.SIDE_ROOM), JSON.stringify([Math.max(...loose.map((p) => p[1])), Math.min(...loose.map((p) => p[0])), Math.max(...loose.map((p) => p[0]))]));
    const other = points(t.sheetPath(stops, w, 120, -1)), one = points(t.sheetPath(stops, w, 120, 1));
    check(`${w}: a tear from the right mirrors one from the left`, one.every((p, i) => Math.abs(p[0] + other[i][0] - (w + 2 * t.SIDE_ROOM)) < 0.11 && Math.abs(p[1] - other[i][1]) < 0.01));
    check(`${w}: nothing is left on the ticket until it tears`, t.leftTeethPath(stops, w, 0, 1) === 'M0 0' && t.leftTeethPath(stops, w, 120, 1).length > 20);
  }
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nall passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
