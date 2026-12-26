#!/usr/bin/env node
// Renders the Waaver sound packs from the synth in assets/sounds/Waaver-sounds.html to WAV files, offline, so the app can play
// them with expo-audio. The note shapes and the per-event patterns are the HTML's own (note(), play()). The browser's convolver
// reverb is replaced by a small Schroeder reverb and its compressor is left out: the packs are normalised together instead.
// Run: node scripts/render-sounds.js   (writes assets/sounds/<pack>/<event>.wav and tear.wav)
const fs = require('node:fs');
const path = require('node:path');

const SR = 22050;
const PACKS = {
  ripple: { name: 'Ripple', wave: 'sine', root: 523.25, notes: [0, 4, 7], sp: 0.105, dur: 0.34, att: 0.004, lp: 4200, echo: [0.12, 0.12, 0.1], verb: 0.12 },
  glass: { name: 'Glass', wave: 'sine', root: 659.25, notes: [0, 7], sp: 0.09, dur: 0.32, att: 0.003, lp: 5200, fm: [2.4, 0.65], verb: 0.13 },
  bubble: { name: 'Bubble', wave: 'sine', root: 587.33, notes: [0, 5], sp: 0.085, dur: 0.2, att: 0.003, lp: 3600, from: 0.72, gt: 0.045, verb: 0.06 },
  pulse: { name: 'Pulse', wave: 'sine', root: 493.88, notes: [0, 7], sp: 0.075, dur: 0.18, att: 0.002, lp: 3200, fm: [2, 0.35], verb: 0.05 },
  bell: { name: 'Bell', wave: 'sine', root: 587.33, notes: [0, 7], sp: 0.09, dur: 0.38, att: 0.003, lp: 4800, fm: [2.1, 0.7], verb: 0.12 },
  kalimba: { name: 'Kalimba', wave: 'sine', root: 440, notes: [0, 2, 7], sp: 0.09, dur: 0.32, att: 0.003, lp: 3300, overtone: { ratio: 4.2, vol: 0.1, dur: 0.04 }, verb: 0.1 },
  spark: { name: 'Spark', wave: 'sine', root: 698.46, notes: [0, 7], sp: 0.075, dur: 0.25, att: 0.002, lp: 5200, from: 0.9, gt: 0.035, verb: 0.07 },
};
// The app's events and the HTML's: finished = complete, removed = delete = dismiss. Resume reuses the start sound in packFiles.ts.
const EVENTS = { finished: 'complete', start: 'start', pause: 'pause', removed: 'delete', error: 'error', touch: 'touch', toggle: 'toggle' };

/** Exponential ramp between two positive values; clamps outside [t0, t1]. */
function expRamp(v0, v1, t0, t1, t) {
  if (t <= t0) return v0;
  if (t >= t1) return v1;
  return v0 * Math.pow(v1 / v0, (t - t0) / (t1 - t0));
}

function lowpass(buf, freq) {
  // RBJ biquad, Web Audio's default Q (1 dB).
  const q = Math.pow(10, 1 / 20);
  const w0 = (2 * Math.PI * Math.min(freq, SR / 2 - 100)) / SR;
  const alpha = Math.sin(w0) / (2 * q);
  const cos = Math.cos(w0);
  const b0 = (1 - cos) / 2, b1 = 1 - cos, b2 = (1 - cos) / 2;
  const a0 = 1 + alpha, a1 = -2 * cos, a2 = 1 - alpha;
  const out = new Float32Array(buf.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x0 = buf[i];
    const y0 = (b0 / a0) * x0 + (b1 / a0) * x1 + (b2 / a0) * x2 - (a1 / a0) * y1 - (a2 / a0) * y2;
    out[i] = y0; x2 = x1; x1 = x0; y2 = y1; y1 = y0;
  }
  return out;
}

