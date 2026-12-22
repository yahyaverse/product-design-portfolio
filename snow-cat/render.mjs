// node render.mjs out.mp4            full video (TITLE="words" adds a title, FORMAT=footer makes the wide version)
// node render.mjs --stills dir 1.2 2 single frames (seconds) as PNG
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { renderCharacter, PALETTE, CELL, GW, GH } from './character.mjs';
import { VIEW, FOOTER } from './view.mjs';
import { W, H, OX, OY, FPS, FRAMES, hill, pose, spray, ride, rng } from './motion.mjs';

const TITLE = process.env.TITLE || '';
const WHITE = process.env.PAPER === 'white';      // PAPER=white: for a white page, with neutral gray dots
const PAPER = WHITE ? [255, 255, 255] : [244, 241, 234], DOT = WHITE ? [184, 184, 179] : [148, 156, 170], SHADOW = WHITE ? [120, 120, 115] : [98, 108, 130];
const INK = [27, 25, 32], SPRAY = WHITE ? [[214, 228, 244], [184, 207, 234], [138, 172, 214]] : [[255, 255, 255], [190, 211, 236], [138, 172, 214]];
const G = 15, COLS = W / G, ROWS = H / G, SMALL = 2.5, LARGE = 4.6;

// --- dotted scenery: 0 = empty, 1 = small dot, 2 = large dot -------------------------------
const back = new Uint8Array(COLS * ROWS), front = new Uint8Array(COLS * ROWS);
const wave = (x, ...w) => w.reduce((s, [amp, len, off]) => s + amp * Math.sin(x / len + off), 0);
const far = x => 610 + wave(x, [58, 210, 0.6], [30, 88, 2], [14, 37, 1]);
const mid = x => 742 + wave(x, [40, 260, 3.4], [16, 95, 0.4]);
const R = rng(21), noise = Float32Array.from({ length: COLS * ROWS }, R);
const TREES = [[92, 170], [178, 230], [262, 150], [1290, 150], [1372, 215], [1790, 240], [1868, 165], ...(FOOTER ? [[-214, 210], [-128, 150], [2080, 200], [2160, 140]] : [])].map(([x, h]) => ({ x, h, y: mid(x) + 38 }));
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const x = (c + 0.5) * G + OX, y = (r + 0.5) * G + OY, i = r * COLS + c, n = noise[i], even = (r + c) % 2 === 0;
  const near = y - hill(x) - 10;
  if (near > -G * 0.9) {
    if (near < 0) continue;                      // a clear line keeps the slope readable
    const band = 52 + wave(x, [16, 120, 1]);
    front[i] = near < band ? 2 : near < band + 40 ? (even ? 2 : 1) : near < band + 120 ? 1 : (even || n < 0.35 ? 1 : 0);
    continue;
  }
  const tree = TREES.find(t => { const k = (y - (t.y - t.h)) / t.h; return k > 0 && k < 1 && Math.abs(x - t.x) < (k > 0.9 ? 9 : 4 + 66 * (0.35 + 0.65 * k) * (0.25 + 0.75 * ((k * 3.34) % 1))); });
  if (tree) { back[i] = x < tree.x + 6 ? 2 : 1; continue; }
  const m = y - mid(x);
  if (m > -G) { back[i] = m < 0 ? 0 : m < 24 ? 1 : even && n < 0.8 ? 1 : 0; continue; }
  const f = y - far(x);
  if (f > 0) { back[i] = f < 26 ? 2 : f < 62 ? 1 : even ? 1 : 0; continue; }
  const sun = Math.hypot(x - VIEW.SUN[0], y - VIEW.SUN[1]);
  if (sun < 92) back[i] = sun < 62 ? 2 : 1; else if (sun < 112) back[i] = 0; else if (n < 0.006 && (!TITLE || x > 960 || y > 380)) back[i] = 1;
}

// Falling snow moves one grid step at a time. Each flake is one of an evenly spaced
// chain down the screen, so when the video ends every flake sits exactly where the next one started: a clean loop.
const [LINKS, GAP] = VIEW.CHAIN;
const flakes = Array.from({ length: VIEW.FLAKES }, () => ({ c: Math.floor(R() * COLS), r: Math.floor(R() * ROWS), dx: Math.floor(R() * 5) - 2, p: R() * 24 }));
function snowfall(f) {
  const out = [];
  for (const k of flakes) for (let n = 0; n < LINKS; n++) {
    const step = Math.floor(GAP * f / FRAMES + k.p % 1), row = k.r + GAP * n + step;
    const wrap = Math.floor(row / ROWS), along = row - wrap * ROWS;
    out.push([((k.c + Math.round(k.dx * along / 24)) % COLS + COLS) % COLS, along]);
  }
  return out;
}

