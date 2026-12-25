// Draws the README artwork in .github/readme/ (Material 3 Expressive, Ocean palette).
// Run from the repository root after `npm i --no-save opentype.js@1`:  node .github/readme/make.cjs
// Text is turned into paths so GitHub shows the app's fonts on every device. Each letter is drawn once per file and
// reused, which keeps the files small and quick to load. Motion is plain CSS and stops for reduced-motion readers.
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

const C = {
  bg: '#04263D', surface: '#0A3554', high: '#12486E', ink: '#EAF5FF', muted: '#B4CFE4',
  blue: '#8FD3FF', onBlue: '#00344F', orange: '#EC6400', onOrange: '#1F0C00', yellow: '#F2C100', onYellow: '#2E2300',
};
const TONE = { blue: [C.blue, C.onBlue], orange: [C.orange, C.onOrange], yellow: [C.yellow, C.onYellow], high: [C.high, C.ink] };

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
  const x = cx - ((bb.x1 + bb.x2) / 2) * k;
  const y = cy + ((bb.y1 + bb.y2) / 2) * k;
  return `<path fill="${fill}" d="${g.getPath(x, y, size).toPathData(1)}"/>`;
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
const SHAPES = { burst: [8, 40, 8], c9: [6, 42, 6], c8: [7, 42, 5], c7: [5, 42, 6], sunny: [12, 41, 4], flower: [5, 33, 14], puffy: [9, 39, 5], p6: [6, 43, 4.5, 1], p8: [8, 43, 4, 1], p10: [10, 44, 3.5, 1] };
const shape = (kind, cx, cy, size, fill, turn = 0, spin = 0) => {
  const [lobes, base, depth, plump] = SHAPES[kind];
  const pts = [];
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI * 2) / 96;
    const wave = plump ? -depth + 2 * depth * Math.sqrt(Math.abs(Math.cos((lobes * a) / 2))) : depth * Math.cos(lobes * a);
    const r = ((base + wave) / 100) * size;
    pts.push(`${num(cx + r * Math.cos(a + turn))},${num(cy + r * Math.sin(a + turn))}`);
  }
  const polygon = `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${fill}" stroke-width="${size / 50}" stroke-linejoin="round"/>`;
  if (!spin) return polygon;
  rules.add('@keyframes spin{to{transform:rotate(360deg)}}');
  return `<g style="transform-origin:${cx}px ${cy}px;animation:spin ${spin}s linear infinite">${polygon}</g>`;
};
const rect = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const wave = (x, y, w, amp, len, stroke, colour) => {
  let d = `M${x} ${y}`;
  for (let i = 4; i <= w; i += 4) d += `L${x + i} ${(y + amp * Math.sin((i / len) * Math.PI * 2)).toFixed(1)}`;
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
};
// The same wave, rolling: one wavelength of travel loops without a seam.
let clips = 0;
const flow = (x, y, w, amp, len, stroke, colour, seconds = 2.4) => {
  const id = `c${clips++}`;
  rules.add(`@keyframes f${len}{to{transform:translateX(-${len}px)}}`);
  return `<clipPath id="${id}">${rect(x - stroke / 2, y - amp - stroke, w + stroke, amp * 2 + stroke * 2, 0, '#000')}</clipPath><g clip-path="url(#${id})"><g style="animation:f${len} ${seconds}s linear infinite">${wave(x - len, y, w + len * 2, amp, len, stroke, colour)}</g></g>`;
};
// The app's ferry and anchor (components/expressive/SailStrip.tsx), in their 24-unit boxes.
const FERRY = 'M1.5 13.5H23L19.4 18.6C19 19.1 18.4 19.4 17.8 19.4H4.6C3.6 19.4 2.8 18.7 2.6 17.8ZM4 8.5H14.5L18.5 13.5H4ZM6 10.2V11.9H8.2V10.2ZM9.6 10.2V11.9H11.8V10.2ZM13.2 10.2V11.9H15.6L14.3 10.2ZM6.5 4.5H10V8.5H6.5Z';
const ANCHOR = 'M12 7.6V21M8.5 11H15.5M4 13.5C4 18 7.6 21 12 21C16.4 21 20 18 20 13.5M2.6 15.6L4 13.4L6.3 15M21.4 15.6L20 13.4L17.7 15';
const anchor = (x, sea, size, colour) =>
  `<g transform="translate(${x} ${num(sea - (size * 21) / 24)}) scale(${num(size / 24)})" fill="none" stroke="${colour}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.6"/><path d="${ANCHOR}"/></g>`;
