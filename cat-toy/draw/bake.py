"""Bakes the toy's own copy of the cat's motion: the moves it shares with the homepage cat, plus being lifted, held, falling, landing, leaping, pouncing and batting.

Run:  python bake.py ../cat-clips.js              every move, about 40 seconds
      python bake.py ../cat-clips.js drop land    only the moves you changed
Needs numpy and shapely. It only reads from cat-character/, so the homepage cat never changes.
"""
import gzip, json, math, sys
from multiprocessing import Pool
from play import *
import moves as m
from moves import J, FPS, KEYS, GAITS, NEAR, FAR, FACES, pchip, thin, pack, filled, near_pins, far_pins, ring, STRIDE, SLIP, SETTLE

m.TOL = .4                                                         # how far a saved outline may be from the drawing: finer than the homepage, because here he is drawn bigger
SHARED = ["rise", "sit", "look", "wash", "turn", "setoff", "sitdown", "doze", "sleep", "stir", "rouse"]
for name in list(J):
    if name not in SHARED: del J[name]
GROUND0 = float(S["brace"]["f1"][-1, 1] + 8.6)                     # brace is drawn just above the line; land starts with the paws on it
S["brace_down"] = lift(S["brace"], 200 - GROUND0); ALL.update(S)
m.clip("land", [(t, "brace_down" if n == "brace" else n) for t, n in LAND],
       [(0, "startled"), (.05, "startled"), (.13, "asleep"), (.26, "asleep"), (.42, "drowsy"), (.6, "open")], [(0, (-.5, .7)), (.2, (-.4, .3)), (.6, (-.4, 0)), (.9, (-.4, 0))])
S["plunge_down"] = lift(S["plunge"], 200 - float(S["plunge"]["f1"][-1, 1] + 8.6)); ALL.update(S)      # and a pounce ends with its paws on it
for name, (poses_, faces, *more) in PLAY.items(): m.clip(name, poses_, faces, **(more[0] if more else {}))
timed = m.at
def at(name, t):
    if name == "aim": st, eye = timed(name, t); return wiggled(st, t), eye
    if name in STEPS: st, eye = timed(name, t); keys = J[name]["main"]; return stepped(STEPS[name], st, t, ALL[keys[0][1]], ALL[keys[-1][1]]), eye
    if name not in SCRUBS: return timed(name, t)
    keys = SCRUBS[name]; ts = [a for a, _ in keys]; st = {k: pchip(ts, [ALL[n][k] for _, n in keys], t) for k in KEYS}
    return st, [*st["head"], st["hsize"], st["hrot"], st["turn"], st["lift"], *FACES["open"], 0.]
def nape(s):
    """The skin at the back of the neck: out from the top of the spine, away from the face and a little up."""
    b = s["body"]; d = b[4, :2] - b[3, :2]
    if np.hypot(*d) < 1: return b[4, :2] - [0, b[4, 2]]              # a puddle has no neck yet: hold it by the top
    d = d / np.hypot(*d); q = A(-d[1], d[0]) + .45 * d; return b[4, :2] + q / np.hypot(*q) * b[4, 2]
def frame(job):
    name, i = job; st, eye = at(name, i / FPS); n, f = near(st), far(st)
    if name == "roll":                                                 # upside down, the far outline goes the long way round behind his belly: leave out the part nobody sees
        u = min(1, max(0, -float(st["hrot"]) / 108)); f = f.intersection(shapely.box(-900, -900, 1200, 200 - 52 * u)); f = max(f.geoms, key=lambda g: g.area) if f.geom_type == "MultiPolygon" else f
    ok = not n.is_empty and n.area > 60; okf = ok and not f.is_empty and f.area > 60
    a = ring(n, near_pins(st), NEAR) if ok else None; b = ring(f, far_pins(st), FAR) if okf else None
    hidden = b is None or shapely.Polygon(b).buffer(0).difference(n.buffer(.6)).area < 1.5
    return a, b, hidden, [float(v) for v in eye], [float(v) for v in nape(st)]

def even(line, n):
    """The same line as n points, evenly spread."""
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(line[:, :2], axis=0).T))]; q = np.linspace(0, d[-1], n)
    return np.c_[[np.interp(q, d, line[:, k]) for k in range(line.shape[1])]].T, d[-1]
CUTS = dict(body=(.25, .5, .75, 1), f1=(.45, .75, 1), b1=(.45, .75, 1), tail=(.28, .52, .76, 1), f2=(.45, .75, 1), b2=(.45, .75, 1))      # where each limb has its joints
def bones(s):
    """The held skeleton in any pose: the angle of every rod (0 is straight down, more is further forwards), then their lengths, then where each limb starts,
    measured from the neck. It lets the skeleton take over from a drawing, or steer into one, without anything changing size or place."""
    turn, long, start = [], [], []; neck = nape(s)
    for n, cuts in CUTS.items():
        l = brush_line(s["tail"])[0] if n == "tail" else curve(s[n][::-1] if n == "body" else s[n], 24); d = np.r_[0, np.cumsum(np.hypot(*np.diff(l[:, :2], axis=0).T))]; q = np.r_[0, cuts] * d[-1]
        x, y = np.interp(q, d, l[:, 0]), np.interp(q, d, l[:, 1]); turn += list(np.arctan2(-np.diff(x), np.diff(y))); long += list(np.hypot(np.diff(x), np.diff(y))); start += [neck[0] - x[0], y[0] - neck[1]]
    return turn + long + start
