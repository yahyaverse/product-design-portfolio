"""Round 4 version, kept for the record: the homepage now uses cat/round-05/clips.py.

Bake the cat's motion into small clips that a web page can chain together.

Every clip starts and ends on a shared pose (sit, asleep or gone), so any clip can
follow any other that starts where it stopped. Outlines are resampled to the same
number of points with the ear tips pinned, then only the keyframes that matter are
kept: the page fills in the rest, at whatever frame rate the screen runs.

Run:  python clips.py ../../homepage/cat-clips.js
"""
import json, math, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np, shapely
HERE = Path(__file__).parent
sys.path[:0] = [str(HERE.parent / "round-02"), str(HERE.parent / "round-04")]
from rig import S, LID, A, outline
from timeline import pchip
import scene, wake   # they add the tuned poses to S
from scene import K, XS, PX as PX4, ring

FPS, PART, TOL = 60, (12, 50, 98), .7      # points over the head, down the back, underneath; tolerance in rig units
N, GRID = sum(PART), .2
LETTER = XS[-1]                  # right edge of the last letter in the round 4 scene
STEP = 59                        # frames in one stride
STRIDE = scene.STRIDE * K        # px in one stride
SPEED = STRIDE / STEP * FPS
STRIDES = 3
START = 288 + STRIDES * STRIDE + SPEED * .5      # where it stands when it sets off

C = {}
def clip(name, main, lids, look=((0, (0, 0)),), **kw):
    C[name] = dict(main=main, lids=lids, look=list(look), end=main[-1][0], **kw)

clip("sleep", [(0, "asleep"), (3.6, "asleep")], [(0, "shut")], breath=(0, 3.6), loop=1)
clip("stir", [(0, "asleep"), (1.9, "asleep")], [(0, "shut"), (.45, "shut"), (.75, "drowsy"), (1.15, "drowsy"), (1.4, "shut")], stir=1)
clip("rouse", [(0, "asleep"), (.95, "asleep"), (1.75, "sit"), (1.95, "sit")],
     [(0, "shut"), (.2, "shut"), (.5, "drowsy"), (.62, "shut"), (.7, "shut"), (.95, "drowsy"), (1.4, "sleepy")])
clip("doze", [(0, "sit"), (.75, "sit"), (1.65, "asleep"), (1.85, "asleep")],
     [(0, "sleepy"), (.25, "drowsy"), (.4, "shut"), (.5, "shut"), (.7, "drowsy"), (1.05, "shut")])
clip("sit", [(0, "sit"), (4, "sit")], [(0, "sleepy"), (2.4, "sleepy"), (2.45, "shut"), (2.54, "shut"), (2.64, "sleepy")],
     [(0, (0, 0)), (.8, (0, 0)), (1, (-.8, 0)), (1.9, (-.8, 0)), (2.5, (0, 0))], sway=(0, 4), loop=1)
clip("look", [(0, "sit"), (.05, "sit"), (.45, "curious"), (1.9, "curious"), (2.35, "sit"), (2.5, "sit")],
     [(0, "sleepy"), (.05, "sleepy"), (.3, "curious"), (1.2, "curious"), (1.25, "shut"), (1.33, "shut"), (1.42, "curious"), (1.9, "curious"), (2.25, "sleepy")],
     [(0, (0, 0)), (.1, (0, 0)), (.3, (.9, -.5)), (1.15, (.9, -.5)), (1.4, (-.7, -.4)), (1.9, (-.7, -.4)), (2.2, (0, 0))])
clip("read", [(0, "sit"), (.05, "sit"), (.5, "notice"), (3.4, "notice"), (3.9, "sit"), (4.1, "sit")],
     [(0, "sleepy"), (.1, "sleepy"), (.35, "curious"), (1.55, "curious"), (1.6, "shut"), (1.68, "shut"), (1.77, "curious"), (3.0, "curious"), (3.4, "sleepy")],
     [(0, (0, 0)), (.1, (0, 0)), (.35, (-1, -.5)), (.6, (-1, -.5)), (1.5, (-.1, -.4)), (1.7, (-1, .3)), (1.9, (-1, .3)), (2.9, (-.1, .4)), (3.5, (0, 0))])
clip("stretch", [(0, "sit"), (.1, "sit"), (.5, "lift"), (.95, "stretch"), (2.05, "stretch"), (2.5, "sink"), (2.95, "asleep"), (3.15, "asleep")],
     [(0, "sleepy"), (.2, "sleepy"), (.5, "shut")], wag=.98)
