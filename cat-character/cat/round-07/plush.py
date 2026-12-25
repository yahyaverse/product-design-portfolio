"""Round 7: a fuller cat with one flowing back and plain white eyes.

The body is a single tube along a spine, from hips to neck, so the back is always one curve.
Ears grow out of the sides of the head. The tail is a thick brush. Legs taper to a soft end.
Eyes are white shapes with no pupils: all the expression is in their outline.
Units match earlier rounds: ground y=200, y down, facing left, one unit is 78/172 px.
"""
import math
import numpy as np, shapely
from shapely import affinity
from shapely.geometry import Point, Polygon, box
K, INK = 78 / 172, "#0b0b0b"
A = lambda *p: np.array(p, float)
smooth = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))


# ---------- drawing tools ----------
def curve(p, n=12):
    """Natural cubic spline through (x, y, radius) points. Curvature is continuous, so nothing has a corner."""
    p = np.asarray(p, float); m = len(p); d = np.maximum(np.hypot(*np.diff(p[:, :2], axis=0).T), 1e-3) ** .75; k = np.r_[0, np.cumsum(d)]
    M, R = np.eye(m), np.zeros_like(p)
    for i in range(1, m - 1):
        M[i, i - 1:i + 2] = d[i - 1], 2 * (d[i - 1] + d[i]), d[i]; R[i] = 6 * ((p[i + 1] - p[i]) / d[i] - (p[i] - p[i - 1]) / d[i - 1])
    c = np.linalg.solve(M, R); u = np.linspace(0, k[-1], n * (m - 1) + 1); i = np.clip(np.searchsorted(k, u, "right") - 1, 0, m - 2)
    a, b, h = (k[i + 1] - u)[:, None], (u - k[i])[:, None], d[i][:, None]
    return (c[i] * a ** 3 + c[i + 1] * b ** 3) / (6 * h) + (p[i] / h - c[i] * h / 6) * a + (p[i + 1] / h - c[i + 1] * h / 6) * b


def tube(p, n=12):
    s = curve(p, n); c = shapely.buffer(shapely.points(s[:, :2]), np.maximum(s[:, 2], .5), quad_segs=12)
    return shapely.union_all(shapely.convex_hull(shapely.union(c[:-1], c[1:])))


def brush_line(v):
    """A tail: x, y, length, heading, then how far it turns in each third (degrees, + curls up and over), then base, neck and tip radius."""
    x, y, length, h, b1, b2, b3, r0, r1, r2 = v; n = 40; u = np.linspace(0, 1, n)
    rate = np.interp(u, [0, 1 / 6, .5, 5 / 6, 1], [b1, b1, b2, b3, b3]); rate = np.convolve(np.pad(rate, 6, "edge"), np.hanning(15)[1:-1] / np.hanning(15).sum(), "valid")
    a = np.radians(h + np.r_[0, np.cumsum((rate[1:] + rate[:-1]) / 2) * 3 / (n - 1)]); step = length / (n - 1)
    r = np.where(u < .3, r0 + (r1 - r0) * smooths(u / .3), r1 + (r2 - r1) * smooths((u - .3) / .55))
    return np.c_[x + np.r_[0, np.cumsum(np.cos(a[:-1]) * step)], y - np.r_[0, np.cumsum(np.sin(a[:-1]) * step)], r], a[-1]
def brush(v, part=1.): p, _ = brush_line(v); c = shapely.buffer(shapely.points(p[:, :2]), p[:, 2], quad_segs=16)[:max(2, int(len(p) * part))]; return shapely.union_all(shapely.convex_hull(shapely.union(c[:-1], c[1:])))
def brush_tip(v): p, a = brush_line(v); return p[-1, :2], A(math.cos(a), -math.sin(a))


