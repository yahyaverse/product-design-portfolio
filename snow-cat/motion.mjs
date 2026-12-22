// Everything about timing: where the box is, what the cat is doing, and the snow it kicks up.
import { VIEW } from './view.mjs';
export const { W, H, OX, OY, SECONDS, T_IN, T_JUMP, T_LAND, T_OUT } = VIEW, FPS = 24, FRAMES = FPS * SECONDS;
const { X_IN, X_OUT, RISE, LIFT } = VIEW, X_JUMP = 950, X_LAND = 1440;
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const span = (t, a, b) => ease((t - a) / (b - a));

// the slope being ridden, as [x, y] points joined by a smooth curve
const HILL = [[-900, 520], [-600, 560], [-300, 610], [-60, 655], [180, 745], [420, 850], [620, 890], [800, 860], [960, 780], [1040, 790], [1160, 880], [1280, 895], [1420, 845], [1540, 838], [1720, 885], [1940, 925], [2250, 935], [2500, 930], [2800, 940]];
export function hill(x) {
  let i = 1; while (i < HILL.length - 3 && x > HILL[i + 1][0]) i++;
  const [p0, p1, p2, p3] = [HILL[i - 1], HILL[i], HILL[i + 1], HILL[i + 2]], h = p2[0] - p1[0], t = clamp((x - p1[0]) / h);
  const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * h, a = t * t, b = a * t;
  return (2 * b - 3 * a + 1) * p1[1] + (b - 2 * a + t) * m1 + (3 * a - 2 * b) * p2[1] + (b - a) * m2;
}
const slope = x => -Math.atan2(hill(x + 80) - hill(x - 80), 160);

export function ride(t) {
  if (t < T_JUMP) { const x = mix(X_IN, X_JUMP, (t - T_IN) / (T_JUMP - T_IN)); return { x, y: hill(x) + 8, tilt: slope(x), air: null }; }
  if (t < T_LAND) {
    const s = (t - T_JUMP) / (T_LAND - T_JUMP), x = mix(X_JUMP, X_LAND, s + 0.1 * Math.sin(2 * Math.PI * s));
    const y = mix(hill(X_JUMP), hill(X_LAND), s) + 8 - 4 * RISE * s * (1 - s);
    return { x, y, tilt: mix(slope(X_JUMP), slope(X_LAND), ease(s)) + 2 * Math.PI * ease((s - 0.17) / 0.62), air: s };
  }
  const x = mix(X_LAND, X_OUT, (t - T_LAND) / (T_OUT - T_LAND)); return { x, y: hill(x) + 8, tilt: slope(x), air: null };
}

export function pose(t) {
  if (t < T_IN || t > T_OUT) return null;
  const r = ride(t), s = r.air, since = t - T_LAND;
  let up = 1.6, stretch = 1, arms = 0, yaw = 24 * D, headTilt = 0, tilt = r.tilt, inBox = true;
  const eye = { mood: 'open', open: 1, size: 1, x: 1, y: 0, pupil: 1.5 };
  if (s === null && since < 0) {                 // riding, then crouching before the jump
    const duck = span(t, T_JUMP - 0.55, T_JUMP - 0.13);
    up -= 6.5 * duck; eye.open = 1 - 0.3 * duck; headTilt = -r.tilt * 0.5;
    up += 0.7 * Math.sin(t * 26) * (1 - duck);
  } else if (s !== null) {                       // the cat goes higher than the box, looks down, drops back in
    const q = clamp((s - 0.02) / 0.96), lift = 4 * q * (1 - q);
    up = mix(-4.9, 1.6, ease(q * 4)) + LIFT * lift;
    inBox = up < 9; arms = ease(lift * 1.7 - 0.25);
    yaw += 2 * Math.PI * ease((s - 0.14) / 0.42) - 12 * D * arms;
    tilt = mix(slope(X_JUMP), slope(X_LAND), ease(s)) * (1 - arms) + 6 * D * Math.sin(s * 9) * arms;
    stretch = 1 + 0.16 * Math.max(0, 1 - s * 4) + 0.08 * ease((s - 0.75) * 5);
    const look = ease((s - 0.52) / 0.12) * (1 - ease((s - 0.93) / 0.07));
    eye.size = 1 + 0.12 * arms; eye.pupil = 1.5 + 1.2 * look; eye.y = -1.9 * look; eye.x = 1 - look;
    headTilt = -5 * D * look;
  } else {                                       // landing: squash, disappear, pop back up pleased
    const sink = since < 0.12 ? ease(since / 0.12) : 1 - span(since, 0.24, 0.46);
    const hop = since > 0.4 ? Math.exp(-(since - 0.4) * 7) * Math.sin((since - 0.4) * 20) : 0;
    up -= 15 * sink; up += 3.2 * hop; stretch = 1 - 0.12 * sink + 0.06 * hop;
    eye.mood = since < 0.34 ? 'shut' : since < 0.52 ? 'open' : 'happy'; eye.x = 0; eye.size = since < 0.52 ? 1.08 : 1;
    yaw = 14 * D;
  }
  const flap = -0.45 + (s === null ? 0.1 * Math.sin(t * 30) : 0.45 * Math.sin(s * 14)) + (since > 0 ? 0.7 * Math.exp(-since * 8) : 0);
  return { px: r.x - OX, py: r.y - OY, box: { tilt: r.tilt, yaw: 24 * D, flap }, cat: { up, tilt, yaw, headTilt, headYaw: 0, stretch, arms, wag: Math.sin(t * 9), flutter: 2 * Math.sin(t * 21), inBox, eye } };
}

export function rng(seed) { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const bits = (() => {
  const R = rng(7), out = [];
  const add = (t, x, y, vx, vy, life, size) => out.push({ t, x, y, vx, vy, life, size, c: Math.floor(R() * 3) });
  for (let t = T_IN; t < T_OUT; t += 0.011) {
    const r = ride(t); if (r.air !== null) continue;
    const force = Math.max(0.25, t < T_JUMP ? 1 - Math.abs(r.x - 640) / 420 : 1 - (t - T_LAND) / 0.7);
    if (R() < force) add(t, r.x - 95 + 40 * R(), r.y - 8, 150 - 330 * R(), -90 - 330 * R() * force, 0.35 + 0.45 * R(), 1 + 2.4 * R() * force);
  }
  for (const [t, n, x] of [[T_JUMP, 26, X_JUMP], [T_LAND, 62, X_LAND]]) for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.06 + 0.88 * R()), v = 180 + 430 * R();
    add(t, x + 170 * (R() - 0.5), hill(x), Math.cos(a) * v + 120, -Math.sin(a) * v * 0.85, 0.45 + 0.5 * R(), 1.3 + 2.6 * R());
  }
  return out;
})();
export const spray = t => bits.flatMap(b => {
  const a = t - b.t; if (a < 0 || a > b.life) return [];
  return [{ x: b.x + b.vx * a, y: b.y + b.vy * a + 520 * a * a, size: Math.max(1, Math.round(b.size * (1 - 0.75 * a / b.life))), c: b.c }];
});
