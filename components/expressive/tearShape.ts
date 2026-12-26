/**
 * The shape of the ticket stub while it tears. The paper is one sheet: the part the tear has passed bends away from the
 * perforation in a single even arc, keeping its length, flat and in one colour. Everything here runs on the UI
 * thread and has no React in it, so scripts/test-ticket-tear.js can check it. Distances are in points, and `u` runs along
 * the ticket from the end that comes loose first.
 */
export const STUB_H = 92; // design-exception: ticket stub height
export const BITE = 12; // design-exception: radius of the ticket's side bites
export const CORNER = 36; // design-exception: same corners as the pager
/** The width of one torn tooth. */
export const TOOTH = 6; // design-exception: perforation tooth
/** Room under and beside the stub for the hanging end, so nothing is cut off while it bends. */
export const HANG = 170; // design-exception: how far the torn end can hang
export const SIDE_ROOM = 14; // design-exception: room for the swinging end

const DROOP = 100; // design-exception: how far the free end hangs when the whole stub is loose
const BEND = 0.62; // design-exception: most the sheet turns, in radians
/** How deep each torn tooth is, repeated along the edge, so the tear looks torn and not cut. */
const TEETH = [0.6, 3, 1.4, 3.6, 0.4, 2.4, 1, 3.2];

export interface SheetPoint {
  x: number;
  y: number;
  /** How far the paper has turned here, in radians. */
  turn: number;
}

export function toothAt(i: number): number {
  'worklet';
  return TEETH[((i % TEETH.length) + TEETH.length) % TEETH.length];
}

/** The stops along the sheet where its outline is drawn: close together on the round ends, one per tooth between. */
export function sheetStops(width: number): number[] {
  // The big bottom corner is steepest at the end of the stub, the bite where it meets the top edge: each gets its own stops.
  const quarter = (i: number, n: number) => (i / n) * (Math.PI / 2);
  const round = [...Array.from({ length: 10 }, (_, i) => CORNER * (1 - Math.cos(quarter(i, 9)))), ...Array.from({ length: 8 }, (_, i) => BITE * Math.sin(quarter(i + 1, 8)))].sort((a, b) => a - b);
  const flat: number[] = [];
  for (let u = CORNER + TOOTH; u < width - CORNER - 1; u += TOOTH) flat.push(u);
  return [...round, ...flat, ...round.map((u) => width - u).reverse()];
}

/** Where a point of the sheet is once the tear has run `run` along it. `v` is the depth below the perforation. */
export function bend(u: number, v: number, run: number, width: number, flutter = 0): SheetPoint {
  'worklet';
  const loose = Math.max(0, Math.min(run, width) - u);
  const k = ((1 + flutter) * Math.min(BEND, (2 * DROOP) / width)) / width;
  const turn = k * loose;
  const x = loose > 0 ? u + loose - Math.sin(turn) / k : u;
  const y = loose > 0 ? (1 - Math.cos(turn)) / k : 0;
  return { x: x + v * Math.sin(turn), y: y + v * Math.cos(turn), turn };
}

function topAt(u: number, width: number): number {
  'worklet';
  const e = Math.min(u, width - u);
  return e < BITE ? Math.sqrt(Math.max(0, BITE * BITE - e * e)) : 0;
}
function bottomAt(u: number, width: number): number {
  'worklet';
  const e = Math.min(u, width - u);
  return e < CORNER ? STUB_H - CORNER + Math.sqrt(Math.max(0, CORNER * CORNER - (CORNER - e) * (CORNER - e))) : STUB_H;
}

function at(p: SheetPoint, width: number, side: number): string {
  'worklet';
  return `${(SIDE_ROOM + (side > 0 ? p.x : width - p.x)).toFixed(1)} ${p.y.toFixed(1)}`;
}

/** The sheet's outline. `side` 1: loose from the left end; -1: from the right. */
export function sheetPath(stops: number[], width: number, run: number, side: number, flutter = 0): string {
  'worklet';
  let d = '';
  for (let i = 0; i < stops.length; i++) {
    const u = stops[i];
    const torn = u < run && u > BITE && u < width - BITE ? toothAt(Math.round(u / TOOTH)) : 0;
    d += `${i === 0 ? 'M' : 'L'}${at(bend(u, topAt(u, width) + torn, run, width, flutter), width, side)}`;
  }
  for (let i = stops.length - 1; i >= 0; i--) d += `L${at(bend(stops[i], bottomAt(stops[i], width), run, width, flutter), width, side)}`;
  return `${d}Z`;
}

/** The teeth the tear leaves on the ticket: the other half of the same ragged edge. */
export function leftTeethPath(stops: number[], width: number, run: number, side: number): string {
  'worklet';
  let d = '';
  let last = 0;
  for (let i = 0; i < stops.length; i++) {
    const u = stops[i];
    if (u <= BITE || u >= width - BITE || u >= run) continue;
    const x = SIDE_ROOM + (side > 0 ? u : width - u);
    d += d === '' ? `M${x.toFixed(1)} -1L${x.toFixed(1)} ${toothAt(Math.round(u / TOOTH))}` : `L${x.toFixed(1)} ${toothAt(Math.round(u / TOOTH))}`;
    last = x;
  }
  return d === '' ? 'M0 0' : `${d}L${last.toFixed(1)} -1Z`;
}

/** A line across the sheet at `u`, `inset` from both edges: the rule between its two halves. */
export function acrossPath(u: number, width: number, run: number, side: number, inset: number, flutter = 0): string {
  'worklet';
  const a = bend(u, topAt(u, width) + inset, run, width, flutter);
  const b = bend(u, bottomAt(u, width) - inset, run, width, flutter);
  return `M${at(a, width, side)}L${at(b, width, side)}`;
}
