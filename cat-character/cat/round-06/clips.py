"""Round 6: bake the soft cat for the page. Same format as round 5, with these changes:

  - the puddle happens once, when the page opens. After that it is always a cat, so there is no melting
  - "leapup" and "leapdown" carry their balance point, and the page flies it along a gravity arc
  - "turn" ends facing the reader. Played again in mirror image and backwards, it faces the other way
  - nothing records weight on the lines any more

Run:  python clips.py ../../homepage/cat-clips.js
"""
import gzip, json, math, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np, shapely
from leap import *             # also brings in body.py
from timeline import pchip
import scene

FPS, TOL, GRID = 60, .7, .25
NEAR, FAR = (12, 40, 38, 36, 38), (26, 36, 26)      # points between pins
LETTER = scene.XS[-1]
LAG = dict(scene.LAG, blade=scene.LAG.get("body", 0), skin=0, ground=0)
GAITS = dict(walk=0., slink=.4, creep=.8)       # how low it goes; the page blends between neighbours

# where it sits next to the last letter, and how far standing up shifts it. Everything is measured from its middle (x=126).
LEDGE = 166 - LETTER + 126 * K
RISE_SHIFT = (P["sit"]["f1"][2] - F["f1"][2]) * K
WALKS, DX = 4, 97                               # strides and leap between its two spots on a wide page
HOME = LEDGE + WALKS * STRIDE * K + DX

sym = lambda x, y, tx, ty, k, th: ((126 - x, y, 126 - tx, ty, 0, k, th), (126 + x, y, 126 + tx, ty, 0, k, th))
b_, f_ = sym(12, 172, 20, TOE, .35, .85), sym(13, 134, 16, TOE, .95, .9)
P["front"] = dict(P["sit"], body=A((126, 160, 41), (126, 131, 34), (126, 105, 27), (126, 87, 25)), haunch=A(126, 180), hsize=A(47, 24), blade=A(126, 108, 8), head=A(126, 61), rot=A(0), eyes=A(126, 63, 1.08),
    tail=A((138, 184, 12), (144, 182, 10), (148, 179, 10), (151, 176, 10), (153, 173, 10), (154, 170, 10)), b1=A(*b_[0]), b2=A(*b_[1]), f1=A(*f_[0]), f2=A(*f_[1]))
P["swish"] = dict({k: P["sit"][k] * .6 + P["front"][k] * .4 for k in P["sit"]}, tail=A((150, 187, 13), (174, 190, 11), (194, 191, 10.5), (208, 190, 10.5), (218, 187, 10.5), (225, 183, 10)))      # tail laid flat, about to slip behind
P["stood"] = shift(F, RISE_SHIFT / K, 0)          # standing, seen from where it sat
P["perch"] = dict({k: P["sit"][k] * .5 + P["stood"][k] * .5 for k in P["sit"]}, body=A((154, 160, 34), (140, 138, 31), (127, 122, 27), (117, 106, 23)), haunch=A(152, 172), hsize=A(36, 26), head=A(100, 78), eyes=A(100, 80, 1.07),
    b1=A(160, 166, 152, TOE, 0, .6, 1), b2=A(156, 166, 166, TOE, 0, .6, .95), f1=A(110, 136, 91, TOE, 0, 1, .95), f2=A(117, 138, 112, TOE, 0, 1, .92))      # rump first, head last
for n, (px, py), (hx, hy), r in (("lick", (62, 122), (112, 86), -15), ("lap", (60, 109), (106, 95), -21)):
    P[n] = dict(P["notice"], f1=A(104, 144, px, py, 96, 1.05, 1), head=A(hx, hy), rot=A(r), eyes=A(hx + .4, hy + 2, 1.08))
assert not set(P) & set(L)                       # two poses must never share a name
ALL = {**P, **L}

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
clip("rise", [(0, "gone"), (.1, "gone"), (.6, "puddle"), (1.0, "puddle"), (1.5, "peek"), (2.5, "peek"), (3.0, "ears"), (3.4, "ears"), (3.75, "dip"), (4.8, "tall"), (5.45, "sit"), (5.65, "sit")],
     [(0, "none"), (1.25, "none"), (1.5, "drowsy"), (1.7, "sleepy"), (2.0, "sleepy"), (2.05, "shut"), (2.13, "shut"), (2.22, "sleepy")],
     [(0, (0, 0)), (1.65, (0, 0)), (1.77, (-1, 0)), (2.0, (-1, 0)), (2.2, (1, 0)), (2.45, (1, 0)), (2.7, (0, 0))])
