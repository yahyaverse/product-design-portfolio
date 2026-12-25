"""Round 7: every move, with the fuller cat and white eyes that act. Bakes the clips the page plays.

  - timing and jump physics are round 6's; the drawings and the eyes are new
  - there are no pupils: each frame says where the head is, which way it faces, and what shape the eyes are
  - the head leans a little towards whatever the cat is looking at

Run:  python moves.py ../../homepage/cat-clips.js [truth.npy]
"""
import gzip, json, sys
from multiprocessing import Pool
from poses import *
sys.path[:0] = [str(HERE.parent / "round-04"), str(HERE.parent / "round-02")]
from timeline import pchip
import scene
G, CLEAR, LEAPS, DX = r6.G, r6.CLEAR, r6.LEAPS, 97
FPS, TOL, GRID = 60, .7, .25
NEAR, FAR = (12, 44, 44, 36, 40), (26, 36, 26)       # outline points between ear, ear, tail tip, hind toe, front toe
GAITS = dict(walk=0., slink=.45, creep=.9)           # how low it goes; the page blends between neighbours
FACES = {**{k: A(*v) for k, v in EYES.items()}, "none": A(6, 0, 0, 0, 1, 0, 0)}
LAG = dict(head=-.03, hrot=-.03, turn=-.03, f2=.05, b2=.04, tail=.08, hang=.08)

# ---------- jumping: the feet push, then the balance point follows gravity ----------
KEYS = list(F); DRAG = dict(tail=.05, head=.015, hrot=.03, ears=.015)
def mass(s): g = shapely.union(near(s), far(s)); return A(g.centroid.x, g.centroid.y)
def flight(kind, dx=DX, g=G, clear=CLEAR):
    q = LEAPS[kind]; m = [mass(L[n]) for n in (*q["push"], q["fly"][-1][1], q["land"])]
    h0, h1 = (200 - m[1][1]) * K, q["rise"] + (200 - m[2][1]) * K; top = max(h0, h1) + clear
    v0, air = math.sqrt(2 * g * (top - h0)), math.sqrt(2 * (top - h0) / g) + math.sqrt(2 * (top - h1) / g); hit = math.sqrt(2 * g * (top - h1))
    return dict(push=2 * (m[0][1] - m[1][1]) * K / v0, air=air, land=min(.16, max(.07, 2 * (m[3][1] - m[2][1]) * K / hit)), m=m)
def timing(kind, f): a = LEAPS[kind]["prep"][-1][0]; return [a, a + f["push"], a + f["push"] + f["air"], a + f["push"] + f["air"] + f["land"]]
def keyed_pose(keys, t): ts = [a for a, _ in keys]; return {k: pchip(ts, [L[n][k] for _, n in keys], t) for k in KEYS}
def blend(a, b, u): return {k: L[a][k] * (1 - u) + L[b][k] * u for k in KEYS}
def in_jump(kind, t, marks):
    q = LEAPS[kind]; a, b, c, d = marks
    if t < a: return keyed_pose(q["prep"], t)
    if t < b: return blend(*q["push"], ((t - a) / (b - a)) ** 2)
    if t < c: return keyed_pose([(0, q["push"][1])] + q["fly"], (t - b) / (c - b))
    if t < d: return blend(q["fly"][-1][1], q["land"], 1 - (1 - (t - c) / (d - c)) ** 2)
    return keyed_pose([(0, q["land"])] + q["after"], t - d)
def jump(kind, t, marks):
    st = in_jump(kind, t, marks)
    for k, lag in DRAG.items(): st[k] = in_jump(kind, max(0, t - lag), marks)[k]
    w = LEAPS[kind]["wiggle"]
    if w and w[0] < t < w[1]:                          # the wiggle before a jump: hips only
        v = (t - w[0]) / (w[1] - w[0]); x = math.sin(math.pi * v) * math.sin(5 * math.pi * v)
        st["body"] = st["body"] + np.outer([1, .7, .25, 0, 0], [4.5 * x, 0, 0]); st["tail"] = st["tail"] + A(4 * x, 0, 0, 0, 7 * x, -12 * x, -16 * x, 0, 0, 0)
        for k in ("b1", "b2"): st[k] = st[k] + np.outer([1, .5, 0, 0], [4 * x, 0, 0])
    return st

