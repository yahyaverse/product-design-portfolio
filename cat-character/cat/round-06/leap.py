"""The leap, up one line and back down, with physics instead of hand-placed arcs.

Each leap is a set of poses. The feet push for a moment, then nothing touches the page and the
cat's centre of mass follows a true parabola: gravity G, a little clearance over the line, and
whatever sideways speed covers the distance. The body turns around that point as it flies.
The page does the same sum, so gravity and height can be tuned there without new drawings.
"""
from body import *
F = walk(0)
G, CLEAR = 1300, 12                  # px per second squared; px of air above the higher end
UPT = F["tail"][:, :2]
def pose(body, head, rot, b1, b2, f1, f2, tail, **kw):
    b = A(*body); r = b[0, :2]
    s = dict(F, body=b, haunch=r + A(-8, 5), hsize=A(28, 24), blade=A((b[2][0] + b[3][0]) / 2 + 3, (b[2][1] + b[3][1]) / 2 + 2, 14), head=A(*head), rot=A(rot),
             eyes=A(head[0], head[1] + 2, 1.06), tail=np.c_[A(*tail), F["tail"][:, 2]], b1=A(*b1), b2=A(*b2), f1=A(*f1), f2=A(*f2)); s.update(kw); return s
l = lambda hx, hy, tx, ty, tilt=0, th=1.: (hx, hy, tx, ty, tilt, 1, th)
b1x, b2x, f1x, f2x = (F[k][2] for k in ("b1", "b2", "f1", "f2"))
BACK = (178, 197)                    # hind feet, gathered under the hips to push
L = {"stand": F}
L["lookup"] = dict(F, head=A(64, 80), rot=A(15), eyes=A(63.5, 82, 1.06), body=F["body"] + A((0, 0, 0), (0, 0, 0), (1, -2, 0), (4, -9, 0)))
L["crouch"] = pose([(186, 158, 30), (158, 162, 28), (128, 164, 26), (102, 160, 22)], (74, 126), 12, l(184, 162, BACK[0], TOE), l(180, 162, BACK[1], TOE), l(102, 166, f1x, TOE), l(108, 168, 112, TOE),
    [(202, 162), (226, 170), (248, 172), (266, 166), (278, 154), (284, 142)])
L["coil"] = pose([(192, 161, 31), (165, 166, 29), (137, 164, 26), (111, 153, 22)], (85, 115), 18, l(190, 164, BACK[0], TOE), l(186, 164, BACK[1], TOE), l(111, 160, f1x + 4, TOE), l(117, 162, 112, TOE),
    [(208, 166), (232, 174), (254, 176), (272, 171), (284, 160), (290, 148)])
L["launch"] = pose([(149, 121, 27), (134, 96, 25), (117, 72, 25.5), (101, 50, 22)], (82, 21), 13, l(149, 128, BACK[0], TOE, -34), l(145, 128, BACK[1], TOE, -30), l(102, 64, 40, 92, 20), l(108, 70, 58, 104, 10),
    [(163, 130), (185, 147), (205, 162), (223, 173), (239, 180), (252, 183)])
L["soar"] = pose([(170, 112, 28), (150, 93, 26), (130, 77, 26.5), (111, 62, 22.5)], (87, 38), 8, l(170, 118, 208, 166, -50), l(166, 118, 190, 176, -40), l(111, 76, 46, 104, 10), l(117, 82, 66, 116, 5),
    [(184, 116), (206, 128), (227, 139), (246, 147), (261, 151), (272, 151)])
L["apex"] = pose([(178, 110, 29), (152, 103, 27), (126, 104, 27), (100, 108, 23)], (66, 86), -2, l(177, 118, 196, 152, -30), l(173, 118, 178, 160, -20), l(101, 118, 38, 126, 24), l(107, 122, 58, 142, 16),
    [(195, 106), (218, 104), (241, 105), (262, 107), (281, 109), (298, 110)])
L["touch"] = pose([(188, 106, 29), (161, 115, 27), (133, 127, 26.5), (107, 136, 22.5)], (72, 112), -6, l(187, 114, 212, 148, -30), l(183, 114, 192, 156, -20), l(107, 146, f1x, TOE, 4), l(113, 148, 104, TOE),
    [(204, 97), (226, 86), (247, 74), (265, 60), (279, 45), (289, 30)])