smooths = lambda u: (lambda v: v * v * (3 - 2 * v))(np.clip(u, 0, 1))
big = lambda g: max((q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon"), key=lambda q: q.area, default=Polygon())
def fill(parts, r): return shapely.buffer(shapely.buffer(shapely.union_all(parts), r, quad_segs=12), -r, quad_segs=12)
def trim(g, r): return shapely.buffer(shapely.buffer(g, -r, quad_segs=12), r, quad_segs=12)
def soften(g, sigma):
    """Blur the outline a touch. No corners, no machinery."""
    g = big(g)
    if g.is_empty: return g
    e = g.exterior; n = max(32, int(e.length / 1.2)); p = shapely.get_coordinates(shapely.line_interpolate_point(e, np.arange(n) / n, normalized=True))
    z = np.fft.ifft(np.fft.fft(p[:, 0] + 1j * p[:, 1]) * np.exp(-2 * (np.pi * np.fft.fftfreq(n) * sigma / 1.2) ** 2)); out = Polygon(np.c_[z.real, z.imag])
    return out if out.is_valid else big(out.buffer(0))


# ---------- the head ----------
def ear(side, h=1.):
    q = lambda a, b, c, n=9: [tuple((1 - u) ** 2 * A(*a) + 2 * u * (1 - u) * A(*b) + u * u * A(*c)) for u in np.linspace(0, 1, n)]
    pts = q((33.5, 8), (33, -18), (27, -45 * h)) + q((27, -45 * h), (19, -36 * h), (9, -20)) + [(8, 6)]
    return affinity.scale(Polygon(pts), side, 1, origin=(0, 0))


def oval(x, y, rx, ry): return affinity.translate(affinity.scale(Point(0, 0).buffer(1, 48), rx, ry), x, y)
def head(s, with_ears=True):
    hx, hy = s["head"]; rot, size, ears = s["hrot"], s["hsize"], s["ears"]
    parts = [oval(0, 5.5, 34, 23.5), oval(0, 1, 32, 26)]
    if with_ears: parts += [ear(-1, ears[0]), ear(1, ears[1])]
    if s["muz"] > .02: parts.append(oval(-26 * s["muz"], 9, 13, 9.5))
    g = soften(trim(fill(parts, 5), 3.0), 1.2)
    return affinity.translate(affinity.rotate(affinity.scale(g, size, size, origin=(0, 0)), rot, origin=(0, 0)), hx, hy)


# ---------- the whole cat, in two layers ----------
def cut(g, y, r=3): return big(trim(g.intersection(box(-900, -900, 1200, y)), r))
def shape(s):
    """The whole cat as one outline: far legs, body, near legs, tail and head, fused and softened."""
    c0, c1, c2 = s["crease"]; y = s["ground"]; legs = lambda *k: [tube(s[n]) for n in k]
    torso = tube(s["body"]); tail = brush(s["tail"]); base = fill([torso, brush(s["tail"], .42)], c0)          # only the root of the tail blends into the back
    front, back = [fill([tube(s["body"] - [0, 0, k]), *legs(*n)], c1) for k, n in ((0, ("b1", "f1")), (3, ("b2", "f2")))]
    h = head(s); neck = fill([torso, head(s, False)], c2)                                                           # and only the torso blends into the skull, never between the ears
    nape = fill([torso, h], 7)                         # legs and tail are left out, or gaps would close
    b = soften(fill([base, tail, front, back, neck], 2), 2.6); b = soften(fill([b, h, nape], 2), 1.1)
    return cut(affinity.translate(b, 0, .6), y, 2.4)


def level(g, other, h):
    """Sitting: any gap under the cat lower than h closes, so it sits flat on the line. Taller gaps, between legs, stay open."""
    if h < .05: return g
    whole = shapely.union(g, other); feet = whole.intersection(shapely.box(-400, 199.3, 700, 201))
    if feet.is_empty: return g
    x0, _, x1, _ = feet.bounds; gaps = shapely.box(x0, 200 - h, x1, 200).difference(whole)
    low = [q.buffer(.03) for q in getattr(gaps, "geoms", [gaps]) if not q.is_empty and q.bounds[1] > 200 - h + .01]
    for x, d in ((x0, -3), (x1, 12)):                  # and it leaves the line in one smooth curve at both ends, without a step
        at = whole.intersection(shapely.LineString([(x + d, 190), (x + d, 200)]))
        if not at.is_empty: low.append(Polygon([(x - d * .1, 200), (x, 199), (x + d, at.bounds[3] - .2), (x + d, at.bounds[3]), (x, 200)]))
    return big(shapely.union_all([g, *low]).intersection(shapely.box(-400, -300, 700, 200)))


# The same cat in two layers, for motion: legs that pass each other never merge, so nothing pops.
def near(s):
    c0, c1, c2 = s["crease"]; k = float(s["soft"]); torso = tube(s["body"]); h = head(s)
    b = soften(fill([torso, brush(s["tail"]), fill([torso, brush(s["tail"], .42)], c0), fill([torso, tube(s["b1"]), tube(s["f1"])], c1), fill([torso, head(s, False)], c2)], 2), 2.6 * k)
    b = fill([b, h, fill([torso, h], 7)], 2); r = float(s["rest"])
    if r > .01:                     # resting: wherever the body (never the tail) is within r of the line it settles onto it, so the base is flat
        low = fill([torso, h], 7).intersection(shapely.box(-400, 199.4 - r, 700, 300)); b = fill([b, *(shapely.box(x0 + 2 * r, 199.4 - r, x1 - 2 * r, 204) for x0, _, x1, _ in (q.bounds for q in getattr(low, "geoms", [low])) if x1 - x0 > 40)], 3)
    b = soften(b, .3 + .8 * k); b = cut(affinity.translate(b, 0, .6 * k), 200, .3 + 2.1 * k); b = level(b, far(s) if s["seat"] > .05 else b, float(s["seat"])); q = min(1., float(s["hang"]))
    if q <= .001: return b
    over = brush(s["tail"]).intersection(shapely.box(-400, 150, 700, 200 + 260 * q))             # the tail alone may drop over the edge of the line
    b = shapely.union(fill([b, over], 10 * q).intersection(shapely.box(-400, -300, 700, 200)), b)            # the rump runs into it above the line
    return big(soften(fill([b, over], 4 * q), .9))
def far(s):
    k = float(s["soft"]); return cut(affinity.translate(soften(fill([tube(s["body"] - [0, 0, 3]), tube(s["b2"]), tube(s["f2"])], s["crease"][1]), 2.6 * k), 0, .6 * k), 200, .3 + 2.1 * k)


def path(g):
    ring = lambda r: "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in shapely.get_coordinates(shapely.simplify(r, .02))[:-1]) + "Z"
    return "".join(ring(r) for q in getattr(g, "geoms", [g]) if not q.is_empty for r in [q.exterior, *q.interiors])


# ---------- the eyes ----------
# half width, height above and below the corners, tilt, roundness, how much bigger the near eye is, how far both are raised
EYES = dict(
    open=(6.0, 9.4, 9.4, 6, 1, 0, 0), sleepy=(7.6, 2.5, 9.4, -13, 1, 0, -.5), drowsy=(8.0, -1.6, 6.7, -13, .9, 0, -1.5), asleep=(9.0, -3.4, 8.0, -4, .65, 0, -2), content=(9.0, 8.3, -3.4, 0, .65, 0, 0),
    curious=(7.4, 12.6, 11.6, 5, 1, .16, 3), startled=(10, 10.6, 10.6, 0, 1, 0, 1), focus=(9.2, 3.6, 6.3, 26, .35, 0, 0), calm=(8.7, 5.6, 5.8, 14, .3, 0, 0), cross=(8.3, -.4, 7.4, 20, .8, 0, 0))


def eye_path(e):
    w, up, dn, tilt, rnd = e[:5]; c = w * (1 - (.55 * (1 - rnd))) if rnd < 1 else w
    return f"M{-w:.2f} 0C{-c:.2f} {-up*1.333:.2f} {c:.2f} {-up*1.333:.2f} {w:.2f} 0C{c:.2f} {dn*1.333:.2f} {-c:.2f} {dn*1.333:.2f} {-w:.2f} 0Z"


def eyes(s, left, right=None, fill_="#ffffff"):
    """left and right are eye shapes. The head's turn slides both across the face and narrows the far one."""
    right = right or left; (hx, hy), rot, size, turn, lift = s["head"], s["hrot"], s["hsize"], s["turn"], s["lift"]; out = ""
    for side, e in ((-1, left), (1, right)):
        x = side * 12.6 - 6.5 * turn; sx = 1 - .24 * max(0, -side * turn); big_ = 1 + side * e[5]
        out += f'<path transform="translate({x:.2f} {3 - lift - e[6]:.2f}) scale({sx * side * big_:.3f} {big_:.3f}) rotate({-e[3]})" d="{eye_path(e)}"/>'
    return f'<g fill="{fill_}" transform="translate({hx} {hy}) rotate({rot}) scale({size})">{out}</g>'


def svg(s, left="open", right=None):
    L, R = EYES[left] if isinstance(left, str) else left, EYES[right] if isinstance(right, str) else right
    return f'<path fill-rule="evenodd" d="{path(shape(s))}" fill="{INK}"/>' + (eyes(s, L, R) if left else "")


# ---------- poses ----------
def pose(body, hd, tail, b1, b2, f1, f2, hrot=0, hsize=1., turn=.6, lift=0, ears=(1, 1), crease=(9, 9, 14), ground=200., muz=0., soft=1., hang=0., rest=0., seat=0.):
    return dict(body=A(*body), head=A(*hd), tail=A(*tail), b1=A(*b1), b2=A(*b2), f1=A(*f1), f2=A(*f2), hrot=float(hrot), hsize=float(hsize), turn=float(turn), muz=float(muz), lift=float(lift), ears=A(*ears), crease=A(*crease), ground=float(ground), soft=float(soft), hang=float(hang), rest=float(rest), seat=float(seat))
P = {}
TAIL = (176, 184, 118, -6, 26, 88, 74, 15, 12.5, 17)
P["sit"] = pose([(144, 160, 41), (139, 138, 40), (129, 116, 37.5), (119, 97, 33.5), (113, 80, 29)], (111, 64), TAIL,
    [(140, 176, 22), (124, 186, 13), (112, 192, 8.5), (106, 193, 7.5)], [(134, 176, 20), (126, 186, 12), (118, 192, 8), (112, 193, 7)], [(115, 132, 22), (106, 156, 14), (99, 177, 9.6), (93, 191, 8.4)], [(120, 126, 16), (117, 154, 11), (114, 178, 8.4), (110, 193, 7.6)], hsize=1.06, crease=(14, 9, 30))
P["wrapped"] = dict(P["sit"], tail=A(172, 168, 132, -64, -92, -26, 0, 20, 14, 14))
P["loaf"] = pose([(172, 160, 41), (150, 156, 44), (126, 154, 41), (108, 142, 34), (99, 126, 29)], (92, 106), (200, 183, 102, -4, 10, 76, 88, 14, 12.5, 15.5),
    [(176, 176, 20), (164, 184, 12), (150, 189, 8), (142, 189, 7)], [(170, 176, 18), (160, 184, 12), (150, 189, 8), (142, 189, 7)], [(108, 172, 20), (88, 184, 12.5), (66, 190.5, 9), (50, 191.5, 8.4)], [(112, 176, 16), (98, 187, 11), (82, 192, 8), (72, 192, 7.4)], crease=(12, 9, 26), hsize=1.06)
P["asleep"] = pose([(174, 158, 41), (152, 152, 46), (126, 155, 42), (103, 170, 29), (82, 177, 22)], (62, 169), (192, 166, 150, -62, -92, -28, 0, 24, 15, 14.5),
    [(176, 180, 20), (164, 188, 12), (150, 193, 8), (142, 193, 7)], [(170, 180, 18), (160, 188, 12), (150, 193, 8), (142, 193, 7)], [(98, 184, 15), (90, 188, 10), (80, 190, 7.6), (74, 190, 7.2)], [(104, 184, 15), (94, 188, 10), (86, 190, 7.6), (80, 190, 7.2)], hrot=-6, ears=(.9, .9), crease=(12, 9, 20), hsize=1.04)
P["stretch"] = pose([(187, 110, 34), (167, 125, 34), (142, 145, 30), (114, 163, 24.5), (92, 171, 21)], (68, 163), (194, 98, 120, 50, 26, 32, 96, 22, 12.5, 17),
    [(192, 118, 29), (201, 146, 16), (203, 172, 9.6), (201, 191, 8.4)], [(182, 124, 26), (184, 150, 14), (178, 175, 9), (174, 192, 8)], [(112, 170, 18), (76, 185, 11.5), (42, 191, 8.6), (12, 192, 8)], [(114, 174, 16), (90, 187, 10), (60, 192, 8), (40, 192, 7.4)], hrot=6, crease=(20, 12, 18), hsize=1.04)
P["tilt"] = dict(P["sit"], head=A(106, 68), hrot=-20., turn=.2)
P["lookup"] = dict(P["sit"], head=A(107, 63), hrot=26., turn=1.05, lift=1.5, muz=.6)
P["peer"] = pose([(184, 154, 40), (158, 151, 38.5), (130, 160, 33), (105, 176, 25), (88, 187, 21)], (69, 192), (204, 146, 92, 8, -12, -8, 22, 18, 12.5, 17),
    [(186, 178, 20), (174, 188, 12), (160, 193, 8), (152, 193, 7)], [(180, 178, 18), (170, 188, 12), (156, 193, 8), (148, 193, 7)], [(100, 190, 16), (92, 214, 11), (89, 238, 8.4), (86, 256, 7.8)], [(110, 188, 15), (114, 208, 11), (109, 224, 8.2), (103, 236, 7.4)], hrot=-14, ground=400., crease=(18, 9, 20), hsize=1.04)
P["roll"] = pose([(180, 165, 33), (156, 164, 35), (128, 166, 33), (106, 169, 29), (92, 171, 27)], (76, 171), (206, 182, 132, -6, 10, 84, 88, 15, 12.5, 16.5),
    [(180, 152, 24), (200, 118, 14), (190, 92, 9.6), (170, 80, 8.6)], [(170, 154, 20), (166, 122, 12), (150, 108, 9), (136, 106, 8.2)], [(108, 156, 18), (104, 122, 12), (88, 104, 9.2), (74, 100, 8.6)], [(124, 154, 16), (126, 122, 11), (116, 102, 8.8), (105, 92, 8.2)], hrot=-108, turn=0, crease=(14, 10, 18), hsize=1.06)
P["leap"] = pose([(176, 128, 33), (152, 112, 31), (126, 98, 29), (104, 87, 26), (92, 80, 24)], (77, 70), (186, 142, 108, -32, 6, 26, 34, 17, 12.5, 16.5),
    [(180, 138, 23), (206, 154, 13), (226, 172, 9.2), (238, 186, 8.4)], [(170, 142, 20), (184, 166, 12), (196, 188, 8.8), (202, 202, 8)], [(106, 96, 18), (78, 106, 12), (50, 105, 9), (26, 100, 8.4)], [(114, 106, 16), (94, 126, 11.5), (68, 136, 8.8), (48, 137, 8.2)], hrot=4, crease=(20, 10, 22), ground=400., hsize=1.04)


# ---------- the walk ----------
STRIDE, STANCE, LEGS, TOE = 78, .74, dict(b1=0, f1=.25, b2=.5, f2=.75), 192.6
def reach(hip, foot, heel, kind):
    """A soft leg: full at the top, tapering to a round foot, with only a hint of a joint."""
    d = foot - hip; n = float(np.hypot(*d)); u = d / n; side = A(u[1], -u[0])                # side points right for a leg hanging down
    slack = math.sqrt(max(0, 74 ** 2 - n * n)) if n < 74 else 0
    if kind == "hind": a, b = hip + d * .40 - side * slack * .05, hip + d * .74 + side * (slack * .10 + 1.5 + 3 * heel)
    else: a, b = hip + d * .42 + side * slack * .07, hip + d * .76 + side * (.5 + 3 * heel)
    return np.c_[np.array([hip, a, b, foot]), (28, 16, 9.8, 8.6) if kind == "hind" else (22, 14, 9.4, 8.6)]


def walk(ph, low=0., stride=STRIDE):
    """The cat at any point of its stride. One spine from tail to neck keeps the back a single curve."""
    w = 2 * math.pi; bob = 1.4 * math.sin(2 * w * (ph + .06)); sway = math.sin(w * ph); span = STANCE * stride
    s = pose([(178, 128, 35), (155, 120, 37.5), (131, 118.5, 36.5), (108, 117, 31.5), (90, 104, 28)], (68, 87), (195, 116, 112, 26, 46, 26, 74, 17, 12.5, 16.5),
        [(0, 0, 1)] * 4, [(0, 0, 1)] * 4, [(0, 0, 1)] * 4, [(0, 0, 1)] * 4, crease=(24, 7, 28), hsize=1.05, turn=.7, hrot=-3)
    for name, off in LEGS.items():
        hind = name[0] == "b"; u = (ph + off) % 1; hip = A(181, 128) if hind else A(108, 124); mid = hip[0] + (3 if hind else -6)
        if u < STANCE: v = u / STANCE; x, up, heel = mid - span / 2 + span * v, 0, smooth((v - .7) / .3)
        else: v = (u - STANCE) / (1 - STANCE); x, up, heel = mid + span / 2 - span * smooth(v), 10 * math.sin(math.pi * v) ** .9, 1 - smooth(v / .8)
        s[name] = reach(hip + A(0, bob * .7 + 11 * low), A(x, TOE - 1 - up), heel, "hind" if hind else "fore") * A(1, 1, 1 if name[1] == "1" else .95)
    # the back rides up and down as one piece, with a slight rock from hips to shoulders
    s["body"] = s["body"] + np.array([[0, .9 * bob + .6 * sway, 0], [0, .9 * bob + .3 * sway, 0], [0, .85 * bob, 0], [0, .7 * bob - .3 * sway, 0], [0, .5 * bob - .5 * sway, 0]]) + low * A((4, 14, 0), (3, 15, 0), (-1, 17, 0), (-6, 22, 0), (-12, 30, 0))
    s["head"] = s["head"] + A(-16 * low, .3 * bob + 36 * low); s["hrot"] += 3 * low + .8 * sway
    lag = lambda d: math.sin(w * (ph - d))                    # the tail follows the hips, each third a beat later
    s["tail"] = s["tail"] + A(0, .9 * bob, 0, 2 * lag(.05), 4 * lag(.15), 6 * lag(.28), 9 * lag(.42), 0, 0, 0) + low * A(4, 14, 0, -26, -48, -14, -48, 0, 0, 0)
    return s