/** One note, as the HTML's note(): envelope, optional pitch glide, optional FM, optional short overtone. Adds into `out`. */
function note(out, t, f, dur, st, v, o) {
  const a = o.att !== undefined ? o.att : st.att;
  const lpFreq = o.lp || st.lp;
  const end = t + a + dur + 0.1;
  const i0 = Math.floor(t * SR), i1 = Math.min(out.length, Math.floor(end * SR));
  const raw = new Float32Array(i1 - i0);
  let phase = 0, mphase = 0;
  for (let i = i0; i < i1; i++) {
    const tt = i / SR;
    let freq = o.from ? expRamp(f * o.from, f, t, t + (o.gt || 0.08), tt) : f;
    if (st.fm) {
      const depth = expRamp(f * st.fm[1], 0.01, t, t + a + dur * 0.6, tt);
      mphase += (2 * Math.PI * f * st.fm[0]) / SR;
      freq += depth * Math.sin(mphase);
    }
    phase += (2 * Math.PI * freq) / SR;
    const s = (o.wave || st.wave) === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(phase)) : Math.sin(phase);
    let g;
    if (tt < t) g = 0;
    else if (tt < t + a) g = v * ((tt - t) / a);
    else g = expRamp(v, 0.0001, t + a, t + a + dur, tt);
    raw[i - i0] = s * g;
  }
  const filtered = lowpass(raw, lpFreq);
  for (let i = i0; i < i1; i++) out[i] += filtered[i - i0];
  if (st.overtone) {
    const ot = st.overtone;
    const j1 = Math.min(out.length, Math.floor((t + ot.dur + 0.02) * SR));
    let p = 0;
    for (let i = i0; i < j1; i++) {
      const tt = i / SR;
      p += (2 * Math.PI * f * ot.ratio) / SR;
      const g = tt < t + 0.002 ? v * ot.vol * ((tt - t) / 0.002) : expRamp(v * ot.vol, 0.0001, t + 0.002, t + ot.dur, tt);
      out[i] += Math.sin(p) * g;
    }
  }
}

/** A small Schroeder reverb (four combs, two all-passes): stands in for the browser's convolver at the HTML's low send level. */
function reverb(input) {
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((s) => Math.round(s * SR));
  const out = new Float32Array(input.length);
  for (const d of combs) {
    const buf = new Float32Array(d);
    let idx = 0;
    for (let i = 0; i < input.length; i++) {
      const y = buf[idx];
      buf[idx] = input[i] + y * 0.78;
      out[i] += y * 0.25;
      idx = (idx + 1) % d;
    }
  }
  for (const d of [Math.round(0.005 * SR), Math.round(0.0017 * SR)]) {
    const buf = new Float32Array(d);
    let idx = 0;
    for (let i = 0; i < out.length; i++) {
      const y = buf[idx];
      const x = out[i];
      buf[idx] = x + y * 0.7;
      out[i] = y - x * 0.7;
      idx = (idx + 1) % d;
    }
  }
  return out;
}

/** One event of one pack: the HTML's play(), without the EQ panel. */
function render(st, ev) {
  const LEN = Math.ceil(SR * 1.6);
  const dry = new Float32Array(LEN);
  const t = 0.01;
  let notes = st.notes, sp = st.sp, v = 0.27, dur = st.dur, root = st.root;
  let o = { from: st.from, gt: st.gt, att: st.att, lp: st.lp };
  if (ev === 'complete') { notes = notes.slice(0, Math.min(3, notes.length)); sp = Math.max(0.065, sp * 0.82); v = 0.24; dur = Math.min(dur, 0.3); }
  else if (ev === 'start') { notes = notes.slice(0, 2); sp = Math.max(0.065, sp * 0.82); v = 0.19; dur = Math.min(dur * 0.62, 0.23); }
  else if (ev === 'pause') { notes = [notes[1] || notes[0], notes[0]]; sp = Math.max(0.07, sp * 0.92); v = 0.15; dur = Math.min(dur * 0.55, 0.22); }
  else if (ev === 'delete' || ev === 'dismiss') { notes = [notes[0]]; sp = 0.08; v = 0.12; dur = Math.min(dur * 0.42, 0.14); }
  else if (ev === 'error') { notes = [0, notes.length > 1 ? notes[1] : 3]; root *= 0.72; sp = 0.085; v = 0.17; dur = Math.min(dur * 0.55, 0.22); o = { att: Math.max(0.002, st.att), lp: Math.min(st.lp, 3200) }; }
  // The two interface ticks: one very short high note for a tap, a quick two-note rise for a switch. Both stay dry.
  else if (ev === 'touch') { notes = [notes[notes.length - 1]]; v = 0.09; dur = 0.055; }
  else if (ev === 'toggle') { notes = [0, 7]; sp = 0.038; v = 0.12; dur = 0.07; }
  notes.forEach((n, k) => note(dry, t + k * sp, root * Math.pow(2, n / 12), dur, st, v * (1 - k * 0.05), o));

  const mix = new Float32Array(LEN);
  for (let i = 0; i < LEN; i++) mix[i] = dry[i];
  const send = new Float32Array(LEN);
  const tick = ev === 'touch' || ev === 'toggle';
  const verbVal = tick ? 0 : Math.min(0.16, st.verb);
  for (let i = 0; i < LEN; i++) send[i] += dry[i] * verbVal;
  const echoMix = Math.min(0.12, st.echo ? st.echo[2] : 0);
  if (echoMix > 0.005 && ev !== 'error' && !tick) {
    const d = Math.round((st.echo ? st.echo[0] : 0.22) * SR);
    const fb = st.echo ? st.echo[1] : 0.32;
    const line = new Float32Array(LEN);
    for (let i = 0; i < LEN; i++) {
      const delayed = i >= d ? line[i - d] : 0;
      line[i] = dry[i] + delayed * fb;
    }
    for (let i = d; i < LEN; i++) {
      const w = line[i - d] * echoMix;
      mix[i] += w;
      send[i] += w * verbVal;
    }
  }
  const wet = reverb(send);
  for (let i = 0; i < LEN; i++) mix[i] += wet[i];
  return mix;
}

