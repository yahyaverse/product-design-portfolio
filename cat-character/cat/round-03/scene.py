"""Round 3: walk in, jump up a line, steal a letter, nap.

The cat is still the round 2 rig. This file adds poses, a walk cycle and a path
across the page. Page units are CSS px; the cat is drawn at K px per rig unit.
"""
import sys, math
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent.parent / "round-02"))
from rig import S, LID, A
import timeline
from timeline import pchip

K = 78 / 172            # sitting cat = three 26px lines
W, TOP, LOW = 440, 130, 226   # page width, upper and lower divider
WORD, SIZE, BASE = "Selected projects", 22, TOP - 8
XS = [0, 14.21, 27.13, 32.68, 45.6, 58.3, 65.79, 78.49, 92.09, 97.96, 111.56, 120.07, 132.93, 138.48, 151.4, 164.1, 171.58, 183.43]  # Inter 500, 22px
END = 14.0

leg = lambda *p: A(*p)
S["stand"] = dict(S["walk"],
    b1=leg((184, 146, 16), (194, 170, 11), (192, 191, 9.5)), b2=leg((178, 150, 16), (172, 172, 11), (166, 191, 9.5)),
    f1=leg((92, 150, 14), (84, 170, 11), (78, 191, 9.5)), f2=leg((100, 152, 14), (106, 172, 11), (108, 191, 9.5)))
S["lookup"] = dict(S["stand"], head=A(62, 92), rot=A(9), eyes=A(61.6, 94, 1.06))
S["crouch"] = dict(S["stand"],
    body=A((184, 150, 31), (156, 160, 28), (126, 168, 25), (100, 170, 22)), haunch=A(162, 172), hsize=A(34, 22),
    b1=leg((196, 166, 16), (206, 182, 11), (200, 191, 10)), b2=leg((172, 168, 16), (168, 183, 11), (166, 191, 10)),
    f1=leg((96, 174, 14), (84, 184, 10), (72, 191, 9.5)), f2=leg((110, 176, 14), (104, 185, 10), (96, 191, 9.5)),
    tail=A((202, 162, 14), (228, 170, 12), (250, 172, 11), (268, 166, 11), (280, 154, 11), (286, 142, 11)),
    head=A(66, 138), rot=A(8), eyes=A(65.6, 140, 1.06))
S["launch"] = dict(S["stand"],
    body=A((186, 150, 27), (156, 126, 26), (126, 104, 25), (100, 88, 22)), haunch=A(174, 146), hsize=A(24, 20),
    b1=leg((192, 162, 15), (205, 178, 11), (216, 192, 9)), b2=leg((180, 164, 14), (188, 181, 10.5), (196, 194, 9)),
    f1=leg((92, 96, 14), (52, 98, 10.5), (14, 88, 9)), f2=leg((98, 104, 14), (66, 112, 10.5), (34, 108, 9)),
    tail=A((196, 146, 14), (218, 158, 11.5), (238, 170, 11), (254, 180, 11), (266, 187, 11), (276, 190, 10)),
    head=A(86, 54), rot=A(10), eyes=A(85.6, 56, 1.06))
S["air"] = dict(S["stand"],
    body=A((186, 112, 28), (158, 102, 27), (128, 100, 26), (102, 104, 23)), haunch=A(170, 112), hsize=A(26, 20),
    b1=leg((194, 126, 15), (208, 142, 11), (204, 157, 9.5)), b2=leg((176, 128, 14), (183, 146, 10.5), (177, 159, 9)),
    f1=leg((90, 116, 14), (54, 128, 10.5), (20, 134, 9)), f2=leg((102, 120, 13), (74, 138, 10.5), (46, 150, 9)),
    tail=A((198, 106, 14), (224, 102, 11.5), (248, 106, 11), (268, 116, 11), (282, 128, 11), (290, 142, 11)),
    head=A(66, 82), rot=A(-3), eyes=A(66, 84, 1.06))
S["touch"] = dict(S["stand"],
    body=A((180, 116, 29), (152, 132, 28), (122, 148, 27), (96, 158, 23)), haunch=A(164, 126), hsize=A(26, 20),
    b1=leg((190, 132, 15), (204, 150, 11), (202, 168, 9.5)), b2=leg((172, 136, 14), (180, 154, 10.5), (176, 172, 9)),
    f1=leg((88, 166, 13), (74, 181, 10), (62, 191, 9.5)), f2=leg((102, 170, 13), (92, 182, 10), (84, 191, 9.5)),
    tail=A((190, 108, 14), (210, 88, 11.5), (218, 62, 11), (212, 40, 11), (198, 28, 11.5), (184, 32, 11)),
    head=A(60, 124), rot=A(-8), eyes=A(60.3, 126, 1.06))
