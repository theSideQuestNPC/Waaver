/** Blocks sized by value, filling a box. Pure, so scripts/test-storage-map.js can check it. */
export interface Block {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Halves the list so both sides hold about the same total, cuts the box along its longer side in that ratio, and
 * repeats. `values` must be positive and largest first. Block areas are proportional to their values.
 */
export function treemap(values: readonly number[], width: number, height: number): Block[] {
  const out: Block[] = [];
  const cut = (from: number, to: number, x: number, y: number, w: number, h: number) => {
    if (to - from === 1) {
      out.push({ i: from, x, y, w, h });
      return;
    }
    let total = 0;
    for (let i = from; i < to; i++) total += values[i];
    let head = values[from];
    let mid = from + 1;
    while (mid < to - 1 && Math.abs(total / 2 - head - values[mid]) < Math.abs(total / 2 - head)) head += values[mid++];
    const share = head / total;
    if (w >= h) {
      cut(from, mid, x, y, w * share, h);
      cut(mid, to, x + w * share, y, w * (1 - share), h);
    } else {
      cut(from, mid, x, y, w, h * share);
      cut(mid, to, x, y + h * share, w, h * (1 - share));
    }
  };
  if (values.length && width > 0 && height > 0) cut(0, values.length, 0, 0, width, height);
  return out;
}

/** The most blocks drawn; anything after them is summed into one "more" block so no block is too small to tap. */
export const MAP_BLOCKS = 24;