function trim(buf) {
  let last = buf.length - 1;
  while (last > 0 && Math.abs(buf[last]) < 0.0008) last--;
  const n = Math.min(buf.length, last + Math.round(0.02 * SR));
  const out = buf.slice(0, n);
  // A short fade so the file never ends on a click.
  const fade = Math.min(out.length, Math.round(0.012 * SR));
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

function wav(samples, gain) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * gain * 32767))), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

/**
 * Paper tearing along a perforation: a short, soft rip. Filtered noise between two bands, from the dull body of the sheet
 * toward its crisper fibres as the tear runs, with an uneven grain and no hard clicks. Seeded, so every render is the same.
 */
function tear() {
  let seed = 20261226;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const LEN = Math.round(SR * 0.18);
  const run = 0.09;
  const noise = Float32Array.from({ length: LEN }, () => rnd() * 2 - 1);
  const dull = lowpass(highpass(noise, 500), 1500);
  const crisp = lowpass(lowpass(highpass(noise, 1500), 3200), 3200);
  // The grain: a new level every 7 ms, joined by straight lines so nothing clicks.
  const step = Math.round(SR * 0.007);
  const grain = Array.from({ length: Math.ceil(LEN / step) + 2 }, () => 0.45 + rnd() * 0.55);
  return dull.map((v, i) => {
    const t = i / SR;
    const along = Math.min(1, t / run);
    const g = grain[Math.floor(i / step)] + (grain[Math.floor(i / step) + 1] - grain[Math.floor(i / step)]) * ((i % step) / step);
    const env = t < run ? Math.sin(Math.min(1, t / 0.025) * Math.PI / 2) : Math.exp(-(t - run) / 0.016);
    return (v * (1 - 0.6 * along) + crisp[i] * (0.35 + 0.65 * along)) * g * env;
  });
}

function highpass(buf, freq) {
  const low = lowpass(buf, freq);
  return buf.map((v, i) => v - low[i]);
}

const root = path.join(__dirname, '..', 'assets', 'sounds');
const rendered = {};
let peak = 0;
for (const [id, st] of Object.entries(PACKS)) {
  rendered[id] = {};
  for (const [event, ev] of Object.entries(EVENTS)) {
    const buf = trim(render(st, ev));
    rendered[id][event] = buf;
    for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
  }
}
// One gain for every file, so a pack's events keep the loudness the HTML gives them.
const gain = 0.85 / peak;
let bytes = 0;
for (const [id, events] of Object.entries(rendered)) {
  fs.mkdirSync(path.join(root, id), { recursive: true });
  for (const [event, buf] of Object.entries(events)) {
    const file = wav(buf, gain);
    fs.writeFileSync(path.join(root, id, `${event}.wav`), file);
    bytes += file.length;
  }
}
// The tear is the same in every pack, and as quiet as a touch: it is a small thing, not an event.
const loudness = (buf) => Math.sqrt(buf.reduce((sum, v) => sum + v * v, 0) / buf.length);
const ripped = trim(tear());
const topOf = ripped.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const touchTop = rendered.ripple.touch.reduce((m, v) => Math.max(m, Math.abs(v)), 0) * gain;
// 0.7: paper sits where ears and phone speakers are keenest, so at the same level it would still sound louder.
const tearGain = 0.7 * Math.min((loudness(rendered.ripple.touch) * gain) / loudness(ripped), touchTop / topOf);
const tearFile = wav(ripped, tearGain);
fs.writeFileSync(path.join(root, 'tear.wav'), tearFile);
bytes += tearFile.length;
console.log(`rendered ${Object.keys(rendered).length} packs x ${Object.keys(EVENTS).length} events, ${Math.round(bytes / 1024)} KB, gain ${gain.toFixed(2)}`);
