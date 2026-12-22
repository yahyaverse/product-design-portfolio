// The cat and the cardboard box: small 3D shapes, ray-marched straight into a low-res pixel grid.
import { VIEW } from './view.mjs';
export const CELL = 8, GW = VIEW.W / CELL, GH = VIEW.H / CELL;      // one "pixel" is 8 video pixels
const S = 0.8, PITCH = 14 * Math.PI / 180;
const sp = Math.sin(PITCH), cp = Math.cos(PITCH);

export const PALETTE = {
  1: [20, 18, 24], 2: [52, 48, 60],                              // fur, lit fur
  3: [255, 200, 28], 4: [255, 236, 150],                         // eyes, glint
  5: [217, 163, 98], 6: [184, 127, 70], 7: [128, 84, 46], 8: [238, 208, 158], // box: lit, shade, inside, tape
  9: [217, 66, 46], 10: [168, 42, 34],                           // scarf
};
const FUR = 1, SCARF = 2, BOX = 3;
const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
function limb(x, y, z, a, b, ra, rb) {           // tapered capsule
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hyp(px - bx * h, py - by * h, pz - bz * h) - mix(ra, rb, h);
}
function slab(x, y, z, hx, hy, hz) {
  const a = Math.abs(x) - hx, b = Math.abs(y) - hy, c = Math.abs(z) - hz;
  return hyp(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0);
}
// Rz(tilt) * Ry(yaw), returned as columns; the inverse is the transpose
function basis(tilt, yaw) {
  const c = Math.cos(tilt), s = Math.sin(tilt), C = Math.cos(yaw), Q = Math.sin(yaw);
  return [[c * C, s * C, -Q], [-s, c, 0], [c * Q, s * Q, C]];
}
const inv = (m, x, y, z) => [m[0][0] * x + m[0][1] * y + m[0][2] * z, m[1][0] * x + m[1][1] * y + m[1][2] * z, m[2][0] * x + m[2][1] * y + m[2][2] * z];

