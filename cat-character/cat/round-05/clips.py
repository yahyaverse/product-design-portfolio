"""Round 5: bake the reworked cat for the page.

What is new compared with cat/homepage/clips.py:
  - two outlines per frame, near side and far side, pinned at the ears, tail tip and paws
  - walking is two loops (strolling and creeping) measured in distance, not time, so the page sets the pace
  - the jump is gone; "clamber" climbs one line of the page
  - every frame says where the cat's weight rests, so the page can let its lines sag

Run:  python clips.py ../../homepage/cat-clips.js
"""
import gzip, json, math, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np, shapely
from climb import *            # also brings in body.py
from timeline import pchip
import scene

FPS, TOL, GRID = 60, .7, .25
NEAR, FAR = (12, 40, 38, 36, 38), (26, 36, 26)      # points between pins
LETTER = scene.XS[-1]
LAG = dict(scene.LAG, blade=scene.LAG.get("body", 0), skin=0, ground=0)
assert not set(P) & set(C)      # two poses must never share a name
ALL = {**P, **C}

# where it sits down after the climb, in the units of the pose at the bottom
PH_END = 2.75
X_SIT = DX - STRIDE * (PH_END - UP_PHASE) + (walk(PH_END)["f1"][2] - P["sit"]["f1"][2])
BESIDE = 166 - LETTER                          # sitting next to the last letter, paw in reach
FOOT = BESIDE - X_SIT * K                      # standing on the lower line, about to climb
OFF_SIT = walk(0)["f1"][2] - P["sit"]["f1"][2]     # getting up keeps the near front paw where it is
STRIDES = 4                                    # from its bed to the foot of the climb
HOME = FOOT + (STRIDES * STRIDE + walk(-STRIDES)["f1"][2] - P["sit"]["f1"][2]) * K

GAITS = dict(walk=0., slink=.4, creep=.8)       # how low it goes; the page blends between neighbours
J = {}
def clip(name, main, lids, look=((0, (0, 0)),), **kw): J[name] = dict(main=main, lids=lids, look=list(look), end=main[-1][0], **kw)
cut_ = lambda keys, a, b, sh: [(round(t + sh, 4), v) for t, v in keys if a <= t <= b]

clip("sleep", [(0, "asleep"), (3.6, "asleep")], [(0, "shut")], breath=1, loop=1)
clip("stir", [(0, "asleep"), (1.9, "asleep")], [(0, "shut"), (.45, "shut"), (.75, "drowsy"), (1.15, "drowsy"), (1.4, "shut")], stir=1)
clip("rouse", [(0, "asleep"), (.95, "asleep"), (1.75, "sit"), (1.95, "sit")],
     [(0, "shut"), (.2, "shut"), (.5, "drowsy"), (.62, "shut"), (.7, "shut"), (.95, "drowsy"), (1.4, "sleepy")])
clip("doze", [(0, "sit"), (.75, "sit"), (1.65, "asleep"), (1.85, "asleep")],
     [(0, "sleepy"), (.25, "drowsy"), (.4, "shut"), (.5, "shut"), (.7, "drowsy"), (1.05, "shut")])
clip("sit", [(0, "sit"), (4, "sit")], [(0, "sleepy"), (2.4, "sleepy"), (2.45, "shut"), (2.54, "shut"), (2.64, "sleepy")],
     [(0, (0, 0)), (.8, (0, 0)), (1, (-.8, 0)), (1.9, (-.8, 0)), (2.5, (0, 0))], sway=1, loop=1)
clip("look", [(0, "sit"), (.05, "sit"), (.45, "curious"), (1.9, "curious"), (2.35, "sit"), (2.5, "sit")],
     [(0, "sleepy"), (.05, "sleepy"), (.3, "curious"), (1.2, "curious"), (1.25, "shut"), (1.33, "shut"), (1.42, "curious"), (1.9, "curious"), (2.25, "sleepy")],
     [(0, (0, 0)), (.1, (0, 0)), (.3, (.9, -.5)), (1.15, (.9, -.5)), (1.4, (-.7, -.4)), (1.9, (-.7, -.4)), (2.2, (0, 0))])
