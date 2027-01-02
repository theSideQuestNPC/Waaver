'use strict';
// A mouse right-click opens the same menu as a hold, at the pointer, and never takes over a finger.
const fs = require('fs');
const path = require('path');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
let failed = 0;
const check = (name, ok, got) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || got === undefined ? '' : ` (${JSON.stringify(got)})`}`);
  if (!ok) failed++;
};

(async () => {
  const { placeMenu } = await import('../utils/rightClick.ts');
  const win = { width: 1280, height: 800 };
  const size = { width: 320, height: 300 };
  const at = (x, y) => placeMenu({ x, y }, size, win);
  check('the menu opens at the pointer', at(100, 120).left === 100 && at(100, 120).top === 120);
  check('near the far corner it stays inside the window', at(1270, 790).left === 952 && at(1270, 790).top === 492, at(1270, 790));
  check('a menu taller than the window starts at the top margin', placeMenu({ x: 0, y: 500 }, { width: 320, height: 900 }, win).top === 8);

  const rc = read('components/ui/RightClick.tsx');
  // On Android the button filter only applies to a mouse: without both guards a finger tap would be taken over.
  check('right button only, never activates from one finger, and only a mouse counts', /mouseButton: MouseButton\.RIGHT/.test(rc) && /minPointers: 2/.test(rc) && /pointerType === PointerType\.MOUSE/.test(rc));
  const press = read('components/ui/PressableScale.tsx');
  check('the press Android also reports for a right-click is dropped', /if \(byMouse\.current\) \{\s*byMouse\.current = false;\s*return;/.test(press));
  process.exit(failed ? 1 : 0);
})();
