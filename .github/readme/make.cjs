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
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="${shapeOf('MARK_SEA')}" fill="${sea}"/><path d="${shapeOf('MARK_TIDE')}" fill="${tide}"/><path d="${shapeOf('MARK_DROP')}" fill="${arrow}"/><path d="${shapeOf('MARK_ARROW')}" fill="none" stroke="${arrow}" stroke-width="74" stroke-linecap="round" stroke-linejoin="round"/></g>`;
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

// ---- hero
{
  let b = shape('sunny', 930, 260, 620, C.sea);
  b += mark(54, 46, 0.28);
  b += text('Waaver', 62, 372, 200, C.ink, F.title);
  b += text('Download almost any link.', 66, 434, 44, C.ink, F.xb);
  b += text('Videos, files, magnets and torrents. One Android app.', 66, 480, 25, C.muted);
  b += phone('h1', 'waves', 718, 52, 226, -5) + phone('h2', 'download', 942, 84, 208, 5);
  b += water(1200, 540, 600, 13, 240, C.teal) + water(1200, 562, 600, 11, 200, C.high);
  save('hero', 1200, 580, 'Waaver: download almost any link', framed(1200, 580, 56, C.bg, b));
}

// ---- buttons
const button = (name, label, ic, tone) => {
  const w = Math.round(width(label, 30, F.b) + 132);
  const bg = tone === 'high' ? C.high : C[tone];
  save(name, w + 8, 96, label, rect(4, 4, w, 88, 44, bg) + icon(ic, 58, 48, 38, ON[tone]) + text(label, 90, 59, 30, ON[tone], F.b));
};
button('btn-build', 'Build it', 'hammer-wrench', 'orange');
button('btn-guide', 'User guide', 'book-open-variant', 'blue');
button('btn-bug', 'Report a bug', 'bug', 'high');

// ---- built on
{
  const items = [['Maglev by Kaos599', 'source-fork', 'orange'], ['React Native', 'react', 'blue'], ['Expo', 'cellphone-cog', 'high'],
    ['TypeScript', 'language-typescript', 'high'], ['Kotlin', 'language-kotlin', 'teal'], ['Rust', 'language-rust', 'teal'], ['yt-dlp', 'download-box', 'high'], ['librqbit', 'magnet', 'high']];
  const size = 27, pad = 30, h = 68, gap = 14;
  const widths = items.map(([label]) => width(label, size, F.b) + pad * 2 + 42);
  const rows = [[0, 1, 2, 3], [4, 5, 6, 7]];
  let b = '';
  rows.forEach((row, r) => {
    let x = (1200 - row.reduce((n, i) => n + widths[i], 0) - gap * (row.length - 1)) / 2;
    const y = r * (h + gap);
    for (const i of row) {
      const [label, ic, tone] = items[i];
      b += rect(x, y, widths[i], h, i === 0 ? 34 : 20, tone === 'high' ? C.high : C[tone]);
      b += icon(ic, x + pad + 15, y + h / 2, 34, ON[tone]) + text(label, x + pad + 42, y + 44, size, ON[tone], F.b);
      x += widths[i] + gap;
    }
  });
  save('built-on', 1200, h * 2 + gap, 'Built on ' + items.map((i) => i[0]).join(', '), b);
}

// ---- core features, three to a row
const card = (name, title, desc, ic, kind, tone) => {
  let b = rect(6, 6, 388, 338, 46, C.surface) + shape(kind, 80, 82, 100, C[tone]) + icon(ic, 80, 82, 46, ON[tone]);
  b += text(title, 34, 182, 34, C.ink, F.xb);
  const lines = wrap(desc, 336, 23);
  if (lines.length > 4) throw new Error(name + ': description too long');
  lines.forEach((l, i) => { b += text(l, 34, 224 + i * 32, 23, C.muted); });
  if (width(title, 34, F.xb) > 340) throw new Error(name + ': title too wide');
  save('card-' + name, 400, 350, `${title}. ${desc}`, b);
};
card('waves', 'Waves', 'Every download is a card with its speed and time left. Swipe to pause or remove.', 'download', 'sunny', 'orange');
card('video', 'Video sites', 'Save video or audio from many sites. Pick the quality or a whole playlist.', 'play-box-multiple', 'puffy', 'blue');
card('torrents', 'Torrents', 'Choose files and priorities, watch peers, and play while it downloads.', 'magnet', 'c8', 'teal');
card('browser', 'Browser', 'Finds files and streams on a page, and blocks ads and pop-ups.', 'web', 'c9', 'blue');
card('search', 'Search', 'Search many sources at once and add a result in one tap.', 'magnify', 'p10', 'teal');
card('share', 'Share to Waaver', 'Share a link, magnet or torrent from any app and it starts.', 'share-variant', 'flower', 'orange');
card('feeds', 'Feeds and Radar', 'Follow RSS feeds, add matches by rule and watch for a title.', 'rss', 'c8', 'teal');
card('rules', 'Rules', 'Wi-Fi or VPN only, battery limits, schedules and speed limits.', 'tune-variant', 'burst', 'orange');
card('controls', 'Quick controls', 'Forty switches and shortcuts. Put the ones you use on top of Settings.', 'view-grid-plus', 'sunny', 'blue');
card('looks', 'Your colours', 'Material 3 Expressive with nine palettes or your own. Light and dark.', 'palette', 'flower', 'orange');
card('sounds', 'Sounds and haptics', 'Seven sound packs and vibration, each with its own switch.', 'music', 'p8', 'blue');
card('private', 'Private', 'Stays on your phone. No ads, no analytics, no trackers.', 'shield-check', 'puffy', 'teal');

// ---- phones
for (const [name, label] of [['waves', 'Waves'], ['download', 'A download'], ['appearance', 'Appearance'], ['settings', 'Settings']]) {
  let b = phone('p-' + name, name, 16, 16, 368);
  const w = width(label, 30, F.b) + 64;
  b += rect(200 - w / 2, 832, w, 64, 32, C.surface) + text(label, 200, 875, 30, C.ink, F.b, 'middle');
  save('phone-' + name, 400, 904, label + ' screen', b);
}

// ---- the ship: front on, carrying your files (the app's ferry, SailStrip.tsx, grown into a cargo ship)
{
  let b = shape('sunny', 862, 190, 470, C.high);
  b += text('Your files,', 64, 112, 74, C.ink, F.title) + text('aboard.', 64, 190, 74, C.orange, F.title);
  wrap('In the app, a ship sails as far as your downloads have got. When they all arrive, it drops anchor.', 400, 25).forEach((l, i) => {
    b += text(l, 66, 246 + i * 36, 25, C.ink);
  });
  b += water(1200, 368, 460, 9, 200, C.teal, 9);

  let ship = '';
  // bridge, behind the cargo
  ship += rect(790, 62, 144, 68, 24, C.ink) + rect(852, 38, 20, 32, 8, C.ink) + shape('p8', 862, 34, 30, C.teal);
  for (let i = 0; i < 3; i++) ship += rect(806 + i * 40, 78, 32, 24, 9, C.deep);
  // cargo: one container per file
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
  // anchor on its chain
  ship += `<path d="M672 318V362" stroke="${C.muted}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 13" fill="none"/>`;
  ship += `<g transform="translate(636 354) scale(3)" fill="none" stroke="${C.ink}" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2.5" stroke-width="2"/><path d="M12 7.4V20.4M8.2 10.4H15.8" stroke-width="2.8"/><path d="M2.4 12.2L7.6 15.4L6.3 16.4C7.6 18 9.6 19 12 19C14.4 19 16.4 18 17.7 16.4L16.4 15.4L21.6 12.2C21.8 18 17.4 22 12 22C6.6 22 2.2 18 2.4 12.2Z" fill="${C.ink}" stroke-width="1"/></g>`;
  rules.add('@keyframes ride{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}');
  b += `<g style="animation:ride 4.5s ease-in-out infinite">${ship}</g>`;
  b += water(1200, 414, 470, 11, 240, C.high, 7);
  save('voyage', 1200, 450, 'A cargo ship seen from the front, loaded with files. In the app, a ship sails as far as your downloads have got, then drops anchor.', framed(1200, 450, 56, C.sea, b));
}