# ---------- the sleeping tail: it slips off the line, swings as a real hanging tail would, and settles ----------
SLIP, SETTLE = .32, 1.75                               # seconds it creeps before it goes, and until it hangs still
def swing_():
    """How far down the tail is, 0 lying on the line to 1 hanging, every 1/600 s. A pendulum as long as the tail, under the jumps' gravity."""
    w2 = 1.5 * G / (S["asleep"]["tail"][2] * K); out = []; dt = 1 / 600; full = math.radians(94); a = full; v = 0.
    for i in range(int((SLIP + SETTLE) / dt) + 1):
        t = i * dt
        if t < SLIP: a = full - math.radians(14) * (t / SLIP) ** 2; v = -math.radians(14) * 2 * t / SLIP ** 2
        else: v += (-w2 * math.sin(a) - 2 * .27 * math.sqrt(w2) * v) * dt; a += v * dt
        out.append(1 - a / full)
    return np.array(out)
SWING = swing_()
def down(v): return float(np.interp(v * 600, np.arange(len(SWING)), SWING)) if v > 0 else 0.
def hanging(q_at, v, rest, ground):
    """The base leads and the tip follows a beat later, so it falls like a rope and not like a stick."""
    q = q_at(v); t = ground + (rest - ground) * min(1., q); h = [ground[3] + (rest[3] - ground[3]) * q_at(v - d) for d in (0, .035, .085, .15)]
    t[4:7] = ground[4:7] + (rest[4:7] - ground[4:7]) * min(1.15, q) + .6 * np.diff(h); return t, min(1., max(0., q))
def sway(st, u, k=1.):
    """One slow swing with every breath."""
    s = lambda d: k * math.sin(2 * math.pi * (u - d)); st["tail"] = st["tail"] + A(0, 0, 0, 2.4 * s(0), 1.2 * s(.08), 2.4 * s(.16), 4.5 * s(.26), 0, 0, 0)

# ---------- where it lives next to the last letter ----------
LETTER = scene.XS[-1]; LEDGE = 166 - LETTER + 126 * K; STAND = STEP * K; WALKS = 4
HOME = LEDGE + WALKS * STRIDE * K + DX

# The resting face is "open", wide awake. "sleepy" and "drowsy" are only for waking up and nodding off.
# ---------- the moves: poses, faces, blinks, and where it looks (-1 left, 1 right; -1 up, 1 down) ----------
J = {}
def clip(name, main, faces, look=((0, (0, 0)),), blinks=(), **kw): J[name] = dict(main=main, faces=faces, look=list(look), blinks=blinks, end=main[-1][0], **kw)
cut_ = lambda keys, a, b, sh: [(round(t + sh, 4), v) for t, v in keys if a <= t <= b]
clip("sleep", [(0, "asleep"), (3.6, "asleep")], [(0, "asleep")], breath=1, dangle=1, loop=1)
clip("stir", [(0, "asleep"), (1.9, "asleep")], [(0, "asleep"), (.45, "asleep"), (.75, "drowsy"), (1.15, "drowsy"), (1.45, "asleep")], stir=1, dangle=1)
clip("rouse", [(0, "asleep"), (.5, "asleep"), (.8, "reel"), (1.08, "ground"), (1.5, "sag"), (1.95, "sit"), (2.15, "sit")], [(0, "asleep"), (.2, "asleep"), (.5, "drowsy"), (.64, "asleep"), (.72, "asleep"), (1.05, "drowsy"), (1.6, "sleepy"), (2.05, "open")], dangle=.5)
clip("doze", [(0, "sit"), (.7, "sit"), (1.25, "sag"), (1.75, "ground"), (1.95 + SLIP + SETTLE, "ground")], [(0, "open"), (.28, "sleepy"), (.46, "asleep"), (.56, "asleep"), (.78, "drowsy"), (1.2, "asleep")], drop=1.95)
clip("sit", [(0, "sit"), (4.4, "sit")], [(0, "open")], [(0, (0, 0)), (.8, (0, 0)), (1.05, (-.9, 0)), (2.0, (-.9, 0)), (2.6, (.3, 0)), (3.2, (.3, 0)), (3.9, (0, 0))], (2.35,), sway=1, loop=1)
clip("look", [(0, "sit"), (.05, "sit"), (.45, "curious"), (1.35, "curious"), (1.75, "prick"), (2.75, "prick"), (3.25, "sit"), (3.45, "sit")],
     [(0, "open"), (.05, "open"), (.32, "curious"), (1.4, "curious"), (1.6, "open"), (2.6, "open"), (3.1, "open")], [(0, (0, 0)), (.1, (0, 0)), (.35, (-.5, .2)), (1.3, (-.5, .2)), (1.55, (.9, -.5)), (2.1, (.9, -.5)), (2.3, (-.5, -.6)), (2.7, (-.5, -.6)), (3.1, (0, 0))], (.92, 2.16))