def track(name, frames):
    a = np.array([bones(at(name, i / FPS)[0]) for i in range(frames + 1)]); k = sum(map(len, CUTS.values())); back = -1 if name in ("raise_", "up", "over") else 1
    a[:, :k] = np.unwrap(a[::back, :k], axis=0)[::back]; return thin(a.tolist(), [.02] * k + [.6] * (a.shape[1] - k))      # each limb goes the short way round, starting from hanging
def rig():
    """The held cat, ready to bend. Every outline point is told which limb it belongs to and how far along that limb it sits.
    Where a leg meets the body, a point belongs a bit to both, so the skin stretches there instead of tearing."""
    s = S["bind"]; lines = dict(body=curve(s["body"][::-1], 24), f1=curve(s["f1"], 24), b1=curve(s["b1"], 24), tail=brush_line(s["tail"])[0], f2=curve(s["f2"], 24), b2=curve(s["b2"], 24))
    skull = head(s).exterior; limbs = {n: even(l, 13 if n == "body" else 9) for n, l in lines.items()}; order = ["body", "head", "f1", "b1", "tail", "f2", "b2"]
    def skin(ring_, names, thinner):
        W = np.zeros((len(ring_), len(names))); U = np.zeros_like(W)
        for i, q in enumerate(ring_):
            for k, n in enumerate(names):
                if n == "head": gap = skull.distance(shapely.Point(q))
                else:
                    l = even(lines[n], 400)[0]; far_ = np.hypot(l[:, 0] - q[0], l[:, 1] - q[1]); j = int(np.argmin(far_)); gap = far_[j] - np.interp(j, range(400), l[:, 2]) + (thinner if n == "body" else 0)
                    gap = min(gap, (far_ - l[:, 2]).min() + (thinner if n == "body" else 0)); U[i, k] = j / 399 * limbs[n][1]
                W[i, k] = math.exp(-(max(0, gap) / 4.5) ** 2)
            W[i] /= W[i].sum() + 1e-9
        for k, n in enumerate(names):                                  # a leg only takes over once it is clear of the body
            if n not in ("body", "head"): v = np.clip((U[:, k] / limbs[n][1] - .1) / (.2 if n == "tail" else .3), 0, 1); W[:, k] *= v * v * (3 - 2 * v)
        W[:, 0] = 1 - W[:, 1:].sum(1)
        for _ in range(3): W = (np.roll(W, 1, 0) + 2 * W + np.roll(W, -1, 0)) / 4
        out = []
        for i in range(len(ring_)):
            keep = [k for k in range(1, len(names)) if W[i, k] > .015]; out.append([x for k in keep for x in (order.index(names[k]), round(float(U[i, k]), 1), round(float(W[i, k]), 3))])
        return out
    n, f = ring(near(s), near_pins(s), NEAR), ring(far(s), far_pins(s), FAR); r2 = lambda a: [round(float(x), 2) for x in np.ravel(a)]
    return dict(shape=r2(n) + r2(f), skin=skin(n, ["body", "head", "f1", "b1", "tail"], 0) + skin(f, ["body", "f2", "b2"], 3), order=order, nape=r2(nape(s)),
        limbs={n: dict(line=r2(l[:, :2]), long=round(float(d), 2), cuts=CUTS[n]) for n, (l, d) in limbs.items()}, eyes=r2([*s["head"], s["hsize"], s["hrot"], s["turn"], s["lift"], *FACES["open"], 0]), neck=r2(s["head"] + A(17, 19)))

def main(out, only=()):
    ends = {**{n: J[n]["end"] for n in J}, **{n: k[-1][0] for n, k in SCRUBS.items()}, **{n: 1. for n in GAITS}}; ends = {n: e for n, e in ends.items() if not only or n in only}
    jobs = [(n, i) for n, e in ends.items() for i in range(int(round(e * FPS)) + 1)]
    with Pool() as pool:
        by = {}
        for (n, _), g in zip(jobs, pool.map(frame, jobs, 6)): by.setdefault(n, []).append(g)
        work = []
        for n, fs in by.items():
            a = filled([f[0] for f in fs]); b = filled([f[1] for f in fs]); hid = [f[2] for f in fs]
            work += [((n, "near"), a, None, None), ((n, "far"), b, hid, a)]
        packed = dict(pool.map(pack, work, 1))
    start = 'window.CAT_CLIPS = '; clips = json.loads(Path(out).read_text().split(start, 1)[1].rstrip()[:-1])['clips'] if only else {}
    for n, fs in by.items():
        clips[n] = dict(frames=len(fs) - 1, near=packed[n, "near"], far=packed[n, "far"], eyes=thin([f[3] for f in fs], [.12, .12, .01, .3, .03, .15, .15, .2, .2, .6, .04, .02, .12, .06]), nape=thin([f[4] for f in fs], [.3, .3]))
        if n in SCRUBS: clips[n]["bones"] = track(n, len(fs) - 1)
        if J.get(n, {}).get("loop") or n in GAITS: clips[n]["loop"] = True
    data = dict(near=sum(NEAR), far=sum(FAR), grid=m.GRID, stride=STRIDE, clips=clips, held=rig(), faces={k: [round(float(x), 2) for x in v] for k, v in FACES.items()})
    txt = "// The toy cat's motion, baked by draw/bake.py. Don't edit by hand.\nwindow.CAT_CLIPS = " + json.dumps(data, separators=(",", ":")) + ";\n"; Path(out).write_text(txt)
    print(len(jobs), "frames ->", sum(len(p["keys"]) for p in packed.values()), "keyframes,", len(txt) // 1024, "KB,", len(gzip.compress(txt.encode())) // 1024, "KB zipped")

if __name__ == "__main__": main(sys.argv[1], sys.argv[2:])
