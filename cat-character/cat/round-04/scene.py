"""Round 4: the letter thief, tuned. Taller walk, longer jump, a theft you can see.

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
END = 15.0

leg = lambda *p: A(*p)
UPB = np.array([0, -9, 0])
S["stand"] = dict(S["walk"], body=S["walk"]["body"] + UPB, haunch=S["walk"]["haunch"] + [0, -9], tail=S["walk"]["tail"] + UPB,
    head=S["walk"]["head"] + [0, -7], eyes=S["walk"]["eyes"] + [0, -7, 0],
    b1=leg((186, 136, 15), (197, 166, 10), (195, 191, 9)), b2=leg((176, 140, 15), (170, 168, 10), (164, 191, 9)),
    f1=leg((92, 140, 13), (82, 166, 10), (76, 191, 9)), f2=leg((102, 142, 13), (107, 168, 10), (107, 191, 9)))
S["lookup"] = dict(S["stand"], head=A(63, 84), rot=A(9), eyes=A(62.6, 86, 1.06))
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
S["tap"] = dict(S["notice"], f1=leg((100, 144, 13), (64, 150, 10.5), (33, 163, 9.5)), head=A(109, 80), rot=A(-15), eyes=A(109.5, 82, 1.08))
S["hook"] = dict(S["notice"], f1=leg((98, 144, 13), (56, 138, 10.5), (20, 150, 9.5)), head=A(106, 84), rot=A(-16), eyes=A(106.5, 86, 1.08))
S["flick"] = dict(S["notice"], f1=leg((102, 142, 13), (76, 142, 10.5), (54, 132, 9.5)), head=A(117, 72), rot=A(-9), eyes=A(117.4, 74, 1.08))
S["hover"] = dict(S["notice"], f1=leg((102, 144, 13), (80, 148, 10.5), (62, 145, 9.5)), head=A(112, 78), rot=A(-14), eyes=A(112.4, 80, 1.08))
S["gone"] = dict(S["puddle"], hsize=A(66, 1.5), haunch=A(126, 201), head=A(126, 199), skull=A(.6, .02), body=A(*[(126, 200, 1)] * 4),
    tail=A(*[(150 + 4 * i, 200, 1) for i in range(6)]), **{k: A(*[(126, 199, 1)] * 3) for k in ("b1", "b2", "f1", "f2")})

MAIN = [(0, "stand"), (3.6, "stand"), (3.9, "lookup"), (4.25, "lookup"), (4.6, "crouch"), (5.15, "crouch"), (5.32, "launch"), (5.58, "air"), (5.68, "air"), (5.9, "touch"),
        (6.07, "squash"), (6.2, "squash"), (6.65, "stand"), (6.75, "stand"), (7.25, "sit"), (7.5, "sit"), (7.8, "notice"), (8.0, "notice"),
        (8.17, "paw"), (8.29, "tap"), (8.45, "paw"), (8.75, "paw"), (8.86, "tap"), (9.02, "paw"), (9.35, "paw"), (9.55, "hook"), (9.66, "hook"), (9.84, "flick"), (10.0, "flick"),
        (10.3, "hover"), (10.6, "hover"), (10.95, "notice"), (11.5, "notice"), (12.25, "asleep"), (13.35, "asleep"), (13.85, "melt"), (14.2, "puddle"), (14.55, "gone"), (END, "gone")]
LAG = dict(timeline.LAG, tail=.08)
LIDS = [(0, "sleepy"), (3.65, "sleepy"), (3.9, "curious"), (6.6, "curious"), (7.0, "sleepy"), (7.55, "sleepy"), (7.75, "curious"), (9.1, "curious"), (9.3, "wide"), (10.35, "wide"),
        (10.55, "curious"), (10.85, "curious"), (10.91, "shut"), (11.0, "shut"), (11.1, "sleepy"), (11.7, "sleepy"), (12.05, "shut"), (13.6, "shut"), (13.8, "none"), (END, "none")]
LOOK = [(0, (-.6, 0)), (3.6, (-.6, 0)), (3.85, (-.7, -.9)), (5.4, (-.7, -.9)), (5.8, (-.7, .6)), (6.5, (-.5, .1)), (7.5, (0, 0)), (7.75, (-1, .7)), (9.6, (-1, .8)), (9.75, (-1, .2)), (10.0, (-.8, .9)), (10.85, (-.8, .9)), (11.5, (-.3, .2)), (END, (0, 0))]
# where the cat is on the page: px from its own origin
PX = [(0, W - 6), (3.2, 298), (3.6, 288), (5.15, 288), (5.32, 272), (5.62, 225), (5.9, 190), (6.07, 187), (6.65, 185), (7.25, 166), (11.5, 166), (12.25, 189), (END, 189)]
UP = [(0, 0), (5.22, 0), (5.34, .3), (5.48, .88), (5.64, 1.16), (5.9, 1.0), (END, 1.0)]
STRIDE = 92


def scalar(keys, t): return float(pchip([a for a, _ in keys], [[b] for _, b in keys], t)[0])


def walk(st, px, amt):
    """Feet planted on the page while they carry weight, lifted while they swing."""
    if amt <= 0: return st
    ph = (PX[0][1] - px) / K / STRIDE
    st = dict(st)
    for name, off, hip, lean in (("b1", 0, 181, 6), ("f1", .22, 93, -3), ("b2", .5, 179, 6), ("f2", .72, 95, -3)):
        u = (ph + off) % 1
        if u < .6: x, lift = -27.6 + 55.2 * u / .6, 0
        else:
            v = (u - .6) / .4; e = v * v * (3 - 2 * v); x, lift = 27.6 - 55.2 * e, math.sin(math.pi * v)
        foot = np.array([hip + x, 192.5 - 17 * lift, 8]); top = st[name][0] * [1, 1, .8] - [0, 5, 0]
        knee = np.array([(top[0] + foot[0]) / 2 + lean + (9 if lean > 0 else -11) * lift, (top[1] + foot[1]) / 2 - 1 - 4 * lift, 8.4])
        st[name] = st[name] * (1 - amt) + np.array([top, knee, foot]) * amt
    bob = (math.sin(4 * math.pi * ph) * 1.6 - 6) * amt
    st["body"] = st["body"] + np.array([0, bob, 0]); st["haunch"] = st["haunch"] + np.array([0, bob])
    h = (math.sin(4 * math.pi * (ph - .12)) * 2.2 - 4) * amt
    st["head"] = st["head"] + np.array([0, h]); st["eyes"] = st["eyes"] + np.array([0, h, 0])
    sway = math.sin(2 * math.pi * ph) * amt
    st["tail"] = st["tail"] + np.outer([0, 1, 3, 6, 8, 9], [sway, 0, 0]) - np.array([0, 6 * amt, 0])
    st["crease"] = np.array([7.5 - 3.5 * amt])
    return st


def at(t):
    ts = [a for a, _ in MAIN]
    st = {c: pchip(ts, [S[n][c] for _, n in MAIN], t - lag) for c, lag in LAG.items()}
    px = scalar(PX, t)
    st = walk(st, px, min(1, max(0, (3.65 - t) / .4)))
    if 4.55 < t < 5.18:   # the wiggle before the pounce
        w = math.sin(math.pi * (t - 4.55) / .63) * math.sin(2 * math.pi * (t - 4.55) / .21)
        st["body"] = st["body"] + np.outer([1, .6, .15, 0], [4.5 * w, 0, 0]); st["haunch"] = st["haunch"] + np.array([3.5 * w, 0])
        st["tail"] = st["tail"] + np.outer([.8, .6, .2, -.4, -1, -1.4], [4.5 * w, 0, 0])
    if 12.1 < t < 13.4:     # breathing
        st["hsize"] = st["hsize"] + np.array([0, 2 * math.sin(math.pi * (t - 12.1) / 1.3) ** 2]); st["body"] = st["body"] - np.outer([1, 1, .5, 0], [0, 2 * math.sin(math.pi * (t - 12.1) / 1.3) ** 2, 0])
    lid = scalar([(a, LID[b]) for a, b in LIDS], t)
    look = pchip([a for a, _ in LOOK], [b for _, b in LOOK], t)
    return st, lid, look, px, LOW - (LOW - TOP) * scalar(UP, t) - 200 * K


def ring(t, t0, amp, f, k):
    return amp * math.exp(-k * (t - t0)) * math.sin(2 * math.pi * f * (t - t0)) if t > t0 else 0


# the letter pops up ahead of the paw, lands on its side, and bounces twice
STEAL = [(0, (0, 0, 0)), (9.6, (0, 0, 0)), (9.7, (4, -5, 22)), (9.82, (9, -4, 60)), (9.95, (13, 8.5, 95)), (10.06, (14.8, 3.5, 104)), (10.17, (15.6, 8.5, 91)), (10.25, (15.8, 7.2, 87)), (10.33, (16, 8.5, 90)), (13.95, (16, 8.5, 90)), (14.18, (8, -14, 42)), (14.42, (0, 0, -8)), (14.6, (0, 0, 0)), (END, (0, 0, 0))]


def letters(t):
    """(dx, dy, degrees) for every letter: the thump of the landing, the taps, the theft."""
    out = []
    n = len(WORD)
    for i in range(n):
        d = n - 1 - i
        dy = -max(0, ring(t, 5.9 + d * .012, 3.2 * math.exp(-d / 6), 3.2, 9)) 
        rot = 0
        if d == 0: rot = -ring(t, 8.27, 15, 3.4, 7) - ring(t, 8.84, 20, 3.4, 7) if t < 9.6 else 0
        if d == 1: rot = -(ring(t, 8.3, 4, 3.4, 8) + ring(t, 8.87, 6, 3.4, 8)) if t < 9.6 else 0
        x, y, r = pchip([a for a, _ in STEAL], [b for _, b in STEAL], t) if d == 0 else (0, 0, 0)
        out.append((float(x), float(y) + dy, float(r) + rot))
    return out