clip("melt", [(0, "asleep"), (.1, "asleep"), (.65, "melt"), (1.05, "puddle"), (1.45, "gone"), (1.6, "gone")], [(0, "shut"), (.35, "shut"), (.55, "none")])
clip("rise", [(0, "gone"), (.1, "gone"), (.6, "puddle"), (1.0, "puddle"), (1.5, "peek"), (2.5, "peek"), (3.0, "ears"), (3.4, "ears"), (3.75, "dip"), (4.8, "tall"), (5.45, "sit"), (5.65, "sit")],
     [(0, "none"), (1.25, "none"), (1.5, "drowsy"), (1.7, "sleepy"), (2.0, "sleepy"), (2.05, "shut"), (2.13, "shut"), (2.22, "sleepy")],
     [(0, (0, 0)), (1.65, (0, 0)), (1.77, (-1, 0)), (2.0, (-1, 0)), (2.2, (1, 0)), (2.45, (1, 0)), (2.7, (0, 0))])

# sitting to standing, a walk along the line, then round 4's jump, shifted to fit
GO = 1.05                                        # up to full speed
END_WALK = GO + STRIDES * STEP / FPS
SH = END_WALK + .5 - 3.6
cut = lambda keys, a, b, sh: [(round(t + sh, 4), v) for t, v in keys if a <= t <= b]
clip("approach", [(0, "sit"), (.05, "sit"), (.55, "stand")] + cut(scene.MAIN, 3.6, 7.25, SH) + [(7.25 + SH + .15, "sit")],
     [(0, "sleepy")] + cut(scene.LIDS, 3.65, 7.0, SH), [(0, (0, 0)), (.5, (-.6, 0))] + cut(scene.LOOK, 3.6, 6.5, SH) + [(7.25 + SH, (0, 0))],
     px=cut(PX4, 3.6, 7.25, SH), up=cut(scene.UP, 0, 6, SH), walk=(.5, END_WALK + .5), wiggle=4.55 + SH)
PIECES = dict(setoff=(0, GO), walk=(GO, GO + STEP / FPS), pounce=(END_WALK, C["approach"]["end"]))
clip("steal", [(0, "sit")] + cut(scene.MAIN, 7.5, 12.25, -7.25) + [(5.2, "asleep")], [(0, "sleepy")] + cut(scene.LIDS, 7.55, 12.05, -7.25),
     [(0, (0, 0))] + cut(scene.LOOK, 7.5, 11.5, -7.25), px=cut(PX4, 7.25, 12.25, -7.25), up=[(0, 1)])

keyed = lambda keys, t: float(pchip([a for a, _ in keys], [[b] for _, b in keys], t)[0]) if len(keys) > 1 else float(keys[0][1])

def stroll(t):
    """Sit to stand, ease up to walking pace, hold it, ease to a stop."""
    if t < .55: return START - 19 + 19 * (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - .05) / .5)))
    x = START - SPEED * .5 * min(1, (t - .55) / .5) ** 2 / 2
    if t > GO: x -= SPEED * (min(t, END_WALK) - GO)
    if t > END_WALK: v = min(1, (t - END_WALK) / .5); x -= SPEED * .5 * (v - v * v / 2)
    return x

