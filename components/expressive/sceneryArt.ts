/**
 * What fills each world around the ride and its landmark: trees, hills, rocks and wildlife. Path data and where it
 * stands, no React and no hex. Pals and landmarks are drawn again small wherever one fits.
 */
import type { EnvId, PalId, PropId } from '../../utils/stats/gear';
import type { AccentKey } from './sceneArt';

export interface Shape {
  w: number;
  h: number;
  d: string;
  cut?: string;
}

export const SHAPES = {
  pine: { w: 12, h: 22, d: 'M6 0L9 6H7.8L11 12H9.4L12 18H7V22H5V18H0L2.6 12H1L4.2 6H3Z', cut: 'M6 3L7 5.4H5ZM3.4 11.2L6 9L8.6 11.2L6 10.2ZM2.6 17.2L6 14.8L9.4 17.2L6 16Z' },
  spruce: { w: 12, h: 30, d: 'M6 0L8.6 6H7.4L10 12H8.6L11.2 18H9.4L12 24.6H7V30H5V24.6H0L2.6 18H0.8L3.4 12H2L4.6 6H3.6Z', cut: 'M6 2L6.8 4.6H5.2ZM3.8 11.4L6 9.4L8.2 11.4L6 10.4ZM3 17.4L6 15.2L9 17.4L6 16.2ZM2.4 23.4L6 21L9.6 23.4L6 22.2Z' },
  oak: { w: 16, h: 20, d: 'M7 20V13Q1 14 1.4 9Q0 5 4 4Q5 0 9 .6Q13 0 13.6 4Q17 6 15 10Q15 14 9 13V20Z', cut: 'M5 7Q6.6 4.6 9 4.6Q6.8 5.8 5.8 7.6Z' },
  birch: { w: 14, h: 24, d: 'M5.4 24L6 14Q2.4 12.6 1 9Q0.6 4.6 4.4 3Q5 0.4 8 .2Q11.6 0 12.4 3.4Q15.4 5.4 14 9.6Q12.8 12.6 8.8 14L9.2 24Z', cut: 'M6.4 16H8V17.2H6.4ZM6.6 19.4H8.2V20.6H6.6ZM5.8 21.6H7.2V22.8H5.8ZM4.4 7.6Q7 6.4 10.2 7.6L10 8.5Q7 7.6 4.6 8.5Z' },
  willow: { w: 22, h: 24, d: 'M8 24Q9 19 9.4 15L5.6 16.4Q4 20.2 3.4 24H1.8Q3.4 19.6 5.4 17.6L3.4 15.8Q0.6 12.6 3.4 8.4Q5.4 2.8 10.6 2.4Q16.4 1.8 18.6 7.6Q20.6 12.4 17.4 15.6L19.4 17.8Q20.6 20.4 21 24H19.8Q19.4 20.4 18 17.4L16.2 15.8L12.6 15.4Q12.6 19.4 14 24Z', cut: 'M7 8Q9 5.4 11 8.4Q9 7.4 7.8 9.4ZM12.6 10.4Q14.4 7 16.6 8.6Q15 9 14 11.4ZM10.6 12.6Q11 16 10 19.6L9.2 19.4Q10 16 9.8 12.8Z' },
  blossom: { w: 18, h: 20, d: 'M8 20L8.2 12Q4.2 12.4 2.2 9.6Q0.6 6.4 3.2 3.4Q4.4 0.6 8 .6Q12 .2 14 3.2Q17.2 4.6 16.6 8.6Q16.4 12 11.8 12.4L12 20ZM6.6 20L7.6 21.4H8.4L9.4 20Z', cut: 'M6 5.4a1 1 0 1 0 2 0a1 1 0 1 0-2 0ZM11 7.4a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0-1.8 0ZM8.4 9.6a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0-1.6 0ZM12.8 4.6a0.7 0.7 0 1 0 1.4 0a0.7 0.7 0 1 0-1.4 0Z' },
  bush: { w: 14, h: 7, d: 'M0 7Q0 3 3 3.6Q4 0 7.4 1Q11 0 11.4 3.6Q14 3.4 14 7Z' },
  fern: { w: 20, h: 12, d: 'M1 12Q1.6 8 4 6Q5.4 2 10 1.2Q14.6 2 16 6Q18.4 8 19 12Q15 9 10 9.4Q5 9 1 12Z', cut: 'M10 2.4V9.2H9.4V2.4ZM6.6 3.6L8.4 8L7.8 8.6L6 4ZM13.4 3.6L14 4L12.2 8.6L11.6 8Z' },
  flower: { w: 8, h: 12, d: 'M3.6 12L3.8 6.6Q1.4 6.2 1.2 4.2Q3 3 4 4.6Q5 3 6.8 4.2Q6.6 6.2 4.2 6.6L4.4 12ZM2 9.4Q0.4 9 0 7.8Q1.8 7.8 2.6 9.2ZM6 9.4Q7.6 9 8 7.8Q6.2 7.8 5.4 9.2Z' },
  mountain: { w: 40, h: 20, d: 'M0 20L12 5L17 10L25 0L40 20Z', cut: 'M25 0L21.4 4.6L23.6 4L25.2 6L27 4.4L28.6 4.8ZM12 5L9.6 8L11.6 7.4L12.8 9L14 7.2Z' },
  island: { w: 30, h: 14, d: 'M0 14Q8 8 15 9T30 14ZM13 9.4Q13.4 5 15.4 2.6L16.4 3Q14.8 5.6 14.8 9.4ZM16 3Q13 .4 10.2 3Q13.4 2.4 16 3ZM16 3Q19 0 22.4 2Q18.8 2 16 3ZM16 3Q19.6 2.8 20.8 6.4Q18.4 4 16 3Z' },
  yacht: { w: 14, h: 14, d: 'M6.6 0V10H1.6ZM7.6 2.6L12.8 10H7.6ZM0 11H14L11.6 14H2.4Z' },
  raft: { w: 24, h: 10, d: 'M1 7.6H23L21 10H3ZM4 7.4V4.8H5.2V7.4ZM9 7.4V4.8H10.2V7.4ZM14 7.4V4.8H15.2V7.4ZM19 7.4V4.8H20.2V7.4ZM4.6 4.8V1.2H5.6V4.8Z' },
  shoal: { w: 20, h: 8, d: 'M1 4L4.6 1.4L5.4 3.4L8 3.8L5.4 4.4L4.6 6.6ZM10 2L12.6 0.2L13.2 1.8L15.2 2.2L13.2 2.8L12.6 4.4ZM11.6 6.6L14.6 4.8L15.2 6.2L17.4 6.4L15.2 7L14.6 8Z' },
  rock: { w: 16, h: 8, d: 'M0 8L3 3L6 4L9 0L13 4L16 8Z', cut: 'M9 .8L7.6 4L9.2 3.2Z' },
  boulder: { w: 18, h: 10, d: 'M0 10L2.4 4.6L5.6 5.4L8.4 1L12.6 0.6L15.4 3.6L18 10Z', cut: 'M12.6 1.4L11 5L13.4 4.2ZM5.6 6L4.6 8.6L6.6 7.6Z' },
  spire: { w: 14, h: 30, d: 'M1 30L3.4 16L4.6 17.4L6.4 4L8 0L9.6 6L10.6 5.2L12.4 18L14 30Z', cut: 'M8 2L7.2 12L8.4 10.6ZM4.4 21L5.6 17.4L6 21.6ZM10.4 23L11.6 19L12 24Z' },
  crag: { w: 20, h: 16, d: 'M0 16L3 8L6 9.6L9 2.6L12 6L14 5L16 10.4L20 16Z', cut: 'M9 4L7.4 8L9.6 7.2ZM14 6L13 8.6L15 8.4ZM4 11L5.6 13.8L3.4 14.2ZM12 9L13.2 13L11.4 12.4Z' },
  hoodoo: { w: 10, h: 22, d: 'M3 22L3.8 12L2.4 10.4L2 6.4L3.2 4L3.8 1L6.2 1L7 3.8L8.2 6.4L7.6 10.4L6.4 12L7 22Z', cut: 'M3.4 7H7.8V7.8H3.4ZM3 10.6H7V11.3H3ZM2.8 3.8H7V4.4H2.8ZM3.4 14H7V14.6H3.4ZM3.4 17.6H6.6V18.2H3.4Z' },
  dune: { w: 60, h: 12, d: 'M0 12Q10 2 24 7Q36-2 60 12Z', cut: 'M8 9.2Q16 5.8 24 8.6Q16 7.2 8 9.2ZM34 7.2Q42 3.2 52 8.4Q42 5.6 34 7.2Z' },
  mesa: { w: 30, h: 14, d: 'M0 14L3 6H9L11 14ZM11 14L15 1H23L26 8L30 14Z', cut: 'M15.6 4H22.6V5H15.2ZM4 8.4H9.8V9.1H4ZM13.4 9H25.4V9.8H13.4ZM2.4 11.6H10.4V12.3H2.4ZM12.6 12H27V12.7H12.6Z' },
  cliff: { w: 26, h: 18, d: 'M0 18L2 7L7 4L9 8L13 0L18 2.4L20 10L26 18Z', cut: 'M13 1L11.6 6L13.4 5Z' },
  glacier: { w: 34, h: 18, d: 'M0 18L4 11L9 12.4L15 3L20 6.6L24 4.6L28 12L34 18Z', cut: 'M15 4L12.4 10L15.4 8.6L17 11.4ZM9 12.6L7.4 15.8L9.8 14.4ZM24 5.6L22 10L24.6 8.8Z' },
  houses: { w: 26, h: 14, d: 'M0 14V7L4 3L8 7V14ZM9 14V2H15V14ZM16 14V8L21 4L26 8V14Z', cut: 'M3 8h2v2h-2ZM10.6 4h1.2v1.6h-1.2ZM12.8 7h1.2v1.6h-1.2ZM10.6 10h1.2v1.6h-1.2ZM20 9h2v2h-2Z' },
  sheep: { w: 16, h: 12, d: 'M2 7Q0 5 2.4 3.6Q3 1 5.8 1.8Q7.6 0 9.6 1.6Q12.4 1 12.6 3.4L14 3Q16.4 3.6 15.8 6L13.4 6.6Q13 9 11 8.8V12H9.8V9H6V12H4.8V8.8Q2 9.4 2 7Z', cut: 'M13.8 4.2h.9v.9h-.9Z' },
  cow: { w: 20, h: 13, d: 'M1 4Q2 2.6 4 3H13Q14 .6 15.6 1.4L16.4 .2L17 1.8L19.6 3Q20.4 6 18 6.6L15.4 6.4V13H14V9H7V13H5.6V8.6L3.4 8V13H2V6Q0 7 .4 10H0Q-.4 5 1 4Z', cut: 'M5 4.2Q8 3.4 9 5.2Q7.6 7 5.6 6.2ZM11 6Q12.4 5.4 13 6.8Q11.8 8 10.8 7.2ZM17 3h1v1h-1Z' },
  deer: { w: 17, h: 18, d: 'M2 9Q3 8 5 8.4H10L11.6 6L11.4 4L10 3.6L8.6 1.4L9.3 1L10.4 2.6V0H11.2V2.4L12 3.4L13 2.2V.4H13.8V2.4L15.4 1.2L15.8 1.8L14 3.6L14.4 4.4L17 5.8L16.6 7L13.6 7L12.6 9Q13 11 11.8 12V18H10.6V13L9 12.6H6L5 18H3.8L4.2 12L3 11V18H1.8V10Q0 10 .6 8Z', cut: 'M14 5h.9v.9h-.9Z' },
  camel: { w: 22, h: 17, d: 'M3 9Q4 6 6 6.6Q8 1.6 10.6 6Q12.6 3 14.4 7L16.2 7.4L17.4 2.6Q18 .6 20 1.4L22 3L21.4 4.4L19.4 4.2L18.6 9Q17.6 11 15 11V17H13.8V11.6H7.6L7 17H5.8V11L4.6 10.6L4 17H2.8V11Q1.4 12 1 14H.4Q.4 10 3 9Z', cut: 'M7.4 8.2Q10.4 6.8 13.2 8.2L12.8 9.2Q10.4 8.2 7.8 9.2ZM19.6 2h.8v.8h-.8Z' },
  gator: { w: 36, h: 9, d: 'M0 9Q3 6.4 8 6L9.4 3.8L11 5.8L13 3.4L14.8 5.6L16.8 3.6L18.6 5.8L23 6Q23.4 2 26 2.2Q28.2 2.4 28.6 4.8L33.6 5.4Q36 6.2 35.4 9Z', cut: 'M25 3.8a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0ZM26.8 7.2L28 8.4L29.2 7.2L30.4 8.4L31.6 7.2L32.8 8.4L34.4 6.8L34.4 7.4L32.8 9L31.6 7.8L30.4 9L29.2 7.8L28 9L26.8 7.8ZM33 6h.9v.7H33Z' },
  heron: { w: 14, h: 20, d: 'M5.6 20L6.4 13.6Q2 13.6 0 15.4Q2 10 7 9.4Q9 9.2 9.6 8Q7.6 6 8 3.6Q8.4 .6 11 1L14 2.6L11 2.8Q9.8 3.4 10 4.6Q12.4 7.6 11 11Q10 13.4 7.6 13.8L8.6 17L10.4 20H9.2L7.6 17.2L6.8 20Z', cut: 'M10.4 1.9h.8v.8h-.8Z' },
  cypress: { w: 22, h: 28, d: 'M8 28Q10 22 10 12L4 11Q0 9 3 7Q2 3 7 3.6Q9 0 13 1.4Q17 .6 18 4Q23 4.6 20.6 8Q22 11 17 11L12 12Q12 22 16 28L12.6 26L11 28L9.6 26ZM3 10L3.6 16L4.4 11ZM6 11L6.4 19L7.4 11.4ZM16.4 11L17 17L18 11ZM19.4 10L20 14L20.6 9.6Z' },
  turtle: { w: 20, h: 10, d: 'M0 8Q0 7 2 7H18Q20 7 20 8.4T18 10H2Q0 10 0 8ZM4 7Q5 2 9.4 2T14 6L15 4.6Q17.6 3.6 17.6 5.8L15 7Z', cut: 'M7 6L8.4 3.6H10.6L12 6ZM16.2 4.8h.8v.8h-.8ZM2 8.2h5v.6H2Z' },
  seal: { w: 20, h: 11, d: 'M0 11L2.4 9L1 6.6L4.4 8.4Q7 5 11 5Q12 1 15.4 1.4Q18 2 18.4 4.4L20 5.4L18 6.8Q18 10 13 11Z', cut: 'M15.6 3.4h1v1h-1ZM11 9Q13 8 14.6 10.2L13 10Z' },
  dragonfly: { w: 12, h: 7, d: 'M1 3.2H10Q12 3.6 10 4.2H1ZM7.6 3.4Q4 -1 5.6 .2Q8 1 8.4 3.4ZM8.6 3.4Q10 -1 11.4 .6Q11.6 2.4 9 3.6ZM7.6 4Q4.4 8 5.8 6.8Q8 6 8.4 4Z' },
  hills: { w: 40, h: 12, d: 'M0 12Q8 0 18 6Q28 -2 40 12Z' },
  cumulus: { w: 30, h: 12, d: 'M2 12Q-1 7 4 7Q4 2 10 3Q14 -2 19 2Q25 1 25 6Q31 6 29 12Z' },
  wisp: { w: 34, h: 8, d: 'M0 5Q2 2 6 2.6Q9 0.4 13 2.4Q17 0 21 2.4Q26 1 29 3Q32 2.6 34 5Q30 4 27 5.4Q22 4.4 18 5.6Q13 4.4 9 5.6Q4 4.6 0 5Z' },
  kelp: { w: 9, h: 24, d: 'M3 24Q0 18 3 14Q6 10 3 5.6Q1.6 2.6 4 0Q7 3 5.6 6Q9.6 11 5.8 15.4Q3.4 19 5.4 24Z', cut: 'M4.2 2Q5.2 4 4.4 6Q7 10.6 4.4 15Q3 18.6 4.4 22H3.8Q2.6 18.6 3.8 15Q6.2 10.6 3.8 6Q4.6 4 4.2 2Z' },
  seagrass: { w: 16, h: 14, d: 'M1 14Q1.6 8 0.6 4Q2.4 7 3.4 14ZM4.6 14Q5.6 6 4.6 0Q7 6 7.4 14ZM9 14Q10 7.6 12 3.4Q11.4 8.4 11.8 14ZM13.4 14Q14 10 16 8Q15 10.8 15.4 14Z' },
  coral: { w: 18, h: 16, d: 'M6 16Q5.6 11.6 3 10.4Q0.6 9.4 0.6 6.6L1.8 3.6L2.8 3.8L2.4 6.8Q3 8.4 5.4 8.4L4.2 4L5.4 3.6L7.4 8.6L8.4 10Q8.4 6 7.4 3.4L8.6 3.2Q9.8 6.4 9.8 10Q11.4 8 11.6 5L12.8 4.8L13.4 8.6L12.4 10.6Q14.4 9.6 15 7L16.2 7.4Q16 10.6 12.4 12.6Q12 14 12 16Z', cut: 'M1.3 5.3a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0-1.1 0ZM4.4 5.7a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0-1.1 0ZM7.9 5.1a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0-1.1 0ZM12 6.5a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0-1.1 0ZM15 8.1a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0-1.1 0ZM10.1 13.1a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0-1.1 0ZM6.9 14.1a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0-1.1 0Z' },
  sparkle: { w: 8, h: 8, d: 'M2 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z' },
  birds: { w: 22, h: 9, d: 'M0 4Q3 0 5.6 3.4Q8 0 11 3.6Q8 2.4 5.6 5.4Q3 2.6 0 4ZM12 7Q14 4.4 16 6.6Q18 4.4 22 6.6Q18 5.8 16 8.6Q14 6 12 7Z' },
  crystal: { w: 16, h: 26, d: 'M8 0L12 8L10 18H14L12 26H4L2 18H6L4 8Z', cut: 'M8 2L9 8L8 14L7 8ZM6 20H10V21.4H6ZM5.2 9.4L6 9.2L6.8 17H6ZM10.8 9.2L11.6 9.6L10 17H9.2ZM8 15.4L8.6 19H7.4Z' },
  shard: { w: 10, h: 12, d: 'M3.4 12L1 6L3.4 2.4L4.6 6.4L5.6 0L8 5L9 4.4L9.4 12Z', cut: 'M5.6 1.6L6.4 5.4L5.6 6.6ZM2.8 4.4L3.6 9.6H3ZM7.8 6L8.4 10.4H7.8Z' },
  pool: { w: 30, h: 5, d: 'M0 3Q3 0.6 7.5 1.6Q12 0 16.5 1.6Q21 0.4 25.5 1.6Q29 1.2 30 3Q26 4.6 21 4Q16.5 5.2 12 4.2Q7 5.2 3 4Z' },
  fall: { w: 6, h: 28, d: 'M0.6 0H5.4C5 9 5.8 16 5.2 24L4.4 28H1.6L0.8 24C0.2 16 1 9 0.6 0Z', cut: 'M2 4V10H2.6V4ZM3.6 12V20H4.2V12Z' },
  skyislet: { w: 36, h: 20, d: 'M0 8Q6 3 12 5L13 1.4L15.6 4.4L19 0L22 4.4L25 2L27 5.6Q31 4.4 36 8L31 10.6L26 12.6L22 16.6L18 13.4L13 16.6L8 13L3.6 11.6Z', cut: 'M6 7.4Q12 5.8 18 6.4Q24 5.8 30 7.6L29 8.6Q24 7 18 7.6Q12 7 7 8.6ZM16 13L18 11L20 13L18 15Z' },
  vine: { w: 12, h: 20, d: 'M2 0Q4 4 2.6 8Q5 12 3.4 16Q5.2 18 4.4 20H3.6Q4.4 18 2.6 16Q4.2 12 1.6 8Q3.4 4 1.2 0ZM8 0Q9.4 5 8.4 9Q10 13 8.8 17Q10 18.6 9.4 20H8.6Q9.2 18.6 8 17Q9.2 13 7.6 9Q8.6 5 7.2 0Z' },
  prism: { w: 14, h: 18, d: 'M7 0L13 16L7 18L1 16Z', cut: 'M7 2L11 14.6L7 16L7 2Z' },
  glass: { w: 12, h: 24, d: 'M5.4 24L4 12L0.4 9.4L4.6 8.4L6 0L7.6 8L11.6 9.6L8 12L6.6 24Z', cut: 'M6 2L5.6 10L6.8 10.6Z' },
  obsidian: { w: 16, h: 26, d: 'M2 26L4.4 10L3 5.6L6.4 8L8.6 0L10.6 7.4L12.4 4.8L13.4 11L14 26Z', cut: 'M8.6 2L8 12L9 10.4ZM5 12L4.6 22H5.6Z' },
  basalt: { w: 20, h: 14, d: 'M0 14L0 7H4V4H8V7H11V2H15V6H18V9H20V14Z', cut: 'M1.4 8.4H3.4V9.2H1.4ZM8.2 5H9.6V5.8H8.2ZM12.4 3.4H14V4.2H12.4ZM16.4 7.4H17.6V8.2H16.4Z' },
  stalk: { w: 12, h: 20, d: 'M5.6 20Q6 14 5.4 10L2 8L2.4 3.6L5.6 5L5.4 0H6.6L6.4 5.4L9.6 3.8L10 8.2L6.6 10Q7.4 14 7 20Z' },
} satisfies Record<string, Shape>;