// The ship leaves `x`, races `run` to the right and starts over.
const ship = (x, sea, size, run, colour, seconds = 3) => {
  rules.add(`@keyframes sail${run}{0%{transform:translateX(0)}65%,100%{transform:translateX(${run}px)}}`);
  return `<g style="animation:sail${run} ${seconds}s cubic-bezier(.3,.7,.3,1) infinite"><path transform="translate(${x} ${num(sea - (size * 18.4) / 24)}) scale(${num(size / 24)})" d="${FERRY}" fill="${colour}" fill-rule="evenodd"/></g>`;
};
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

// Waaver's mark: the arrow over its wave (waaver-logo.svg), in the palette.
const mark = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M96 316C150 352 200 400 256 400C312 400 362 352 416 316" fill="none" stroke="${C.orange}" stroke-width="60" stroke-linecap="round" stroke-linejoin="round"/><path d="M224 78H288V196H364L256 300L148 196H224Z" transform="rotate(5 256 190)" fill="${C.blue}" stroke="${C.blue}" stroke-width="36" stroke-linejoin="round"/></g>`;

// ---- hero
{
  let b = rect(0, 0, 1200, 640, 64, C.bg);
  b += shape('sunny', 130, 130, 150, C.surface, 0, 40) + mark(72, 74, 0.23);
  b += shape('p8', 590, 112, 96, C.yellow, 0.3, 26) + shape('flower', 650, 540, 110, C.high, 0, 34);
  b += text('Waaver', 68, 372, 190, C.ink, F.title);
  b += flow(74, 414, 440, 9, 62, 12, C.orange);
  b += ship(70, 410, 66, 320, C.blue, 3.6) + anchor(470, 410, 52, C.blue);
  b += text('Download almost any link.', 72, 490, 42, C.ink, F.xb);
  b += text('Videos, files, magnets and torrents', 72, 540, 27, C.muted);
  b += text('in one Android app.', 72, 578, 27, C.muted);
  b += phone('h1', 'waves', 734, 76, 226, -6) + phone('h2', 'download', 942, 96, 210, 6);
  save('hero', 1200, 640, 'Waaver: download almost any link', b);
}

// ---- chip row (Assist chips)
const chipRow = (name, items, size = 26, w = 1200) => {
  const pad = 26, ih = 34, gap = 14, h = 66;
  const widths = items.map(([, label, ic]) => width(label, size, F.b) + pad * 2 + (ic ? ih + 6 : 0));
  const rows = [[]];
  let used = 0;
  items.forEach((it, i) => {
    if (used + widths[i] > w && rows[rows.length - 1].length) { rows.push([]); used = 0; }
    rows[rows.length - 1].push(i);
    used += widths[i] + gap;
  });
  let b = '';
  rows.forEach((row, r) => {
    let x = (w - row.reduce((n, i) => n + widths[i], 0) - gap * (row.length - 1)) / 2;
    const y = r * (h + gap);
    for (const i of row) {
      const [tone, label, ic] = items[i];
      const [bg, on] = TONE[tone];
      b += rect(x, y, widths[i], h, 33, bg);
      if (ic) b += icon(ic, x + pad + ih / 2 - 2, y + h / 2, ih, on);
      b += text(label, x + pad + (ic ? ih + 6 : 0), y + h / 2 + size * 0.36, size, on, F.b);
      x += widths[i] + gap;
    }
  });
  save(name, w, rows.length * (h + gap) - gap, items.map((i) => i[1]).join(', '), b);
};
chipRow('chips', [['blue', 'Material 3 Expressive', 'palette'], ['orange', 'Android', 'android'], ['yellow', 'No ads', 'cancel'], ['high', 'No trackers', 'shield-check'], ['blue', 'Open source', 'code-tags']]);
chipRow('sources', [['orange', 'YouTube', 'youtube'], ['high', 'TikTok', 'music-note'], ['yellow', 'Instagram', 'instagram'], ['high', 'X', 'at'], ['blue', 'Magnet links', 'magnet'], ['high', 'Torrents', 'download-network'], ['blue', 'Direct files', 'file-download'], ['high', 'HLS and DASH', 'play-network'], ['yellow', 'and many more sites', 'plus']]);
chipRow('stack', [['blue', 'React Native', 'react'], ['orange', 'Kotlin', 'language-kotlin'], ['yellow', 'Rust', 'language-rust'], ['high', 'TypeScript', 'language-typescript'], ['high', 'yt-dlp', 'download-box'], ['high', 'librqbit', 'magnet'], ['high', 'Expo', 'cellphone-cog']]);