clip("read", [(0, "sit"), (.05, "sit"), (.5, "notice"), (3.4, "notice"), (3.9, "sit"), (4.1, "sit")],
     [(0, "sleepy"), (.1, "sleepy"), (.35, "curious"), (1.55, "curious"), (1.6, "shut"), (1.68, "shut"), (1.77, "curious"), (3.0, "curious"), (3.4, "sleepy")],
     [(0, (0, 0)), (.1, (0, 0)), (.35, (-1, -.5)), (.6, (-1, -.5)), (1.5, (-.1, -.4)), (1.7, (-1, .3)), (1.9, (-1, .3)), (2.9, (-.1, .4)), (3.5, (0, 0))])
clip("stretch", [(0, "sit"), (.1, "sit"), (.55, "lift"), (1.0, "stretch"), (2.15, "stretch"), (2.6, "sink"), (3.05, "asleep"), (3.25, "asleep")],
     [(0, "sleepy"), (.2, "sleepy"), (.5, "shut")], wag=1.03)
clip("melt", [(0, "asleep"), (.1, "asleep"), (.65, "melt"), (1.05, "puddle"), (1.45, "gone"), (1.6, "gone")], [(0, "shut"), (.35, "shut"), (.55, "none")])
clip("rise", [(0, "gone"), (.1, "gone"), (.6, "puddle"), (1.0, "puddle"), (1.5, "peek"), (2.5, "peek"), (3.0, "ears"), (3.4, "ears"), (3.75, "dip"), (4.8, "tall"), (5.45, "sit"), (5.65, "sit")],
     [(0, "none"), (1.25, "none"), (1.5, "drowsy"), (1.7, "sleepy"), (2.0, "sleepy"), (2.05, "shut"), (2.13, "shut"), (2.22, "sleepy")],
     [(0, (0, 0)), (1.65, (0, 0)), (1.77, (-1, 0)), (2.0, (-1, 0)), (2.2, (1, 0)), (2.45, (1, 0)), (2.7, (0, 0))])
clip("steal", [(0, "sit")] + cut_(scene.MAIN, 7.5, 12.25, -7.25) + [(5.2, "asleep")], [(0, "sleepy")] + cut_(scene.LIDS, 7.55, 12.05, -7.25),
     [(0, (0, 0))] + cut_(scene.LOOK, 7.5, 11.5, -7.25), slide=[(0, 0), (4.25, 0), (5.0, 1)])
ALL["off"] = shift(walk(-STRIDES), -(walk(-STRIDES)["f1"][2] - P["sit"]["f1"][2]), 0)
clip("setoff", [(0, "sit"), (.1, "sit"), (.8, "off"), (.95, "off")], [(0, "sleepy")], [(0, (0, 0)), (.5, (-.6, 0))])

# paws, a pause, then the heave: slow, slow, nothing, all at once
UP_TOP, STROLL, DOWN = 4.95, 2.1, .6; DONE = UP_TOP + STROLL + DOWN + .15
clip("clamber", [(0, "stand"), (.1, "stand"), (.42, "lookup"), (1.0, "lookup"), (1.36, "gather"), (1.46, "gather"), (1.8, "rear"), (2.02, "grip"), (2.12, "grip"), (2.42, "hang"), (3.05, "hang"),
     (3.36, "load"), (3.46, "load"), (3.66, "heave"), (3.86, "belly"), (4.1, "knee"), (4.36, "over"), (4.62, "settle"), (UP_TOP, "top"), (DONE, "top")],
     [(0, "curious"), (1.5, "curious"), (1.8, "wide"), (2.3, "wide"), (2.5, "curious"), (2.62, "curious"), (2.67, "shut"), (2.76, "shut"), (2.86, "curious"), (3.3, "curious"), (3.55, "drowsy"), (4.1, "drowsy"), (4.5, "curious"), (DONE - .75, "curious"), (DONE - .3, "sleepy")],
     [(0, (-.7, 0)), (.1, (-.7, 0)), (.32, (-.4, -1)), (2.2, (-.4, -.9)), (2.45, (-1, -.1)), (2.75, (-1, -.1)), (3.0, (-.5, -.7)), (3.9, (-.8, -.2)), (4.7, (-1, .1)), (DONE - .6, (-1, .2)), (DONE - .1, (0, 0))],
     low=[(0, 1), (1.9, 1), (2.15, .7), (3.0, .7), (3.35, 1.25), (3.52, 1.35), (3.62, 0)],
     top=[(0, 0), (1.98, 0), (2.12, .45), (3.05, .5), (3.4, .6), (3.6, 1.15), (4.36, 1.2), (4.6, 1.45), (5.0, 1)])