clip("read", [(0, "sit"), (.05, "sit"), (.5, "notice"), (3.4, "notice"), (3.9, "sit"), (4.1, "sit")], [(0, "open"), (.1, "open"), (.35, "curious"), (.8, "curious"), (1.0, "calm"), (3.0, "calm"), (3.5, "open")],
     [(0, (0, 0)), (.1, (0, 0)), (.35, (-.8, -.5)), (.75, (-.8, -.5)), (1.6, (.5, -.4)), (1.85, (-.8, .3)), (2.7, (.5, .4)), (3.4, (0, 0))], (1.72, 2.9))
clip("stretch", [(0, "sit"), (.1, "sit"), (.6, "heave"), (1.05, "stretch"), (2.2, "stretch"), (2.7, "sink"), (3.1, "ground"), (3.25 + SLIP + SETTLE, "ground")], [(0, "open"), (.25, "open"), (.6, "content"), (2.3, "content"), (2.7, "drowsy"), (3.1, "asleep")], wag=1.08, drop=3.25)
clip("rise", [(0, "gone"), (.1, "gone"), (.6, "puddle"), (1.0, "puddle"), (1.5, "peek"), (2.5, "peek"), (3.0, "ears"), (3.4, "ears"), (3.72, "dip"), (4.02, "swell"), (4.35, "tall"), (4.6, "tall"), (5.25, "sit"), (5.5, "sit")],
     [(0, "none"), (1.25, "none"), (1.5, "drowsy"), (1.75, "sleepy"), (2.02, "sleepy"), (2.25, "open"), (2.6, "open"), (3.0, "curious"), (3.5, "curious"), (3.75, "open")],
     [(0, (0, 0)), (1.65, (0, 0)), (1.77, (-1, 0)), (2.0, (-1, 0)), (2.2, (1, 0)), (2.45, (1, 0)), (2.7, (0, 0))], (2.04, 3.3))
clip("steal", [(0, "sit")] + cut_(scene.MAIN, 7.5, 11.5, -7.25) + [(4.7, "sit"), (4.85, "sit")],
     [(0, "open"), (.3, "open"), (.52, "curious"), (.8, "curious"), (.95, "focus"), (2.3, "focus"), (2.42, "startled"), (2.95, "startled"), (3.15, "curious"), (3.7, "curious"), (3.95, "content"), (4.3, "content"), (4.65, "open")],
     [(0, (0, 0))] + cut_(scene.LOOK, 7.5, 10.85, -7.25) + [(4.4, (0, 0))], (3.35,))
clip("giveback", [(0, "sit"), (.1, "sit"), (.42, "notice"), (1.0, "notice"), (1.2, "paw"), (1.4, "paw"), (1.52, "tap"), (1.72, "paw"), (2.05, "notice"), (2.75, "notice"), (3.2, "sit"), (3.35, "sit")],
     [(0, "open"), (.15, "open"), (.4, "calm"), (1.1, "calm"), (1.35, "focus"), (1.6, "focus"), (1.85, "open"), (2.1, "cross"), (2.75, "cross"), (3.15, "open")], [(0, (0, 0)), (.1, (0, 0)), (.35, (-1, .8)), (1.5, (-1, .8)), (1.75, (-1, -.1)), (2.1, (.5, -.1)), (2.7, (.5, -.1)), (3.1, (0, 0))], (.8,))
licks = lambda a, n: [(a + .36 * i + d, p) for i in range(n) for d, p in ((.18, "lap"), (.36, "lick"))]
clip("wash", [(0, "sit"), (.1, "sit"), (.5, "lick")] + licks(.5, 4) + [(2.2, "hover"), (2.75, "hover"), (3.05, "lick")] + licks(3.05, 3) + [(4.6, "sit"), (4.8, "sit")],
     [(0, "open"), (.25, "open"), (.5, "content"), (1.95, "content"), (2.15, "open"), (2.75, "open"), (3.0, "content"), (4.15, "content"), (4.5, "open")], [(0, (0, 0)), (2.0, (0, 0)), (2.2, (.6, -.3)), (2.7, (.6, -.3)), (3.0, (0, 0))])      # stops with a paw in the air, as if caught
