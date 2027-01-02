/**
 * The craft that can sail the Waves ticket, each in a 24-unit box with the water at about 18.4. Most look out at you from
 * the front. The sailboat, speedboat and helicopter only read from the side, nose to the right, the way they travel.
 *
 * One flat colour: a craft is ink shapes with `paper` cuts for detail, back to front. No greys and no second hue.
 */
import type { BoatId } from '../../utils/prefs/extras';

export type Tone = 'ink' | 'paper';
export type Layer = [d: string, tone: Tone];

export interface Boat {
  label: string;
  art: Layer[];
  /** Rotor blades: drawn with the art when still, and turned by `Craft` when it flies. */
  rotors?: { main: string; tail: string };
}

const n = (v: number) => Math.round(v * 100) / 100;
const dot = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z`;
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n(x + r)} ${y}H${n(x + w - r)}Q${n(x + w)} ${y} ${n(x + w)} ${n(y + r)}V${n(y + h - r)}Q${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}H${n(x + r)}Q${x} ${n(y + h)} ${x} ${n(y + h - r)}V${n(y + r)}Q${x} ${y} ${n(x + r)} ${y}Z`;

/** A front-on hull with the ferry's three scallops: `half` is half its width at the deck (`top`), `keel` half its width at the water. */
const hull = (top: number, half: number, keel: number): Layer => {
  const k = keel;
  const scallops =
    `C${n(12 + 0.8 * k)} 19 ${n(12 + 0.62 * k)} 18.1 ${n(12 + 0.5 * k)} 17C${n(12 + 0.37 * k)} 18.1 ${n(12 + 0.2 * k)} 19 12 19` +
    `C${n(12 - 0.2 * k)} 19 ${n(12 - 0.37 * k)} 18.1 ${n(12 - 0.5 * k)} 17C${n(12 - 0.62 * k)} 18.1 ${n(12 - 0.8 * k)} 19 ${n(12 - k)} 19`;
  return [`M${n(12 - half)} ${top}H${n(12 + half)}Q${n(12 + half - 0.2)} 16.6 ${n(12 + k)} 19${scallops}Q${n(12 - half + 0.2)} 16.6 ${n(12 - half)} ${top}Z`, 'ink'];
};

const FERRY = 'M9 1H15V4H18C19.1 4 20 4.9 20 6V10.6L21.3 11C21.9 11.2 22.2 11.8 22 12.4L20 19C18.4 19 17 18.1 16 17C15 18.1 13.6 19 12 19C10.4 19 9 18.1 8 17C7 18.1 5.6 19 4 19L2 12.4C1.8 11.8 2.1 11.2 2.7 11L4 10.6V6C4 4.9 4.9 4 6 4H9Z';

