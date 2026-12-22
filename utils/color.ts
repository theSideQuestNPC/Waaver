/** Colour maths for the colour wheel. Pure: no React, no storage. Colours are #RRGGBB. */

export interface Hsv {
  /** 0 to 360. */
  h: number;
  /** 0 to 1. */
  s: number;
  /** 0 to 1. */
  v: number;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function hsvToHex({ h, s, v }: Hsv): string {
  const hh = (((h % 360) + 360) % 360) / 60;
  const ss = clamp01(s);
  const vv = clamp01(v);
  const c = vv * ss;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = vv - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) [r, g, b] = [c, x, 0];
  else if (hh < 2) [r, g, b] = [x, c, 0];
  else if (hh < 3) [r, g, b] = [0, c, x];
  else if (hh < 4) [r, g, b] = [0, x, c];
  else if (hh < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

/** #RRGGBB to hue, saturation and value. Anything that is not #RRGGBB reads as black. */
export function hexToHsv(hex: string): Hsv {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return { h: 0, s: 0, v: 0 };
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/** Scales a colour's saturation by `factor` (1 keeps it, above 1 is bolder, below 1 is softer). Greys stay grey. */
export function boldenHex(hex: string, factor: number): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex) || factor === 1) return hex;
  const { h, s, v } = hexToHsv(hex);
  return hsvToHex({ h, s: Math.max(0, Math.min(1, s * factor)), v });
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of #RRGGBB. */
export function luminance(hex: string): number {
  const h = hex.replace('#', '');
  return 0.2126 * channel(parseInt(h.slice(0, 2), 16)) + 0.7152 * channel(parseInt(h.slice(2, 4), 16)) + 0.0722 * channel(parseInt(h.slice(4, 6), 16));
}

/** WCAG contrast ratio of two #RRGGBB colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function blend(from: string, to: string, t: number): string {
  const f = from.replace('#', '');
  const g = to.replace('#', '');
  const ch = (i: number) => Math.round(parseInt(f.slice(i, i + 2), 16) + (parseInt(g.slice(i, i + 2), 16) - parseInt(f.slice(i, i + 2), 16)) * t);
  return `#${[0, 2, 4].map((i) => ch(i).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/**
 * The colour `fg` itself if it already reads on `bg` at `min`, otherwise `fg` pushed as little as needed toward black or
 * white (whichever reads better on `bg`), so its hue stays. Anything that is not #RRGGBB comes back unchanged.
 */
export function ensureContrast(fg: string, bg: string, min: number): string {
  const ok = /^#[0-9a-fA-F]{6}$/;
  if (!ok.test(fg) || !ok.test(bg) || contrastRatio(fg, bg) >= min) return fg;
  const black = hsvToHex({ h: 0, s: 0, v: 0 });
  const white = hsvToHex({ h: 0, s: 0, v: 1 });
  const target = contrastRatio(black, bg) >= contrastRatio(white, bg) ? black : white;
  if (contrastRatio(target, bg) < min) return target;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(blend(fg, target, mid), bg) >= min) hi = mid;
    else lo = mid;
  }
  return blend(fg, target, hi);
}