S["squash"] = dict(S["crouch"], head=A(64, 144), rot=A(-5), eyes=A(64, 146, 1.06),
    tail=A((200, 158, 14), (224, 148, 12), (240, 128, 11), (242, 104, 11), (232, 86, 11.5), (218, 82, 11)))
LEAN = dict(body=A((124, 160, 42), (122, 132, 35), (121, 110, 28), (120, 96, 25)))
S["notice"] = dict(S["sit"], **LEAN, head=A(114, 76), rot=A(-12), eyes=A(114.4, 78, 1.08))
S["paw"] = dict(S["notice"], f1=leg((102, 142, 13), (78, 140, 10.5), (64, 150, 10)), head=A(113, 74), eyes=A(113.4, 76, 1.08))
S["tap"] = dict(S["notice"], f1=leg((100, 144, 13), (70, 152, 10.5), (46, 166, 10)), head=A(109, 80), rot=A(-15), eyes=A(109.5, 82, 1.08))
S["hook"] = dict(S["notice"], f1=leg((98, 146, 13), (64, 146, 10.5), (34, 160, 10)), head=A(106, 84), rot=A(-16), eyes=A(106.5, 86, 1.08))
S["pull"] = dict(S["notice"], f1=leg((102, 150, 13), (84, 164, 10.5), (66, 184, 10)), head=A(112, 82), rot=A(-12), eyes=A(112.4, 84, 1.08))
S["gone"] = dict(S["puddle"], hsize=A(66, 1.5), haunch=A(126, 201), head=A(126, 199), skull=A(.6, .02), body=A(*[(126, 200, 1)] * 4),
    tail=A(*[(150 + 4 * i, 200, 1) for i in range(6)]), **{k: A(*[(126, 199, 1)] * 3) for k in ("b1", "b2", "f1", "f2")})

MAIN = [(0, "stand"), (3.55, "stand"), (3.8, "lookup"), (4.15, "lookup"), (4.45, "crouch"), (4.95, "crouch"), (5.1, "launch"), (5.3, "air"), (5.48, "touch"),
        (5.62, "squash"), (5.72, "squash"), (6.05, "stand"), (6.15, "stand"), (6.6, "sit"), (6.9, "sit"), (7.15, "notice"), (7.35, "notice"),
        (7.5, "paw"), (7.62, "tap"), (7.76, "paw"), (8.0, "paw"), (8.1, "tap"), (8.24, "paw"), (8.55, "paw"), (8.72, "hook"), (8.8, "hook"), (9.05, "pull"), (9.25, "pull"), (9.5, "notice"),
        (10.3, "notice"), (10.95, "asleep"), (12.3, "asleep"), (12.8, "melt"), (13.15, "puddle"), (13.5, "gone"), (END, "gone")]
LAG = dict(timeline.LAG, tail=.07)
LIDS = [(0, "sleepy"), (3.6, "sleepy"), (3.8, "curious"), (6.0, "curious"), (6.35, "sleepy"), (6.95, "sleepy"), (7.1, "curious"), (8.3, "curious"), (8.5, "wide"), (9.3, "wide"),
        (9.45, "curious"), (9.7, "curious"), (9.75, "shut"), (9.83, "shut"), (9.92, "sleepy"), (10.45, "sleepy"), (10.75, "shut"), (12.6, "shut"), (12.75, "none"), (END, "none")]
LOOK = [(0, (-.6, 0)), (3.55, (-.6, 0)), (3.75, (-.7, -.9)), (5.1, (-.7, -.9)), (5.4, (-.7, .6)), (6.0, (-.5, .1)), (6.9, (0, 0)), (7.1, (-1, .7)), (8.8, (-1, .8)), (9.1, (-.8, 1)), (9.7, (-.8, 1)), (10.3, (-.3, .2)), (END, (0, 0))]
# where the cat is on the page: px from its own origin
PX = [(0, W - 6), (3.15, 298), (3.55, 288), (4.95, 288), (5.1, 270), (5.3, 222), (5.5, 188), (5.72, 184), (6.1, 181), (6.6, 160), (10.3, 160), (10.95, 184), (END, 184)]
UP = [(0, 0), (5.03, 0), (5.13, .22), (5.24, .82), (5.34, 1.12), (5.48, 1.0), (END, 1.0)]
STRIDE = 90


def scalar(keys, t): return float(pchip([a for a, _ in keys], [[b] for _, b in keys], t)[0])