export const BOATS: Record<BoatId, Boat> = {
  ferry: {
    label: 'Ferry',
    art: [
      [`${FERRY}M6 6V9.9L12 8L18 9.9V6Z`, 'ink'],
      ['M6.4 6.6H17.6V7.4H6.4ZM7.4 8.2H16.6V8.9H7.4Z', 'paper'],
      [`${dot(8.4, 11.6, 0.9)}${dot(12, 11.4, 0.9)}${dot(15.6, 11.6, 0.9)}`, 'paper'],
      ['M4.6 12.6H19.4V13.4H4.6Z', 'paper'],
    ],
  },

  // From the side: a tall mainsail behind the mast, a jib ahead of it and a raised bow.
  sail: {
    label: 'Sailboat',
    art: [
      [box(10.7, 0.4, 0.9, 14.8, 0.3), 'ink'],
      ['M10.1 1.2C6.2 4.4 3.4 8.8 2.6 13.4H10.1Z', 'ink'],
      ['M12.2 3.4C14.4 7.4 17.4 11 21.2 13.4H12.2Z', 'ink'],
      ['M1.2 14.8H23L19.8 18.6Q19.2 19.2 18.2 19.2H6Q5 19.2 4.4 18.6Z', 'ink'],
      ['M3 16.3H21.7L21.1 17H3.6Z', 'paper'],
      ['M11.8 1.2L15.4 2.4L11.8 3.6Z', 'ink'],
      ['M14 4Q16.4 8.4 19.8 12H14Z', 'paper'],
    ],
  },

  // A beach ball: curved panels from a cap up and to the left, so you can see it roll.
  ball: {
    label: 'Beach ball',
    art: [
      [dot(12, 9.4, 8.4), 'ink'],
      // three panels between the cap and the rim
      ['M9.6 6C11.6 3 15 2.6 17 4C18.4 5.2 19 6.4 19.2 7.6C16 5.6 12.4 5.2 9.6 6Z', 'paper'],
      ['M9.6 6C14.2 7.4 16.8 11.2 16.8 15.4C15.6 16.4 14.2 16.9 12.8 17.1C13.2 12.8 12 8.8 9.6 6Z', 'paper'],
      ['M9.6 6C7.4 8.4 6.6 11.8 7.4 15.6C6 14.6 5 13 4.8 11C5.2 8.2 7 6.6 9.6 6Z', 'paper'],
      [dot(9.6, 6, 1.7), 'ink'],
    ],
  },

  // The tankwa of Lake Tana, Ethiopia: bundled papyrus with a high prow, and a paddler. From the side.
  tankwa: {
    label: 'Tankwa',
    art: [
      // paddler, arm and raised paddle
      [dot(9.8, 6.4, 1.9), 'ink'],
      ['M8.6 8.8Q9.8 8.2 11 8.8L12.6 15.8H7.4Z', 'ink'],
      ['M10.4 9.8L13.4 10.4L13 11.7L10.4 11.4Z', 'ink'],
      ['M14.4 4.6L15.5 5L12.4 13.4L11.3 13Z', 'ink'],
      ['M14.2 5Q13.8 1.6 16 1Q18 2.2 15.8 5.6Z', 'ink'],
      // hull
      ['M0.6 9.4C2.6 13.6 5.2 15.2 9 15.4H15.6C19 15 21.2 11.8 22.4 4.8C23.6 10.4 23 14.8 20.6 17.4Q18.8 19.2 15.6 19.2H7.8C4.2 19.2 1.6 15.8 0.6 9.4Z', 'ink'],
      // the reed seam and the lashings
      ['M3 15Q12 18.4 21.6 13.6L21.4 14.6Q12 19.4 3.6 16Z', 'paper'],
      ['M5.6 14.4H6.5L7.3 19.2H6.4Z', 'paper'],
      ['M16.6 15.2H17.5L16.9 19.2H16Z', 'paper'],
    ],
  },

  // The Sikorsky S-300 from the side, on floats: bubble cabin, open engine bay, thin boom, finned tail.
  heli: {
    label: 'Helicopter',
    art: [
      // tail boom, its brace, and the fins above and below
      ['M1.4 9.3L12 9.9V11.3L1.4 10.3Z', 'ink'],
      ['M5.4 10.2L10.6 13.6L10.2 14.2L4.6 10.2Z', 'ink'],
      ['M3.2 9.6L2.6 5.6H3.9L5.6 9.6Z', 'ink'],
      ['M3 10.2L2.2 13H3.4L4.8 10.3Z', 'ink'],
      // open engine bay
      ['M9.2 10H13V14.6H10.2ZM10.3 11.2H11.7V12H10.3ZM10.6 12.8H11.7V13.6H10.6Z', 'ink'],
      // mast and hub
      [box(13.3, 2.8, 0.9, 4.4, 0.2), 'ink'],
      [box(12.3, 3.6, 2.9, 0.9, 0.45), 'ink'],
      // the egg of a cabin, mostly glass, with one door frame
      ['M12.4 8.2C13.2 7 15 6.2 17.2 6.2C20.6 6.2 23.2 8.4 23.2 11.2C23.2 13.8 21 15.4 18 15.4H14.2C12.8 15.4 12 14.4 12 13V9.4C12 9 12.2 8.5 12.4 8.2Z', 'ink'],
      ['M17.4 7.3C20.2 7.5 22.1 9.1 22.1 11.2C22.1 12.8 20.8 13.8 19 13.9H14.6C13.8 13.9 13.3 13.3 13.3 12.4V9.6C13.3 8.4 15 7.3 17.4 7.3Z', 'paper'],
      [box(16.9, 7, 0.9, 7.2, 0.1), 'ink'],
      // struts and float
      ['M13.4 15L12.2 17.3H13.6L14.8 15Z', 'ink'],
      ['M18.6 15L19.8 17.3H21.2L20 15Z', 'ink'],
      ['M8.2 17H23Q24.1 17.2 23.5 18.2Q22.7 19.2 21 19.2H10Q8.2 19.2 8.2 17Z', 'ink'],
    ],
    rotors: { main: box(3.4, 2.3, 20.6, 0.8, 0.4), tail: box(1.05, 6.8, 0.8, 6, 0.4) },
  },

  // From the side: a pointed bow, a raked windscreen and an outboard motor at the stern.
  speed: {
    label: 'Speedboat',
    art: [
      // outboard: cowling and leg
      ['M0.4 9.8Q0.4 9 1.2 9H2.8Q3.6 9 3.6 9.8V12.6H0.4Z', 'ink'],
      [box(1.4, 12.4, 1.2, 6, 0.3), 'ink'],
      // windscreen
      ['M9.4 12.6L12.4 7.6H14.6L19 12.2Z', 'ink'],
      ['M11.8 11.4L13.2 8.9H14.1L16.6 11.6Z', 'paper'],
      [box(5.8, 10.4, 3, 2.6, 1), 'ink'],
      // hull
      ['M3.2 12.6H13L23.6 11.2C22.4 15.2 19 18.4 14 19.2H4.6Q3.4 19.2 3.2 17.8Z', 'ink'],
      ['M3.4 14.6L14 14.4L21.4 12.8L20 14.8L14.2 15.8H3.4Z', 'paper'],
      [dot(11.6, 9.4, 1.4), 'ink'],
      ['M10.2 11.2Q11.6 10.4 12.8 11.2L13 12.4H10Z', 'ink'],
      ['M6.4 15.8H15.6L15 16.6H6.8Z', 'paper'],
    ],
  },

  // Two crowned funnels, a row of round windows; the paddle wheels are drawn beside it.
  steam: {
    label: 'Steamer',
    art: [
      [box(7.8, 1.6, 2.8, 7, 0.3), 'ink'],
      [box(13.4, 1.6, 2.8, 7, 0.3), 'ink'],
      [box(7.2, 0.8, 4, 1.5, 0.5), 'ink'],
      [box(12.8, 0.8, 4, 1.5, 0.5), 'ink'],
      [box(5.4, 7.8, 13.2, 4.6, 1.4), 'ink'],
      [dot(8, 10.1, 1), 'paper'],
      [dot(12, 10.1, 1), 'paper'],
      [dot(16, 10.1, 1), 'paper'],
      hull(13, 8.2, 6.4),
    ],
  },

  // A bath duck looking straight at you.
  duck: {
    label: 'Duck',
    art: [
      ['M11.4 2.4C11.2 0.8 12.6 0 14.4 0.4C13.4 0.8 13 1.4 13.2 2.4Z', 'ink'],
      ['M2.4 14.6C2.4 11.6 4.2 10.2 6.4 11.4C7.8 10.6 9.6 10.2 12 10.2S16.2 10.6 17.6 11.4C19.8 10.2 21.6 11.6 21.6 14.6C21.6 17.8 17.4 19.4 12 19.4S2.4 17.8 2.4 14.6Z', 'ink'],
      [dot(12, 7.2, 5.6), 'ink'],
      [dot(9.6, 6, 1.3), 'paper'],
      [dot(14.4, 6, 1.3), 'paper'],
      [dot(9.8, 6.2, 0.55), 'ink'],
      [dot(14.2, 6.2, 0.55), 'ink'],
      ['M8.8 9Q9.8 7.8 12 7.8T15.2 9Q14 11 12 11T8.8 9Z', 'paper'],
      ['M9.8 9.2Q12 10 14.2 9.2Q13.2 9.9 12 9.9T9.8 9.2Z', 'ink'],
    ],
  },

  // ---- Earned vessels (medal rewards), all from the side, bow to the right. ----

  skiff: {
    label: 'Skiff',
    art: [
      [box(9.4, 3.2, 0.8, 10.8, 0.3), 'ink'],
      ['M10.2 3.6L16.8 5.8L10.2 8Z', 'ink'],
      ['M14.8 7.6L16 8.4L11 15L9.8 14.2Z', 'ink'],
      ['M1.8 13H22.6L19.4 18.2Q18.8 19.2 17.6 19.2H6.4Q5.2 19.2 4.6 18.2Z', 'ink'],
      ['M4.2 14.8H20.6L20 15.7H4.8Z', 'paper'],
    ],
  },

  trawler: {
    label: 'Cargo trawler',
    art: [
      // net gantry at the stern, its boom and the full net
      ['M2.8 12.6L6 2.4H7.4L10.6 12.6H9.1L6.7 5L4.3 12.6Z', 'ink'],
      ['M6.8 2.6L12.6 7.6L12 8.4L6.2 3.5Z', 'ink'],
      [box(11.9, 7.8, 0.5, 2.4, 0.1), 'ink'],
      ['M12.1 9.6C14.2 10.6 14 13 12.1 13S10 10.6 12.1 9.6Z', 'ink'],
      // wheelhouse
      [box(14.8, 7, 5.6, 6, 0.8), 'ink'],
      [box(15.7, 8.2, 1.7, 1.7, 0.3), 'paper'],
      [box(18, 8.2, 1.7, 1.7, 0.3), 'paper'],
      [box(17.3, 3.6, 0.7, 3.6, 0.2), 'ink'],
      ['M1.2 12.6H23.2L20.8 18.2Q20.3 19.2 19 19.2H4.8Q3.5 19.2 3.1 18.2Z', 'ink'],
      ['M3 15.2H21.9L21.5 16.1H3.4Z', 'paper'],
    ],
  },

  clipper: {
    label: 'Clipper',
    art: [
      [box(5.2, 2, 0.6, 12, 0.2), 'ink'],
      [box(11.4, 0, 0.6, 14, 0.2), 'ink'],
      [box(17.2, 2.4, 0.6, 11.6, 0.2), 'ink'],
      // billowed square sails on three masts
      ['M2.8 3.4H8.2Q9.4 5.1 8.2 6.8H2.8Q4 5.1 2.8 3.4Z', 'ink'],
      ['M2.4 7.6H8.6Q10 9.9 8.6 12.2H2.4Q3.8 9.9 2.4 7.6Z', 'ink'],
      ['M9.2 1.4H14.2Q15.4 3.2 14.2 5H9.2Q10.4 3.2 9.2 1.4Z', 'ink'],
      ['M8.8 5.9H14.8Q16.4 8.9 14.8 11.9H8.8Q10.4 8.9 8.8 5.9Z', 'ink'],
      ['M15.6 3.8H19.6Q20.8 5.5 19.6 7.2H15.6Q16.8 5.5 15.6 3.8Z', 'ink'],
      ['M15.4 8H20Q21.4 10.1 20 12.2H15.4Q16.8 10.1 15.4 8Z', 'ink'],
      // hull with its bowsprit
      ['M0.8 13.4H19.6L23.8 11.4L20.8 17.4Q19.8 19.2 17.8 19.2H6Q2.8 19.2 0.8 13.4Z', 'ink'],
      ['M2.6 15H20.4L20 15.9H3Z', 'paper'],
    ],
  },

  icebreaker: {
    label: 'Icebreaker',
    art: [
      [box(6.6, 1.8, 3.2, 4.2, 0.4), 'ink'],
      [box(6.6, 3, 3.2, 0.8, 0.1), 'paper'],
      [box(11.8, 0.6, 0.7, 5.4, 0.2), 'ink'],
      [box(10.8, 1.8, 2.7, 0.7, 0.2), 'ink'],
      [box(4.4, 5.6, 10, 6, 0.8), 'ink'],
      [box(5.5, 6.9, 1.4, 1.5, 0.2), 'paper'],
      [box(7.7, 6.9, 1.4, 1.5, 0.2), 'paper'],
      [box(9.9, 6.9, 1.4, 1.5, 0.2), 'paper'],
      [box(12.1, 6.9, 1.4, 1.5, 0.2), 'paper'],
      // heavy hull with a raked bow that rides up onto the ice
      ['M1 11.2H16.6L23.6 9.8L18.8 19.2H4Q2.4 19.2 2 17.6Z', 'ink'],
      ['M14.6 12.4H16.4L14 17.6H12.2Z', 'paper'],
      ['M18 12.2H19.8L17.2 17.6H15.4Z', 'paper'],
      ['M20.2 19.4L21.8 16L22.6 17.4L23.4 16.4L24 19.4Z', 'ink'],
    ],
  },

  dreadnought: {
    label: 'Dreadnought',
    art: [
      // tripod mast with its lookout, two funnels
      [box(13.8, 1, 0.7, 9.4, 0.2), 'ink'],
      [box(12.7, 2.4, 2.9, 1.3, 0.5), 'ink'],
      [box(9, 5.4, 1.8, 5, 0.3), 'ink'],
      [box(11.4, 5.4, 1.8, 5, 0.3), 'ink'],
      // superstructure and the raised gun
      [box(8, 10, 8.4, 3.6, 0.4), 'ink'],
      [box(9, 11.2, 1.2, 1, 0.2), 'paper'],
      [box(11.2, 11.2, 1.2, 1, 0.2), 'paper'],
      [box(13.4, 11.2, 1.2, 1, 0.2), 'paper'],
      [box(14.6, 8.6, 2.4, 1.6, 0.8), 'ink'],
      [box(16.6, 9, 2.8, 0.7, 0.2), 'ink'],
      // turrets fore and aft
      ['M17.2 13.4Q17.2 10.8 19.4 10.8T21.6 13.4Z', 'ink'],
      [box(20.8, 11.2, 3.2, 0.7, 0.2), 'ink'],
      ['M2.4 13.4Q2.4 10.8 4.6 10.8T6.8 13.4Z', 'ink'],
      [box(0, 11.2, 3.2, 0.7, 0.2), 'ink'],
      ['M0.4 13H20L23.9 12.2L21.2 18.2Q20.7 19.2 19.4 19.2H3.6Q2.3 19.2 1.8 18.2Z', 'ink'],
      ['M2.2 15.4H22L21.6 16.3H2.6Z', 'paper'],
    ],
  },

  // ---- Jet ski, then what crosses snow and sand. All from the side, nose to the right. ----

  // Under the sea.
  minisub: {
    label: 'Mini sub',
    art: [
      // periscope and tower
      [box(13, 0.8, 1.1, 4.4, 0.3), 'ink'],
      [box(13, 0.8, 3.4, 1.1, 0.4), 'ink'],
      [box(8.8, 4.6, 7, 5, 1.6), 'ink'],
      // the long round hull and its screw
      [box(3.2, 8, 20.4, 10.4, 5.2), 'ink'],
      [box(1.6, 12.6, 2.2, 1.2, 0.4), 'ink'],
      ['M2 13.2C0.2 11.6 0 9.4 1.2 8.8C2.6 9.2 2.8 11.6 2 13.2C2.8 14.8 2.6 17.2 1.2 17.6C0 17 0.2 14.8 2 13.2Z', 'ink'],
      // three big portholes, each a pane with a glint
      [`${dot(8.4, 13.2, 2.1)}${dot(13.4, 13.2, 2.1)}${dot(18.4, 13.2, 2.1)}`, 'paper'],
      [`${dot(8.4, 13.2, 1.3)}${dot(13.4, 13.2, 1.3)}${dot(18.4, 13.2, 1.3)}`, 'ink'],
      [`${dot(8.9, 12.7, 0.4)}${dot(13.9, 12.7, 0.4)}${dot(18.9, 12.7, 0.4)}`, 'paper'],
    ],
  },
  bathy: {
    label: 'Diving bell',
    art: [
      // the cable it hangs from
      [box(11.5, 0, 1, 4.4, 0.3), 'ink'],
      [dot(12, 3.4, 1.4), 'ink'],
      ['M4.6 16.4V11.4C4.6 6.8 7.8 4 12 4S19.4 6.8 19.4 11.4V16.4Z', 'ink'],
      // one barred window
      [dot(12, 10.6, 3.8), 'paper'],
      [box(11.6, 6.8, 0.8, 7.6, 0.2), 'ink'],
      [box(8.2, 10.2, 7.6, 0.8, 0.2), 'ink'],
      // the weighted rim with its rivets, and air bubbling up
      [box(3.2, 15.8, 17.6, 2.4, 0.8), 'ink'],
      [`${dot(6, 17, 0.5)}${dot(10, 17, 0.5)}${dot(14, 17, 0.5)}${dot(18, 17, 0.5)}`, 'paper'],
      [box(6, 17.8, 2.2, 1.6, 0.3), 'ink'],
      [box(15.8, 17.8, 2.2, 1.6, 0.3), 'ink'],
      [`${dot(21.4, 7.6, 1.1)}${dot(22.6, 4.4, 0.7)}${dot(21.6, 2, 0.45)}`, 'ink'],
    ],
  },
  manta: {
    label: 'Manta ray',
    art: [
      // head-on: wide wings swept up, two horns, and the whip of its tail
      ['M12 8C14.4 8 16 9 17.2 10.2C19.6 10 22.2 8.4 23.8 5.4C23.6 11 20.6 14.8 16 15.6C14.8 16.8 13.4 17.4 12 17.4S9.2 16.8 8 15.6C3.4 14.8 0.4 11 0.2 5.4C1.8 8.4 4.4 10 6.8 10.2C8 9 9.6 8 12 8Z', 'ink'],
      ['M8.6 9.4Q7.4 5.8 9.6 3.8Q9.2 6.4 11 8.4ZM15.4 9.4Q16.6 5.8 14.4 3.8Q14.8 6.4 13 8.4Z', 'ink'],
      ['M11.5 17H12.5L12.2 20H11.8Z', 'ink'],
      [`${dot(9.2, 11, 0.9)}${dot(14.8, 11, 0.9)}`, 'paper'],
      ['M9.4 13.2Q12 14.4 14.6 13.2Q12 16.4 9.4 13.2Z', 'paper'],
      ['M2.6 9.6Q5 12.4 8 12.8L7.8 13.6Q4.6 13 2.6 9.6ZM21.4 9.6Q19 12.4 16 12.8L16.2 13.6Q19.4 13 21.4 9.6Z', 'paper'],
    ],
  },
  // Over the clouds.
  plane: {
    label: 'Plane',
    art: [
      ['M2.6 11.4L0.6 4.4H3.8L7.4 9.6H19.6Q23.6 10.4 23.6 12.4T19.6 15H6Q3 14 2.6 11.4Z', 'ink'],
      ['M9.6 12.6H15.4L9.4 20H6.6Z', 'ink'],
      ['M1 11.6h6v1.6H1Z', 'ink'],
      [`${dot(10.6, 11.4, 0.8)}${dot(13.4, 11.4, 0.8)}${dot(16.2, 11.4, 0.8)}${dot(20, 11.6, 1.1)}`, 'paper'],
      [box(8, 13.4, 2.2, 1.4, 0.6), 'ink'],
      [box(15, 13.6, 2.2, 1.4, 0.6), 'ink'],
      ['M0.8 12.4H4V13.4H0.8Z', 'paper'],
    ],
  },
  blimp: {
    label: 'Blimp',
    art: [
      ['M23.6 9Q21 2.4 12.6 2.6Q5.4 2.8 3.6 7L0.6 3.2V14.8L3.6 11Q5.4 15.2 12.6 15.4Q21 15.6 23.6 9Z', 'ink'],
      [box(9.6, 15, 7.4, 3.4, 1.4), 'ink'],
      ['M5 8.4h17.6v1.2H5Z', 'paper'],
      [`${dot(11.6, 16.7, 0.7)}${dot(14.8, 16.7, 0.7)}`, 'paper'],
      ['M2.8 3.6L0.6 1.4L1.4 6.6ZM2.8 14.4L0.6 16.6L1.4 11.4Z', 'ink'],
      [`${dot(10.4, 16.8, 0.9)}${dot(13.4, 16.8, 0.9)}`, 'paper'],
    ],
  },
  // Neon city.
  jet: {
    label: 'Hover jet',
    art: [
      ['M24 13L14 8.6H9.4L5.4 3.4H2.6L4.2 9.8L2 11V16H17Z', 'ink'],
      ['M8.6 13.6H15L7 19.4H3.6Z', 'ink'],
      ['M13.4 10h3.4l3.4 2.2h-6.8Z', 'paper'],
      ['M0 11.6h1.6v1H0ZM0 14h1.6v1H0Z', 'ink'],
      ['M4.4 9.6H9.6L11.2 11H4.6Z', 'paper'],
      ['M21.4 12.2l1.6 0.6v1.4l-1.6 0.6Z', 'paper'],
    ],
  },
  lightbike: {
    label: 'Light cycle',
    art: [
      [`${dot(5.4, 14.6, 4.6)}${dot(18.6, 14.6, 4.6)}`, 'ink'],
      [`${dot(5.4, 14.6, 2.6)}${dot(18.6, 14.6, 2.6)}`, 'paper'],
      ['M5 13.6L8 9.4L12.6 10.4L15.4 6.6L18.4 6.4L21.6 11L16 14.8H9Z', 'ink'],
      [`${dot(13.4, 4.6, 2)}M8.6 9.6Q9.6 6.4 12.6 6.8L15.4 9L12.6 10.4Z`, 'ink'],
      ['M8.4 12.2h9l-1 1h-8Z', 'paper'],
      [box(11.6, 2.6, 3.6, 1.6, 0.8), 'ink'],
      ['M18.2 6.2L20.6 4.4L21.4 5.4L19 7.4Z', 'ink'],
    ],
  },
  // Out in space.
  starship: {
    label: 'Starship',
    art: [
      ['M24 12Q19 7.4 12 8L7 3H3.6L5.6 9.4L2.6 10.4V13.6L5.6 14.6L3.6 21H7L12 16Q19 16.6 24 12Z', 'ink'],
      [dot(17, 12, 1.7), 'paper'],
      ['M7 11.4h6v1.2H7Z', 'paper'],
      ['M0 11h1.8v2H0Z', 'ink'],
      ['M3.6 10.4L0.4 9.6V14.4L3.6 13.6Z', 'ink'],
      [dot(17, 12, 0.7), 'paper'],
    ],
  },
  shuttle: {
    label: 'Shuttle',
    art: [
      ['M23.6 14.2Q22 10 17 10H8L3.4 2.8H1.4V16.6H20Q23 16 23.6 14.2Z', 'ink'],
      ['M5 14.6H13L4 19.4H1.4V16Z', 'ink'],
      ['M18 11.4h2.6l1.6 2H18Z', 'paper'],
      [`${dot(10, 12.6, 0.8)}${dot(13, 12.6, 0.8)}`, 'paper'],
      [box(8.6, 6.2, 6.4, 1.2, 0.4), 'paper'],
      ['M2 9.4L0.6 8.6V16.4L2 15.6Z', 'ink'],
    ],
  },
  saucer: {
    label: 'Alien ship',
    art: [
      ['M7 10Q7 4 12 4T17 10Z', 'ink'],
      [dot(12, 7.8, 1.5), 'paper'],
      ['M0.4 12.6Q4 8.8 12 8.8T23.6 12.6Q20 16.4 12 16.4T0.4 12.6Z', 'ink'],
      [`${dot(5.6, 12.6, 0.9)}${dot(12, 12.8, 0.9)}${dot(18.4, 12.6, 0.9)}`, 'paper'],
      ['M7.4 16L5.6 19.4H7.4L9 16.4ZM16.6 16L18.4 19.4H16.6L15 16.4Z', 'ink'],
      [`${dot(8.4, 13.4, 0.9)}${dot(12, 13.6, 0.9)}${dot(15.6, 13.4, 0.9)}`, 'paper'],
      ['M12 4V1.4', 'ink'],
    ],
  },
  jetski: {
    label: 'Jet ski',
    art: [
      // rider leaning on the bars
      [dot(9.6, 4.8, 2), 'ink'],
      ['M7.6 7.4Q9.6 6.6 11.2 7.6L12.4 12.4H8Z', 'ink'],
      ['M10.6 8L14.4 9.2L13.8 10.4L10.4 9.8Z', 'ink'],
      ['M13.6 14L12.8 8.2L14.6 7.8L16 14Z', 'ink'],
      [box(5, 11.8, 7.4, 2.6, 1), 'ink'],
      ['M2 14H12L15 11.2H17.4L23.4 14Q22 18.6 18 19.2H4.6Q2.6 19.2 2 14Z', 'ink'],
      ['M3.4 15.6H21.4L20.4 16.6H3.8Z', 'paper'],
    ],
  },

  sled: {
    label: 'Sled',
    art: [
      // a strapped parcel
      [box(5.6, 5.8, 9, 6.4, 1.2), 'ink'],
      [box(9.6, 5.8, 1, 6.4, 0.1), 'paper'],
      [box(5.6, 8.4, 9, 1, 0.1), 'paper'],
      ['M10.1 5.8Q7 2.6 8.4 2.2Q10 2 10.1 5.8Q10.2 2 11.8 2.2Q13.2 2.6 10.1 5.8Z', 'ink'],
      [box(2.4, 12, 16, 2.2, 0.9), 'ink'],
      ['M4.6 14H6V17.6H4.6ZM14.4 14H15.8V17.6H14.4Z', 'ink'],
      ['M1.4 17.4H18.4Q21.2 17.4 21.2 14.8Q21.2 13.6 19.8 13.6V12Q23 12 23 15Q23 19.2 18.4 19.2H1.4Z', 'ink'],
    ],
  },

  snowboard: {
    label: 'Snowboard',
    art: [
      [dot(13.2, 4, 2.2), 'ink'],
      [box(13.6, 3.3, 2, 1, 0.4), 'paper'],
      ['M9.8 7Q11.8 6 13.8 6.8L14.6 11.8H10.2Z', 'ink'],
      ['M13.8 7.4L19 9.6L18.4 10.8L13.2 8.8ZM10.2 7.4L5.8 5.6L6.4 4.4L11 6.4Z', 'ink'],
      ['M10.2 11.2H12.6L10.8 17H8.8ZM12.6 11.2H14.6L16.6 17H14.6Z', 'ink'],
      ['M0.8 15.4Q2 17 4.4 17H19Q22 16.8 23.2 15Q23.6 18.2 21 19Q20 19.2 18 19.2H5Q1.4 19.2 0.8 15.4Z', 'ink'],
    ],
  },

  snowmobile: {
    label: 'Snowmobile',
    art: [
      // windscreen, body, rear track with its wheels, front ski
      ['M14.4 9L16.4 5.2L18.4 5.8L16.2 9.8Z', 'ink'],
      [box(5, 9.6, 7, 2.4, 1), 'ink'],
      ['M2.6 15.4L4.2 11.4H11.6L14 8.6H16.6L22 13.4Q22.6 15.4 20 15.4Z', 'ink'],
      [dot(20, 13, 0.8), 'paper'],
      ['M2.8 14.8H11.4Q13.6 14.8 13.6 17T11.4 19.2H2.8Q0.6 19.2 0.6 17T2.8 14.8Z', 'ink'],
      [dot(3.8, 17, 1), 'paper'],
      [dot(10.2, 17, 1), 'paper'],
      ['M16.6 14.4H18.4L20 18H18.4Z', 'ink'],
      ['M14.8 17.8H22Q23.2 17.8 23.2 15.8L24 16.2Q24.2 19.2 21.8 19.2H14.8Z', 'ink'],
    ],
  },

  buggy: {
    label: 'Buggy',
    art: [
      // whip flag, roll cage, rider
      [box(3, 2.6, 0.6, 8, 0.2), 'ink'],
      ['M3.6 2.8L8 4.2L3.6 5.6Z', 'ink'],
      ['M7.4 12.2L10 5.6H15.4L18.8 12.2H17L14.4 7.2H11L9.2 12.2Z', 'ink'],
      [dot(12.4, 9.4, 1.7), 'ink'],
      ['M2 11.6H20.6L23.2 14.4H2Z', 'ink'],
      [dot(5.6, 16, 3.3), 'ink'],
      [dot(18.4, 16, 3.3), 'ink'],
      [dot(5.6, 16, 1.2), 'paper'],
      [dot(18.4, 16, 1.2), 'paper'],
    ],
  },

  scooter: {
    label: 'Scooter',
    art: [
      // a deck on two wheels, a tall stem and the bar across the top
      [box(4, 13.6, 14, 1.8, 0.8), 'ink'],
      [box(16.4, 3.6, 1.6, 11, 0.7), 'ink'],
      [box(14.6, 3, 4.8, 1.6, 0.7), 'ink'],
      [dot(5.4, 17.6, 3), 'ink'],
      [dot(5.4, 17.6, 1.2), 'paper'],
      [dot(17.2, 17.6, 3), 'ink'],
      [dot(17.2, 17.6, 1.2), 'paper'],
    ],
  },

  logcart: {
    label: 'Log cart',
    art: [
      // a bed of logs on two big wheels, with a pole to pull it
      [box(3, 8.4, 15, 6, 0.8), 'ink'],
      [dot(6.2, 7.2, 1.7), 'paper'],
      [dot(10.4, 7.2, 1.7), 'paper'],
      [dot(14.6, 7.2, 1.7), 'paper'],
      [box(17.6, 10, 4.4, 1.4, 0.6), 'ink'],
      [dot(7, 17.2, 3.4), 'ink'],
      [dot(7, 17.2, 1.2), 'paper'],
      [dot(15, 17.2, 3.4), 'ink'],
      [dot(15, 17.2, 1.2), 'paper'],
    ],
  },

  bike: {
    label: 'Bicycle',
    art: [
      // two spoked wheels, the frame, the rider and a basket
      [dot(5, 14.8, 4.4), 'ink'],
      [dot(19, 14.8, 4.4), 'ink'],
      [dot(5, 14.8, 3.1), 'paper'],
      [dot(19, 14.8, 3.1), 'paper'],
      [dot(5, 14.8, 0.9), 'ink'],
      [dot(19, 14.8, 0.9), 'ink'],
      ['M4.6 14.4L9 9.4H15.6L19.4 14.4L18.6 15L15.4 11L12.4 15.4H11L9.4 10.8L5.4 15.2ZM10.2 10.4L11.8 13.8L14.2 10.4Z', 'ink'],
      ['M14.8 9.8L14.2 7H16.6V8H15.4L15.8 9.8Z', 'ink'],
      [box(7.6, 8, 3.4, 1.1, 0.5), 'ink'],
      [box(16.6, 8.4, 3.6, 2.6, 0.5), 'ink'],
      [dot(11.8, 2.6, 2), 'ink'],
      ['M8.4 8.2Q9 4.8 11.6 5Q13 5.4 13.8 6.8L16 7.4L15.6 8.6L12.8 8L11.8 7L11 9L13 11.4L12 14.4L10.8 14L11.4 11.8L9 10Z', 'ink'],
    ],
  },

  sandboard: {
    label: 'Sandboard',
    art: [
      [dot(12.4, 5.4, 2.1), 'ink'],
      // a scarf streaming behind
      ['M10.6 5.6Q6.4 6.4 3 3.8Q5.4 9 10.8 7.8Z', 'ink'],
      ['M10.6 8H14.2L15.2 13H11Z', 'ink'],
      ['M13.8 8.6L18.6 10.8L18 12L13.4 10.2ZM11 8.6L7.2 11L6.4 10L10.4 7.4Z', 'ink'],
      ['M11 12.4H13.2L10.4 15L11.6 17.6H9.6L8 14.8ZM13.2 12.4H15.4L17.4 14.8L16.6 17.6H14.6L15.2 15Z', 'ink'],
      ['M0.8 16Q2.4 17.6 4 17.6H19.6Q22 17.6 23.4 16Q23.4 19.2 20 19.2H3.4Q1 19.2 0.8 16Z', 'ink'],
    ],
  },

  rover: {
    label: 'Rover',
    art: [
      // solar wing, mast and camera
      ['M1.6 6.8H14.6L16 9.4H3Z', 'ink'],
      ['M5.6 6.8H6.3L7.5 9.4H6.8ZM10 6.8H10.7L11.9 9.4H11.2Z', 'paper'],
      [box(8.6, 9, 0.8, 2, 0.2), 'ink'],
      [box(18, 4.4, 0.9, 6.6, 0.3), 'ink'],
      [box(16.4, 1.8, 4.4, 3, 0.8), 'ink'],
      [dot(19.2, 3.3, 0.8), 'paper'],
      [box(2.6, 10.6, 18.4, 4, 1.2), 'ink'],
      [dot(4.8, 16.6, 2.6), 'ink'],
      [dot(12, 16.6, 2.6), 'ink'],
      [dot(19.2, 16.6, 2.6), 'ink'],
      [dot(4.8, 16.6, 0.9), 'paper'],
      [dot(12, 16.6, 0.9), 'paper'],
      [dot(19.2, 16.6, 0.9), 'paper'],
    ],
  },

  windrunner: {
    label: 'Windrunners',
    art: [
      ['M23.4 11.6L18.6 9.4C16.4 4 11 1 4.4 2.2C7.4 3.8 9 6 9.4 8.6C5.6 8.2 2.6 9.8 0.6 13.4C4.6 12.4 8.6 13 11.6 14.6L9 19.4H12.4L15.2 15.8C18.4 15.6 21.4 14.2 23.4 11.6Z', 'ink'],
      ['M15.6 4.4L17.4 0.6L18.4 3.2L22 2.4L19.4 5.4Z', 'ink'],
      ['M18.2 10.6L23 11.4L19 12.2Z', 'paper'],
      [`M12 5.6C8.6 4.6 5.4 4.8 2.8 6.2C5.6 6 8.8 6.4 11.8 8Z`, 'paper'],
      [dot(17.6, 9, 0.9), 'ink'],
      [dot(17.6, 9, 0.4), 'paper'],
    ],
  },

  cloudrail: {
    label: 'Cloudrail',
    art: [
      [box(1.4, 14.6, 21.4, 2.8, 1), 'ink'],
      [box(2.6, 8.6, 7.2, 6.2, 1.4), 'ink'],
      [box(10.4, 6.8, 11.6, 8, 1.8), 'ink'],
      [box(11.8, 8, 3, 2.6, 0.6), 'paper'],
      [box(15.8, 8, 4.4, 2.6, 0.6), 'paper'],
      [box(3.8, 10, 4.4, 2.8, 0.6), 'paper'],
      [box(9.4, 5.6, 12.4, 0.9, 0.3), 'ink'],
      [dot(5.6, 17.6, 2), 'ink'],
      [dot(12.6, 17.6, 2), 'ink'],
      [dot(17.6, 17.6, 2), 'ink'],
      [dot(5.6, 17.6, 0.8), 'paper'],
      [dot(12.6, 17.6, 0.8), 'paper'],
      [dot(17.6, 17.6, 0.8), 'paper'],
    ],
  },

  skywhale: {
    label: 'Skywhales',
    art: [
      ['M23.6 11.6C23.6 6.6 19.6 4.4 14.6 4.6C10 4.8 7.6 7.8 6.2 10.6C5 10 4.2 8.8 4.2 6.6C3 8 1.6 8 .4 6.8C.4 9.2 1.4 10.8 2.6 11.2C2 13.4 2.8 15.4 5 15.6C7 18 10.6 19.4 15.4 19.2C20.6 19 23.6 16 23.6 11.6Z', 'ink'],
      ['M9.6 18.6L7.6 21.6H10L12 19.2ZM16.4 18.6L18 21.6H15.6L14.4 19Z', 'ink'],
      ['M13.4 4.8C12.6 3 10.8 2.4 9.4 3.4C11 3.2 12 4 12.8 5.2ZM13.6 4.8C14.6 3 16.4 2.4 17.8 3.4C16.2 3.2 15.2 4 14.4 5.2Z', 'ink'],
      ['M9.4 15.4Q15.6 17 21.6 13.6Q20 16 16.6 16.8Q12.4 17.6 9.4 15.4ZM11.6 12Q12.6 15.6 16.4 15.6Q13.8 14.2 13.4 11.6Z', 'paper'],
      [dot(19.4, 10.4, 1), 'ink'],
      [dot(19.4, 10.4, 0.45), 'paper'],
    ],
  },

  breezeboard: {
    label: 'Breezeboards',
    art: [
      ['M23.4 13.4C19 10.4 12.4 9.4 4 10.2C1.6 10.4 0.2 11.6 0.4 12.6C2.4 14.8 8.4 16.2 15.4 15.8C19.6 15.6 22.4 14.8 23.4 13.4Z', 'ink'],
      ['M1.4 13.4Q12 16.4 23 13.8V15.2Q12 17.8 1.6 14.8Z', 'ink'],
      ['M5 11.6Q12.4 10.2 19.6 11.8Q12.6 11.4 5.4 12.4Z', 'paper'],
      ['M4.6 16.6h14.8l-1.6 1.6H6.4Z', 'paper'],
    ],
  },

  shardrunner: {
    label: 'Shardrunners',
    art: [
      // a land yacht under a sail cut from one crystal
      [box(10.2, 0.6, 0.8, 14, 0.3), 'ink'],
      ['M11.4 0.8L19.8 8.4L16.8 13.4H11.4Z', 'ink'],
      ['M12.2 3L16.6 8L12.2 9.2ZM12.4 12.4L16.8 9.4L15.8 12.4Z', 'paper'],
      ['M9.8 3.4L4.4 12.8H9.8Z', 'ink'],
      ['M2 14.2H19L23.8 13L20.6 16.6H4Z', 'ink'],
      [`${dot(6, 17, 2.4)}${dot(17.4, 17, 2.4)}`, 'ink'],
      [`${dot(6, 17, 0.9)}${dot(17.4, 17, 0.9)}`, 'paper'],
    ],
  },

  prismrail: {
    label: 'Prismrail',
    art: [
      // a bullet train with a prism on its roof
      ['M6 6.6L8.6 1.6L11.2 6.6Z', 'ink'],
      ['M8.6 3.2L10 5.8H8.6Z', 'paper'],
      ['M1.4 7.6Q1.4 6.4 2.6 6.4H14Q19.4 6.6 22.6 12.2Q23.8 14.4 22.6 15.6Q22 16.2 20.8 16.2H1.4Z', 'ink'],
      [`${box(3.2, 8.4, 3.2, 3, 0.6)}${box(7.6, 8.4, 3.2, 3, 0.6)}${box(12, 8.4, 3.2, 3, 0.6)}`, 'paper'],
      ['M16.4 8.4Q19 9 20.8 11.8H16.4Z', 'paper'],
      ['M1.4 13H22.6V13.9H1.4Z', 'paper'],
      [`${dot(4.6, 17.6, 1.7)}${dot(9, 17.6, 1.7)}${dot(15.4, 17.6, 1.7)}${dot(19.8, 17.6, 1.7)}`, 'ink'],
      [`${dot(4.6, 17.6, 0.6)}${dot(9, 17.6, 0.6)}${dot(15.4, 17.6, 0.6)}${dot(19.8, 17.6, 0.6)}`, 'paper'],
    ],
  },

  glowglider: {
    label: 'Glowgliders',
    art: [
      // a hang glider: one faceted wing, the pilot lying under it
      ['M0.4 9L13.4 1L23.6 7Q19.4 6.2 16.8 7.8Q14.4 6.8 12 8.6Q9.4 7 6.8 8.4Q4.2 7.6 0.4 9Z', 'ink'],
      ['M13.4 2.6L12.2 7.4L11.2 7.2ZM14 2.8L19 6.2L17.6 6.4Z', 'paper'],
      ['M12.2 8L7.8 14.4L8.8 14.8L13 8.6ZM13 8.2L17 14.4L16 14.8L12.2 8.8Z', 'ink'],
      [box(7.4, 14.2, 10.2, 0.9, 0.4), 'ink'],
      [dot(17.8, 12.6, 1.8), 'ink'],
      ['M5.6 15.8Q10 13.4 16.4 13.2L16.8 15.8Q11 16.2 6.6 17.8Z', 'ink'],
      [`${dot(2, 13.4, 0.7)}${dot(21.6, 16.6, 0.7)}${dot(3.6, 18, 0.45)}`, 'ink'],
    ],
  },

  crystalcart: {
    label: 'Crystal Carts',
    art: [
      // a mine cart heaped with crystals
      ['M4.6 10L5.4 4.6L7.6 2.8L9.4 5L9.2 10ZM9.8 10V3L12.2 0.4L14.6 3V10ZM15 10L15.4 5.4L17.6 3.6L19.6 5.4L19 10Z', 'ink'],
      ['M7.5 4L7.8 9.4H6.8ZM12.2 1.8L13 9.4H11.8ZM17.5 4.8L17 9.4H16.2Z', 'paper'],
      ['M2.4 10H21.6L19.2 16.6H4.8Z', 'ink'],
      [box(1.4, 9.2, 21.2, 1.9, 0.7), 'ink'],
      ['M4.4 12.8H19.6L19.3 13.7H4.7Z', 'paper'],
      [`${dot(7.2, 17, 2.4)}${dot(16.8, 17, 2.4)}`, 'ink'],
      [`${dot(7.2, 17, 0.9)}${dot(16.8, 17, 0.9)}`, 'paper'],
    ],
  },

  emberstrider: {
    label: 'Emberstriders',
    art: [
      ['M1 17.8L7 15.6C7 11.6 9.6 8.4 13.6 8.4C14.4 5.8 17 4.4 19.6 5L21.6 7L23.6 7.4L21.6 8.8C21.4 11.6 19.2 13.4 16.6 13.4L16 17.8H13.6L13.6 14.2H10L9.6 17.8H7.4L7.4 15.8L3.8 17.4Z', 'ink'],
      ['M11 8.4L11.8 5.4L13.4 8ZM14 8L15.6 5.2L16.6 8.6Z', 'ink'],
      ['M4 17H9L8.2 18.6H4.6ZM12 17H16.4L15.6 18.6H12.4Z', 'ink'],
      ['M11.4 11.4Q13.6 10 16 10.8L15.4 11.6Q13.6 11.2 12 12.2ZM8.6 12.6L10.4 13.8L9 14.2L11 15.4L8.2 14.6Z', 'paper'],
      [dot(19.4, 7.6, 0.8), 'ink'],
      [dot(19.4, 7.6, 0.36), 'paper'],
    ],
  },

  ashrail: {
    label: 'Ashrail',
    art: [
      [box(1.4, 15.4, 21.2, 2.8, 1), 'ink'],
      [box(2.6, 9, 7, 6.4, 1.2), 'ink'],
      [box(10.4, 6.6, 11.6, 8.8, 1.6), 'ink'],
      [box(6.2, 2.6, 2.6, 6.6, 0.5), 'ink'],
      [box(6.8, 1.6, 4.2, 1.4, 0.5), 'ink'],
      [box(12, 8, 3.4, 2.8, 0.5), 'paper'],
      [box(16.2, 8, 4.2, 2.8, 0.5), 'paper'],
      [dot(5.8, 18.4, 2.2), 'ink'],
      [dot(12.4, 18.4, 2.2), 'ink'],
      [dot(17.8, 18.4, 2.2), 'ink'],
      [dot(5.8, 18.4, 0.9), 'paper'],
      [dot(12.4, 18.4, 0.9), 'paper'],
      [dot(17.8, 18.4, 0.9), 'paper'],
      [dot(22.2, 12.8, 1.1), 'ink'],
      [dot(22.2, 12.8, 0.5), 'paper'],
    ],
  },

  cinderwing: {
    label: 'Cinderwings',
    art: [
      ['M23.2 10.6L18.4 8.6C16 4.4 10.6 2.2 4.6 3.2C7.4 4.6 8.8 6.4 9.2 8.6C5.4 8.2 2.4 9.6 0.4 12.6C4.4 11.8 8.2 12.4 11 13.8L8.6 18.6H12L14.6 15C17.8 14.8 20.8 13.4 23.2 10.6Z', 'ink'],
      ['M9.6 13.6L4.6 19.4L6.4 15.8L2.6 17.8L5.4 13.8Z', 'ink'],
      ['M13.6 6.4L15.4 3.6L15.8 6.4ZM17.6 5.6L20.4 3.8L18.8 6.8Z', 'paper'],
      [dot(17.6, 8.2, 0.9), 'ink'],
      [dot(17.6, 8.2, 0.4), 'paper'],
    ],
  },

  magmarover: {
    label: 'Magma Rovers',
    art: [
      [box(4, 8.6, 15.4, 5.6, 1.6), 'ink'],
      ['M6.4 8.4L8.6 5H15.6L18 8.6Z', 'ink'],
      [box(9.2, 5.8, 4.4, 2.8, 0.6), 'paper'],
      ['M1.6 13.4H21.4L20.4 15.4H2.6Z', 'ink'],
      [dot(6.4, 16.6, 3.4), 'ink'],
      [dot(17.6, 16.6, 3.4), 'ink'],
      [dot(6.4, 16.6, 1.4), 'paper'],
      [dot(17.6, 16.6, 1.4), 'paper'],
      [dot(20.6, 10.6, 1.1), 'ink'],
      [dot(20.6, 10.6, 0.5), 'paper'],
    ],
  },
};