export type ArtRef = keyof typeof SHAPES | `pal:${PalId}` | `prop:${PropId}`;
/** -1 is haze on the horizon, 0 is far and faded, 1 is solid; an accent name paints it that colour. */
export type Tone = -1 | 0 | 1 | AccentKey;
/** What, x in a tile `TILE` wide, its height, where its foot is, and its tone. */
export type Item = [art: ArtRef, x: number, h: number, foot: number, tone: Tone];
/** A row repeated all the way across: the shapes in turn, so far apart, with heights that vary. */
export interface Line { arts: ArtRef[]; tones: Tone[]; step: number; h: number; vary: number; foot: number }

/** The scatter repeats this often, so a wide screen is as full as a phone. */
export const TILE = 340;

export interface Scenery {
  /** Dense rows behind the ride. */
  lines?: Line[];
  /** Behind the ride, standing on the far ridge. */
  far: Item[];
  /** In front of everything, low down. */
  near: Item[];
  /** In the sky, drifting. */
  sky?: Item[];
}

const BIRDS: Item[] = [['birds', 48, 7, 12, 0], ['birds', 130, 5, 8, 0], ['birds', 212, 6, 14, 0]];

export const SCENERY: Record<EnvId, Scenery> = {
  day: {
    lines: [
      { arts: ['hills'], tones: [-1], step: 46, h: 17, vary: 6, foot: 29 },
      { arts: ['wisp'], tones: [-1], step: 74, h: 8, vary: 3, foot: 20 },
      { arts: ['yacht', 'island', 'raft', 'island', 'yacht', 'boulder'], tones: [0], step: 57, h: 12, vary: 5, foot: 31 },
    ],
    far: [['island', 22, 18, 30, 0], ['yacht', 78, 15, 30, 1], ['shoal', 120, 7, 32, 0], ['raft', 168, 10, 31, 0], ['island', 214, 13, 30, 0], ['yacht', 268, 12, 29, 0], ['boulder', 318, 7, 31, 1]],
    near: [['pal:dolphin', 30, 12, 60, 0], ['boulder', 92, 8, 64, 1], ['shoal', 136, 8, 58, 0], ['raft', 178, 11, 63, 1], ['pal:dolphin', 232, 10, 57, 0], ['boulder', 288, 6, 66, 1], ['shoal', 318, 6, 61, 0]],
    sky: [...BIRDS, ['wisp', 282, 9, 10, -1], ['wisp', 14, 7, 20, 0]],
  },
  night: {
    lines: [
      { arts: ['cliff', 'hills'], tones: [-1], step: 42, h: 19, vary: 8, foot: 29 },
      { arts: ['houses', 'cliff', 'houses'], tones: [0], step: 63, h: 13, vary: 6, foot: 31 },
      { arts: ['spire'], tones: [-1], step: 96, h: 26, vary: 8, foot: 30 },
    ],
    far: [['houses', 18, 15, 30, 1], ['spire', 62, 22, 30, 0], ['yacht', 104, 13, 29, 0], ['houses', 148, 12, 30, 0], ['spire', 204, 18, 30, 0], ['island', 246, 13, 29, 0], ['houses', 298, 14, 30, 1]],
    near: [['pal:jelly', 30, 12, 62, 0], ['boulder', 86, 7, 65, 1], ['spire', 132, 22, 66, 1], ['pal:jelly', 176, 9, 56, 0], ['raft', 224, 9, 63, 0], ['boulder', 268, 8, 66, 1], ['spire', 310, 17, 66, 1]],
    sky: [['birds', 70, 5, 10, -1], ['sparkle', 24, 4, 12, -1], ['sparkle', 156, 3, 8, -1], ['sparkle', 252, 4, 16, -1], ['wisp', 196, 6, 12, -1]],
  },
  sunset: {
    lines: [
      { arts: ['mesa', 'hills'], tones: [-1], step: 40, h: 22, vary: 8, foot: 29 },
      { arts: ['hills', 'island'], tones: [0], step: 64, h: 12, vary: 5, foot: 31 },
      { arts: ['hoodoo'], tones: [-1], step: 98, h: 18, vary: 8, foot: 31 },
    ],
    far: [['yacht', 26, 15, 30, 1], ['island', 74, 15, 30, 0], ['hoodoo', 120, 15, 31, 1], ['raft', 168, 10, 31, 0], ['yacht', 212, 11, 29, 0], ['island', 262, 13, 30, 0], ['boulder', 316, 8, 31, 1]],
    near: [['pal:whale', 58, 13, 63, 0], ['boulder', 128, 8, 66, 1], ['shoal', 172, 8, 59, 0], ['raft', 224, 10, 64, 1], ['pal:dolphin', 290, 10, 58, 0]],
    sky: [...BIRDS, ['wisp', 36, 8, 9, 0], ['wisp', 190, 7, 18, 0], ['birds', 246, 5, 15, 0]],
  },
  storm: {
    lines: [
      { arts: ['cliff'], tones: [-1], step: 30, h: 25, vary: 11, foot: 29 },
      { arts: ['cliff', 'rock', 'crag'], tones: [0], step: 52, h: 15, vary: 7, foot: 32 },
      { arts: ['yacht', 'raft'], tones: [-1], step: 118, h: 10, vary: 4, foot: 30 },
    ],
    far: [['rock', 22, 14, 32, 1], ['crag', 54, 13, 32, 0], ['rock', 96, 10, 32, 0], ['yacht', 146, 12, 29, 0], ['raft', 196, 9, 30, 1], ['crag', 236, 15, 32, 0], ['rock', 292, 12, 32, 1]],
    near: [['rock', 20, 10, 65, 1], ['boulder', 64, 8, 64, 1], ['pal:shark', 112, 11, 60, 1], ['raft', 158, 9, 62, 1], ['boulder', 206, 7, 66, 1], ['pal:shark', 254, 9, 57, 0], ['rock', 306, 8, 63, 1]],
    sky: [['birds', 44, 6, 14, 0], ['wisp', 140, 9, 20, 0], ['wisp', 260, 8, 12, 0]],
  },
  sunny: {
    lines: [
      { arts: ['hills'], tones: [-1], step: 40, h: 19, vary: 7, foot: 29 },
      { arts: ['island', 'rock'], tones: [0], step: 66, h: 13, vary: 5, foot: 31 },
      { arts: ['shoal', 'island'], tones: [0], step: 92, h: 8, vary: 3, foot: 32 },
    ],
    far: [['island', 20, 19, 31, 1], ['yacht', 76, 15, 30, 0], ['shoal', 122, 8, 32, 0], ['island', 166, 14, 30, 0], ['raft', 216, 10, 31, 0], ['yacht', 262, 12, 29, 0], ['island', 314, 13, 30, 0]],
    near: [['pal:dolphin', 34, 12, 60, 1], ['boulder', 96, 8, 64, 0], ['pal:dolphin', 138, 10, 58, 0], ['raft', 196, 10, 64, 1], ['shoal', 244, 8, 59, 0], ['boulder', 300, 7, 66, 1]],
    sky: [...BIRDS, ['wisp', 216, 8, 13, 0], ['wisp', 300, 7, 20, -1]],
  },
  grass: {
    lines: [
      { arts: ['mountain'], tones: [-1], step: 40, h: 26, vary: 8, foot: 29 },
      { arts: ['hills'], tones: [0], step: 36, h: 18, vary: 6, foot: 30 },
      { arts: ['birch', 'oak', 'bush', 'spruce', 'bush', 'oak', 'bush'], tones: [0], step: 21, h: 15, vary: 6, foot: 29 },
      { arts: ['fern'], tones: [0], step: 23, h: 6, vary: 2, foot: 32 },
    ],
    far: [['pal:rabbit', 22, 9, 32, 1], ['sheep', 52, 11, 32, 1], ['oak', 84, 15, 32, 1], ['sheep', 116, 9, 31, 1], ['birch', 152, 20, 32, 0], ['cow', 188, 13, 32, 1], ['sheep', 224, 10, 31, 1], ['prop:haystack', 258, 20, 32, 1], ['oak', 300, 16, 32, 0]],
    near: [['fern', 18, 7, 64, 1], ['bush', 44, 8, 55, 1], ['sheep', 74, 11, 60, 1], ['flower', 104, 7, 62, 1], ['pal:butterfly', 136, 8, 46, 1], ['fern', 164, 6, 65, 1], ['bush', 196, 7, 64, 1], ['pal:rabbit', 232, 10, 60, 1], ['flower', 260, 6, 63, 1], ['fern', 296, 7, 66, 1]],
    sky: [['birds', 56, 7, 12, 0], ['birds', 160, 6, 7, 0], ['birds', 262, 5, 14, 0], ['wisp', 108, 8, 18, -1]],
  },
  autumn: {
    lines: [
      { arts: ['mountain'], tones: [-1], step: 40, h: 27, vary: 8, foot: 29 },
      { arts: ['hills'], tones: [0], step: 36, h: 18, vary: 6, foot: 30 },
      { arts: ['blossom', 'oak', 'bush', 'birch', 'oak', 'bush', 'spruce', 'bush'], tones: ['orange', 'red', 'orange', 0, 'warm', 'red', 0, 'orange'], step: 13, h: 19, vary: 7, foot: 31 },
      { arts: ['fern'], tones: ['orange'], step: 19, h: 6, vary: 2, foot: 33 },
    ],
    far: [['blossom', 24, 16, 32, 'orange'], ['deer', 66, 17, 32, 1], ['blossom', 112, 13, 32, 'red'], ['prop:pumpkin', 150, 12, 32, 1], ['pal:squirrel', 190, 10, 32, 1], ['blossom', 232, 16, 32, 'warm'], ['pal:fox', 276, 10, 32, 1], ['deer', 316, 15, 32, 1]],
    near: [['fern', 14, 7, 64, 'orange'], ['prop:pumpkin', 44, 15, 62, 1], ['flower', 84, 7, 63, 'orange'], ['prop:mushroom', 116, 14, 64, 1], ['blossom', 152, 18, 66, 'red'], ['pal:squirrel', 178, 11, 56, 1], ['prop:pumpkin', 214, 10, 58, 1], ['fern', 246, 6, 65, 'red'], ['bush', 272, 8, 64, 'orange'], ['flower', 306, 7, 63, 'red']],
    sky: [['birds', 76, 6, 12, 0], ['birds', 226, 5, 9, 0], ['wisp', 148, 8, 16, 0], ['wisp', 300, 7, 9, 0]],
  },
  snow: {
    lines: [
      { arts: ['mountain'], tones: [-1], step: 32, h: 31, vary: 12, foot: 27 },
      { arts: ['mountain'], tones: [0], step: 40, h: 23, vary: 9, foot: 27 },
      { arts: ['spruce', 'spruce', 'glacier'], tones: [0], step: 34, h: 17, vary: 7, foot: 31 },
      { arts: ['spruce'], tones: [1], step: 27, h: 11, vary: 4, foot: 32 },
    ],
    far: [['spruce', 20, 24, 31, 1], ['spruce', 34, 17, 31, 0], ['glacier', 62, 14, 31, 0], ['pal:penguin', 96, 11, 32, 1], ['pal:penguin', 112, 9, 32, 1], ['pal:bear', 152, 14, 32, 1], ['spruce', 194, 22, 31, 1], ['glacier', 228, 16, 31, 0], ['deer', 262, 16, 32, 1], ['spruce', 304, 19, 31, 1]],
    near: [['boulder', 18, 7, 65, 1], ['seal', 44, 11, 60, 1], ['spruce', 78, 22, 66, 1], ['pal:penguin', 100, 12, 64, 1], ['pal:penguin', 118, 9, 62, 1], ['glacier', 148, 15, 66, 0], ['pal:rabbit', 190, 9, 58, 0], ['spruce', 220, 18, 66, 1], ['seal', 258, 10, 65, 1], ['boulder', 300, 8, 66, 1]],
    sky: [['birds', 80, 6, 12, 0], ['wisp', 180, 8, 18, -1], ['birds', 280, 5, 8, 0]],
  },
  forest: {
    lines: [
      { arts: ['mountain'], tones: [-1], step: 36, h: 31, vary: 9, foot: 27 },
      { arts: ['spruce', 'pine', 'spruce', 'oak'], tones: [0], step: 6, h: 28, vary: 9, foot: 27 },
      { arts: ['spruce', 'oak', 'pine', 'spruce', 'bush', 'birch', 'spruce', 'bush'], tones: [1], step: 9, h: 22, vary: 9, foot: 32 },
      { arts: ['fern', 'bush'], tones: [1], step: 15, h: 7, vary: 3, foot: 33 },
    ],
    far: [['spruce', 28, 24, 32, 0], ['deer', 70, 16, 32, 1], ['spruce', 112, 20, 32, 1], ['pal:fox', 152, 10, 32, 1], ['birch', 190, 18, 32, 0], ['deer', 236, 14, 32, 1], ['spruce', 278, 22, 32, 0], ['pal:squirrel', 318, 9, 32, 1]],
    near: [['pine', 2, 20, 62, 0], ['spruce', 80, 22, 68, 0], ['pine', 108, 26, 68, 1], ['spruce', 142, 19, 62, 0], ['spruce', 170, 28, 70, 1], ['pine', 240, 23, 68, 0], ['spruce', 264, 27, 70, 1], ['pine', 336, 20, 62, 0], ['fern', 10, 8, 65, 1], ['spruce', 24, 24, 66, 1], ['spruce', 36, 17, 66, 1], ['bush', 52, 8, 63, 1], ['pal:squirrel', 66, 10, 60, 1], ['flower', 96, 6, 62, 1], ['prop:mushroom', 128, 12, 62, 1], ['fern', 156, 7, 65, 1], ['spruce', 186, 21, 66, 1], ['bush', 208, 8, 64, 1], ['pal:rabbit', 226, 9, 62, 1], ['fern', 250, 6, 63, 1], ['spruce', 292, 26, 66, 1], ['spruce', 304, 18, 66, 1], ['boulder', 324, 7, 65, 1]],
    sky: [['pal:owl', 196, 8, 8, 1], ['pal:owl', 28, 6, 14, 0], ['birds', 120, 5, 10, 0]],
  },
  swamp: {
    lines: [
      { arts: ['cypress'], tones: [-1], step: 11, h: 30, vary: 12, foot: 30 },
      { arts: ['willow', 'cypress', 'bush', 'cypress', 'bush'], tones: [-1], step: 17, h: 24, vary: 8, foot: 31 },
      { arts: ['cypress', 'bush', 'willow', 'bush', 'cypress', 'bush'], tones: [0], step: 21, h: 27, vary: 9, foot: 32 },
    ],
    far: [['heron', 22, 18, 33, 1], ['willow', 56, 22, 33, 1], ['prop:reeds', 96, 17, 34, 1], ['heron', 126, 14, 33, 0], ['turtle', 160, 9, 33, 1], ['cypress', 196, 26, 33, 1], ['prop:reeds', 232, 15, 34, 1], ['willow', 268, 20, 33, 0], ['turtle', 306, 8, 33, 1]],
    near: [['prop:reeds', 6, 24, 66, 1], ['gator', 34, 11, 58, 1], ['fern', 62, 7, 64, 1], ['pal:frog', 86, 10, 62, 1], ['turtle', 116, 9, 64, 1], ['gator', 150, 8, 51, 1], ['prop:reeds', 184, 18, 65, 1], ['bush', 212, 8, 63, 0], ['turtle', 238, 10, 64, 1], ['fern', 266, 6, 62, 1], ['prop:reeds', 300, 20, 66, 1], ['pal:frog', 322, 9, 60, 1]],
    sky: [['dragonfly', 40, 6, 14, 1], ['dragonfly', 86, 5, 22, 1], ['dragonfly', 156, 6, 10, 0], ['dragonfly', 206, 5, 24, 1], ['birds', 266, 7, 8, 0], ['wisp', 122, 7, 16, -1]],
  },
  desert: {
    lines: [
      { arts: ['mesa'], tones: [-1], step: 34, h: 24, vary: 8, foot: 29 },
      { arts: ['hills', 'dune'], tones: [0], step: 38, h: 12, vary: 4, foot: 31 },
      { arts: ['hoodoo'], tones: [-1], step: 66, h: 20, vary: 8, foot: 31 },
    ],
    far: [['mountain', 20, 18, 29, 0], ['mountain', 48, 12, 29, 0], ['hoodoo', 80, 17, 31, 1], ['camel', 112, 17, 32, 1], ['camel', 140, 14, 32, 1], ['dune', 176, 8, 32, 0], ['prop:cactus', 206, 21, 32, 1], ['prop:ruin', 246, 15, 31, 0], ['mountain', 286, 15, 29, 0], ['hoodoo', 306, 14, 31, 0]],
    near: [['prop:cactus', 18, 18, 64, 1], ['boulder', 62, 8, 62, 1], ['dune', 96, 7, 64, 1], ['pal:fox', 142, 10, 58, 1], ['prop:cactus', 188, 14, 62, 1], ['boulder', 234, 6, 56, 1], ['dune', 270, 8, 66, 1], ['prop:cactus', 312, 16, 64, 1]],
    sky: [...BIRDS, ['wisp', 240, 7, 20, -1]],
  },
  galaxy: {
    lines: [
      { arts: ['sparkle'], tones: ['crystal'], step: 21, h: 4, vary: 2, foot: 15 },
      { arts: ['crag', 'crystal', 'shard'], tones: [-1], step: 32, h: 18, vary: 9, foot: 30 },
      { arts: ['crystal', 'shard', 'crystal', 'pool'], tones: ['crystal', 'pink', 'ice', 0], step: 40, h: 15, vary: 8, foot: 32 },
    ],
    far: [['prop:crystal', 24, 30, 32, 1], ['crystal', 72, 20, 32, 'crystal'], ['shard', 100, 10, 32, 'pink'], ['prop:mirrorwater', 128, 26, 32, 1], ['pool', 162, 6, 33, 0], ['prop:shatteredtemple', 190, 28, 32, 1], ['crystal', 228, 22, 32, 'ice'], ['shard', 252, 12, 32, 'crystal'], ['prop:prismbridge', 278, 28, 32, 1], ['crystal', 314, 17, 32, 'pink']],
    near: [['crystal', 18, 22, 66, 'crystal'], ['pal:shardfox', 48, 12, 62, 1], ['pool', 78, 7, 65, 'crystal'], ['prop:geode', 106, 12, 64, 1], ['boulder', 140, 8, 64, 1], ['pal:glimmerkin', 166, 14, 60, 1], ['crystal', 204, 24, 66, 'pink'], ['pool', 240, 6, 64, 0], ['pal:prismback', 262, 11, 65, 1], ['shard', 294, 12, 65, 'ice'], ['crystal', 318, 18, 66, 'crystal']],
    sky: [['sparkle', 44, 4, 10, 'crystal'], ['pal:glimmerkin', 90, 11, 16, 0], ['sparkle', 120, 5, 20, 'pink'], ['pal:luminmoth', 168, 10, 12, 1], ['sparkle', 196, 4, 14, 0], ['crystal', 252, 8, 16, 'ice'], ['sparkle', 310, 4, 22, 'crystal']],
  },
  volcano: {
    lines: [
      { arts: ['obsidian', 'crag'], tones: [1], step: 26, h: 26, vary: 10, foot: 29 },
      { arts: ['basalt', 'cliff'], tones: [0], step: 38, h: 16, vary: 7, foot: 31 },
      { arts: ['basalt'], tones: [-1], step: 56, h: 10, vary: 4, foot: 32 },
    ],
    far: [['prop:crater', 18, 28, 32, 1], ['prop:obsidian', 56, 28, 32, 1], ['crag', 96, 16, 31, 1], ['obsidian', 128, 28, 30, 1], ['prop:lavafall', 164, 28, 32, 1], ['basalt', 206, 14, 32, 0], ['prop:ashencrossing', 238, 26, 32, 1], ['obsidian', 286, 20, 30, 1], ['crag', 320, 14, 31, 0]],
    near: [['basalt', 12, 12, 65, 1], ['pal:cinderling', 40, 10, 63, 1], ['obsidian', 74, 20, 66, 1], ['boulder', 108, 8, 64, 1], ['pal:magmahorn', 130, 13, 65, 1], ['crag', 166, 14, 66, 1], ['prop:moai', 196, 17, 65, 1], ['pal:obsidiancub', 228, 14, 64, 1], ['prop:lavafall', 266, 22, 66, 1], ['boulder', 300, 8, 64, 1], ['obsidian', 326, 16, 66, 0]],
    sky: [['pal:ashwing', 32, 10, 12, 1], ['pal:dragon', 180, 12, 17, 1], ['pal:ashwing', 112, 8, 18, 0], ['pal:dragon', 280, 9, 14, 0], ['wisp', 240, 7, 16, 0], ['wisp', 68, 8, 10, 0]],
  },
  abyss: {
    lines: [
      { arts: ['kelp', 'seagrass', 'coral', 'stalk'], tones: [-1], step: 7, h: 29, vary: 13, foot: 32 },
      { arts: ['coral', 'kelp', 'bush', 'stalk'], tones: [0], step: 13, h: 19, vary: 9, foot: 33 },
      { arts: ['coral', 'shard', 'seagrass', 'stalk', 'bush'], tones: ['pink', 'crystal', 0, 0, 'crystal'], step: 19, h: 13, vary: 6, foot: 34 },
    ],
    far: [['coral', 18, 14, 33, 'pink'], ['prop:temple', 58, 26, 33, 1], ['seagrass', 104, 12, 33, 0], ['stalk', 136, 16, 33, 0], ['coral', 164, 15, 33, 'crystal'], ['prop:ruin', 198, 22, 33, 0], ['kelp', 244, 28, 33, 0], ['coral', 276, 16, 33, 'pink'], ['pal:angler', 306, 12, 28, 1]],
    near: [['prop:coral', 12, 21, 66, 'pink'], ['seagrass', 48, 12, 65, 0], ['pal:jelly', 78, 12, 50, 0], ['coral', 108, 17, 64, 'crystal'], ['stalk', 140, 14, 63, 0], ['prop:clam', 168, 16, 65, 1], ['boulder', 198, 8, 64, 1], ['seagrass', 224, 10, 62, 0], ['prop:coral', 252, 16, 66, 'crystal'], ['coral', 286, 12, 63, 'pink'], ['kelp', 314, 26, 66, 1]],
    sky: [['pal:angler', 40, 9, 12, 0], ['pal:jelly', 138, 9, 20, 0], ['pal:angler', 224, 8, 16, 0], ['pal:jelly', 296, 9, 10, 0], ['stalk', 184, 14, 18, 0]],
  },
  skyisle: {
    lines: [
      { arts: ['cumulus'], tones: [-1], step: 26, h: 15, vary: 6, foot: 31 },
      { arts: ['wisp', 'cumulus'], tones: [0], step: 38, h: 9, vary: 4, foot: 33 },
      { arts: ['skyislet', 'fall', 'skyislet', 'stalk', 'skyislet', 'fall', 'vine'], tones: [0], step: 48, h: 16, vary: 7, foot: 28 },
    ],
    far: [['prop:waterfall', 16, 26, 28, 1], ['skyislet', 52, 20, 26, 1], ['prop:elderbloom', 84, 28, 30, 1], ['skyislet', 122, 14, 20, 0], ['fall', 140, 22, 34, 'water'], ['skyislet', 168, 22, 27, 1], ['prop:cloudspire', 198, 28, 30, 1], ['vine', 236, 16, 24, 0], ['prop:rings', 252, 26, 24, 1], ['skyislet', 296, 16, 22, 0], ['stalk', 322, 14, 27, 0]],
    near: [['cumulus', 10, 12, 65, 0], ['pal:cloudfox', 40, 10, 58, 1], ['vine', 70, 18, 66, 0], ['prop:isle', 88, 18, 58, 1], ['flower', 118, 6, 62, 0], ['pal:nimbusram', 142, 12, 64, 1], ['fall', 168, 20, 66, 'water'], ['stalk', 198, 12, 61, 0], ['cumulus', 252, 11, 66, 0], ['prop:balloon', 288, 14, 52, 'red'], ['skyislet', 318, 14, 62, 0]],
    sky: [['pal:whale', 58, 17, 20, 1], ['pal:skydrift', 96, 10, 14, 0], ['pal:breezeling', 138, 10, 12, 1], ['skyislet', 176, 12, 16, 0], ['fall', 186, 12, 26, 'water'], ['pal:skydrift', 236, 9, 20, 0], ['pal:whale', 282, 12, 14, 0], ['birds', 20, 6, 10, 0]],
  },
  neon: {
    lines: [
      { arts: ['mesa', 'hills'], tones: [-1], step: 44, h: 16, vary: 6, foot: 29 },
      { arts: ['prism', 'glass', 'shard'], tones: [-1], step: 33, h: 15, vary: 8, foot: 31 },
      { arts: ['prism', 'shard', 'glass', 'prism'], tones: ['ice', 'crystal', 0, 'water'], step: 71, h: 12, vary: 6, foot: 32 },
    ],
    far: [['prism', 18, 18, 31, 1], ['glass', 52, 24, 32, 'ice'], ['prop:mirror', 92, 30, 32, 1], ['shard', 132, 12, 32, 'crystal'], ['pool', 162, 6, 33, 'water'], ['prism', 200, 22, 32, 1], ['glass', 234, 18, 32, 'crystal'], ['prism', 296, 15, 31, 0], ['boulder', 322, 7, 31, 0]],
    near: [['shard', 16, 12, 64, 'crystal'], ['glass', 46, 22, 66, 'ice'], ['boulder', 78, 8, 63, 1], ['prism', 108, 16, 64, 'crystal'], ['pool', 142, 7, 65, 'water'], ['glass', 176, 20, 66, 0], ['prism', 214, 20, 66, 'ice'], ['shard', 250, 10, 62, 'crystal'], ['pool', 276, 6, 64, 'ice'], ['glass', 304, 24, 66, 'crystal'], ['boulder', 328, 7, 65, 1]],
    sky: [['sparkle', 34, 5, 10, 'glass'], ['sparkle', 118, 4, 18, 0], ['sparkle', 228, 5, 14, 'crystal'], ['wisp', 168, 8, 12, 0], ['prism', 292, 9, 20, 'ice']],
  },
};