// ---- read more: cards that open a page
const more = (name, title, sub, ic, kind, tone) => {
  let b = rect(6, 6, 388, 208, 46, C.surface) + shape(kind, 70, 70, 80, C[tone]) + icon(ic, 70, 70, 36, ON[tone]);
  b += icon('arrow-top-right', 342, 62, 44, C.muted) + text(title, 32, 150, 32, C.ink, F.xb) + text(sub, 32, 188, 21, C.muted);
  if (width(title, 32, F.xb) > 340 || width(sub, 21) > 340) throw new Error(name + ': too wide');
  save('more-' + name, 400, 220, `${title}. ${sub}`, b);
};
more('guide', 'User guide', 'First launch, adding, managing', 'book-open-variant', 'sunny', 'blue');
more('features', 'Every feature', 'The full list, in tables', 'view-list', 'puffy', 'teal');
more('faq', 'Questions', 'When something does not work', 'help', 'c9', 'orange');
more('build', 'Build it', 'Expo Go, real builds, updates', 'hammer-wrench', 'p8', 'orange');
more('privacy', 'Privacy and limits', 'What it stores and contacts', 'shield-lock', 'burst', 'blue');
more('develop', 'Contribute', 'Commands, layout, licence', 'code-braces', 'flower', 'teal');

// ---- footer
{
  let b = water(1200, 150, 220, 12, 240, C.teal) + water(1200, 174, 220, 10, 200, C.high);
  b += mark(562, 8, 0.15);
  b += text('Free software, made in Addis Ababa', 600, 124, 28, C.ink, F.b, 'middle');
  save('footer', 1200, 200, 'Waaver: free software, made in Addis Ababa', framed(1200, 200, 56, C.bg, b));
}
console.log('ok', fs.readdirSync(out).filter((f) => f.endsWith('.svg')).length, 'files');
