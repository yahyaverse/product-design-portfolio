"""Round 6: the round 5 walk with the soft look of the earlier cats.

The bones still decide where each leg goes, so the walk keeps its timing. What is drawn over
them is simpler: one soft tapered leg with a rounded end. No paws, hocks or shoulder blades.
Units match earlier rounds: ground y=200, y down, facing left. One unit is 78/172 px.
"""
import importlib.util, math, sys
from pathlib import Path
import numpy as np, shapely
from shapely import affinity
from shapely.geometry import Polygon, box
HERE = Path(__file__).parent
sys.path[:0] = [str(HERE.parent / "round-02"), str(HERE.parent / "round-04")]
from rig import S as OLD, LID
from draw_cats import ell, spline, ear, INK, EYE
import scene as r4, wake   # round 4 poses, added to OLD
K = 78 / 172
A = lambda *p: np.array(p, float)

# hip to knee, knee to hock, hock to toe; shoulder to elbow, elbow to wrist, wrist to toe
HIND, FORE = (29, 28, 22), (26, 29, 14)
REST = dict(hind=A(6, -22), fore=A(4, -13.5))       # the hock or wrist seen from the toe, paw flat


def turn(v, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return A(v[0] * c - v[1] * s, v[0] * s + v[1] * c)


def bones(kind, hx, hy, tx, ty, tilt, size, thick):
    """Points and radii of one leg. tilt turns the paw: 0 flat, negative heel up, positive reaching left."""
    L1, L2, _ = HIND if kind == "hind" else FORE
    hip, toe = A(hx, hy), A(tx, ty)
    ankle = toe + turn(REST[kind], tilt) * size
    d = ankle - hip; dist = float(np.hypot(*d)) + 1e-6
    s = max(size, dist / (L1 + L2) / .985); a, b = L1 * s, L2 * s      # over-reach stretches the leg a little
    along = (a * a - b * b + dist * dist) / (2 * dist); bend = math.sqrt(max(0, a * a - along * along))
    u = d / dist; side = A(u[1], -u[0]) * (-1 if kind == "hind" else 1)
    knee = hip + u * along + side * bend
    if kind == "hind" and side[0] > 0 and u[1] > 0: knee = hip + u * along - side * bend
    pad = toe + turn(A(8.5, .4), tilt) * size
    r = (18, 12.5, 7.6, 6.1) if kind == "hind" else (15, 10.5, 7.8, 6.1)
    return [np.array([[*hip, r[0]], [*knee, r[1]], [*ankle, r[2]]]) * [1, 1, thick], np.array([[*pad, r[3] * .95], [*toe, r[3]]]) * [1, 1, thick]]


def tube(p, n=9):
    s = spline(p, n); c = shapely.buffer(shapely.points(s[:, :2]), np.maximum(s[:, 2], .5), quad_segs=10)
    return shapely.union_all(shapely.convex_hull(shapely.union(c[:-1], c[1:])))


def straight(p):
    c = shapely.buffer(shapely.points(p[:, :2]), np.maximum(p[:, 2], .5), quad_segs=10)
    return shapely.union_all(shapely.convex_hull(shapely.union(c[:-1], c[1:])))


BEND, FOOT, KNEE = .55, 8.6, 10.8      # how much of the joint still shows, and how thick the leg is


def soft_leg(kind, v):
    """Hip, a gentle bend, and a round foot."""
    limb, paw = bones(kind, *v); thick = float(v[6]); size = min(1, float(v[5]) + .15)
    hip, knee, ankle = limb[:, :2]; foot = (paw[0, :2] + paw[1, :2]) / 2 * .55 + ankle * .45
    foot[1] = max(foot[1], paw[:, 1].max() - 2.2 * size) if abs(v[4]) < 12 else foot[1]
    mid = knee * BEND + (hip + foot) / 2 * (1 - BEND)
    hr = 17 if kind == "hind" else 14.5
    return np.array([[*hip, hr * thick], [*mid, KNEE * (1.06 if kind == "hind" else 1) * thick], [*foot, FOOT * thick]])


def leg(kind, v):
    return tube(soft_leg(kind, v), 8)


def fill(parts, r):
    return shapely.buffer(shapely.buffer(shapely.union_all(parts), r, quad_segs=10), -r, quad_segs=10)


def soften(g, sigma):
    """Blur the outline a touch, so joints read as fur and not as machinery."""
    g = max(getattr(g, "geoms", [g]), key=lambda s: s.area); e = g.exterior; n = max(24, int(e.length / 1.2))
    p = shapely.get_coordinates(shapely.line_interpolate_point(e, np.arange(n) / n, normalized=True))
    f = np.fft.fft(p[:, 0] + 1j * p[:, 1]); z = np.fft.ifft(f * np.exp(-2 * (np.pi * np.fft.fftfreq(n) * sigma / 1.2) ** 2))
    out = Polygon(np.c_[z.real, z.imag])
    return out if out.is_valid else out.buffer(0)


def cut(g, y, r=2.5):
    return shapely.buffer(shapely.buffer(g.intersection(box(-500, -700, 900, y)), -r, quad_segs=8), r, quad_segs=8)


def near(s):
    hx, hy = s["head"]; rot = float(s["rot"][0]); sx, sy = s["skull"]; crease, soft = s["skin"]
    put = lambda g: affinity.translate(affinity.rotate(affinity.scale(g, sx, sy, origin=(0, 0)), rot, origin=(0, 0)), hx, hy)
    torso = fill([tube(s["body"]), ell(*s["haunch"], *s["hsize"]), ell(*s["blade"][:2], s["blade"][2] * 1.25, s["blade"][2])], 9)
    b = fill([torso, tube(s["tail"]), leg("hind", s["b1"]), leg("fore", s["f1"])], crease)
    b = fill([b, put(ell(0, 2, 42, 34))], 7)
    e = float(s["ears"][0])
    b = cut(affinity.translate(soften(b, soft), 0, soft * .4), float(s["ground"][0]), .4 + 2.1 * min(1, max(0, e / .35)))      # a thin puddle keeps its edges
    if e > .03 and not b.is_empty:
        one = lambda side: put(affinity.translate(affinity.scale(ear(0, 0, 30, 37, 8 * side), .75 + .25 * min(e, 1), e, origin=(0, 6)), 20 * side, -13 + (1 - min(e, 1)) * 8))
        b = soften(fill([b, one(-1), one(1)], 4), 1.1).intersection(box(-500, -700, 900, float(s["ground"][0])))
    return max(getattr(b, "geoms", [b]), key=lambda g: g.area)


def far(s):
    """The far legs, joined to a slightly slimmer body that hides behind the near one."""
    crease, soft = s["skin"]
    b = fill([tube(s["body"] - [0, 0, 2.5]), leg("hind", s["b2"]), leg("fore", s["f2"])], crease)
    b = cut(affinity.translate(soften(b, soft), 0, soft * .4), float(s["ground"][0]))
    return max(getattr(b, "geoms", [b]), key=lambda g: g.area)


# ---------- the standing, walking cat ----------
STANCE = .76                      # share of a stride each paw spends on the ground
LEGS = dict(b1=0, f1=.25, b2=.5, f2=.75)
TOE = 194                       # where a toe sits when its paw is on the ground
smooth = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))