clip("turn", [(0, "sit"), (.05, "sit"), (.3, "flat"), (.47, "swish"), (.65, "front")], [(0, "open"), (.44, "open"), (.59, "asleep"), (.65, "asleep")])
clip("setoff", [(0, "sit"), (.1, "sit"), (.44, "perch"), (.82, "stood"), (1.0, "stood")], [(0, "open"), (.2, "open"), (.6, "open"), (.8, "open"), (1.0, "open")], [(0, (0, 0)), (.5, (-.4, 0))], (.3,))
clip("sitdown", [(0, "stood"), (.05, "stood"), (.45, "perch"), (.88, "sit"), (1.1, "sit")], [(0, "open")], [(0, (-.4, 0)), (.3, (-.4, 0)), (.8, (0, 0))])
AIR = {k: flight(k) for k in LEAPS}; MARKS = {k: timing(k, AIR[k]) for k in LEAPS}
for k, faces, look in (("up", [(0, "open"), (.12, "open"), (.32, "curious"), (1.05, "curious"), (1.25, "focus"), ("a", "focus"), ("b", "startled"), ("c", "startled"), ("d", "calm"), ("e", "open")], [(0, (-.4, 0)), (.1, (-.4, 0)), (.32, (-.4, -1)), (1.95, (-.5, -1)), ("c", (-.6, .5)), ("d", (-.6, .1)), ("e", (-.4, 0))]),
                       ("down", [(0, "open"), (.12, "open"), (.36, "curious"), (1.1, "curious"), (1.35, "focus"), ("a", "focus"), ("b", "open"), ("c", "open"), ("d", "drowsy"), ("e", "open")], [(0, (-.4, 0)), (.1, (-.4, 0)), (.35, (-.7, .9)), ("c", (-.7, .9)), ("d", (-.7, .4)), ("e", (-.4, 0))])):
    m = MARKS[k]; when = dict(a=m[0], b=m[1] + .03, c=m[2], d=m[3] + .06, e=m[3] + LEAPS[k]["after"][-1][0] - .08); fix = lambda keys: [(when.get(a, a), v) for a, v in keys]
    clip("leap" + k, [(m[3] + LEAPS[k]["after"][-1][0], "stand")], fix(faces), fix(look), (.72,), leap=k)