keyed = lambda keys, t: float(pchip([a for a, _ in keys], [[b] for _, b in keys], t)[0]) if len(keys) > 1 else float(keys[0][1])
def lerp(a, b, u): return {k: a[k] * (1 - u) + b[k] * u for k in a if k in b}


def at(name, t):
    if name in GAITS: return walk(t, STRIDE, GAITS[name]), LID["sleepy"], (0, 0)
    c = J[name]; ts = [a for a, _ in c["main"]]
    st = {k: pchip(ts, [ALL[n][k] for _, n in c["main"]], t - lag) for k, lag in LAG.items()}
    if name == "clamber" and t > UP_TOP + .1:
        u = min(1, (t - UP_TOP - .1) / STROLL); ph = UP_PHASE + (PH_END - UP_PHASE) * (u * u * (3 - 2 * u))
        st = shift(walk(ph), DX - STRIDE * (ph - UP_PHASE), -H)
        v = smooth((t - UP_TOP - .1 - STROLL * .97) / (DOWN - .05))
        if v > 0: st = lerp(st, shift(P["sit"], X_SIT, -H), v)
    if c.get("breath"):
        w = 2.4 * math.sin(math.pi * t / c["end"]) ** 2
        st["hsize"] = st["hsize"] + A(0, w); st["body"] = st["body"] - np.outer([1, 1, .5, 0], [0, w, 0])
    if c.get("sway"):
        w = math.sin(math.pi * t / c["end"]) ** 2 * math.sin(4 * math.pi * t / c["end"])
        st["tail"] = st["tail"] + np.outer([0, 0, .2, .5, .9, 1.1], [7 * w, 2 * w, 0])
        st["body"] = st["body"] - np.outer([0, .4, .8, 1], [0, 1.2 * math.sin(math.pi * t / c["end"]) ** 2, 0])
    if "wag" in c and c["wag"] < t < c["wag"] + 1.05:
        v = t - c["wag"]; w = math.sin(math.pi * v / 1.05) ** 2 * math.sin(2 * math.pi * v / .7)
        st["tail"] = st["tail"] + np.outer([0, .15, .4, .7, 1, 1.1], [7, 0, 0]) * w
    if name == "clamber" and 2.3 < t < 3.2:          # the tail works out the balance while the rest holds still
        w = math.sin(math.pi * (t - 2.3) / .9) ** 2 * math.sin(2 * math.pi * (t - 2.3) / .6)
        st["tail"] = st["tail"] + np.outer([0, .1, .3, .6, .9, 1.2], [1, -9, 0]) * w
    if "stir" in c:
        up = 5 * math.sin(math.pi * min(1, max(0, (t - .4) / 1.1))) ** 2
        st["head"] = st["head"] - A(0, up); st["eyes"] = st["eyes"] - A(0, up, 0)
        st["ears"] = st["ears"] - .22 * sum(math.sin(math.pi * (t - a) / .16) for a in (.2, .42) if a < t < a + .16)
        w = math.sin(math.pi * min(1, max(0, (t - .7) / 1.0))) ** 2
        st["tail"] = st["tail"] - np.outer([0, 0, 0, .3, .8, 1], [0, 13 * w, 0])
    lid = keyed([(a, LID[b]) for a, b in c["lids"]], t)
    look = pchip([a for a, _ in c["look"]], [b for _, b in c["look"]], t) if len(c["look"]) > 1 else (0, 0)
    return st, lid, look


# ---------- outlines with pins ----------
def toe(v, kind):
    limb, paw = bones(kind, *v); d = paw[1, :2] - paw[0, :2]; n = np.hypot(*d)
    return paw[1, :2] + (d / n if n > .05 else A(-1, 0)) * paw[1, 2]


def ring(g, pins, counts):
    """Outline points between pins, so an ear stays an ear and a paw stays a paw."""
    xy = shapely.get_coordinates(shapely.segmentize(shapely.geometry.polygon.orient(g, 1), 1.0).exterior)[:-1]
    near_ = lambda q, a, b: a + int(np.argmin(((xy[a:b] - q) ** 2).sum(1)))
    xy = np.roll(xy, -near_(pins[0], 0, len(xy)), 0); n = len(xy); idx = [0]
    for m, q in enumerate(pins[1:], 1): idx.append(near_(q, idx[-1] + 1, n - (len(pins) - m) + 1))
    xy = np.r_[xy, xy[:1]]; idx.append(n); out = []
    for a, b, m in zip(idx, idx[1:], counts):
        p = xy[a:b + 1]; s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; q = np.linspace(0, s[-1], m + 1)[:-1]
        out.append(np.c_[np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])])
    return np.concatenate(out)