L["absorb"] = pose([(183, 141, 30), (155, 147, 28), (126, 150, 27.5), (99, 143, 23)], (63, 121), -7, l(183, 148, b1x + 8, TOE), l(179, 148, b2x, TOE), l(100, 152, f1x, TOE), l(106, 154, 114, TOE),
    [(200, 131), (223, 120), (243, 104), (255, 84), (257, 64), (250, 47)])
L["rebound"] = dict(F, body=F["body"] + A((0, -4, 0), (0, -4, 0), (0, -4, 0), (0, -4, 0)), haunch=F["haunch"] + A(0, -4), head=F["head"] + A(0, -5), eyes=F["eyes"] + A(0, -5, 0), rot=A(-1))
# coming down: lean out, a small hop, front feet first
L["lookdown"] = dict(F, head=A(52, 112), rot=A(-15), eyes=A(52.4, 114, 1.06), body=F["body"] + A((0, 0, 0), (0, 1, 0), (-1, 5, 0), (-5, 14, 0)))
L["ready"] = pose([(186, 142, 30), (158, 150, 28), (129, 157, 26), (102, 158, 22)], (64, 137), -12, l(185, 149, BACK[0], TOE), l(181, 149, BACK[1], TOE), l(102, 164, f1x, TOE), l(108, 166, 104, TOE),
    [(202, 134), (224, 122), (240, 104), (244, 82), (236, 64), (222, 58)])
L["lean"] = pose([(162, 128, 28), (135, 127, 26.5), (109, 131, 26), (83, 137, 22)], (47, 119), -11, l(162, 135, BACK[0] + 4, TOE, -34), l(158, 135, BACK[1] + 6, TOE, -30), l(84, 146, 32, 166, 24), l(90, 149, 48, 176, 16),
    [(172, 122), (194, 114), (214, 100), (226, 80), (225, 60), (213, 48)])
L["dive"] = pose([(176, 98, 29), (150, 104, 27), (124, 115, 27), (99, 127, 23)], (66, 108), -11, l(175, 106, 226, 130, -40), l(171, 106, 212, 144, -30), l(100, 136, 66, 176, 14), l(106, 139, 82, 182, 8),
    [(191, 89), (212, 73), (228, 52), (232, 30), (223, 14), (209, 11)])
L["reachdown"] = pose([(172, 86, 29), (150, 103, 27), (127, 122, 26.5), (106, 139, 22.5)], (75, 119), -13, l(172, 93, 222, 112, -44), l(168, 93, 210, 128, -34), l(106, 148, f1x, TOE, 4), l(112, 150, 104, TOE),
    [(186, 74), (206, 56), (219, 34), (220, 12), (210, -3), (196, -5)])
L["buckle"] = pose([(180, 126, 30), (154, 142, 28), (126, 156, 27), (99, 159, 22.5)], (61, 142), -12, l(180, 134, 178, 176, -20), l(176, 134, b2x, 184, -10), l(100, 165, f1x, TOE), l(106, 167, 106, TOE),
    [(197, 116), (220, 100), (238, 80), (246, 57), (241, 36), (228, 27)])
L["squat"] = pose([(184, 150, 30.5), (156, 155, 28.5), (127, 157, 27), (100, 153, 23)], (62, 132), -9, l(184, 156, b1x + 8, TOE), l(180, 156, b2x, TOE), l(101, 160, f1x, TOE), l(107, 162, 112, TOE),
    [(201, 140), (224, 128), (241, 110), (246, 88), (238, 69), (224, 62)])

# name: prep keys, push (from, to), flight (share of the air, pose), landing pose, recovery keys (seconds after landing pose)
LEAPS = dict(
    up=dict(prep=[(0, "stand"), (.1, "stand"), (.4, "lookup"), (.9, "lookup"), (1.25, "crouch"), (1.75, "crouch"), (1.95, "coil")], push=("coil", "launch"), fly=[(.24, "soar"), (.58, "apex"), (1, "touch")], land="absorb", after=[(.26, "rebound"), (.52, "stand"), (.62, "stand")], wiggle=(1.22, 1.78), rise=96),
    down=dict(prep=[(0, "stand"), (.1, "stand"), (.42, "lookdown"), (1.0, "lookdown"), (1.4, "ready"), (1.62, "ready")], push=("ready", "lean"), fly=[(.45, "dive"), (1, "reachdown")], land="buckle", after=[(.09, "squat"), (.42, "rebound"), (.7, "stand"), (.8, "stand")], wiggle=None, rise=-96))