// ---- two-part badges
{
  const items = [['VERSION', '0.9.0', 'blue'], ['ANDROID', '8.0 +', 'orange'], ['LICENCE', 'GPL-3.0', 'yellow'], ['SOUND PACKS', '7', 'blue'], ['PALETTES', '9', 'orange']];
  const size = 20, h = 52, gap = 14;
  const parts = items.map(([k, v]) => [width(k, size, F.b) + 38, width(v, size, F.xb) + 38]);
  let x = (1200 - parts.reduce((n, p) => n + p[0] + p[1], 0) - gap * (items.length - 1)) / 2;
  let b = '';
  items.forEach(([k, v, tone], i) => {
    const [a, c] = parts[i];
    const [bg, on] = TONE[tone];
    b += rect(x, 0, a + c, h, 26, C.surface) + rect(x + a + 2, 4, c - 6, h - 8, 22, bg);
    b += text(k, x + a / 2 + 2, 33, size, C.ink, F.b, 'middle') + text(v, x + a + c / 2 - 1, 33, size, on, F.xb, 'middle');
    x += a + c + gap;
  });
  save('badges', 1200, h, items.map((i) => `${i[0]} ${i[1]}`).join(', '), b);
}

// ---- buttons
const button = (name, label, ic, tone) => {
  const [bg, on] = TONE[tone];
  const w = Math.round(width(label, 30, F.b) + 132);
  save(name, w + 8, 96, label, rect(4, 4, w, 88, 44, bg) + icon(ic, 58, 48, 38, on) + text(label, 90, 59, 30, on, F.b));
};
button('btn-build', 'Build it', 'hammer-wrench', 'orange');
button('btn-features', 'All features', 'view-grid', 'blue');
button('btn-bug', 'Report a bug', 'bug', 'high');
button('btn-maglev', 'Built on Maglev', 'source-fork', 'yellow');

// ---- section headers
const header = (name, title, ic, kind, tone, sub) => {
  const [bg, on] = TONE[tone];
  let b = rect(0, 0, 1200, 148, 74, C.bg) + shape(kind, 80, 74, 112, bg, 0, 28) + icon(ic, 80, 74, 52, on);
  b += text(title, 160, sub ? 76 : 92, 48, C.ink, F.xb);
  if (sub) b += text(sub, 160, 114, 24, C.muted);
  b += flow(960, 74, 180, 8, 44, 8, bg);
  save(name, 1200, 148, title, b);
};
header('h-screens', 'A quick look', 'cellphone', 'puffy', 'blue', 'Screens from the web preview, with sample data');
header('h-features', 'What it does', 'view-dashboard', 'sunny', 'orange', 'One app instead of a torrent client and a download manager');
header('h-sources', 'Download from', 'download', 'p8', 'yellow');
header('h-start', 'Get started', 'rocket-launch', 'flower', 'blue', 'No release APK yet: build it, or try the interface in Expo Go');
header('h-guide', 'User guide', 'book-open-variant', 'c8', 'orange', 'Tap a topic to open it');
header('h-faq', 'Questions', 'help', 'c9', 'yellow', 'Tap a question to open it');
header('h-trust', 'Privacy and limits', 'shield-lock', 'burst', 'blue');
header('h-dev', 'Build with us', 'code-braces', 'c7', 'orange');
header('h-licence', 'Licence and credits', 'scale-balance', 'puffy', 'yellow');

