// Contact sheet of still poses, for checking the model
import { renderCharacter, PALETTE, GW, GH } from './character.mjs';
import { writeFileSync } from 'node:fs';
const eye = { mood: 'open', open: 1, size: 1, x: 1, y: 0, pupil: 1.5 };
const D = Math.PI / 180, base = { px: 960, py: 760, box: { tilt: 0, yaw: 24 * D, flap: -0.45 }, cat: { up: 1.6, tilt: 0, yaw: 30 * D, headTilt: 0, headYaw: 0, stretch: 1, arms: 0, wag: 0, flutter: 0, eye } };
const P = (b, c, e) => ({ ...base, box: { ...base.box, ...b }, cat: { ...base.cat, ...c, eye: { ...eye, ...e } } });
const poses = [P(), P({ tilt: -20 * D }, { tilt: -20 * D, up: -5 }, { open: .7 }), P({ tilt: 180 * D }, { up: 27, yaw: 10 * D, arms: 1 }, { size: 1.12, pupil: 2.4, y: -1.4 }), P({ tilt: 90 * D }, { up: 27, yaw: 190 * D, arms: 1 }), P({}, { up: -7 }, { mood: 'shut' }), P({}, {}, { mood: 'happy' })];
const W = 80, H = 100, buf = Buffer.alloc(W * 3 * H * 2 * 3);
poses.forEach((p, n) => { const g = renderCharacter(p); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = PALETTE[g[(j + 14) * GW + i + 80]] || [244, 241, 234], o = ((Math.floor(n / 3) * H + j) * W * 3 + (n % 3) * W + i) * 3; buf.set(c, o); } });
writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6\n${W * 3} ${H * 2}\n255\n`), buf]));