STRIDE = 84                       # units covered by one full stride


def walk(ph, stride=STRIDE, low=0.):
    """The cat at any point of its stride. low = 0 strolling, 1 creeping. ph counts strides."""
    s = dict(body=A((180, 127, 29), (152, 130, 26.5), (124, 128, 27.5), (98, 118, 23)), haunch=A(172, 134), hsize=A(28, 25), blade=A(106, 114, 15),
        tail=A((196, 118, 13), (216, 104, 11), (228, 82, 10.5), (223, 58, 11), (206, 48, 11.5), (190, 57, 10.5)),
        head=A(60, 94), rot=A(-4), skull=A(1.06, 1.06), ears=A(1), eyes=A(60, 96, 1.06), skin=A(8, 3.4), ground=A(200))
    span = STANCE * stride
    bob = 1.6 * math.sin(4 * math.pi * (ph + .06)); press = {}
    for name, off in LEGS.items():
        kind = "hind" if name[0] == "b" else "fore"; u = (ph + off + 1e-6) % 1
        hip = A(181, 134) if kind == "hind" else A(100, 134)
        mid = hip[0] + (5 if kind == "hind" else -5)
        if u < STANCE:
            v = u / STANCE; x, lift = mid - span / 2 + span * v, 0; tilt = -34 * smooth((v - .72) / .28) + 6 * (1 - smooth(v / .1)); press[name] = math.sin(math.pi * v) ** .6
        else:
            v = (u - STANCE) / (1 - STANCE); e = smooth(v); x = mid + span / 2 - span * e; lift = math.sin(math.pi * v) ** .9
            tilt = -34 - (22 if kind == "hind" else 6) * math.sin(math.pi * min(1, v * 1.25)) + 40 * smooth((v - .25) / .6); press[name] = 0
        height = 11 * lift
        s[name] = A(hip[0], hip[1] + bob + low * 13, x, TOE - height, tilt, 1, 1 if name[1] == "1" else .96)
    s["body"] = s["body"] + np.outer([1, 1, 1, .8], [0, bob, 0]) + low * A((0, 13, 0), (0, 17, 0), (-2, 19, 0), (-6, 25, 0))
    s["haunch"] = s["haunch"] + A(0, bob + 12 * low); s["b1"][1] += 0
    s["blade"] = s["blade"] + A(0, bob + 14 * low - (2.5 + 2 * low) * press["f1"] + 1, 0)
    s["head"] = s["head"] + A(-7 * low, .35 * bob + 32 * low); s["eyes"] = s["eyes"] + A(-7 * low, .35 * bob + 32 * low, 0)
    sway = math.sin(2 * math.pi * ph)
    s["tail"] = s["tail"] + np.outer([0, 1, 3, 5, 7, 8], [sway, 0, 0]) + low * A((2, 14, 0), (8, 30, 0), (14, 56, 0), (28, 82, 0), (54, 86, 0), (82, 68, 0))
    return s