// ---- feature cards
const card = (name, title, desc, ic, kind, tone, chips) => {
  const [bg, on] = TONE[tone];
  let b = rect(8, 8, 584, 384, 48, C.bg) + shape(kind, 92, 90, 104, bg) + icon(ic, 92, 90, 48, on);
  b += text(title, 44, 190, 36, C.ink, F.xb);
  const lines = wrap(desc, 516, 24);
  if (lines.length > 3) throw new Error(name + ': description too long');
  lines.forEach((l, i) => { b += text(l, 44, 232 + i * 36, 24, C.muted); });
  let x = 44;
  for (const c of chips) {
    const w = width(c, 19, F.b) + 36;
    b += rect(x, 326, w, 42, 14, C.high) + text(c, x + 18, 354, 19, C.ink, F.b);
    x += w + 10;
  }
  if (x > 580) throw new Error(name + ': chips too wide');
  save('card-' + name, 600, 400, `${title}. ${desc}`, b);
};
card('waves', 'Waves', 'Every download is a card with a live wave, speed and time left. Swipe to pause or remove.', 'download', 'sunny', 'orange', ['Pause all', 'Up next', 'Stats']);
card('torrents', 'Torrents', 'Pick files and priorities, watch peers and trackers, and play a file while it downloads.', 'magnet', 'c8', 'yellow', ['librqbit', 'Magnets', 'Trackers']);
card('video', 'Video sites', 'Save video or audio from many sites. Choose the quality, or take a whole playlist.', 'play-box-multiple', 'puffy', 'blue', ['yt-dlp', 'Playlists', 'Subtitles']);
card('browser', 'Browser', 'Its own browser finds files and streams on a page, and blocks ads and pop-ups.', 'web', 'c9', 'orange', ['HLS', 'DASH', 'Ad blocking']);
card('search', 'Search', 'Search many sources at once and add a result in one tap. Failing sources are shown.', 'magnify', 'puffy', 'yellow', ['Many sources', 'One tap']);
card('feeds', 'Feeds and Radar', 'Follow RSS feeds and add matches automatically. Watch for a title with Radar.', 'rss', 'c8', 'blue', ['RSS', 'Auto-download', 'Radar']);
card('rules', 'Rules', 'Wi-Fi or VPN only, battery limits, time schedules, speed limits and queue size.', 'tune-variant', 'burst', 'orange', ['Wi-Fi', 'Battery', 'Schedules']);
card('looks', 'Looks', 'Material 3 Expressive with nine palettes or your own colours. The Classic look stays.', 'palette', 'sunny', 'yellow', ['Light and dark', 'Wallpaper colours']);
card('sounds', 'Sounds and haptics', 'Seven sound packs and vibration, with separate switches and a volume of their own.', 'music', 'p8', 'blue', ['Ripple', 'Glass', 'Kalimba', 'Spark']);
card('private', 'Yours and private', 'Stored on your phone, with no analytics or crash SDKs. Export a backup when you want.', 'shield-check', 'c7', 'orange', ['Backup', 'No trackers']);

// ---- steps
const step = (name, n, title, lines, tone) => {
  const [bg, on] = TONE[tone];
  let b = rect(8, 8, 384, 304, 48, C.bg) + shape(n === 1 ? 'sunny' : n === 2 ? 'p8' : 'flower', 84, 86, 100, bg);
  b += text(String(n), 84, 103, 46, on, F.title, 'middle') + text(title, 44, 190, 34, C.ink, F.xb);
  lines.forEach((l, i) => { b += text(l, 44, 232 + i * 34, 22, C.muted); });
  save(name, 400, 320, `Step ${n}: ${title}. ${lines.join(' ')}`, b);
};
step('step1', 1, 'Get the code', ['Clone the repository.', 'You need Node 22.'], 'orange');
step('step2', 2, 'Install', ['Install the packages', 'with npm.'], 'yellow');
step('step3', 3, 'Run', ['Start Expo and scan', 'the QR code.'], 'blue');

// ---- phones
for (const [name, label] of [['waves', 'Waves'], ['download', 'Download'], ['appearance', 'Appearance'], ['settings', 'Settings']]) {
  let b = phone('p-' + name, name, 16, 16, 368);
  const w = width(label, 30, F.b) + 64;
  b += rect(200 - w / 2, 832, w, 64, 32, C.bg) + text(label, 200, 875, 30, C.ink, F.b, 'middle');
  save('phone-' + name, 400, 904, label + ' screen', b);
}