def near_pins(st):
    e = min(1, float(st["ears"][0])); sx, sy = st["skull"]; r = math.radians(float(st["rot"][0]))
    def tip(side):
        x, y = side * 28.6 * (.75 + .25 * e) * sx, min((6 - 43 * e) - 13 + 8 * (1 - e) - 2, -36) * sy
        return A(x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r)) + st["head"]
    a, b = st["tail"][-2], st["tail"][-1]; d = b[:2] - a[:2]
    return [tip(-1), tip(1), b[:2] + d / (np.hypot(*d) + 1e-6) * b[2], toe(st["b1"], "hind"), toe(st["f1"], "fore")]


def far_pins(st):
    b = st["body"]; d = b[3, :2] - b[0, :2] + A(-.01, 0); d = d / np.hypot(*d); m = (b[1] + b[2]) / 2
    return [m[:2] + A(-d[1], d[0]) * m[2], toe(st["b2"], "hind"), toe(st["f2"], "fore")]


def rests(st, body, lines):
    """For each line: the left and right edge of what touches it, and how heavy that is."""
    out = []
    for y in lines:
        pts = [shapely.get_coordinates(g) for g in body if not g.is_empty]; xy = np.concatenate(pts) if pts else np.zeros((0, 2))
        toes = [(v[2] + s * 7, v[3]) for k in LEGS for v in [st[k]] for s in (-1, 1) if abs(v[3] - (y - 6)) < 3.5]
        flat = xy[np.abs(xy[:, 1] - y) < 1.2][:, 0] if y == 200 or (len(xy) and xy[:, 1].max() < y + 2) else np.array([])
        hx, w = st["haunch"][0], st["hsize"][0]        # the tail lies on the line but weighs nothing
        xs = [x for x in flat if hx - w <= x <= hx + w] + [a for a, _ in toes]
        out.append((min(xs), max(xs)) if xs else None)
    return out


def frame(job):
    name, i = job; st, lid, look = at(name, i / FPS); n = near(st); f = far(st)
    ok = not n.is_empty and n.area > 60; okf = ok and not f.is_empty and f.area > 60
    a = ring(n, near_pins(st), NEAR) if ok else None; b = ring(f, far_pins(st), FAR) if okf else None
    hidden = b is None or shapely.Polygon(b).buffer(0).difference(n.buffer(.6)).area < 1.5
    lines = (200, 200 - H) if name == "clamber" else (200,); touch = rests(st, (n, f), lines)
    if name in GAITS:
        down = [st[k][2] for k, o in LEGS.items() if (i / FPS + o) % 1 < STANCE]; touch = [(min(down) - 7, max(down) + 7)]
    return a, b, hidden, [*st["eyes"], float(st["rot"][0]), lid, *look], touch, n.area if ok else 0


def thin(vals, tol):
    v = np.array(vals, float); keep = [0]; i = 0
    while i < len(v) - 1:
        j = i + 1
        while j + 1 < len(v):
            u = np.linspace(0, 1, j + 2 - i)[:, None]
            if (np.abs(v[i] * (1 - u) + v[j + 1] * u - v[i:j + 2]) > tol).any(): break
            j += 1
        keep.append(j); i = j
    return [[k, *(round(float(x), 2) for x in v[k])] for k in keep]


def off(p, q):
    a, b = shapely.linearrings(p), shapely.linearrings(q)
    return max(shapely.distance(shapely.points(p), b).max(), shapely.distance(shapely.points(q), a).max())


def pack(args):
    """Keep only the frames that matter. A far side nobody can see may drift, as long as it stays hidden."""
    key, Q, hid, cover = args; keep, i = [0], 0
    def bad(k, p):
        if hid is None or not hid[k]: return off(p, Q[k]) > TOL
        return shapely.Polygon(p).buffer(0).difference(shapely.Polygon(cover[k]).buffer(.8)).area > 1.5
    while i < len(Q) - 1:
        j = i + 1
        while j + 1 < len(Q) and j - i < 24:
            n = j + 1 - i
            if any(bad(i + k, Q[i] * (1 - k / n) + Q[j + 1] * k / n) for k in range(1, n)): break
            j += 1
        keep.append(j); i = j
    txt = ""; firsts = []
    for k in keep:
        q = np.round(Q[k] / GRID).astype(int); dq = np.diff(q, axis=0).ravel()
        assert -45 <= dq.min() and dq.max() <= 46, (key, k, dq.min(), dq.max())
        firsts += [int(v) for v in q[0]]; txt += "".join(chr(80 + v) for v in dq)
    return key, dict(keys=keep, first=firsts, shape=txt)