// --- drawing --------------------------------------------------------------------------------
const stamp = r => { const s = []; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const a = Math.max(0, Math.min(1, r + 0.5 - Math.hypot(x, y))); if (a) s.push([x, y, a]); } return s; };
const STAMPS = [null, stamp(SMALL), stamp(LARGE)];
function dot(buf, c, r, size, color = DOT) {
  const X = Math.round((c + 0.5) * G), Y = Math.round((r + 0.5) * G);
  for (const [dx, dy, a] of STAMPS[size]) {
    const x = X + dx, y = Y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const o = (y * W + x) * 3; for (let k = 0; k < 3; k++) buf[o + k] += (color[k] - buf[o + k]) * a;
  }
}
function cell(buf, i, j, color) {
  if (i < 0 || j < 0 || i >= GW || j >= GH) return;
  for (let y = j * CELL; y < (j + 1) * CELL; y++) for (let x = i * CELL, o = (y * W + x) * 3; x < (i + 1) * CELL; x++, o += 3) { buf[o] = color[0]; buf[o + 1] = color[1]; buf[o + 2] = color[2]; }
}
const base = Buffer.alloc(W * H * 3);
for (let i = 0; i < base.length; i += 3) base.set(PAPER, i);
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (back[r * COLS + c]) dot(base, c, r, back[r * COLS + c]);
const title = !TITLE ? new Uint8Array(W * H) : execFileSync('python3', ['title.py', TITLE], { maxBuffer: 1e8, cwd: import.meta.dirname });
for (let i = 0; i < W * H; i++) if (title[i]) for (let k = 0; k < 3; k++) base[i * 3 + k] += (INK[k] - base[i * 3 + k]) * title[i] / 255;

function nearTitle(c, r) {                         // flakes pass behind the letters, never touching them
  const X = Math.round((c + 0.5) * G), Y = Math.round((r + 0.5) * G);
  for (let y = Math.max(0, Y - 14); y <= Math.min(H - 1, Y + 14); y += 2) for (let x = Math.max(0, X - 14); x <= Math.min(W - 1, X + 14); x += 2) if (title[y * W + x]) return true;
  return false;
}
function frame(f) {
  const t = (f % FRAMES) / FPS, buf = Buffer.from(base), p = pose(t);
  for (const [c, r] of snowfall(f)) { const y = (r + 0.5) * G + OY; if (y < far((c + 0.5) * G + OX) - G && !nearTitle(c, r)) dot(buf, c, r, 1); }
  const g = renderCharacter(p);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (g[j * GW + i]) cell(buf, i, j, PALETTE[g[j * GW + i]]);
  const s = p && ride(t), gap = s ? hill(s.x) + 8 - s.y : 0, reach = 118 - gap * 0.16;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = front[r * COLS + c]; if (!v) continue;
    const x = (c + 0.5) * G + OX, d = (r + 0.5) * G + OY - hill(x) - 10;   // soft shadow on the slope, tighter with height
    dot(buf, c, r, v, s && d < 34 && Math.abs(x - s.x) < reach ? SHADOW : DOT);
  }
  for (const b of spray(t)) { const i = Math.round((b.x - OX) / CELL), j = Math.round((b.y - OY) / CELL); for (let y = 0; y < b.size; y++) for (let x = 0; x < b.size; x++) cell(buf, i + x, j + y, SPRAY[b.c]); }
  return buf;
}

const RAW = ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-'];
if (process.argv[2] === '--stills') {
  const [dir, ...times] = process.argv.slice(3); mkdirSync(dir, { recursive: true });
  for (const t of times) spawnSync('ffmpeg', [...RAW, '-frames:v', '1', `${dir}/${Number(t).toFixed(2)}.png`], { input: frame(Math.round(t * FPS)), stdio: ['pipe', 'inherit', 'inherit'] });
} else {
  const ff = spawn('ffmpeg', [...RAW, '-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF || '12', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709', '-movflags', '+faststart', process.argv[2]], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < FRAMES; f++) if (!ff.stdin.write(frame(f))) await once(ff.stdin, 'drain');
  ff.stdin.end(); const [code] = await once(ff, 'close'); process.exit(code);
}
