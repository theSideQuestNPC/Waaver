/** The raw colours the colour wheel draws with. They are drawing inputs, not theme colours, so they live here. */

/** A hue at full strength, as a CSS colour string. */
export function hueCss(h: number): string {
  return `hsl(${Math.round(h)}, 100%, 50%)`;
}

export const WHEEL_WHITE = 'hsl(0, 0%, 100%)';
export const WHEEL_BLACK = 'hsl(0, 0%, 0%)';