export function renderCharacter(pose) {
  const out = new Uint8Array(GW * GH);
  if (!pose) return out;
  const { px, py, box, cat } = pose;
  const bm = basis(box.tilt, box.yaw), cm = basis(cat.tilt, cat.yaw), hm = basis(cat.headTilt, cat.headYaw);
  const sy = cat.stretch, sx = 1 / Math.sqrt(sy);
  const L = (a, b) => [0, 1, 2].map(i => mix(a[i], b[i], cat.arms));
  const pawL = L([-8, 15.5, 10.5], [-17, 27, 4]), pawR = L([8, 15.5, 10.5], [17, 27, 4]);
  const footL = L([-4, 2.5, 4], [-6, -3.5, 6]), footR = L([4, 2.5, 4], [6, -3.5, 6]);
  const w = cat.wag, tail = [[0, 5, -7], [-6 + w, 9, -14], [-9 + 3 * w, 19, -17], [-6 + 5 * w, 28, -16]];
  const fl = cat.flutter, tie = [[-5, 20, -5], [-11, 20 + fl, -9], [-17, 19.5 - fl * 1.4, -12]];

  const toBox = (x, y, z) => { const p = inv(bm, x / S, y / S - 7.5, z / S); p[1] += 7.5; return p; };
  const toCat = (x, y, z) => { const p = inv(cm, x / S, y / S - cat.up, z / S); return [p[0] / sx, p[1] / sy, p[2] / sx]; };
  const toHead = p => { const q = inv(hm, p[0], p[1] - 21, p[2]); q[1] -= 10; return q; };

  function dBox(p) {
    const [x, y, z] = p;
    let d = Math.max(slab(x, y - 7.5, z, 17, 7.5, 12), -slab(x, y - 12, z, 15.3, 10.4, 10.3));
    for (const s of [-1, 1]) {                   // two open flaps
      const a = box.flap, X = x * s - 16.4, Y = y - 14.8, c = Math.cos(a), n = Math.sin(a);
      d = Math.min(d, slab(X * c + Y * n - 4, -X * n + Y * c, z, 4, 0.75, 11.4));
    }
    return d;
  }
  function dCat(p) {                             // [fur distance, scarf distance]
    const [x, y, z] = p, q = toHead(p);
    let f = limb(x, y, z, [0, 7, 0], [0, 18, 0], 9.5, 6.5);
    f = Math.min(f, limb(x, y, z, footL, [-3.5, 5, 2], 3.4, 3.6), limb(x, y, z, footR, [3.5, 5, 2], 3.4, 3.6));
    f = Math.min(f, limb(x, y, z, [-6, 17, 1], pawL, 2.7, 3.2), limb(x, y, z, [6, 17, 1], pawR, 2.7, 3.2));
    for (let i = 0; i < 3; i++) f = Math.min(f, limb(x, y, z, tail[i], tail[i + 1], 2.5, 2.3));
    const k = hyp(q[0] / 14.5, q[1] / 11.5, q[2] / 11.5);
    let h = (k - 1) * 11.5;
    const ax = Math.abs(q[0]);
    h = smin(h, limb(ax, q[1], q[2], [8.2, 6, 0], [11.4, 17, -0.5], 4.6, 0.9), 2);
    f = Math.min(f, h);
    let s = hyp(hyp(x, z) - 6.6, (y - 20.3) * 0.9) - 2.5;
    s = Math.min(s, limb(x, y, z, tie[0], tie[1], 2.1, 2.2), limb(x, y, z, tie[1], tie[2], 2.2, 2.6));
    return [f, s];
  }
  const scene = (x, y, z) => {
    const b = toBox(x, y, z), a = dBox(b);
    let [f, s] = dCat(toCat(x, y, z));
    if (cat.inBox) {                             // cardboard hides whatever is below the rim
      const free = Math.min(slab(b[0], b[1] - 31, b[2], 15.2, 30, 10.2), 15.2 - b[1]);
      f = Math.max(f, free); s = Math.max(s, free);
    }
    return f < a && f < s ? [f, FUR] : s < a ? [s, SCARF] : [a, BOX];
  };
  const dist = (x, y, z) => scene(x, y, z)[0];

  function paint(x, y, z, id, nx, ny, nz) {
    const light = -0.42 * nx + 0.78 * ny + 0.46 * nz;
    if (id === SCARF) return light > 0.3 ? 9 : 10;
    if (id === BOX) {
      const [u, v, w2] = toBox(x, y, z), inside = Math.abs(u) < 15.7 && Math.abs(w2) < 10.7 && v > 0.8 && v < 14.6;
      if (inside) return 7;
      if (Math.abs(w2) > 11.4 && Math.abs(u) < 17.2 && v < 14.9) {
        if (Math.abs(u) < 2) return 8;
        const m = u - 10, n = v - 6.2;           // paw stamp
        if (hyp(m / 2.3, n / 1.8) < 1 || hyp(m + 2.7, n - 3) < 1 || hyp(m, n - 4) < 1 || hyp(m - 2.7, n - 3) < 1) return 7;
      }
      return light > 0.34 ? 5 : 6;
    }
    const q = toHead(toCat(x, y, z));
    if (q[2] > 2 && hyp(q[0] / 14.5, q[1] / 11.5, q[2] / 11.5) < 1.12) {
      for (const s of [-1, 1]) {
        const ex = q[0] - s * 6, ey = q[1] - 0.3, R = cat.eye.size;
        if (hyp(ex / (4.9 * R), ey / (5.8 * R)) > 1) continue;
        if (cat.eye.mood === 'happy') {
          const arc = hyp(ex, ey + 2.2);
          return Math.abs(arc - 3.4) < 0.95 && ey > -1.2 ? 1 : 3;
        }
        if (cat.eye.mood === 'shut') return Math.abs(ey) < 0.8 ? 3 : 1;
        if (ey > 5.8 * R * (2 * cat.eye.open - 1)) return 1;
        const gx = ex - cat.eye.x, gy = ey - cat.eye.y;
        if (hyp(gx / cat.eye.pupil, gy / 3.6) < 1) return 1;
        return hyp(ex + 2.2, ey - 2.8) < 1.35 ? 4 : 3;
      }
    }
    return light > 0.8 ? 2 : 1;
  }

  const ids = new Uint8Array(GW * GH), depth = new Float32Array(GW * GH).fill(1e9);
  const ax = Math.round(px / CELL), ay = Math.round(py / CELL), top = Math.ceil((cat.up + 56) * S);
  for (let j = Math.max(0, ay - top); j < Math.min(GH, ay + 24); j++) for (let i = Math.max(0, ax - 34); i < Math.min(GW, ax + 34); i++) {
    const u = i + 0.5 - ax, v = ay - j - 0.5;
    let t = 0, hit = null;
    for (let n = 0; n < 90 && t < 130; n++) {
      const k = 65 - t, x = u, y = v * cp + k * sp, z = -v * sp + k * cp, [d, id] = scene(x, y, z);
      if (d < 0.04) { hit = [x, y, z, id]; break; }
      t += d * S * 0.8;
    }
    if (!hit) continue;
    const [x, y, z, id] = hit, e = 0.12;
    let nx = dist(x + e, y, z) - dist(x - e, y, z), ny = dist(x, y + e, z) - dist(x, y - e, z), nz = dist(x, y, z + e) - dist(x, y, z - e);
    const l = hyp(nx, ny, nz) || 1, o = j * GW + i;
    out[o] = paint(x, y, z, id, nx / l, ny / l, nz / l); ids[o] = id; depth[o] = t;
  }
  // black on black needs an edge: lighten fur where it overlaps fur further back
  const src = out.slice();
  for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) {
    const o = j * GW + i;
    if (src[o] !== 1 || ids[o] !== FUR) continue;
    for (const n of [o - 1, o + 1, o - GW, o + GW]) if (ids[n] === FUR && src[n] < 3 && depth[n] - depth[o] > 3.2) out[o] = 2;
  }
  return out;
}
