// Two framings of the same world. FORMAT=footer gives the wide, short one.
export const FOOTER = process.env.FORMAT === 'footer';
export const VIEW = FOOTER
  ? { W: 2520, H: 840, OX: -300, OY: 180, SECONDS: 6, T_IN: 0.2, T_JUMP: 1.95, T_LAND: 3.5, T_OUT: 5.55, X_IN: -470, X_OUT: 2400, RISE: 125, LIFT: 26, SUN: [1990, 345], CHAIN: [2, 28], FLAKES: 60 }
  : { W: 1920, H: 1080, OX: 0, OY: 0, SECONDS: 5, T_IN: 0.2, T_JUMP: 1.55, T_LAND: 3.1, T_OUT: 4.65, X_IN: -170, X_OUT: 2120, RISE: 200, LIFT: 31, SUN: [1692, 218], CHAIN: [3, 24], FLAKES: 34 };
