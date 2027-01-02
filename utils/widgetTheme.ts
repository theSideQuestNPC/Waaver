import { buildExpressiveRoles, dockInk, dockSelected, dockSurface, heroTileRoles, mixHex, roleCycle } from '../constants/expressivePalette';

type RoleInput = Parameters<typeof buildExpressiveRoles>[0];

/** One mode's colours for the home-screen widgets, by the names `WidgetTheme.kt` reads. */
export function widgetColors(input: RoleInput): Record<string, string> {
  const r = buildExpressiveRoles(input);
  const h = heroTileRoles(r);
  const sel = dockSelected(r);
  const done = roleCycle(r, 0);
  const sea = (amount: number) => mixHex(h.hero, h.heron, amount);
  return {
    paper: h.hero, ink: h.heron, acc: h.heroAcc,
    // The three rows of the sea in Waves, and the land behind it.
    r1: sea(0.14), r2: sea(0.28), r3: sea(0.45), far: sea(0.72),
    card: r.s2, cink: r.ink, water: mixHex(r.s2, r.a, input.dark ? 0.34 : 0.4), still: mixHex(r.s2, r.ink, 0.12),
    c: r.c, con: r.con, bg: r.bg,
    dock: dockSurface(r), dink: dockInk(r), sel: sel.bg, sink: sel.fg, selfill: mixHex(sel.bg, dockSurface(r), input.dark ? 0.24 : 0.6),
    done: done.bg, donei: done.fg, pill: r.pill, pillOn: r.pillOn, err: r.err, erro: r.errOn,
  };
}

/** The picked ride and landmark as path data, so the widgets draw the same ones as the app. */
export interface WidgetScene {
  /** In a 24 by 24 box: each path and whether it takes the ink or the paper. */
  ride: readonly (readonly [string, string])[];
  /** In a 24 by 32 box. */
  prop: { d: string; cut?: string };
}

/** Both modes go at once, so the widgets can follow the phone into the night with Waaver closed. */
export function widgetTheme(mode: 'light' | 'dark' | 'system', input: (dark: boolean) => RoleInput, scene?: (dark: boolean) => WidgetScene): string {
  return JSON.stringify({
    mode, light: widgetColors(input(false)), dark: widgetColors(input(true)),
    ...(scene ? { lightScene: scene(false), darkScene: scene(true) } : null),
  });
}