clip("steal", [(0, "sit")] + cut_(scene.MAIN, 7.5, 11.5, -7.25) + [(4.7, "sit"), (4.85, "sit")], [(0, "sleepy")] + cut_(scene.LIDS, 7.55, 12.0, -7.25),
     [(0, (0, 0))] + cut_(scene.LOOK, 7.5, 10.85, -7.25) + [(4.4, (0, 0))])
clip("giveback", [(0, "sit"), (.1, "sit"), (.42, "notice"), (1.0, "notice"), (1.2, "paw"), (1.4, "paw"), (1.52, "tap"), (1.72, "paw"), (2.05, "notice"), (2.75, "notice"), (3.2, "sit"), (3.35, "sit")],
     [(0, "sleepy"), (.15, "sleepy"), (.4, "curious"), (2.2, "curious"), (2.25, "shut"), (2.36, "shut"), (2.5, "sleepy")],
     [(0, (0, 0)), (.1, (0, 0)), (.35, (-1, .8)), (1.5, (-1, .8)), (1.75, (-1, -.1)), (2.7, (-1, -.1)), (3.1, (0, 0))])
clip("wash", [(0, "sit"), (.1, "sit"), (.5, "lick")] + [(.5 + .36 * i + d, n) for i in range(4) for d, n in ((.18, "lap"), (.36, "lick"))] + [(2.5, "lick")] + [(2.5 + .36 * i + d, n) for i in range(3) for d, n in ((.18, "lap"), (.36, "lick"))] + [(4.1, "sit"), (4.3, "sit")],
     [(0, "sleepy"), (.25, "sleepy"), (.5, "shut"), (1.96, "shut"), (2.1, "drowsy"), (2.4, "drowsy"), (2.52, "shut"), (3.6, "shut"), (3.95, "sleepy")])
clip("turn", [(0, "sit"), (.06, "sit"), (.3, "swish"), (.58, "front")], [(0, "sleepy"), (.36, "sleepy"), (.5, "shut"), (.58, "shut")])
clip("setoff", [(0, "sit"), (.1, "sit"), (.42, "perch"), (.8, "stood"), (.95, "stood")], [(0, "sleepy")], [(0, (0, 0)), (.5, (-.6, 0))])
clip("sitdown", [(0, "stood"), (.05, "stood"), (.45, "perch"), (.85, "sit"), (1.0, "sit")], [(0, "sleepy")], [(0, (-.6, 0)), (.3, (-.6, 0)), (.8, (0, 0))])

AIR = {k: flight(k, DX) for k in LEAPS}; MARKS = {k: timing(k, AIR[k]) for k in LEAPS}
for k, lids, look in (("up", [(0, "curious"), (1.8, "curious"), (1.95, "wide"), ("c", "wide"), ("d", "curious"), ("e", "sleepy")], [(0, (-.7, 0)), (.1, (-.7, 0)), (.32, (-.4, -1)), (1.95, (-.5, -1)), ("c", (-.8, .5)), ("d", (-.8, .1)), ("e", (-.6, 0))]),
                      ("down", [(0, "sleepy"), (.15, "sleepy"), (.4, "curious"), (1.5, "curious"), (1.62, "wide"), ("c", "wide"), ("d", "drowsy"), ("e", "sleepy")], [(0, (-.6, 0)), (.1, (-.6, 0)), (.35, (-.8, .9)), ("c", (-.8, .9)), ("d", (-.8, .4)), ("e", (-.6, 0))])):
    m = MARKS[k]; when = dict(c=m[2], d=m[3], e=m[3] + LEAPS[k]["after"][-1][0] - .1); fix = lambda keys: [(when.get(a, a), v) for a, v in keys]
    clip("leap" + k, [(m[3] + LEAPS[k]["after"][-1][0], "stand")], fix(lids), fix(look), leap=k)

keyed = lambda keys, t: float(pchip([a for a, _ in keys], [[b] for _, b in keys], t)[0]) if len(keys) > 1 else float(keys[0][1])
def lerp(a, b, u): return {k: a[k] * (1 - u) + b[k] * u for k in a if k in b}