def walk(st, px, amt):
    """Feet planted on the page while they carry weight, lifted while they swing."""
    if amt <= 0: return st
    ph = (PX[0][1] - px) / K / STRIDE
    st = dict(st)
    for name, off, hip, lean in (("b1", 0, 182, 5), ("f1", .25, 95, -3), ("b2", .5, 180, 5), ("f2", .75, 97, -3)):
        u = (ph + off) % 1
        if u < .6: x, lift = -27 + 54 * u / .6, 0
        else:
            v = (u - .6) / .4; e = v * v * (3 - 2 * v); x, lift = 27 - 54 * e, math.sin(math.pi * v)
        foot = np.array([hip + x, 192 - 13 * lift, 8.5]); top = st[name][0] * [1, 1, .8] - [0, 6, 0]
        knee = np.array([(top[0] + foot[0]) / 2 + lean + (6 if lean > 0 else -8) * lift, (top[1] + foot[1]) / 2 + 1 - 3 * lift, 9.2])
        st[name] = st[name] * (1 - amt) + np.array([top, knee, foot]) * amt
    bob = (math.sin(4 * math.pi * ph) * 1.6 - 7) * amt
    st["body"] = st["body"] + np.array([0, bob, 0]); st["haunch"] = st["haunch"] + np.array([0, bob])
    h = (math.sin(4 * math.pi * (ph - .12)) * 2.2 - 5) * amt
    st["head"] = st["head"] + np.array([0, h]); st["eyes"] = st["eyes"] + np.array([0, h, 0])
    sway = math.sin(2 * math.pi * ph) * amt
    st["tail"] = st["tail"] + np.outer([0, 1, 3, 6, 8, 9], [sway, 0, 0]) - np.array([0, 6 * amt, 0])
    return st


def at(t):
    ts = [a for a, _ in MAIN]
    st = {c: pchip(ts, [S[n][c] for _, n in MAIN], t - lag) for c, lag in LAG.items()}
    px = scalar(PX, t)
    st = walk(st, px, min(1, max(0, (3.6 - t) / .35)))
    if 4.42 < t < 4.98:   # the wiggle before the pounce
        w = math.sin(math.pi * (t - 4.42) / .56) * math.sin(2 * math.pi * (t - 4.42) / .19)
        st["body"] = st["body"] + np.outer([1, .6, .15, 0], [4.5 * w, 0, 0]); st["haunch"] = st["haunch"] + np.array([3.5 * w, 0])
        st["tail"] = st["tail"] + np.outer([.8, .6, .2, -.4, -1, -1.4], [4.5 * w, 0, 0])
    if 11 < t < 12.4:     # breathing
        st["hsize"] = st["hsize"] + np.array([0, 2 * math.sin(math.pi * (t - 11) / 1.4) ** 2]); st["body"] = st["body"] - np.outer([1, 1, .5, 0], [0, 2 * math.sin(math.pi * (t - 11) / 1.4) ** 2, 0])
    lid = scalar([(a, LID[b]) for a, b in LIDS], t)
    look = pchip([a for a, _ in LOOK], [b for _, b in LOOK], t)
    return st, lid, look, px, LOW - (LOW - TOP) * scalar(UP, t) - 200 * K


def ring(t, t0, amp, f, k):
    return amp * math.exp(-k * (t - t0)) * math.sin(2 * math.pi * f * (t - t0)) if t > t0 else 0


STEAL = [(0, (0, 0, 0)), (8.76, (0, 0, 0)), (8.9, (5, -2, 25)), (9.05, (11, 8.5, 90)), (9.13, (12.2, 6, 97)), (9.22, (13, 8.5, 90)), (12.95, (13, 8.5, 90)), (13.15, (7, -13, 40)), (13.38, (0, 0, -7)), (13.55, (0, 0, 0)), (END, (0, 0, 0))]


def letters(t):
    """(dx, dy, degrees) for every letter: the thump of the landing, the taps, the theft."""
    out = []
    n = len(WORD)
    for i in range(n):
        d = n - 1 - i
        dy = -max(0, ring(t, 5.5 + d * .012, 3.2 * math.exp(-d / 6), 3.2, 9)) 
        rot = 0
        if d == 0: rot = -ring(t, 7.61, 15, 3.4, 7) - ring(t, 8.09, 20, 3.4, 7) if t < 8.7 else 0
        if d == 1: rot = -(ring(t, 7.64, 4, 3.4, 8) + ring(t, 8.12, 6, 3.4, 8)) if t < 8.7 else 0
        x, y, r = pchip([a for a, _ in STEAL], [b for _, b in STEAL], t) if d == 0 else (0, 0, 0)
        out.append((float(x), float(y) + dy, float(r) + rot))
    return out