def shift(s, dx, dy):
    """Move a whole pose, for example from the floor line up to the heading."""
    o = {k: np.array(v, float) for k, v in s.items()}
    for k in ("body", "tail"): o[k] = o[k] + [dx, dy, 0]
    for k in ("haunch", "head"): o[k] = o[k] + [dx, dy]
    for k in ("eyes", "blade"): o[k] = o[k] + [dx, dy, 0]
    for k in LEGS: o[k] = o[k] + [dx, dy, dx, dy, 0, 0, 0]
    o["ground"] = o["ground"] + dy
    return o


# ---------- older poses, given the new skeleton ----------
def adopt(name, legs, **kw):
    p = OLD[name]; s = {k: np.array(p[k], float) for k in ("body", "haunch", "hsize", "tail", "head", "rot", "skull", "ears", "eyes")}
    s["blade"] = A(*s["body"][2][:2], min(8, s["body"][2][2] * .5)); s["skin"] = A(7.5, 3.5); s["ground"] = A(200); s.update({k: A(*v) for k, v in legs.items()}); s.update(kw)
    return s

tuck = lambda x, y: (x, y, x - 1, y + .5, 0, .02, .1)      # folded away inside the puddle
HIDE = lambda x, y=198: dict(b1=tuck(x + 14, y), b2=tuck(x + 6, y), f1=tuck(x - 14, y), f2=tuck(x - 6, y))
SIT = dict(b1=(136, 172, 118, 194, 0, .35, .9), b2=(130, 172, 124, 194, 0, .35, .8), f1=(108, 134, 91, 194, 0, .95, .92), f2=(116, 134, 101, 194, 0, .95, .9))
P = {n: adopt(n, HIDE(126)) for n in ("puddle", "gone", "peek", "ears", "dip")}
P["tall"] = adopt("tall", dict(SIT, f1=(112, 120, 98, 194, 0, .9, .8), f2=(120, 120, 108, 194, 0, .9, .8)))
P["sit"] = adopt("sit", SIT, skin=A(7.5, 3.4), body=A((124, 160, 41), (126, 132, 34), (128, 108, 27), (130, 92, 25)))
P["curious"] = adopt("curious", SIT, skin=A(7.5, 3.4), body=P["sit"]["body"])
P["asleep"] = adopt("asleep", dict(b1=(176, 176, 170, 194, 0, .3, .8), b2=(170, 176, 164, 194, 0, .3, .8), f1=(96, 182, 78, 194, 0, .4, .9), f2=(100, 184, 90, 194, 0, .4, .8)), skin=A(6.5, 3))
P["melt"] = adopt("melt", HIDE(126, 196))
arm = {}
for n in ("notice", "paw", "tap", "hook", "flick", "hover"):
    q = OLD[n]["f1"]; reach = float(np.hypot(*(q[2, :2] - q[0, :2])))
    P[n] = adopt(n, SIT if n == "notice" else dict(SIT, f1=(106, 138, q[2, 0] - 3.5, q[2, 1], 78 if reach > 45 else 50, 1, .92)), skin=A(7.5, 3.4))
P["stretch"] = adopt("stretch", dict(b1=(186, 114, 204, 194, -4, 1.06, 1), b2=(176, 116, 174, 194, -4, 1.06, .96), f1=(98, 170, 18, 194, 8, 1.15, .95), f2=(104, 170, 36, 194, 8, 1.1, .92)), skin=A(7.5, 3.4), blade=A(104, 158, 15))
P["lift"] = adopt("lift", dict(b1=(168, 142, 184, 194, 0, .8, 1), b2=(158, 144, 154, 194, 0, .8, .96), f1=(106, 156, 62, 194, 4, 1, .95), f2=(112, 156, 76, 194, 4, 1, .92)), skin=A(7.5, 3.4), blade=A(112, 142, 12))
P["sink"] = adopt("sink", dict(b1=(178, 156, 190, 194, 0, .6, 1), b2=(170, 158, 164, 194, 0, .6, .96), f1=(98, 176, 44, 194, 4, .9, .95), f2=(102, 178, 56, 194, 4, .9, .92)), skin=A(7.5, 3.4))