def at(name, t):
    """The pose and the face at any moment: head x, y, size, tilt, turn, lift; then the eye shape; then how far a blink has closed."""
    if name in GAITS: st = walk(t, GAITS[name]); return st, [*st["head"], st["hsize"], st["hrot"], st["turn"], st["lift"], *FACES["open"], 0.]
    c = J[name]; ts = [a for a, _ in c["main"]]; end = c["end"]
    if "leap" in c: st = jump(c["leap"], t, MARKS[c["leap"]])
    else: st = {k: pchip(ts, [ALL[n][k] for _, n in c["main"]], t - LAG.get(k, 0) * (name != "turn")) for k in KEYS}
    lx, ly = pchip([a for a, _ in c["look"]], [b for _, b in c["look"]], t) if len(c["look"]) > 1 else (0, 0)
    face = pchip([a for a, _ in c["faces"]], [FACES[b] for _, b in c["faces"]], t) if len(c["faces"]) > 1 else FACES[c["faces"][0][1]]
    st["head"] = st["head"] + A(2.2 * lx, 1.6 * ly); st["body"] = st["body"] + np.outer([0, 0, 0, .15, .5], [2.2 * lx, 1.6 * ly, 0])
    wave = lambda a, b, n, p=2: math.sin(math.pi * (t - a) / (b - a)) ** p * math.sin(2 * math.pi * n * (t - a) / (b - a)) if a < t < b else 0.
    if "drop" in c and t > c["drop"]:                # asleep already, and only then the tail lets go
        v = t - c["drop"]; left = max(0., (v - SLIP - SETTLE + .5) / .5); fade = left * left * (3 - 2 * left)
        st["tail"], st["hang"] = hanging(lambda x: down(x) * (1 - fade) + fade, v, S["asleep"]["tail"], S["ground"]["tail"]); sway(st, (v - SLIP - SETTLE) / 3.6, fade)
    if "dangle" in c: sway(st, t / (3.6 if c["dangle"] < 1 else end), max(0., 1 - t / .5) if c["dangle"] < 1 else 1.)
    if c.get("breath"): w = math.sin(math.pi * t / end) ** 2; st["body"] = st["body"] + np.outer([.8, 1, .8, .2, 0], [0, -1.4 * w, 1.3 * w])
    if c.get("sway"): w = math.sin(math.pi * t / end) ** 2 * math.sin(2 * math.pi * t / end) ** 2; st["tail"] = st["tail"] - A(0, 0, 0, 0, 4 * w, 14 * w, 34 * w, 0, 0, 0); st["body"] = st["body"] - np.outer([0, .3, .7, 1, 1], [0, 1.1 * math.sin(math.pi * t / end) ** 2, 0]); st["head"] = st["head"] - A(0, 1.1 * math.sin(math.pi * t / end) ** 2)
    if "wag" in c: w = wave(c["wag"], c["wag"] + 1.1, 1.6); st["tail"] = st["tail"] + A(0, 0, 0, 5 * w, 8 * w, 12 * w, 18 * w, 0, 0, 0)
    if "stir" in c:
        up = 5 * math.sin(math.pi * min(1, max(0, (t - .4) / 1.1))) ** 2; st["head"] = st["head"] - A(0, up); st["hrot"] = st["hrot"] - up * .5
        st["ears"] = st["ears"] - .24 * sum(math.sin(math.pi * (t - a) / .16) for a in (.2, .42) if a < t < a + .16) * A(1, .3)
        w = sum(math.sin(math.pi * (t - a) / .3) ** 2 * k for a, k in ((.66, 1.), (1.0, .7)) if a < t < a + .3); st["tail"] = st["tail"] + A(0, 0, 0, 4 * w, 6 * w, 16 * w, 46 * w, 0, 0, 0)      # and the tip of its tail flicks twice
    blink = max([0., *(math.sin(math.pi * (t - b) / .19) for b in c["blinks"] if b < t < b + .19)])
    return st, [*st["head"], st["hsize"], st["hrot"], min(1.3, st["turn"] - .7 * lx), st["lift"] - 2.4 * ly, *face, blink]


# ---------- outlines with pins, so an ear stays an ear and a paw stays a paw ----------
def ring(g, pins, counts):
    xy = shapely.get_coordinates(shapely.segmentize(shapely.geometry.polygon.orient(g, 1), 1.0).exterior)[:-1]
    near_ = lambda q, a, b: a + int(np.argmin(((xy[a:b] - q) ** 2).sum(1)))
    xy = np.roll(xy, -near_(pins[0], 0, len(xy)), 0); n = len(xy); idx = [0]
    for m, q in enumerate(pins[1:], 1): idx.append(near_(q, idx[-1] + 1, n - (len(pins) - m) + 1))
    xy = np.r_[xy, xy[:1]]; idx.append(n); out = []
    for a, b, m in zip(idx, idx[1:], counts):
        p = xy[a:b + 1]; s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; q = np.linspace(0, s[-1], m + 1)[:-1]
        out.append(np.c_[np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])])
    return np.concatenate(out)
def toe(v): d = v[-1, :2] - v[-2, :2]; n = np.hypot(*d); return v[-1, :2] + (d / n if n > .05 else A(-1, 0)) * v[-1, 2]
def near_pins(s):
    r = math.radians(float(s["hrot"])); k = float(s["hsize"])
    def tip(side, e): x, y = side * 27 * k, min(-43.5 * e, -21) * k; return A(x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r)) + s["head"] - A(0, 70 * max(0, 1 - e))      # flat ears: look from above, so a sunken head still pins to the top
    x, y, length, h, b1, b2, b3, r0, r1, r2 = s["tail"]; end, u = brush_tip(s["tail"])
    return [tip(-1, s["ears"][0]), tip(1, s["ears"][1]), end + u * r2, toe(s["b1"]), toe(s["f1"])]