DRAG = dict(tail=.05, head=.015, eyes=.015, rot=.03, ears=.015)
KEYS = [k for k in F]


def mass(s):
    """Where the cat balances, from the area it covers."""
    g = shapely.union(near(s), far(s)); return A(g.centroid.x, g.centroid.y)


def flight(kind, dx=97, g=G, clear=CLEAR):
    """Push time, speed at take-off, air time and landing time for one leap. y points up here."""
    q = LEAPS[kind]; m = [mass(L[n]) for n in (*q["push"], q["fly"][-1][1], q["land"])]
    h0, h1 = (200 - m[1][1]) * K, q["rise"] + (200 - m[2][1]) * K; top_ = max(h0, h1) + clear
    v0, air = math.sqrt(2 * g * (top_ - h0)), math.sqrt(2 * (top_ - h0) / g) + math.sqrt(2 * (top_ - h1) / g)
    run = dx + (m[1][0] - m[2][0]) * K; vx, hit = run / air, math.sqrt(2 * g * (top_ - h1))
    return dict(push=2 * (m[0][1] - m[1][1]) * K / v0, air=air, v0=v0, vx=vx, hit=hit, land=min(.16, max(.07, 2 * (m[3][1] - m[2][1]) * K / hit)), lean=(m[0][0] - m[1][0]) * K, h0=h0, h1=h1, m=m)


def timing(kind, f):
    q = LEAPS[kind]; a = q["prep"][-1][0]; return [a, a + f["push"], a + f["push"] + f["air"], a + f["push"] + f["air"] + f["land"]]


from timeline import pchip
def keyed_pose(keys, t): ts = [a for a, _ in keys]; return {k: pchip(ts, [L[n][k] for _, n in keys], t) for k in KEYS}
def blend(a, b, u): return {k: L[a][k] * (1 - u) + L[b][k] * u for k in KEYS}


def shape(kind, t, marks):
    q = LEAPS[kind]; a, b, c, d = marks
    if t < a: return keyed_pose(q["prep"], t)
    if t < b: return blend(*q["push"], ((t - a) / (b - a)) ** 2)            # steady push: speed builds evenly
    if t < c: return keyed_pose([(0, q["push"][1])] + q["fly"], (t - b) / (c - b))
    if t < d: return blend(q["fly"][-1][1], q["land"], 1 - (1 - (t - c) / (d - c)) ** 2)      # and is taken up evenly
    return keyed_pose([(0, q["land"])] + q["after"], t - d)


def leap(kind, t, marks):
    st = shape(kind, t, marks); late = {}
    for k, lag in DRAG.items(): late.setdefault(lag, []).append(k)
    for lag, ks in late.items(): s = shape(kind, max(0, t - lag), marks); st.update({k: s[k] for k in ks})
    w = LEAPS[kind]["wiggle"]
    if w and w[0] < t < w[1]:
        v = (t - w[0]) / (w[1] - w[0]); x = math.sin(math.pi * v) * math.sin(2 * math.pi * v * 2.5)
        st["body"] = st["body"] + np.outer([1, .6, .15, 0], [4 * x, 0, 0]); st["haunch"] = st["haunch"] + A(3.5 * x, 0)
        st["tail"] = st["tail"] + np.outer([.8, .5, .1, -.5, -1.1, -1.6], [4 * x, 0, 0])
    return st


def place(kind, t, marks, f, m, dx=97, g=G):
    """Page position of the drawing's origin: planted, then flying so that its balance point follows gravity."""
    a, b, c, d = marks
    if t <= b: return 0., 0.
    if t >= c: return -dx, LEAPS[kind]["rise"]
    u = t - b; x = (f["m"][1][0]) * K - f["vx"] * u; y = f["h0"] + f["v0"] * u - g * u * u / 2
    return x - m[0] * K, y - (200 - m[1]) * K