def at(name, t):
    c = C[name]; ts = [a for a, _ in c["main"]]
    st = {k: pchip(ts, [S[n][k] for _, n in c["main"]], t - lag) for k, lag in scene.LAG.items()}
    px = keyed(c["px"], t) if "px" in c else None
    if "walk" in c and t < END_WALK + .5: px = stroll(t)
    if "walk" in c:
        a, b = c["walk"]; amt = min(1, max(0, (t - a) / .4), ) * min(1, max(0, (b + .05 - t) / .4)); amt = amt * amt * (3 - 2 * amt)
        st = scene.walk(st, scene.PX[0][1] - (START - px), amt)
        # standing up and sitting down: let the gap between the legs open from a slit, not all at once
        ease = lambda a, b: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
        rise, sit = ease(.08, .3), ease(6.75 + SH, 6.95 + SH) * (1 - ease(7.2 + SH, 7.38 + SH))
        thin_ = max(rise * (1 - ease(END_WALK + .5, END_WALK + .8)), sit)
        st["crease"] = np.array([min(float(st.get("crease", [7.5])[0]), 7.5 - 5 * thin_)]) if amt < 1 else st["crease"]
    if "wiggle" in c and c["wiggle"] < t < c["wiggle"] + .63:
        v = t - c["wiggle"]; w = math.sin(math.pi * v / .63) * math.sin(2 * math.pi * v / .21)
        st["body"] = st["body"] + np.outer([1, .6, .15, 0], [4.5 * w, 0, 0]); st["haunch"] = st["haunch"] + np.array([3.5 * w, 0])
        st["tail"] = st["tail"] + np.outer([.8, .6, .2, -.4, -1, -1.4], [4.5 * w, 0, 0])
    if "breath" in c:
        w = 2.4 * math.sin(math.pi * t / c["end"]) ** 2
        st["hsize"] = st["hsize"] + np.array([0, w]); st["body"] = st["body"] - np.outer([1, 1, .5, 0], [0, w, 0])
    if "sway" in c:
        w = math.sin(math.pi * t / c["end"]) ** 2 * math.sin(4 * math.pi * t / c["end"])
        st["tail"] = st["tail"] + np.outer([0, 0, .2, .5, .9, 1.1], [7 * w, 2 * w, 0])
        st["body"] = st["body"] - np.outer([0, .4, .8, 1], [0, 1.2 * math.sin(math.pi * t / c["end"]) ** 2, 0])
    if "wag" in c and c["wag"] < t < c["wag"] + 1.05:
        v = t - c["wag"]; w = math.sin(math.pi * v / 1.05) ** 2 * math.sin(2 * math.pi * v / .7)
        st["tail"] = st["tail"] + np.outer([0, .15, .4, .7, 1, 1.1], [7, 0, 0]) * w
    if "stir" in c:
        up = 5 * math.sin(math.pi * min(1, max(0, (t - .4) / 1.1))) ** 2
        st["head"] = st["head"] - np.array([0, up]); st["eyes"] = st["eyes"] - np.array([0, up, 0])
        st["ears"] = st["ears"] - .22 * sum(math.sin(math.pi * (t - a) / .16) for a in (.2, .42) if a < t < a + .16)
        w = math.sin(math.pi * min(1, max(0, (t - .7) / 1.0))) ** 2
        st["tail"] = st["tail"] - np.outer([0, 0, 0, .3, .8, 1], [0, 13 * w, 0])
    lid = keyed([(a, LID[b]) for a, b in c["lids"]], t)
    look = pchip([a for a, _ in c["look"]], [b for _, b in c["look"]], t) if len(c["look"]) > 1 else (0, 0)
    return st, lid, look, px, keyed(c["up"], t) if "up" in c else 0


CCW = True      # with y pointing down this runs left ear, right ear, back, tail, feet, chin
def ring_points(st):
    """The outline as N points, always clockwise from the left ear tip, with the right ear tip pinned too."""
    b = outline(st)
    if b.is_empty or b.area < 60: return None
    xy = np.array(shapely.geometry.polygon.orient(b, 1 if CCW else -1).exterior.coords)[:-1]
    e = min(1, float(st["ears"][0])); sx, sy = st["skull"]; r = math.radians(float(st["rot"][0]))
    def tip(side):
        x, y = side * 28.6 * (.75 + .25 * e) * sx, min((6 - 43 * e) - 13 + 8 * (1 - e) - 2, -36) * sy
        q = np.array([x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r)]) + st["head"]
        return int(np.argmin(((xy - q) ** 2).sum(1)))
    i, j = tip(-1), tip(1); n = len(xy)
    tail = st["tail"]; q = tail[-1][:2] + (tail[-1][:2] - tail[-2][:2]) / (np.hypot(*(tail[-1][:2] - tail[-2][:2])) + 1e-6) * tail[-1][2]
    k = int(np.argmin(((xy - q) ** 2).sum(1)))
    xy = np.roll(xy, -i, 0); j, k = (j - i) % n, (k - i) % n
    if shapely.geometry.LinearRing(xy).is_ccw != CCW: raise ValueError("winding")
    j = min(max(j, 1), n - 3); k = min(max(k, j + 1), n - 2)
    def run(p, m):
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; q = np.linspace(0, s[-1], m + 1)[:-1]
        return np.c_[np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])]
    return np.concatenate([run(p, m) for p, m in zip((xy[:j + 1], xy[j:k + 1], np.r_[xy[k:], xy[:1]]), PART)])