// ---- text cards (intro, status, licence)
const note = (name, title, paras, ic, kind, tone) => {
  const [bg, on] = TONE[tone];
  let y = 190, body = '', all = [title];
  for (const p of paras) {
    for (const l of wrap(p, 1104, 28)) { body += text(l, 48, y, 28, C.muted); y += 42; }
    all.push(p);
    y += 18;
  }
  const h = y + 2;
  save(name, 1200, h, all.join('. '), rect(0, 0, 1200, h, 56, C.bg) + shape(kind, 96, 90, 104, bg) + icon(ic, 96, 90, 48, on) + text(title, 176, 108, 44, C.ink, F.xb) + body);
};
note('about', 'One app for every link', [
  'Waaver is an open-source Android app that downloads almost any link: video pages, ordinary files, magnet links and torrents. Your downloads are called waves.',
  'It replaces a separate torrent client and download manager with one app that has a browser, a search tool and rules for when and how things download.',
  'Waaver is a fork of Maglev by Kaos599. It keeps the download engines, adds a new Material 3 Expressive interface (Classic is kept) plus extra tools.',
], 'download-circle', 'sunny', 'blue');
note('status', 'Where it stands', [
  'Version 0.9.0. No release APK has been published yet, so you build it or try the interface in Expo Go.',
  'The interface was checked in Expo Go only. A native build has been made, but the maintainers have not tested every feature on a device. Tap to read the known limitations.',
], 'information', 'p10', 'yellow');
note('licence', 'Free software, GPL-3.0', [
  'You may use, study, change and share Waaver under the GNU General Public License v3.0.',
  'Waaver is a tool. Only download material you have the right to.',
], 'scale-balance', 'puffy', 'orange');
button('btn-licence', 'Licence', 'file-certificate', 'orange');
button('btn-notice', 'Notice', 'information', 'blue');
button('btn-credits', 'Credits', 'account-heart', 'yellow');
button('btn-third', 'Third-party licences', 'package-variant', 'high');

// ---- list rows (the tap-to-open titles)
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const row = (title, ic, tone) => {
  const [bg, on] = TONE[tone];
  save('row-' + slug(title), 1200, 104, title, rect(0, 4, 1200, 96, 48, C.surface) + shape('puffy', 56, 52, 80, bg) + icon(ic, 56, 52, 38, on) + text(title, 116, 64, 34, C.ink, F.b) + icon('chevron-down', 1140, 52, 48, C.muted));
};
[['What Waaver does, in short', 'lightning-bolt', 'blue'], ['Every feature, in tables', 'table', 'orange'],
  ['Expo Go, real builds, permissions and updating', 'cellphone-cog', 'yellow'], ['First launch', 'flag', 'orange'], ['Add a download', 'plus', 'yellow'],
  ['Manage waves', 'gesture-swipe', 'blue'], ['Torrents', 'magnet', 'orange'], ['Browser downloads', 'web', 'yellow'], ['Feeds', 'rss', 'blue'],
  ['Rules and schedules', 'calendar-clock', 'orange'], ['Change the look', 'palette', 'yellow'], ['Back up', 'backup-restore', 'blue'],
  ['A link fails.', 'link-off', 'orange'], ['"Video sites aren\'t available."', 'video-off', 'yellow'], ['Torrent stuck on "checking" or no peers.', 'magnet', 'blue'],
  ['Files are saved where?', 'folder', 'orange'], ['Downloads stop in the background.', 'battery-alert', 'yellow'], ['No notifications.', 'bell-off', 'blue'],
  ['Does a scheduled start work with the app closed?', 'alarm', 'orange'], ['Is it free? Which licence?', 'scale-balance', 'yellow'],
  ['Privacy and security', 'shield-lock', 'blue'], ['Known limitations', 'alert-circle', 'orange'], ['Commands, layout and contributing', 'code-braces', 'yellow'],
  ['The licence files', 'file-document', 'blue'],
].forEach(([t, ic, tone]) => row(t, ic, tone));

// ---- voyage: the pull to refresh
{
  let b = rect(0, 0, 1200, 260, 64, C.surface) + shape('p10', 1104, 66, 150, C.high, 0, 30);
  b += text('Pull down, and the ship sails', 64, 82, 44, C.ink, F.xb);
  b += text('It races across the water to the anchor while your list refreshes.', 64, 124, 26, C.muted);
  b += flow(64, 210, 1072, 8, 80, 10, C.orange, 1.6);
  b += ship(64, 206, 92, 920, C.blue, 2.6) + anchor(1070, 208, 72, C.blue);
  save('voyage', 1200, 260, 'Pull down to refresh: a ship races across the water to an anchor', b);
}

// ---- footer
{
  let b = rect(0, 0, 1200, 200, 64, C.bg) + shape('flower', 100, 100, 110, C.yellow) + shape('sunny', 1100, 100, 110, C.blue);
  b += flow(200, 62, 800, 10, 70, 10, C.orange);
  b += ship(200, 58, 54, 680, C.blue, 4.5) + anchor(940, 58, 44, C.blue);
  b += text('Waaver', 600, 140, 56, C.ink, F.title, 'middle');
  b += text('Free software, made in Addis Ababa', 600, 176, 22, C.muted, F.m, 'middle');
  save('footer', 1200, 200, 'Waaver: free software, made in Addis Ababa', b);
}
console.log('ok', fs.readdirSync(out).filter((f) => f.endsWith('.svg')).length, 'files');
