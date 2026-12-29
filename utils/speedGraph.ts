import type { SpeedPoint } from './speedBars';

type XY = { x: number; y: number };

/** A smooth Bezier line through the points. Control points are held inside the plot, so a flat stretch stays flat. */
function smooth(p: XY[], top: number, floor: number): string {
  if (!p.length) return '';
  const held = (y: number) => Math.max(top, Math.min(floor, y));
  let d = `M${p[0].x} ${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i];
    const b = p[i];
    const c = p[i + 1];
    const e = p[i + 2] ?? c;
    d += `C${b.x + (c.x - a.x) / 6} ${held(b.y + (c.y - a.y) / 6)} ${c.x - (e.x - b.x) / 6} ${held(c.y - (e.y - b.y) / 6)} ${c.x} ${c.y}`;
  }
  return d;
}

/** The download line, its fill, the dashed upload line and the newest download point, scaled to the faster of the two. */
export function graphPaths(points: readonly SpeedPoint[], now: number, windowMs: number, width: number, height: number) {
  const inside = points.filter((p) => now - p.at <= windowMs && p.at <= now);
  const top = 5;
  const floor = height - 2;
  const peak = Math.max(1, ...inside.map((p) => Math.max(p.value, p.up ?? 0)));
  // Room on the right for the dot.
  const x = (at: number) => Math.round((1 - (now - at) / windowMs) * (width - 5) * 10) / 10;
  const y = (v: number) => Math.round((floor - (v / peak) * (floor - top)) * 10) / 10;
  const down = inside.map((p) => ({ x: x(p.at), y: y(p.value) }));
  const download = smooth(down, top, floor);
  const tip = down[down.length - 1];
  return {
    download: download || `M0 ${floor}H${width - 5}`,
    area: tip ? `${download}L${tip.x} ${height}L${down[0].x} ${height}Z` : '',
    upload: smooth(inside.map((p) => ({ x: x(p.at), y: y(p.up ?? 0) })), top, floor),
    tip,
  };
}