def frame(job):
    name, i = job; st, lid, look, px, up = at(name, i / FPS)
    return ring_points(st), [*st["eyes"], float(st["rot"][0]), lid, *look], [px, up]


def thin(vals, tol):
    """Fewest frames that rebuild the rest by straight lines, within tol."""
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
    name, P = args
    keep, i = [0], 0
    while i < len(P) - 1:
        j = i + 1
        while j + 1 < len(P) and j - i < 24:
            n = j + 1 - i
            if any(off(P[i] * (1 - k / n) + P[j + 1] * k / n, P[i + k]) > TOL for k in range(1, n)): break
            j += 1
        keep.append(j); i = j
    txt = ""; firsts = []
    for k in keep:      # one character per step, so the file zips well
        q = np.round(P[k] / GRID).astype(int); dq = np.diff(q, axis=0).ravel()
        assert -45 <= dq.min() and dq.max() <= 46, (name, k, dq.min(), dq.max())
        firsts += [int(v) for v in q[0]]; txt += "".join(chr(80 + v) for v in dq)
    return name, keep, firsts, txt


def main(out):
    jobs = [(n, i) for n, c in C.items() for i in range(int(round(c["end"] * FPS)) + 1)]
    with Pool() as pool:
        got = pool.map(frame, jobs, 8); by = {}
        for (n, _), g in zip(jobs, got): by.setdefault(n, []).append(g)
        shapes = {}
        for n, fs in by.items():
            P = [f[0] for f in fs]; good = [i for i, p in enumerate(P) if p is not None]
            for i, p in enumerate(P):       # soaked away: the nearest real puddle, pressed flat
                if p is None: P[i] = P[min(good, key=lambda g: abs(g - i))] * [1, 0] + [0, 200]
            shapes[n] = P
        whole = shapes.pop("approach"); eyes = by.pop("approach")
        for n, (a, b) in PIECES.items():
            a, b = round(a * FPS), round(b * FPS); shapes[n], by[n] = whole[a:b + 1], eyes[a:b + 1]
            C[n] = dict(px=1, **(dict(loop=1) if n == "walk" else {}))
        del C["approach"]
        packed = {n: rest for n, *rest in pool.map(pack, shapes.items(), 1)}
    clips = {}
    for n, c in C.items():
        k, firsts, b = packed[n]
        clips[n] = dict(frames=len(shapes[n]) - 1, keys=k, first=firsts, shape=b, eyes=thin([f[1] for f in by[n]], [.12, .12, .01, .3, .25, .04, .04]))
        if c.get("loop"): clips[n]["loop"] = True
        if "px" in c: clips[n]["path"] = thin([[f[2][0] - LETTER, f[2][1]] for f in by[n]], [.12, .0015])
    steal = lambda a, b: thin([pchip([t for t, _ in scene.STEAL], [v for _, v in scene.STEAL], a + i / FPS) for i in range(int(round((b - a) * FPS)) + 1)], [.1, .1, .6])
    data = dict(points=N, grid=GRID, stride=round(STRIDE, 3), strides=STRIDES, scale=round(K, 5), clips=clips, home=round(START - 19 - LETTER, 2), beside=round(166 - LETTER, 2), nap=round(189 - LETTER, 2),
                letter=dict(land=round(5.9 + SH - END_WALK, 3), taps=[round(8.27 - 7.25, 3), round(8.84 - 7.25, 3)], steal=steal(7.25, 12.45), hop=steal(13.95, 14.65)))
    txt = "// The cat's motion, baked by cat/homepage/clips.py. Don't edit by hand.\nwindow.CAT_CLIPS = " + json.dumps(data, separators=(",", ":")) + ";\n"
    Path(out).write_text(txt)
    import gzip
    print(len(jobs), "frames ->", sum(len(k) for k, *_ in packed.values()), "keyframes,", len(txt) // 1024, "KB,", len(gzip.compress(txt.encode())) // 1024, "KB zipped")
    print({n: (len(shapes[n]), len(packed[n][0])) for n in C})
    np.save(Path(out).parent.parent / "cat/homepage/.truth.npy", {n: np.array(p) for n, p in shapes.items()}, allow_pickle=True)

if __name__ == "__main__": main(sys.argv[1])
