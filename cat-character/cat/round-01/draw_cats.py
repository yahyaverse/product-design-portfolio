"""Round 1: three black cat styles, five poses each.

Every cat is built the same way: simple parts (ellipses, tapered limbs, ears)
fused into one liquid outline, so any pose can later melt into any other.
Units: ground is y=200, y points down. Writes one SVG per pose and cats.json.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from shapely import affinity
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

INK, EYE = "#0b0b0b", "#ffd21f"
OUT = Path(__file__).parent


# ---------- parts ----------
def ell(x, y, rx, ry, rot=0):
    e = affinity.scale(Point(0, 0).buffer(1, 48), rx, ry)
    return affinity.translate(affinity.rotate(e, rot, origin=(0, 0)), x, y)


def spline(pts, n=14):
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1 : i + 3]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    out.append(p[-2])
    return np.array(out)


def limb(*pts):
    """Tapered tube through (x, y, radius) points."""
    s = spline(pts)
    c = [Point(x, y).buffer(max(r, 0.5), 24) for x, y, r in s]
    return unary_union([a.union(b).convex_hull for a, b in zip(c, c[1:])])


def slab(x, y, w, h, r, top=1.0):
    """Rounded block centred on x, y. top scales the width of the top edge."""
    a, b = w / 2 - r, h / 2 - r
    return Polygon([(x - a * top, y - b), (x + a * top, y - b), (x + a, y + b), (x - a, y + b)]).buffer(r, 24)


def fuse(parts, r):
    """Union, then fill the creases with radius r so it reads as liquid."""
    return unary_union(parts).buffer(r, 24).buffer(-r, 24)


def relax(shape, sigma):
    """Let surface tension even out the outline (gaussian blur along the edge)."""
    g = max(getattr(shape, "geoms", [shape]), key=lambda s: s.area)
    def ring(r):
        n = max(24, int(r.length / 1.0))
        p = np.array([r.interpolate(i / n, normalized=True).coords[0] for i in range(n)])
        f = np.fft.fft(p[:, 0] + 1j * p[:, 1])
        w = np.fft.fftfreq(n)
        z = np.fft.ifft(f * np.exp(-2 * (np.pi * w * sigma) ** 2))
        return np.c_[z.real, z.imag]
    return Polygon(ring(g.exterior), [ring(i) for i in g.interiors if i.length > 12]).buffer(0)


def above(shape, y=200, r=5):
    """Cut flat at the ground and round off the cut corners."""
    return shape.intersection(box(-400, -400, 800, y)).buffer(-r, 24).buffer(r, 24)


# ---------- heads (drawn at 0,0, then rotated and placed) ----------
def ear(x, y, w, h, lean, r=2.6):
    s = 1 if lean > 0 else -1
    t = Polygon([(-w / 2, 0), (lean, -h), (w / 2, 0), (w / 2 - (s > 0) * 9, 16), (-w / 2 + (s < 0) * 9, 16)])
    return affinity.translate(t.buffer(-r).buffer(r, 16), x, y)


HEADS = {
    "round": dict(
        skull=lambda: ell(0, 2, 42, 34),
        ears=lambda: [ear(-20, -13, 30, 37, -8), ear(20, -13, 30, 37, 8)],
        eyes=[(-17, 2), (17, 2)], crease=4),
    "block": dict(
        skull=lambda: slab(0, 2, 74, 60, 17, 1.08),
        ears=lambda: [ear(-25, -13, 23, 33, -5, 2.2), ear(25, -13, 23, 33, 5, 2.2)],
        eyes=[(-19, -3), (19, -3)], crease=3),
    "long": dict(
        skull=lambda: fuse([ell(0, -2, 26, 21), ell(0, 9, 16, 13)], 8),
        ears=lambda: [ear(-12, -8, 20, 34, -6, 1.6), ear(12, -8, 20, 34, 6, 1.6)],
        eyes=[(-11.5, 0), (11.5, 0)], crease=3),
}


def eye_svg(style, mood, side, look):
    lx, ly = look
    y = f'fill="{EYE}"'
    k = f'fill="{INK}"'
    if mood == "closed":
        w, d = {"round": (9, 4.6), "block": (9, 3.6), "long": (7.5, 3.4)}[style]
        return f'<path d="M{-w} 0Q0 {d*2} {w} 0" fill="none" stroke="{EYE}" stroke-width="2.6" stroke-linecap="round"/>'
    if style == "round":
        if mood == "happy":
            return f'<path d="M-9.5 3Q0 -8 9.5 3" fill="none" stroke="{EYE}" stroke-width="2.8" stroke-linecap="round"/>'
        return f'<circle r="11.5" {y}/><circle cx="{lx*4.2}" cy="{ly*4.2}" r="6.4" {k}/>'
    if style == "block":
        # heavy lid: the top of the eye is always cut off
        lid = {"open": -6, "half": -1.5, "happy": -1.5}[mood]
        a = math.sqrt(max(0, 1 - (lid / 11) ** 2)) * 10
        return (f'<path d="M{-a:.2f} {lid}A10 11 0 {1 if lid < 0 else 0} 0 {a:.2f} {lid}Z" {y}/>'
                f'<path d="M{lx*4-3.6:.2f} {lid}V{4+ly*2:.2f}a3.6 3.6 0 0 0 7.2 0V{lid}Z" {k}/>')
    h = {"open": 6.6, "half": 3.6, "happy": 3.6}[mood]
    return f'<path transform="rotate({-13*side})" d="M-8.5 0Q0 {-h*1.75:.2f} 8.5 0Q0 {h*1.75:.2f} -8.5 0Z" {y}/>'


def head(style, x, y, rot=0, scale=1.0, mood="open", look=(0, 0)):
    H = HEADS[style]
    place = lambda s: affinity.translate(affinity.rotate(affinity.scale(s, scale, scale, origin=(0, 0)), rot, origin=(0, 0)), x, y)
    s, ears = place(H["skull"]()), [place(e) for e in H["ears"]()]
    eyes = "".join(f'<g transform="translate({ex} {ey})">{eye_svg(style, mood, -1 if ex < 0 else 1, look)}</g>' for ex, ey in H["eyes"])
    return (s, ears, H["crease"]), f'<g transform="translate({x} {y}) rotate({rot}) scale({scale})">{eyes}</g>'


def cat(body, hd=None, r=8, neck=7, ground=200, extra=(), cut=4, soft=3.5):
    """Fuse body and skull, relax the outline, then set the ears on top."""
    b = fuse(body, r)
    if hd:
        b = fuse([b, hd[0][0]], neck)
    b = above(affinity.translate(relax(b, soft), 0, 1.6), ground, cut)  # sink a touch so feet sit flat
    if extra:  # parts that hang below the ledge
        b = relax(fuse([b, *extra], 7), 2)
        b = b.difference(box(62, ground, 800, 800))
    if hd:
        b = relax(fuse([b, *hd[0][1]], hd[0][2]), 1.1).intersection(box(-400, -400, 800, ground if not extra else 400))
    return b, hd[1] if hd else ""


# ---------- poses ----------
def poses():
    P = {}
    H = lambda *a, **k: head("round", *a, **k)
    P["round"] = {
        "puddle": cat([limb((50, 201, 10), (95, 196, 24), (140, 193, 32), (180, 197, 22), (222, 201, 8))], None, 10),
        "asleep": cat([ell(112, 163, 66, 43), ell(100, 184, 72, 22), limb((56, 187, 14), (22, 188, 12), (-6, 187, 11.5), (-20, 172, 11.5), (-12, 157, 11))],
                      H(178, 167, 6, mood="closed"), 9),
        "sitting": cat([limb((122, 160, 42), (126, 118, 31), (130, 92, 25)), ell(122, 180, 47, 24),
                        limb((150, 186, 14), (184, 188, 12), (210, 178, 12), (220, 154, 12), (211, 132, 12.5), (194, 128, 12))],
                       H(131, 64, -13, 1.08, look=(.6, -.4)), 8),
        "walking": cat([limb((74, 134, 30), (112, 134, 28), (152, 136, 28)),
                        limb((60, 146, 16), (50, 170, 11), (39, 191, 9.5)), limb((82, 150, 16), (92, 172, 11), (96, 191, 9.5)),
                        limb((146, 152, 14), (138, 172, 11), (133, 191, 9.5)), limb((164, 148, 14), (180, 168, 11), (192, 188, 9.5)),
                        limb((60, 124, 14), (38, 108, 11.5), (26, 84, 11), (32, 60, 11.5), (50, 50, 12), (66, 60, 11))],
                       H(192, 102, 4, 1.06, look=(.8, .2)), 7),
        "stretching": cat([limb((72, 104, 32), (104, 136, 29), (142, 166, 24), (172, 178, 18)),
                           limb((58, 116, 20), (54, 150, 13), (54, 191, 9.5)), limb((84, 128, 18), (87, 160, 12), (90, 191, 9.5)),
                           limb((160, 180, 14), (205, 188, 9.5), (246, 191, 9)),
                           limb((62, 92, 16), (52, 64, 11.5), (54, 36, 11), (72, 18, 11.5), (91, 22, 12), (97, 38, 11))],
                          H(178, 146, 8, mood="happy"), 7),
    }
    H = lambda *a, **k: head("block", *a, **k)
    P["block"] = {
        "puddle": cat([slab(134, 188, 176, 52, 25, .9)], None, 6),
        "asleep": cat([slab(110, 171, 158, 60, 29, .8), slab(118, 180, 176, 44, 20),
                       limb((50, 188, 12), (14, 189, 10.5), (-16, 189, 10.5), (-28, 178, 10.5), (-28, 160, 10.5))],
                      H(176, 169, 0, mood="closed"), 6, neck=5),
        "sitting": cat([limb((116, 164, 40), (124, 116, 37), (129, 80, 35)), slab(118, 184, 92, 34, 14),
                        limb((150, 188, 12), (190, 189, 10.5), (207, 178, 10.5), (210, 154, 10.5), (210, 122, 10.5))],
                       H(129, 70, 0, mood="half", look=(.6, 0)), 6, neck=4),
        "walking": cat([slab(116, 132, 138, 58, 22),
                        limb((58, 146, 12), (55, 170, 10), (50, 190, 10)), limb((86, 146, 12), (88, 170, 10), (92, 190, 10)),
                        limb((142, 146, 12), (140, 170, 10), (135, 190, 10)), limb((170, 146, 12), (174, 170, 10), (180, 190, 10)),
                        limb((60, 118, 13), (38, 108, 10.5), (28, 88, 10.5), (28, 48, 10.5))],
                       H(182, 99, 0, mood="half", look=(.8, 0)), 5, neck=5),
        "stretching": cat([limb((72, 112, 32), (108, 140, 29), (150, 170, 25)), slab(150, 180, 80, 38, 15),
                           limb((54, 120, 14), (52, 150, 11), (52, 190, 10)), limb((82, 128, 14), (84, 160, 11), (85, 190, 10)),
                           limb((170, 188, 11), (210, 190, 10), (250, 190, 10)),
                           limb((58, 96, 15), (48, 70, 11), (48, 40, 10.5), (58, 14, 10.5))],
                          H(180, 144, 0, mood="closed"), 6, neck=5),
    }
    H = lambda *a, **k: head("long", *a, **k)
    P["long"] = {
        "puddle": cat([limb((14, 201, 6), (60, 198, 11), (112, 194, 17), (160, 194, 17), (206, 199, 10), (252, 201, 5))], None, 12, cut=2),
        "asleep": cat([limb((40, 176, 24), (86, 168, 31), (134, 176, 24), (176, 186, 14)), limb((170, 190, 9), (210, 193, 7), (244, 193, 7))],
                      H(196, 171, 10, mood="closed"), 12, neck=8,
                      extra=[limb((40, 178, 18), (24, 188, 12), (17, 206, 8.5), (16, 230, 7.5), (26, 247, 7.5), (42, 246, 7.5), (48, 234, 7))]),
        "sitting": cat([limb((112, 168, 31), (120, 134, 24), (134, 98, 15), (140, 74, 12)), ell(110, 184, 37, 18),
                        limb((134, 130, 12), (142, 164, 8), (144, 193, 7)),
                        limb((90, 190, 10), (56, 192, 8), (34, 182, 7.5), (26, 160, 7.5), (34, 138, 7.5), (50, 134, 7.5), (58, 146, 7))],
                       H(142, 48, 9), 10, neck=8, cut=2),
        "walking": cat([limb((58, 124, 21), (100, 130, 18), (146, 124, 20), (172, 104, 13), (190, 86, 11)),
                        limb((52, 134, 14), (42, 162, 7.5), (26, 193, 6.5)), limb((66, 134, 13), (74, 164, 7.5), (78, 193, 6.5)),
                        limb((144, 134, 12), (138, 164, 7), (128, 193, 6.5)), limb((156, 130, 12), (170, 160, 7), (186, 191, 6.5)),
                        limb((50, 116, 12), (28, 104, 8), (12, 82, 7.5), (10, 56, 7.5), (24, 36, 7.5), (43, 38, 7.5), (48, 52, 7))],
                       H(202, 72, 6), 9, neck=8, cut=2),
        "stretching": cat([limb((66, 88, 23), (84, 124, 22), (120, 160, 19), (164, 178, 12)),
                           limb((58, 98, 16), (44, 146, 8), (34, 193, 6.5)), limb((76, 112, 14), (78, 156, 7.5), (76, 193, 6.5)),
                           limb((156, 180, 10), (206, 191, 7), (262, 193, 6.5)),
                           limb((62, 80, 14), (54, 50, 8.5), (60, 20, 7.5), (78, 0, 7.5), (100, 0, 7.5), (108, 17, 7.5), (99, 29, 7))],
                          H(178, 150, 12, mood="half"), 10, neck=8, cut=2),
    }
    # The puddle keeps its eyes: this is the moment just before it wakes up.
    for style, (x, y, mood) in {"round": (142, 184, "open"), "block": (134, 183, "half"), "long": (138, 190, "half")}.items():
        s, _ = P[style]["puddle"]
        pair = HEADS[style]["eyes"]
        e = "".join(f'<g transform="translate({x+ex} {y})">{eye_svg(style, mood, -1 if ex < 0 else 1, (0, -.5))}</g>' for ex, _ in pair)
        P[style]["puddle"] = (s, e)
    return P


# ---------- smooth bezier outline ----------
def ring_path(ring, tol=0.35):
    """Resample by curvature and emit cubic beziers (Catmull-Rom)."""
    step, n = 3.2, max(12, int(ring.length / 3.2))
    p = np.array([ring.interpolate(i / n, normalized=True).coords[0] for i in range(n)])
    d = [f"M{p[0][0]:.1f} {p[0][1]:.1f}"]
    for i in range(n):
        a, b, c, e = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        c1, c2 = b + (c - a) / 6, c - (e - b) / 6
        d.append(f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {c[0]:.1f} {c[1]:.1f}")
    return "".join(d) + "Z"


def path(shape):
    geoms = getattr(shape, "geoms", [shape])
    return "".join(ring_path(r) for g in geoms for r in [g.exterior, *g.interiors] if r.length > 12)


def build():
    data = {}
    for style, ps in poses().items():
        for pose, (shape, eyes) in ps.items():
            n = len(getattr(shape, "geoms", [shape]))
            if n > 1:
                print(f"warning: {style}/{pose} is in {n} pieces", file=sys.stderr)
            x0, y0, x1, y1 = shape.bounds
            inner = f'<path d="{path(shape)}" fill="{INK}"/>{eyes}'
            data.setdefault(style, {})[pose] = dict(svg=inner, box=[round(v, 1) for v in (x0, y0, x1, y1)])
            d = OUT / "svg" / style
            d.mkdir(parents=True, exist_ok=True)
            m = 4
            (d / f"{pose}.svg").write_text(
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0-m:.1f} {y0-m:.1f} {x1-x0+2*m:.1f} {y1-y0+2*m:.1f}">{inner}</svg>')
    (OUT / "cats.json").write_text(json.dumps(data))
    return data


if __name__ == "__main__":
    build()
