/** Where the last mouse right-click landed, so the menu it opens can appear there. Null after a finger press. */
export interface Point {
  x: number;
  y: number;
}

let last: Point | null = null;

export function noteRightClick(p: Point | null) {
  last = p;
}

export function rightClickPoint(): Point | null {
  return last;
}

/** Keeps a menu of `size` opened at `at` inside a window of `win`, with a margin. */
export function placeMenu(at: Point, size: { width: number; height: number }, win: { width: number; height: number }, margin = 8) {
  const clamp = (v: number, max: number) => Math.max(margin, Math.min(v, max - margin));
  return { left: clamp(at.x, win.width - size.width), top: clamp(at.y, win.height - size.height) };
}
