"""The clamber: up one line of the page without ever leaping. Paws first, a pause, then a heave.

Poses are in floor units. The line above is H units up; once both hind paws are on it the cat
is simply the standing pose again, moved by (DX, -H).
"""
from body import *
H, DX = 96 / K, 5
UP_PHASE = .75                               # it arrives up top mid-stride, near front paw forward
top = lambda pose: shift(pose, DX, -H)
F, T = walk(0), top(walk(UP_PHASE))
g1, g2, h1, h2 = (T[k][2:4] for k in ("f1", "f2", "b1", "b2")); d1, d2 = (F[k][2:4] for k in ("b1", "b2"))      # paws up top, hind paws below
p2 = A(183, TOE - H)                         # while it hangs, the far paw holds on behind its head
HOOK = 40                                    # paw bent over the line
UPTAIL = F["tail"][:, :2] - F["body"][0][:2]
HANG = A((14, 2), (32, 12), (48, 26), (62, 34), (78, 32), (88, 20))
LOOSE = A((16, 2), (36, 8), (56, 8), (74, -2), (84, -18), (84, -34))
WHIP = A((15, -8), (36, -14), (58, -26), (74, -44), (78, -66), (66, -80))

def pose(body, head, rot, b1, b2, f1, f2, tail=HANG, **kw):
    r = A(*body[0][:2]); b = A(*body)
    s = dict(F, body=b, haunch=r + A(-6, 6), hsize=A(28, 24), blade=A((b[2][0] + b[3][0]) / 2 + 3, (b[2][1] + b[3][1]) / 2 + 2, 15), head=A(*head), rot=A(rot), eyes=A(head[0], head[1] + 2, 1.06),
             tail=np.c_[r + tail, F["tail"][:, 2]], b1=A(*b1), b2=A(*b2), f1=A(*f1), f2=A(*f2)); s.update(kw); return s

leg_ = lambda hx, hy, toe, tilt, th=1.: (hx, hy, *toe, tilt, 1, th)
C = {}
C["stand"] = F
C["lookup"] = dict(F, head=A(64, 80), rot=A(15), eyes=A(63.5, 82, 1.06), body=F["body"] + A((0, 0, 0), (0, 0, 0), (1, -2, 0), (4, -9, 0)))
C["gather"] = pose([(186, 140, 29), (163, 130, 26), (143, 108, 27), (125, 86, 23)], (98, 52), 14, leg_(184, 146, d1, 0), leg_(180, 146, d2, 0, .96), leg_(130, 112, (92, 132), 60), leg_(136, 116, (128, TOE), -20, .96), tail=UPTAIL + A((0, 0), (3, 4), (8, 8), (12, 10), (14, 12), (14, 12)))
C["rear"] = pose([(191, 134, 28), (183, 102, 25), (172, 68, 26), (159, 40, 22)], (138, 6), 12, leg_(189, 138, d1, -12), leg_(185, 138, d2, -8, .96), leg_(150, 52, (72, 16), 84), leg_(168, 62, (120, 74), 80, .96))
C["grip"] = pose([(192, 120, 28), (185, 86, 24.5), (173, 48, 25.5), (159, 18, 22)], (137, -18), 9, leg_(191, 124, d1, -24), leg_(187, 124, d2, -18, .96), leg_(144, 28, g1 + A(0, -2), HOOK), leg_(170, 40, (196, 10), 60, .96))
C["hang"] = pose([(193, 108, 27), (187, 70, 23.5), (174, 28, 25), (157, -8, 22)], (136, -51), 0, leg_(192, 112, d1, -36), leg_(188, 112, d2, -30, .96), leg_(140, 4, g1, 22), leg_(172, 16, p2, 14, .96))
C["load"] = pose([(196, 130, 29.5), (190, 90, 25.5), (177, 46, 26), (160, 10, 22)], (138, -30), 4, leg_(195, 134, d1, -14), leg_(191, 134, d2, -10, .96), leg_(143, 20, g1, HOOK), leg_(174, 32, p2, HOOK, .96))
C["heave"] = pose([(203, 66, 27.5), (191, 32, 24), (173, -2, 26), (152, -26, 22.5)], (121, -66), -3, leg_(202, 72, (190, 152), -58), leg_(198, 72, (214, 158), -48, .96), leg_(136, -14, g1, 10), leg_(166, -4, p2, 10, .96), tail=LOOSE)
C["belly"] = pose([(212, 18, 28), (190, -16, 25.5), (166, -46, 27), (142, -64, 23)], (107, -88), -8, leg_(210, 24, (224, 96), -62), leg_(206, 24, (196, 28), -30, .96), leg_(136, -48, g1, 4), leg_(152, -42, p2, 0, .96), tail=WHIP)
C["knee"] = pose([(219, -46, 29), (190, -68, 26.5), (160, -84, 27.5), (133, -94, 23)], (95, -114), -10, leg_(217, -40, (238, 30), -64), leg_(213, -38, h2, 0, .96), leg_(134, -76, g1, 0), leg_(140, -72, (150, -30), -40, .96), tail=WHIP)
C["over"] = pose([(207, -101, 29.5), (178, -99, 27), (149, -91, 27.5), (123, -96, 23)], (84, -112), -10, leg_(206, -92, h1, -30), leg_(204, -94, h2, 0, .96), leg_(125, -80, g1, 0), leg_(127, -78, g2, -6, .96), tail=UPTAIL + A((0, 0), (2, 2), (4, 0), (2, -4), (-2, -8), (-4, -10)))
def forward(s, dx):
    """Carry the body forward over paws that stay where they are."""
    o = shift(s, dx, 0); o["ground"] = s["ground"]
    for k in LEGS: o[k][2:4] = s[k][2:4]
    return o
for n, dx in dict(rear=5, grip=6, hang=6, load=6, heave=0, belly=-6, knee=-13, over=-19).items(): C[n] = forward(C[n], dx)
C["settle"] = dict(top(walk(UP_PHASE)), body=T["body"] + A((0, 7, 1), (0, 8, 1), (0, 7, 1), (0, 6, 0)), haunch=T["haunch"] + A(0, 6), head=T["head"] + A(-1, 9), eyes=T["eyes"] + A(-1, 9, 0), rot=A(-7))
C["top"] = T