def filled(Q):
    good = [i for i, p in enumerate(Q) if p is not None]
    return [p if p is not None else Q[min(good, key=lambda g: abs(g - i))] * [1, 0] + [0, 200] for i, p in enumerate(Q)]


def main(out):
    names = [*J, *GAITS]; jobs = [(n, i) for n in names for i in range((int(round(J[n]["end"] * FPS)) if n in J else FPS) + 1)]
    with Pool() as pool:
        by = {}
        for (n, _), g in zip(jobs, pool.map(frame, jobs, 6)): by.setdefault(n, []).append(g)
        work = []; truth = {}
        for n, fs in by.items():
            a = filled([f[0] for f in fs]); truth[n] = np.array(a); work.append(((n, "near"), a, None, None)); hid = [f[2] for f in fs]
            if not all(hid): b = filled([f[1] for f in fs]); truth[n + "/far"] = np.array(b); work.append(((n, "far"), b, hid, a))
        packed = dict(pool.map(pack, work, 1))
    full = by["sit"][0][5]; clips = {}
    for n, fs in by.items():
        c = J.get(n, {}); d = dict(frames=len(fs) - 1, near=packed[n, "near"], eyes=thin([f[3] for f in fs], [.12, .12, .01, .3, .25, .04, .04]))
        if (n, "far") in packed: d["far"] = packed[n, "far"]
        if c.get("loop") or n in GAITS: d["loop"] = True
        rows = []
        for m in range(len(fs[0][4])):
            seen = [f[4][m] for f in fs]; good = [i for i, s in enumerate(seen) if s]; line = []
            for i, s in enumerate(seen):
                w = keyed(c["low" if m == 0 else "top"], i / FPS) if "low" in c else min(1, fs[i][5] / (full * .8))
                line.append([*(s or seen[min(good, key=lambda g: abs(g - i))]), max(0, w) if s else 0])
            rows.append(thin(line, [2.5, 2.5, .03]))
        d["rests"] = rows
        if "slide" in c: d["slide"] = thin([[keyed(c["slide"], i / FPS)] for i in range(len(fs))], [.004])
        clips[n] = d
    steal = lambda a, b: thin([pchip([t for t, _ in scene.STEAL], [v for _, v in scene.STEAL], a + i / FPS) for i in range(int(round((b - a) * FPS)) + 1)], [.1, .1, .6])
    data = dict(near=sum(NEAR), far=sum(FAR), grid=GRID, scale=round(K, 5), rise=96, grip=2.02, stride=round(STRIDE * K, 3), strides=STRIDES, clips=clips,
                home=round(HOME, 2), foot=round(FOOT, 2), beside=round(BESIDE, 2), nap=round(BESIDE + 23, 2),
                letter=dict(taps=[1.02, 1.59], steal=steal(7.25, 12.45), hop=steal(13.95, 14.65)))
    txt = "// The cat's motion, baked by cat/round-05/clips.py. Don't edit by hand.\nwindow.CAT_CLIPS = " + json.dumps(data, separators=(",", ":")) + ";\n"
    Path(out).write_text(txt)
    print(len(jobs), "frames ->", sum(len(p["keys"]) for p in packed.values()), "keyframes,", len(txt) // 1024, "KB,", len(gzip.compress(txt.encode())) // 1024, "KB zipped")
    print({n: (len(fs), len(packed[n, "near"]["keys"]), len(packed[n, "far"]["keys"]) if (n, "far") in packed else 0) for n, fs in by.items()})
    print("home %.1f foot %.1f beside %.1f, right edge asleep %.1f" % (HOME, FOOT, BESIDE, LETTER + HOME + truth["sleep"][0][:, 0].max() * K))
    for n, q in truth.items():      # the fastest single step anywhere on the outline, in page px
        m = [off(q[i], q[i + 1]) * K for i in range(len(q) - 1)]; k = int(np.argmax(m))
        if max(m) > 2: print("  fastest", n, "%.1fpx at %.2fs" % (m[k], k / FPS))

if __name__ == "__main__": main(sys.argv[1])