const ARITY: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/**
 * A shape's path moved to (x, y) and scaled by k, written as absolute commands. Arcs scale with the shape; the
 * reflection a smooth curve uses survives the move because every control point moves the same way.
 */
export function fitPath(d: string, x: number, y: number, k: number): string {
  const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) ?? [];
  const round = (v: number) => Math.round(v * 100) / 100;
  const abs = (px: number, py: number) => `${round(x + px * k)} ${round(y + py * k)}`;
  let out = '';
  let i = 0;
  let cx = 0;
  let cy = 0;
  let cmd = '';
  let first = true;
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) {
      cmd = tok[i++];
      first = true;
      if (cmd === 'Z' || cmd === 'z') {
        out += 'Z';
        continue;
      }
    }
    const up = cmd.toUpperCase();
    const n = ARITY[up];
    if (n === undefined || i + n > tok.length) break;
    const v: number[] = [];
    for (let j = 0; j < n; j++) v.push(Number(tok[i++]));
    const rel = cmd !== up;
    // An M with more points after it draws lines (svg rule).
    const kind = up === 'M' && !first ? 'L' : up;
    first = false;
    if (kind === 'H') {
      const px = rel ? cx + v[0] : v[0];
      cx = px;
      out += `H${round(x + px * k)}`;
    } else if (kind === 'V') {
      const py = rel ? cy + v[0] : v[0];
      cy = py;
      out += `V${round(y + py * k)}`;
    } else if (kind === 'A') {
      const px = rel ? cx + v[5] : v[5];
      const py = rel ? cy + v[6] : v[6];
      cx = px;
      cy = py;
      out += `A${round(v[0] * k)} ${round(v[1] * k)} ${v[2]} ${v[3] ? 1 : 0} ${v[4] ? 1 : 0} ${abs(px, py)}`;
    } else if (kind === 'M' || kind === 'L' || kind === 'T') {
      const px = rel ? cx + v[0] : v[0];
      const py = rel ? cy + v[1] : v[1];
      cx = px;
      cy = py;
      out += `${kind}${abs(px, py)}`;
    } else {
      let seg = kind;
      let lastX = cx;
      let lastY = cy;
      for (let j = 0; j < n; j += 2) {
        const px = rel ? cx + v[j] : v[j];
        const py = rel ? cy + v[j + 1] : v[j + 1];
        seg += `${j ? ' ' : ''}${abs(px, py)}`;
        lastX = px;
        lastY = py;
      }
      cx = lastX;
      cy = lastY;
      out += seg;
    }
  }
  return out;
}
