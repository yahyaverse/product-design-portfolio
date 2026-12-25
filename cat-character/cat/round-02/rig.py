"""Round 2: the chosen cat (Round, with Block's heavy lids) as one rig.

Every state below has the same parts, so any state can flow into any other.
Units match round 1: ground is y=200, y points down. The cat faces left when
it stretches, because its tail curls on the right when it sits.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from shapely import affinity
from shapely.geometry import box
from shapely.ops import unary_union
sys.path.insert(0, str(Path(__file__).parent.parent / "round-01"))
from draw_cats import ell, limb, fuse, relax, above, ear, INK, EYE

A = lambda *p: np.array(p, float)
HID = lambda x, y, r=8: A((x, y, r), (x, y + 4, r), (x, y + 8, r))

S = {}
S["puddle"] = dict(
    body=A((126, 196, 10), (126, 196, 10), (126, 196, 10), (126, 196, 10)), haunch=A(126, 199), hsize=A(84, 13),
    b1=HID(126, 190, 6), b2=HID(126, 190, 6), f1=HID(126, 190, 6), f2=HID(126, 190, 6),
    tail=A((140, 196, 8), (155, 197, 7), (168, 198, 6), (180, 198, 5), (190, 199, 4), (198, 199, 3)),
    head=A(126, 194), rot=A(0), skull=A(1.0, .22), ears=A(0), eyes=A(126, 187, .92))
S["peek"] = dict(S["puddle"], haunch=A(126, 199), hsize=A(80, 16), head=A(126, 192), skull=A(1.06, .84), eyes=A(126, 184, .95),
    body=A((126, 194, 14), (126, 194, 14), (126, 194, 14), (126, 194, 14)))
S["ears"] = dict(S["peek"], hsize=A(72, 19), head=A(126, 170), skull=A(1.04, .98), ears=A(1.0), eyes=A(126, 172, 1.02),
    body=A((126, 188, 26), (126, 186, 26), (126, 182, 26), (126, 178, 26)),
    tail=A((150, 192, 12), (172, 193, 10), (190, 194, 9), (204, 195, 8), (214, 196, 7), (222, 196, 6)))
S["tall"] = dict(
    body=A((124, 168, 36), (126, 134, 28), (128, 104, 22), (129, 80, 21)), haunch=A(122, 184), hsize=A(52, 20),
    b1=A((142, 172, 12), (146, 182, 10), (150, 191, 9)), b2=A((130, 172, 12), (132, 182, 10), (134, 191, 9)), f1=A((112, 172, 12), (110, 182, 10), (108, 191, 9)), f2=A((120, 172, 12), (119, 182, 10), (118, 191, 9)),
    tail=A((150, 188, 13), (182, 190, 11.5), (210, 188, 11), (230, 176, 11), (236, 156, 11), (228, 140, 11)),
    head=A(129, 50), rot=A(-4), skull=A(1.02, 1.12), ears=A(1.1), eyes=A(129, 52, 1.08))
S["sit"] = dict(
    body=A((122, 160, 42), (124, 132, 35), (128, 108, 28), (130, 92, 25)), haunch=A(122, 180), hsize=A(47, 24),
    b1=A((142, 172, 12), (146, 182, 10), (150, 191, 9)), b2=A((130, 172, 12), (132, 182, 10), (134, 191, 9)), f1=A((112, 172, 12), (110, 182, 10), (108, 191, 9)), f2=A((120, 172, 12), (119, 182, 10), (118, 191, 9)),
    tail=A((150, 186, 14), (184, 188, 12), (210, 178, 12), (220, 154, 12), (211, 132, 12.5), (194, 128, 12)),
    head=A(130, 66), rot=A(-3), skull=A(1.08, 1.08), ears=A(1.0), eyes=A(130, 68, 1.08))
S["curious"] = dict(S["sit"], head=A(131, 62), rot=A(-15), eyes=A(131.5, 64, 1.08),
    tail=A((150, 186, 14), (184, 188, 12), (212, 180, 12), (226, 158, 12), (222, 134, 12.5), (208, 122, 12)))
S["stretch"] = dict(
    body=A((180, 104, 32), (148, 136, 29), (110, 166, 24), (80, 178, 18)), haunch=A(158, 136), hsize=A(28, 20),
    b1=A((194, 116, 20), (198, 150, 13), (198, 191, 9.5)), b2=A((168, 128, 18), (165, 160, 12), (162, 191, 9.5)),
    f1=A((92, 180, 14), (47, 188, 9.5), (6, 191, 9)), f2=A((96, 182, 14), (60, 190, 9.5), (24, 192, 9)),
    tail=A((190, 92, 16), (200, 64, 11.5), (198, 36, 11), (180, 18, 11.5), (161, 22, 12), (155, 38, 11)),
    head=A(74, 146), rot=A(-8), skull=A(1.0, 1.0), ears=A(1.0), eyes=A(74.3, 148, 1.0))
S["walk"] = dict(S["stretch"],
    body=A((178, 134, 30), (152, 134, 28), (126, 135, 28), (100, 136, 28)), haunch=A(150, 136), hsize=A(28, 20),
    b1=A((192, 146, 16), (202, 170, 11), (213, 191, 9.5)), b2=A((170, 150, 16), (160, 172, 11), (156, 191, 9.5)),
    f1=A((88, 148, 14), (72, 168, 11), (60, 190, 9.5)), f2=A((106, 152, 14), (114, 172, 11), (119, 191, 9.5)),
    tail=A((192, 124, 14), (214, 108, 11.5), (226, 84, 11), (220, 60, 11.5), (202, 50, 12), (186, 60, 11)),
    head=A(60, 102), rot=A(-4), skull=A(1.06, 1.06), eyes=A(60, 104, 1.06))
S["asleep"] = dict(S["sit"],
    body=A((168, 164, 42), (140, 160, 44), (112, 166, 38), (92, 174, 28)), haunch=A(146, 184), hsize=A(70, 22),
    tail=A((196, 187, 14), (226, 188, 12), (248, 188, 11.5), (264, 182, 11.5), (270, 168, 11.5), (262, 157, 11)),
    head=A(74, 168), rot=A(-6), skull=A(1.0, 1.0), eyes=A(74.2, 172, 1.0))


# halfway from sitting to stretching: rump up, paws sliding out, tail swinging wide
S["lift"] = dict({k: S["sit"][k] * .5 + S["stretch"][k] * .5 for k in S["sit"]},
    b1=A((164, 142, 22), (174, 168, 13), (178, 191, 9.5)), b2=A((146, 150, 20), (148, 172, 12), (148, 191, 9.5)),
    f1=A((104, 172, 16), (80, 186, 10), (58, 191, 9)), f2=A((110, 174, 16), (92, 187, 10), (76, 191, 9)),
    tail=A((172, 142, 15), (202, 134, 12), (226, 114, 11.5), (236, 86, 11.5), (228, 60, 12), (212, 46, 11)))
# halfway from stretching to asleep: everything sinks at once, tail falls outward
S["sink"] = dict(S["asleep"],
    body=A((174, 140, 38), (144, 150, 40), (112, 162, 32), (86, 174, 24)), haunch=A(150, 176), hsize=A(56, 24),
    b1=A((184, 160, 20), (192, 178, 13), (194, 191, 9.5)), b2=A((164, 164, 18), (164, 180, 12), (162, 191, 9.5)),
    f1=A((92, 180, 14), (62, 189, 9.5), (36, 191, 9)), f2=A((96, 182, 14), (70, 190, 9.5), (48, 192, 9)),
    tail=A((196, 152, 15), (222, 134, 12), (240, 112, 11.5), (246, 88, 11.5), (238, 68, 11.5), (224, 60, 11)),
    head=A(74, 158), eyes=A(74.2, 161, 1.0))
# asleep, starting to lose its shape
S["melt"] = dict(S["puddle"],
    body=A((146, 186, 22), (132, 185, 23), (114, 186, 21), (100, 188, 17)), haunch=A(132, 197), hsize=A(88, 18),
    tail=A((184, 194, 9), (204, 196, 8), (218, 197, 7), (228, 197, 6), (236, 197, 6), (242, 197, 5)),
    head=A(92, 184), rot=A(-3), skull=A(1.0, .7), ears=A(.35), eyes=A(92, 184, .95))


def outline(s):
    """Fuse one state into a single liquid outline."""
    hx, hy = s["head"]
    rot = float(s["rot"][0]); sx, sy = s["skull"]
    put = lambda g: affinity.translate(affinity.rotate(affinity.scale(g, sx, sy, origin=(0, 0)), rot, origin=(0, 0)), hx, hy)
    b = fuse([limb(*s["body"]), ell(*s["haunch"], *s["hsize"]), *(limb(*s[k]) for k in ("b1", "b2", "f1", "f2", "tail"))], float(s.get("crease", [7.5])[0]))
    b = fuse([b, put(ell(0, 2, 42, 34))], 7)
    b = above(affinity.translate(relax(b, 3.5), 0, 1.6), 200, 3)
    e = float(s["ears"][0])
    if e > .03:
        def one(side):
            g = affinity.scale(ear(0, 0, 30, 37, 8 * side), .75 + .25 * min(e, 1), e, origin=(0, 6))
            return put(affinity.translate(g, 20 * side, -13 + (1 - min(e, 1)) * 8))
        b = relax(fuse([b, one(-1), one(1)], 4), 1.1).intersection(box(-400, -400, 800, 200))
    if b.geom_type == "MultiPolygon":  # a puddle this thin can split: keep the main drop
        b = max(b.geoms, key=lambda g: g.area)
    return b


# Eyelids: 11 = shut with nothing showing, 7.6 = shut with a sliver, -1.5 = sleepy, -7 = curious, -11 = wide
LID = dict(none=11, shut=7.6, drowsy=3, sleepy=-1.5, curious=-6.5, wide=-11)


def eyes_svg(s, lid, look=(0, 0)):
    """One eye is a yellow disc cut by a flat lid. Past 5.5 it becomes the closed line."""
    x, y, k = s["eyes"]
    if lid >= 10.9: return ""
    if lid > 5.5:
        one = f'<path d="M-9 2.5Q0 10.5 9 2.5" fill="none" stroke="{EYE}" stroke-width="2.8" stroke-linecap="round"/>'
    else:
        a = math.sqrt(max(0, 1 - (lid / 11) ** 2)) * 11
        one = f'<path d="M{-a:.2f} {lid:.2f}A11 11 0 {1 if lid < 0 else 0} 0 {a:.2f} {lid:.2f}Z" fill="{EYE}"/>' if lid > -10.9 else f'<circle r="11" fill="{EYE}"/>'
        one += f'<circle cx="{look[0]*4:.2f}" cy="{look[1]*4-.6:.2f}" r="5.2" fill="{INK}"/>'
    return f'<g transform="translate({x:.1f} {y:.1f}) rotate({s["rot"][0]:.1f}) scale({k:.3f})">' + "".join(f'<g transform="translate({e} 0)">{one}</g>' for e in (-17, 17)) + "</g>"


def poly(shape, tol=.12):
    out = []
    for g in getattr(shape, "geoms", [shape]):
        for r in [g.exterior, *g.interiors]:
            if r.length > 12:
                out.append([(round(x, 1), round(y, 1)) for x, y in r.simplify(tol).coords[:-1]])
    return out


def d(polys):
    return "".join("M" + "L".join(f"{x:g} {y:g}" for x, y in p) + "Z" for p in polys)


def svg(state, lid, look=(0, 0)):
    return f'<path d="{d(poly(outline(state), .05))}" fill="{INK}"/>' + eyes_svg(state, lid, look)