def at(name, t):
    if name in GAITS: return walk(t, STRIDE, GAITS[name]), LID["sleepy"], (0, 0)
    c = J[name]; ts = [a for a, _ in c["main"]]
    if "leap" in c: st = leap(c["leap"], t, MARKS[c["leap"]])
    else: st = {k: pchip(ts, [ALL[n][k] for _, n in c["main"]], t - lag * (name != "turn")) for k, lag in LAG.items()}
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
    q = soft_leg(kind, v); d = q[2, :2] - q[1, :2]; n = np.hypot(*d)
    return q[2, :2] + (d / n if n > .05 else A(-1, 0)) * q[2, 2]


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


def frame(job):
    name, i = job; st, lid, look = at(name, i / FPS); n = near(st); f = far(st)
    ok = not n.is_empty and n.area > 60; okf = ok and not f.is_empty and f.area > 60
    a = ring(n, near_pins(st), NEAR) if ok else None; b = ring(f, far_pins(st), FAR) if okf else None
    hidden = b is None or shapely.Polygon(b).buffer(0).difference(n.buffer(.6)).area < 1.5
    return a, b, hidden, [*st["eyes"], float(st["rot"][0]), lid, *look], list(mass(st)) if name.startswith("leap") else None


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
    clips = {}
    for n, fs in by.items():
        c = J.get(n, {}); d = dict(frames=len(fs) - 1, near=packed[n, "near"], eyes=thin([f[3] for f in fs], [.12, .12, .01, .3, .25, .04, .04]))
        if (n, "far") in packed: d["far"] = packed[n, "far"]
        if c.get("loop") or n in GAITS: d["loop"] = True
        if "leap" in c: d["mass"] = thin([f[4] for f in fs], [.12, .12]); d["marks"] = [round(m, 4) for m in MARKS[c["leap"]]]; d["poise"] = [[round(float(v), 2) for v in m] for m in AIR[c["leap"]]["m"]]
        clips[n] = d
    steal = lambda a, b: thin([pchip([t for t, _ in scene.STEAL], [v for _, v in scene.STEAL], a + i / FPS) for i in range(int(round((b - a) * FPS)) + 1)], [.1, .1, .6])
    data = dict(near=sum(NEAR), far=sum(FAR), grid=GRID, scale=round(K, 5), stride=round(STRIDE * K, 3), walks=WALKS, clips=clips, home=round(HOME, 2), ledge=round(LEDGE, 2), stand=round(RISE_SHIFT, 2), nap=23,
                slide=dict(doze=[.75, 1.65], rouse=[.95, 1.75], stretch=[.1, .6]), gravity=G, clear=CLEAR,
                letter=dict(taps=[1.02, 1.59], steal=steal(7.25, 11.95), hop=steal(13.95, 14.65), back=1.49))
    txt = "// The cat's motion, baked by cat/round-06/clips.py. Don't edit by hand.\nwindow.CAT_CLIPS = " + json.dumps(data, separators=(",", ":")) + ";\n"
    Path(out).write_text(txt)
    print(len(jobs), "frames ->", sum(len(p["keys"]) for p in packed.values()), "keyframes,", len(txt) // 1024, "KB,", len(gzip.compress(txt.encode())) // 1024, "KB zipped")
    print({n: (len(fs), len(packed[n, "near"]["keys"]), len(packed[n, "far"]["keys"]) if (n, "far") in packed else 0) for n, fs in by.items()})
    print("home %.1f ledge %.1f stand %.1f, right edge asleep %.1f" % (HOME, LEDGE, RISE_SHIFT, LETTER + HOME + (truth["sleep"][0][:, 0].max() - 126) * K))
    np.save(sys.argv[2], truth, allow_pickle=True) if len(sys.argv) > 2 else None
    for n, q in truth.items():      # the fastest single step anywhere on the outline, in page px
        m = [off(q[i], q[i + 1]) * K for i in range(len(q) - 1)]; k = int(np.argmax(m))
        if max(m) > 2: print("  fastest", n, "%.1fpx at %.2fs" % (m[k], k / FPS))

if __name__ == "__main__": main(sys.argv[1])