def far_pins(s): b = s["body"]; d = b[3, :2] - b[1, :2] + A(-.01, 0); d = d / np.hypot(*d); return [b[2, :2] + A(-d[1], d[0]) * b[2, 2], toe(s["b2"]), toe(s["f2"])]
def frame(job):
    name, i = job; st, eye = at(name, i / FPS); n, f = near(st), far(st); ok = not n.is_empty and n.area > 60; okf = ok and not f.is_empty and f.area > 60
    a = ring(n, near_pins(st), NEAR) if ok else None; b = ring(f, far_pins(st), FAR) if okf else None
    hidden = b is None or shapely.Polygon(b).buffer(0).difference(n.buffer(.6)).area < 1.5
    return a, b, hidden, [float(v) for v in eye], list(mass(st)) if name.startswith("leap") else None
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
def off(p, q): a, b = shapely.linearrings(p), shapely.linearrings(q); return max(shapely.distance(shapely.points(p), b).max(), shapely.distance(shapely.points(q), a).max())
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
        q = np.round(Q[k] / GRID).astype(int); dq = np.diff(q, axis=0).ravel(); assert -45 <= dq.min() and dq.max() <= 46, (key, k, dq.min(), dq.max())
        firsts += [int(v) for v in q[0]]; txt += "".join(chr(80 + v) for v in dq)
    return key, dict(keys=keep, first=firsts, shape=txt)
def filled(Q): good = [i for i, p in enumerate(Q) if p is not None]; return [p if p is not None else Q[min(good, key=lambda g: abs(g - i))] * [1, 0] + [0, 200] for i, p in enumerate(Q)]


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
        c = J.get(n, {}); d = dict(frames=len(fs) - 1, near=packed[n, "near"], eyes=thin([f[3] for f in fs], [.12, .12, .01, .3, .03, .15, .15, .2, .2, .6, .04, .02, .12, .06]))
        if (n, "far") in packed: d["far"] = packed[n, "far"]
        if c.get("loop") or n in GAITS: d["loop"] = True
        if "leap" in c: d["mass"] = thin([f[4] for f in fs], [.12, .12]); d["marks"] = [round(m, 4) for m in MARKS[c["leap"]]]; d["poise"] = [[round(float(v), 2) for v in m] for m in AIR[c["leap"]]["m"]]
        clips[n] = d
    steal = lambda a, b: thin([pchip([t for t, _ in scene.STEAL], [v for _, v in scene.STEAL], a + i / FPS) for i in range(int(round((b - a) * FPS)) + 1)], [.1, .1, .6])
    data = dict(near=sum(NEAR), far=sum(FAR), grid=GRID, scale=round(K, 5), stride=round(STRIDE * K, 3), walks=WALKS, clips=clips, home=round(HOME, 2), ledge=round(LEDGE, 2), stand=round(STAND, 2), nap=26,
                slide=dict(doze=[.7, 1.75], rouse=[1.08, 1.95], stretch=[.1, .6]), gravity=G, clear=CLEAR, faces={k: [round(float(x), 2) for x in FACES[k]] for k in ("sleepy", "curious", "focus", "open")},
                letter=dict(taps=[1.02, 1.59], steal=steal(7.25, 11.95), hop=steal(13.95, 14.65), back=1.49))
    txt = "// The cat's motion, baked by cat/round-07/moves.py. Don't edit by hand.\nwindow.CAT_CLIPS = " + json.dumps(data, separators=(",", ":")) + ";\n"; Path(out).write_text(txt)
    print(len(jobs), "frames ->", sum(len(p["keys"]) for p in packed.values()), "keyframes,", len(txt) // 1024, "KB,", len(gzip.compress(txt.encode())) // 1024, "KB zipped; home %.1f ledge %.1f stand %.2f" % (HOME, LEDGE, STAND))
    print("jumps:", {k: dict(push=round(v["push"], 3), air=round(v["air"], 3), land=round(v["land"], 3)) for k, v in AIR.items()})
    if len(sys.argv) > 2: np.save(sys.argv[2], truth, allow_pickle=True)
    for n, q in truth.items():      # the fastest step of the outline, and of any single point along it, in page px
        m = [off(q[i], q[i + 1]) * K for i in range(len(q) - 1)]; k = int(np.argmax(m)); w = np.hypot(*np.moveaxis(np.diff(q, axis=0), 2, 0)).max(1) * K; j = int(np.argmax(w))
        if max(m) > 2 or w.max() > 4: print("  %-13s outline %.1fpx at %.2fs   point %.1fpx at %.2fs" % (n, m[k], k / FPS, w[j], j / FPS))

if __name__ == "__main__": main(sys.argv[1])
