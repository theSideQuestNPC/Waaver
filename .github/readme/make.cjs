// Draws the README artwork in .github/readme/ (Material 3 Expressive, Ocean palette).
// Run from the repository root after `npm i --no-save opentype.js@1`:  node .github/readme/make.cjs
// Text is turned into paths so GitHub shows the app's fonts on every device. Each letter is drawn once per file and
// reused, which keeps the files small. Only the ship moves, and it stops for reduced-motion readers.
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const root = process.cwd();
const out = path.join(root, '.github', 'readme');
const nm = (p) => path.join(root, 'node_modules', p);
const load = (p) => {
  const b = fs.readFileSync(nm(p));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const F = {
  title: load('@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf'),
  xb: load('@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf'),
  b: load('@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf'),
  m: load('@expo-google-fonts/nunito/700Bold/Nunito_700Bold.ttf'),
  icon: load('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'),
};
const GLYPHS = require(nm('@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json'));
// The app's own logo shapes, so the art can never drift from the app.
const MARK_SRC = fs.readFileSync(path.join(root, 'components', 'brand', 'WaaverMark.tsx'), 'utf8');
const shapeOf = (name) => {
  const found = MARK_SRC.match(new RegExp(`export const ${name} =\\s*'([^']+)'`));
  if (!found) throw new Error('no ' + name);
  return found[1];
};

const C = {
  bg: '#082A3E', surface: '#0E3A55', high: '#15547A', sea: '#0F5E8C', ink: '#F3FAFD', muted: '#BCD5E6',
  blue: '#8FCBEA', teal: '#2DB4BC', orange: '#FFB877', deep: '#05202F',
};
const ON = { blue: '#06324A', teal: '#032E31', orange: '#3A1C00', high: C.ink };

const width = (s, size, f = F.m) => f.getAdvanceWidth(s, size);
// What the file being drawn has so far: the letters it defines, and the animation rules it uses.
let defs = new Map();
let rules = new Set();
const num = (n) => Number(n.toFixed(1));
const glyph = (f, g, size) => {
  const key = `${Object.keys(F).find((k) => F[k] === f)}:${g.index}:${size}`;
  if (!defs.has(key)) defs.set(key, { id: `g${defs.size}`, d: g.getPath(0, 0, size).toPathData(1) });
  return defs.get(key).id;
};
const text = (s, x, y, size, fill, f = F.m, anchor = 'start') => {
  const w = width(s, size, f);
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  let uses = '';
  f.forEachGlyph(s, left, y, size, undefined, (g, gx, gy) => {
    if (g.unicode !== 32) uses += `<use href="#${glyph(f, g, size)}" x="${num(gx)}" y="${num(gy)}"/>`;
  });
  return `<g fill="${fill}">${uses}</g>`;
};
const icon = (name, cx, cy, size, fill) => {
  const code = GLYPHS[name];
  if (!code) throw new Error('no icon ' + name);
  const g = F.icon.charToGlyph(String.fromCodePoint(code));
  const k = size / F.icon.unitsPerEm;
  const bb = g.getBoundingBox();
  return `<path fill="${fill}" d="${g.getPath(cx - ((bb.x1 + bb.x2) / 2) * k, cy + ((bb.y1 + bb.y2) / 2) * k, size).toPathData(1)}"/>`;
};
const wrap = (s, max, size, f = F.m) => {
  const lines = [''];
  for (const word of s.split(' ')) {
    const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (width(next, size, f) <= max) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
};

// The app's own soft shapes (components/expressive/SoftShape.tsx). A fifth number makes round, plump bumps.
const SHAPES = { burst: [8, 40, 8], c9: [6, 42, 6], c8: [7, 42, 5], sunny: [12, 41, 4], flower: [5, 33, 14], puffy: [9, 39, 5], p8: [8, 43, 4, 1], p10: [10, 44, 3.5, 1] };
const shape = (kind, cx, cy, size, fill) => {
  const [lobes, base, depth, plump] = SHAPES[kind];
  const pts = [];
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI * 2) / 96;
    const bump = plump ? -depth + 2 * depth * Math.sqrt(Math.abs(Math.cos((lobes * a) / 2))) : depth * Math.cos(lobes * a);
    const r = ((base + bump) / 100) * size;
    pts.push(`${num(cx + r * Math.cos(a))},${num(cy + r * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${fill}" stroke-width="${size / 50}" stroke-linejoin="round"/>`;
};
const rect = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
// Water as a solid body with a soft swell on top, never a line. It reaches one swell past both sides so it can drift.
let waters = 0;
const water = (w, top, bottom, amp, len, fill, drift = 0) => {
  let d = `M${-len} ${bottom}L${-len} ${top}`;
  for (let x = -len; x < w + len; x += len) d += `q${len / 4} ${-amp * 2} ${len / 2} 0t${len / 2} 0`;
  const body = `<path d="${d}V${bottom}Z" fill="${fill}"/>`;
  if (!drift) return body;
  const id = `drift${waters++}`;
  rules.add(`@keyframes ${id}{to{transform:translateX(${len}px)}}`);
  return `<g style="animation:${id} ${drift}s linear infinite">${body}</g>`;
};
const mark = (x, y, s, sea = C.blue, tide = C.teal, arrow = C.ink) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="${shapeOf('MARK_SEA')}" fill="${sea}"/><path d="${shapeOf('MARK_TIDE')}" fill="${tide}"/><path d="${shapeOf('MARK_ARROW')}" fill="${arrow}" stroke="${arrow}" stroke-width="36" stroke-linejoin="round"/></g>`;
const save = (name, w, h, label, body) => {
  const style = rules.size ? `<style>${[...rules].join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : '';
  const letters = defs.size ? `<defs>${[...defs.values()].map((g) => `<path id="${g.id}" d="${g.d}"/>`).join('')}</defs>` : '';
  fs.writeFileSync(path.join(out, name + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">${style}${letters}${body}</svg>`);
  defs = new Map();
  rules = new Set();
};
const shot = (name) => 'data:image/webp;base64,' + fs.readFileSync(path.join(out, 'screens', name + '.webp')).toString('base64');
const phone = (id, name, x, y, w, turn = 0) => {
  const h = Math.round((w * 812) / 375);
  return `<g transform="rotate(${turn} ${x + w / 2} ${y + h / 2})">${rect(x - 8, y - 8, w + 16, h + 16, w * 0.14, '#000000')}<clipPath id="${id}">${rect(x, y, w, h, w * 0.12, '#000')}</clipPath><image href="${shot(name)}" x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#${id})"/></g>`;
};
// A rounded card that everything inside is clipped to.
const framed = (w, h, r, fill, body) => `<clipPath id="frame">${rect(0, 0, w, h, r, '#000')}</clipPath><g clip-path="url(#frame)">${rect(0, 0, w, h, 0, fill)}${body}</g>`;

for (const file of fs.readdirSync(out)) if (file.endsWith('.svg')) fs.unlinkSync(path.join(out, file));

// Few, light images on purpose: on a slow connection every extra request is one more that can time out and show as a
// bare link. Each picture has a wide drawing and, for phone screens, a tall one (<picture> in the README).

// ---- hero, with what it is built on
const BUILT = [['Maglev by Kaos599', 'source-fork', 'orange'], ['React Native', 'react', 'blue'], ['Kotlin', 'language-kotlin', 'teal'],
  ['Rust', 'language-rust', 'teal'], ['yt-dlp', 'download-box', 'high'], ['librqbit', 'magnet', 'high']];
const chips = (rows, mid, top, size) => {
  const pad = 24, h = size * 2.3, gap = 12;
  let b = '';
  rows.forEach((row, r) => {
    const widths = row.map((i) => width(BUILT[i][0], size, F.b) + pad * 2 + size * 1.5);
    let x = mid - (widths.reduce((n, w) => n + w, 0) + gap * (row.length - 1)) / 2;
    const y = top + r * (h + gap);
    row.forEach((i, k) => {
      const [label, ic, tone] = BUILT[i];
      b += rect(x, y, widths[k], h, h / 2, tone === 'high' ? C.high : C[tone]);
      b += icon(ic, x + pad + size * 0.5, y + h / 2, size * 1.25, ON[tone]) + text(label, x + pad + size * 1.5, y + h / 2 + size * 0.36, size, ON[tone], F.b);
      x += widths[k] + gap;
    });
  });
  return b;
};
const BUILT_LABEL = 'Built on ' + BUILT.map((i) => i[0]).join(', ');
{
  let b = shape('sunny', 958, 196, 440, C.sea) + mark(799, 4, 0.62);
  b += text('Waaver', 62, 232, 200, C.ink, F.title);
  b += text('Download almost any link.', 66, 304, 46, C.ink, F.xb);
  b += text('Videos, files, magnets and torrents. One Android app.', 66, 350, 27, C.muted);
  b += text('BUILT ON', 600, 424, 20, C.muted, F.xb, 'middle') + chips([[0, 1, 2, 3, 4, 5]], 600, 442, 21);
  b += water(1200, 540, 600, 13, 240, C.teal) + water(1200, 562, 600, 11, 200, C.high);
  save('hero', 1200, 580, 'Waaver: download almost any link. ' + BUILT_LABEL, framed(1200, 580, 56, C.bg, b));
}
{
  let b = shape('sunny', 300, 170, 330, C.sea) + mark(172, 14, 0.5);
  b += text('Waaver', 300, 450, 150, C.ink, F.title, 'middle');
  b += text('Download almost any link.', 300, 505, 36, C.ink, F.xb, 'middle');
  b += text('Videos, files, magnets and torrents.', 300, 548, 26, C.muted, F.m, 'middle');
  b += text('BUILT ON', 300, 614, 22, C.muted, F.xb, 'middle') + chips([[0, 1], [2, 3], [4, 5]], 300, 634, 24);
  b += water(600, 850, 910, 11, 200, C.teal) + water(600, 872, 910, 10, 150, C.high);
  save('hero-m', 600, 900, 'Waaver: download almost any link. ' + BUILT_LABEL, framed(600, 900, 48, C.bg, b));
}

// ---- section headers, drawn into the picture below them so they cost no extra request
// The Material 3 Expressive wavy progress bar: the done part waves, the rest is a flat track with a stop dot.
const wavy = (x, y, w, fill) => {
  const done = Math.round((w * 0.62) / 40) * 40;
  let d = `M${x} ${y}q10 -14 20 0`;
  for (let i = 20; i < done; i += 20) d += 't20 0';
  return `<path d="${d}" fill="none" stroke="${fill}" stroke-width="9" stroke-linecap="round"/><path d="M${x + done + 18} ${y}H${x + w}" stroke="${fill}" stroke-width="9" stroke-linecap="round" opacity=".35"/><circle cx="${x + w}" cy="${y}" r="4.5" fill="${fill}"/>`;
};
const HEADS = {
  features: { fill: C.orange, on: ON.orange, chip: '12 THINGS IT DOES', ic: 'star-four-points', title: 'Core features', desc: 'Everything a download needs, from the first link to the finished file.', shapes: [['puffy', 'download'], ['sunny', 'magnet'], ['flower', 'web']] },
  look: { fill: C.teal, on: ON.teal, chip: 'MATERIAL 3 EXPRESSIVE', ic: 'palette', title: 'A quick look', desc: 'Big numbers, soft shapes and your own colours, in light or dark.', shapes: [['flower', 'palette'], ['c8', 'white-balance-sunny'], ['p10', 'shape']] },
  start: { fill: C.blue, on: ON.blue, chip: '3 STEPS', ic: 'rocket-launch', title: 'Get started', desc: 'Try the interface on your own phone with sample data. No account needed.', shapes: [['c9', 'qrcode'], ['burst', 'cellphone'], ['p8', 'play']] },
  more: { fill: C.high, on: C.ink, chip: 'GUIDES', ic: 'book-open-variant', title: 'Read more', desc: 'For people who use Waaver and people who want to build it.', shapes: [['sunny', 'help'], ['puffy', 'shield-check'], ['flower', 'code-tags']] },
  ticket: { fill: C.blue, on: ON.blue, chip: 'THE HOME SCREEN', ic: 'ticket-confirmation', title: 'Your ticket', desc: 'The top of Waves is a ticket. Watch it to see how far you are. Tear it to act.', shapes: [['sunny', 'ferry'], ['puffy', 'lighthouse'], ['flower', 'gesture-swipe']] },
  yours: { fill: C.orange, on: ON.orange, chip: 'NINE PALETTES', ic: 'brush', title: 'Make it yours', desc: 'Pick a palette or mix your own three colours, then choose how the app sounds.', shapes: [['c8', 'palette'], ['flower', 'music'], ['p10', 'white-balance-sunny']] },
};
const SPOTS = [C.ink, C.deep, C.blue];
const header = (key, narrow) => {
  const h = HEADS[key];
  const w = narrow ? 600 : 1200;
  const height = narrow ? 388 : 332;
  const x = narrow ? 40 : 60;
  let b = rect(0, 0, w, height, narrow ? 48 : 56, h.fill);
  const spots = narrow ? [[524, 80, 104], [436, 58, 62], [372, 60, 30]] : [[1056, 160, 210], [884, 108, 128], [900, 246, 92]];
  spots.forEach(([cx, cy, size], i) => {
    const fill = SPOTS[i] === h.fill ? C.sea : SPOTS[i];
    b += shape(h.shapes[i][0], cx, cy, size, fill) + icon(h.shapes[i][1], cx, cy, size * 0.42, fill === C.ink || fill === C.blue ? C.deep : C.ink);
  });
  const cw = width(h.chip, 20, F.xb) + 76;
  b += rect(x, 36, cw, 48, 24, C.deep) + icon(h.ic, x + 30, 60, 24, C.ink) + text(h.chip, x + 52, 67, 20, C.ink, F.xb);
  b += text(h.title, x, narrow ? 196 : 180, narrow ? 92 : 104, h.on, F.title);
  wrap(h.desc, narrow ? 520 : 640, 27, F.b).forEach((l, i) => { b += text(l, x, (narrow ? 250 : 224) + i * 36, 27, h.on, F.b); });
  b += wavy(x + 5, narrow ? 346 : 298, narrow ? 510 : 560, h.on);
  return { b, height, label: `${h.title}. ${h.desc}` };
};
const under = (top, body) => `<g transform="translate(0 ${top})">${body}</g>`;

// ---- core features
const FEATURES = [
  ['Waves', 'Every download is a card with its speed and time left. Swipe to pause or remove.', 'download', 'sunny', 'orange'],
  ['Video sites', 'Save video or audio from many sites. Pick the quality or a whole playlist.', 'play-box-multiple', 'puffy', 'blue'],
  ['Torrents', 'Choose files and priorities, watch peers, and play while it downloads.', 'magnet', 'c8', 'teal'],
  ['Browser', 'Finds files and streams on a page, and blocks ads and pop-ups.', 'web', 'c9', 'blue'],
  ['Search', 'Search many sources at once and add a result in one tap.', 'magnify', 'p10', 'teal'],
  ['Share to Waaver', 'Share a link, magnet or torrent from any app and it starts.', 'share-variant', 'flower', 'orange'],
  ['Feeds and Radar', 'Follow RSS feeds, add matches by rule and watch for a title.', 'rss', 'c8', 'teal'],
  ['Rules', 'Wi-Fi or VPN only, battery limits, schedules and speed limits.', 'tune-variant', 'burst', 'orange'],
  ['Quick controls', 'Forty switches and shortcuts. Put the ones you use on top of Settings.', 'view-grid-plus', 'sunny', 'blue'],
  ['Your colours', 'Material 3 Expressive with nine palettes or your own. Light and dark.', 'palette', 'flower', 'orange'],
  ['Sounds and haptics', 'Seven sound packs and vibration, each with its own switch.', 'music', 'p8', 'blue'],
  ['Private', 'Stays on your phone. No ads, no analytics, no trackers.', 'shield-check', 'puffy', 'teal'],
];
const FEATURES_LABEL = 'Core features: ' + FEATURES.map((f) => f[0]).join(', ');
const lines = (s, max, limit, size, x, y, step) => {
  const list = wrap(s, max, size);
  if (list.length > limit) throw new Error('too long: ' + s);
  return list.map((l, i) => text(l, x, y + i * step, size, C.muted)).join('');
};
{
  const head = header('features');
  let b = '';
  FEATURES.forEach(([title, desc, ic, kind, tone], i) => {
    const x = (i % 3) * 402, y = Math.floor(i / 3) * 342;
    b += rect(x + 4, y + 4, 388, 328, 46, C.surface) + shape(kind, x + 78, y + 78, 96, C[tone]) + icon(ic, x + 78, y + 78, 44, ON[tone]);
    b += text(title, x + 32, y + 172, 34, C.ink, F.xb) + lines(desc, 336, 4, 23, x + 32, y + 212, 31);
  });
  save('features', 1200, head.height + 14 + 1364, `${head.label} ${FEATURES_LABEL}`, head.b + under(head.height + 14, b));
}
{
  const head = header('features', true);
  let b = '';
  FEATURES.forEach(([title, desc, ic, kind, tone], i) => {
    const y = i * 176;
    b += rect(0, y, 600, 164, 40, C.surface) + shape(kind, 76, y + 82, 100, C[tone]) + icon(ic, 76, y + 82, 46, ON[tone]);
    b += text(title, 146, y + 52, 32, C.ink, F.xb) + lines(desc, 428, 3, 23, 146, y + 90, 30);
  });
  save('features-m', 600, head.height + 14 + FEATURES.length * 176 - 12, `${head.label} ${FEATURES_LABEL}`, head.b + under(head.height + 14, b));
}

// ---- a quick look
const SCREENS = [['waves', 'Waves', 'Speed and every card', 'download', 'orange'], ['download', 'A download', 'A live speed graph', 'speedometer', 'teal'],
  ['appearance', 'Appearance', 'Colours and modes', 'palette', 'blue'], ['settings', 'Settings', 'Quick controls on top', 'tune-variant', 'orange']];
const look = (name, narrow) => {
  const head = header('look', narrow);
  const perRow = narrow ? 2 : 4, step = narrow ? 304 : 302, left = narrow ? 18 : 17, row = 736;
  let b = '';
  SCREENS.forEach(([file, label, line, ic, tone], i) => {
    const x = left + (i % perRow) * step, y = head.height + 30 + Math.floor(i / perRow) * row;
    b += phone('p' + i, file, x, y, 260);
    b += rect(x - 8, y + 588, 276, 112, 34, C.surface) + shape(['sunny', 'c8', 'flower', 'puffy'][i], x + 130, y + 588, 62, C[tone]) + icon(ic, x + 130, y + 588, 28, ON[tone]);
    b += text(label, x + 130, y + 652, 27, C.ink, F.xb, 'middle') + text(line, x + 130, y + 682, 19, C.muted, F.b, 'middle');
  });
  const h = head.height + 30 + Math.ceil(SCREENS.length / perRow) * row - 26;
  save(name, narrow ? 600 : 1200, h, `${head.label} Screens: ${SCREENS.map((x) => x[1]).join(', ')}`, head.b + b);
};
look('look', false);
look('look-m', true);

// ---- get started, in three steps, and the header over the guide links
const STEPS = [['Clone', 'Get the code from GitHub.', 'source-branch', 'sunny', 'orange'], ['Install', 'npm fetches what the app needs.', 'package-down', 'c8', 'teal'], ['Scan', 'Scan the QR code with Expo Go.', 'qrcode-scan', 'puffy', 'blue']];
const start = (name, narrow) => {
  const head = header('start', narrow);
  const top = head.height + 14;
  let b = '';
  STEPS.forEach(([title, desc, ic, kind, tone], i) => {
    const x = narrow ? 0 : i * 402 + 4, y = narrow ? top + i * 156 : top;
    const w = narrow ? 600 : 388, h = narrow ? 144 : 220;
    b += rect(x, y, w, h, 40, C.surface);
    b += shape(kind, x + 72, y + 72, 92, C[tone]) + icon(ic, x + 72, y + 72, 42, ON[tone]);
    b += text(String(i + 1), x + w - 36, y + 86, 84, C.high, F.title, 'end');
    b += text(title, narrow ? x + 140 : x + 32, narrow ? y + 66 : y + 162, 32, C.ink, F.xb);
    b += text(desc, narrow ? x + 140 : x + 32, narrow ? y + 106 : y + 198, 20, C.muted, F.b);
  });
  const h = narrow ? top + STEPS.length * 156 - 12 : top + 220;
  save(name, narrow ? 600 : 1200, h, `${head.label} ${STEPS.map((x, i) => `${i + 1}. ${x[0]}: ${x[1]}`).join(' ')}`, head.b + b);
};
start('start', false);
start('start-m', true);
for (const [name, narrow] of [['more', false], ['more-m', true]]) {
  const head = header('more', narrow);
  save(name, narrow ? 600 : 1200, head.height, head.label, head.b);
}

// ---- cards used by the two sections below
const cards = (list, narrow, cols) => {
  const wide = narrow ? 600 : (1200 - (cols - 1) * 12) / cols;
  const tall = narrow ? 164 : 292;
  let b = '';
  list.forEach(([title, desc, ic, kind, tone], i) => {
    const x = narrow ? 0 : (i % cols) * (wide + 12), y = narrow ? i * (tall + 12) : Math.floor(i / cols) * (tall + 12);
    b += rect(x, y, wide, tall, 40, C.surface);
    if (narrow) b += shape(kind, x + 76, y + 82, 100, C[tone]) + icon(ic, x + 76, y + 82, 46, ON[tone]) + text(title, x + 146, y + 52, 32, C.ink, F.xb) + lines(desc, 428, 3, 23, x + 146, y + 90, 30);
    else b += shape(kind, x + 74, y + 74, 96, C[tone]) + icon(ic, x + 74, y + 74, 44, ON[tone]) + text(title, x + 32, y + 164, 32, C.ink, F.xb) + lines(desc, wide - 56, 3, 23, x + 32, y + 202, 31);
  });
  const rows = narrow ? list.length : Math.ceil(list.length / cols);
  return { b, height: rows * (tall + 12) - 12 };
};

// ---- the home screen ticket
const TICKET = [
  ['Tear to act', 'Pull the stub left to paste a link, or right to pause or resume everything.', 'content-cut', 'sunny', 'orange'],
  ['The voyage', 'The ship sails as far as your downloads have got. The lighthouse lights up when all are in.', 'ferry', 'puffy', 'blue'],
  ['Swipe the tiles', 'Speed, storage, a speed test and today’s total share one spot.', 'gesture-swipe-horizontal', 'c8', 'teal'],
  ['Pull to refresh', 'Pull down at the top and the ship crosses the water once.', 'refresh', 'flower', 'orange'],
];
for (const [name, narrow] of [['ticket', false], ['ticket-m', true]]) {
  const head = header('ticket', narrow);
  const grid = cards(TICKET, narrow, 2);
  save(name, narrow ? 600 : 1200, head.height + 14 + grid.height, `${head.label} ${TICKET.map((t) => `${t[0]}: ${t[1]}`).join(' ')}`, head.b + under(head.height + 14, grid.b));
}

// ---- your colours: the app's own nine palettes, read from the app so they never drift
const THEME_SRC = fs.readFileSync(path.join(root, 'constants', 'themeM3.ts'), 'utf8');
const PALETTES = [...THEME_SRC.matchAll(/^  (\w+): \{ primary: '(#\w{6})', secondary: '(#\w{6})', tertiary: '(#\w{6})' \}/gm)]
  .filter((m) => m[1] !== 'custom')
  .map((m) => ({ name: { coral: 'Dried coral', seaglass: 'Sea glass' }[m[1]] || m[1][0].toUpperCase() + m[1].slice(1), colors: m.slice(2, 5) }));
if (PALETTES.length !== 9) throw new Error('expected nine palettes, found ' + PALETTES.length);
// The picker's swatch (components/settings/PaletteShape.tsx): one colour on top, two sharing the bottom. Picked: a cookie.
const swatch = (cx, cy, size, colors, picked) => {
  const n = 96;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i * Math.PI * 2) / n;
    const r = ((picked ? 44 - 4 + 8 * Math.sqrt(Math.abs(Math.cos((9 * a) / 2))) : 47) / 100) * size;
    pts.push(`${num(cx + r * Math.cos(a))},${num(cy + r * Math.sin(a))}`);
  }
  const mid = `${cx},${cy}`;
  const parts = [pts.slice(n / 2, n + 1), [mid, ...pts.slice(n / 4, n / 2 + 1)], [mid, ...pts.slice(0, n / 4 + 1)]];
  let b = parts.map((p, i) => `<polygon points="${p.join(' ')}" fill="${colors[i]}"/>`).join('');
  if (picked) b += `<circle cx="${cx}" cy="${cy}" r="${size * 0.23}" fill="${C.deep}"/>` + icon('check-bold', cx, cy, size * 0.28, C.ink);
  return b;
};
const YOURS = [
  ['Light, dark, black', 'Follow your phone or choose, with a pure black option for OLED screens.', 'theme-light-dark', 'sunny', 'blue'],
  ['Colour boldness', 'One slider makes every palette softer or more vivid.', 'water-percent', 'puffy', 'orange'],
  ['Sounds', 'Seven sound packs and vibration, each with its own switch.', 'music', 'p8', 'teal'],
];
for (const [name, narrow] of [['yours', false], ['yours-m', true]]) {
  const head = header('yours', narrow);
  const cols = narrow ? 3 : 9, step = (narrow ? 600 : 1200) / cols, row = 172;
  const boxed = Math.ceil(PALETTES.length / cols) * row + 24;
  let b = rect(0, 0, narrow ? 600 : 1200, boxed, 40, C.surface);
  PALETTES.forEach((p, i) => {
    const x = (i % cols) * step + step / 2, y = Math.floor(i / cols) * row + 84;
    b += swatch(x, y, narrow ? 116 : 104, p.colors, i === 0) + text(p.name, x, y + 84, narrow ? 24 : 19, i === 0 ? C.blue : C.ink, F.b, 'middle');
  });
  const grid = cards(YOURS, narrow, 3);
  b += under(boxed + 12, grid.b);
  save(name, narrow ? 600 : 1200, head.height + 14 + boxed + 12 + grid.height, `${head.label} Palettes: ${PALETTES.map((p) => p.name).join(', ')}. ${YOURS.map((t) => `${t[0]}: ${t[1]}`).join(' ')}`, head.b + under(head.height + 14, b));
}

// ---- links, drawn as buttons and cards. One small file each, because a picture can only carry one link.
const NAV = [['nav-build', 'Build it', 'hammer-wrench', 'orange'], ['nav-guide', 'User guide', 'book-open-variant', 'blue'], ['nav-bug', 'Report a bug', 'bug', 'teal']];
NAV.forEach(([name, label, ic, tone]) => {
  const left = (320 - (width(label, 30, F.xb) + 48)) / 2;
  save(name, 320, 92, label, rect(2, 4, 316, 84, 42, C[tone]) + icon(ic, left + 17, 46, 36, ON[tone]) + text(label, left + 48, 57, 30, ON[tone], F.xb));
});
const GUIDES = [
  ['guide-user', 'User guide', 'First launch, adding, managing', 'book-open-variant', 'sunny', 'orange'],
  ['guide-features', 'Every feature', 'The full list, in tables', 'format-list-bulleted', 'puffy', 'blue'],
  ['guide-faq', 'Questions', 'Fixing common problems', 'help', 'flower', 'teal'],
  ['guide-build', 'Build it', 'Expo Go, real builds, updates', 'hammer-wrench', 'c8', 'teal'],
  ['guide-privacy', 'Privacy and limits', 'What it stores and contacts', 'shield-check', 'p8', 'orange'],
  ['guide-contribute', 'Contribute', 'Commands, layout, licence', 'code-tags', 'c9', 'blue'],
];
GUIDES.forEach(([name, title, desc, ic, kind, tone]) => {
  if (width(desc, 24) > 356) throw new Error('too long: ' + desc);
  const body = rect(6, 6, 508, 148, 44, C.surface) + shape(kind, 76, 80, 100, C[tone]) + icon(ic, 76, 80, 46, ON[tone]) + text(title, 140, 70, 34, C.ink, F.xb) + text(desc, 140, 112, 24, C.muted);
  save(name, 520, 160, `${title}: ${desc}`, body);
});

// ---- the ship: front on, carrying your files (the app's ferry, SailStrip.tsx, grown into a cargo ship)
const SHIP_SAYS = 'In the app, a ship sails as far as your downloads have got. When they all arrive, the lighthouse lights up.';
const SHIP_LABEL = 'A cargo ship seen from the front, loaded with files. ' + SHIP_SAYS;
// The far lighthouse the app's ship sails to, from the app's own drawing.
const STRIP_SRC = fs.readFileSync(path.join(root, 'components', 'expressive', 'SailStrip.tsx'), 'utf8');
const stripShape = (name) => {
  const found = STRIP_SRC.match(new RegExp(`const ${name} = '([^']+)'`));
  if (!found) throw new Error('no ' + name);
  return found[1];
};
const lighthouse = (x, base, s, beam) =>
  `<g transform="translate(${x} ${base - 32 * s}) scale(${s})"><path d="M12 8.6L${beam} 2V16Z" fill="${C.orange}" opacity=".35"/><path d="${stripShape('ROCK')}" fill="${C.ink}"/><path d="${stripShape('TOWER')}" fill="${C.ink}"/><circle cx="12" cy="8.6" r="2" fill="${C.orange}"/></g>`;
// Drawn once for the wide banner, around x 862; the tall one moves it.
const cargo = () => {
  let ship = rect(790, 62, 144, 68, 24, C.ink) + rect(852, 38, 20, 32, 8, C.ink) + shape('p8', 862, 34, 30, C.teal);
  for (let i = 0; i < 3; i++) ship += rect(806 + i * 40, 78, 32, 24, 9, C.deep);
  const tones = { blue: C.blue, teal: C.teal, orange: C.orange, ink: C.ink, high: C.deep };
  const stack = (row, y) => {
    const cw = 84, gap = 6;
    let x = 862 - (row.length * cw + (row.length - 1) * gap) / 2;
    for (const [label, tone] of row) {
      ship += rect(x, y, cw, 50, 12, tones[tone]) + text(label, x + cw / 2, y + 33, 22, tone === 'high' ? C.ink : C.deep, F.xb, 'middle');
      x += cw + gap;
    }
  };
  stack([['ISO', 'high'], ['MP4', 'orange'], ['ZIP', 'blue']], 118);
  stack([['APK', 'teal'], ['MKV', 'ink'], ['PDF', 'high'], ['MP3', 'orange'], ['TAR', 'blue']], 174);
  stack([['FLAC', 'blue'], ['EPUB', 'orange'], ['MOV', 'teal'], ['7Z', 'high'], ['SRT', 'ink']], 230);
  // hull, seen from the bow: a flared deck that narrows to the water
  ship += `<path d="M590 290H1134Q1152 292 1142 310C1098 390 1000 436 862 440C724 436 626 390 582 310Q572 292 590 290Z" fill="${C.deep}"/>`;
  ship += rect(578, 280, 568, 24, 12, C.ink) + mark(824, 312, 0.148);
  rules.add('@keyframes ride{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}');
  return `<g style="animation:ride 4.5s ease-in-out infinite">${ship}</g>`;
};
{
  let b = shape('sunny', 862, 190, 470, C.high);
  b += text('Your files,', 64, 112, 74, C.ink, F.title) + text('aboard.', 64, 190, 74, C.orange, F.title);
  wrap(SHIP_SAYS, 400, 25).forEach((l, i) => { b += text(l, 66, 246 + i * 36, 25, C.ink); });
  b += lighthouse(518, 376, 2.3, 50) + water(1200, 368, 460, 9, 200, C.teal, 9) + cargo() + water(1200, 414, 470, 11, 240, C.high, 7);
  save('voyage', 1200, 450, SHIP_LABEL, framed(1200, 450, 56, C.sea, b));
}
{
  let b = shape('sunny', 300, 440, 500, C.high);
  b += text('Your files,', 40, 96, 72, C.ink, F.title) + text('aboard.', 40, 172, 72, C.orange, F.title);
  wrap(SHIP_SAYS, 520, 26).forEach((l, i) => { b += text(l, 42, 222 + i * 36, 26, C.ink); });
  b += lighthouse(532, 556, 2.3, -26) + water(600, 638, 730, 9, 200, C.teal, 9) + `<g transform="translate(-562 270)">${cargo()}</g>` + water(600, 684, 740, 11, 150, C.high, 7);
  save('voyage-m', 600, 720, SHIP_LABEL, framed(600, 720, 48, C.sea, b));
}
console.log('ok', fs.readdirSync(out).filter((f) => f.endsWith('.svg')).join(' '));
