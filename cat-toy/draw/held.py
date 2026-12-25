"""The poses the toy needs that the homepage cat doesn't have: held by the neck, falling, and landing on all four feet.

They are drawn with the round 7 cat, so it is the same character. Units match: the ground is y=200, y goes down, facing left.
The hanging poses are drawn high up, so the ground never cuts them. The page moves them to wherever the hand is.
"""
import sys
from pathlib import Path
ROUND7 = Path(__file__).resolve().parents[2] / "cat-character" / "cat" / "round-07"
sys.path[:0] = [str(ROUND7)]
from poses import *

UP = -80                               # how much higher than the ground the hanging poses are drawn
def lift(s, dy):
    o = but(s)
    for k in ("body", "b1", "b2", "f1", "f2"): o[k] = o[k] + [0, dy, 0]
    o["head"] = o["head"] + [0, dy]; o["tail"] = o["tail"] + A(0, dy, *[0] * 8); return o

# ---------- held by the neck ----------
# Limp: a long soft body, front paws dangling, back legs hanging, and the tail straight down with a little curl.
hang = pose([(148, 122, 33.5), (150, 92, 33), (149, 60, 29.5), (147, 32, 26), (142, 8, 24)], (113, -6), (164, 138, 112, -84, 14, -26, -62, 15, 11.5, 15),
    [(140, 134, 24), (127, 160, 14.5), (122, 182, 9.8), (119, 199, 8.6)], [(152, 138, 22), (146, 162, 13.5), (142, 184, 9.4), (139, 199, 8.2)],
    [(128, 42, 20), (107, 62, 12.5), (99, 82, 9.4), (95, 99, 8.6)], [(136, 46, 18), (121, 72, 11.5), (115, 93, 9), (112, 109, 8.2)],
    hrot=-7, turn=.45, hsize=1.05, crease=(14, 6, 18))
# Laid out for bending: the same body with every leg and the tail held away from it. The page never shows this drawing as it is.
# It bends it at the joints, so each leg, the tail and the head can droop and swing by themselves. See rig() in bake.py.
bind = but(hang, tail=(160, 134, 112, -66, 0, 0, 0, 15, 11.5, 15),
    b1=((138, 132, 24), (121, 157, 14.5), (109, 179, 9.8), (102, 195, 8.6)), b2=((150, 136, 22), (141, 163, 13.5), (134, 185, 9.4), (129, 201, 8.2)),
    f1=((130, 40, 20), (106, 56, 12.5), (89, 71, 9.4), (77, 84, 8.6)), f2=((136, 44, 18), (116, 66, 11.5), (103, 84, 9), (94, 98, 8.2)))
S["hang"], S["bind"] = (lift(s, UP) for s in (hang, bind))

# ---------- falling ----------
# Legs out like a flying squirrel, tail up, then all four paws reach for the ground.
splay = pose([(180, 96, 32), (156, 92, 34), (131, 93, 32), (109, 96, 27.5), (92, 92, 25)], (68, 80), (196, 86, 112, 46, 34, 20, 46, 17, 12.5, 16),
    [(188, 102, 25), (206, 122, 14.5), (218, 138, 9.8), (228, 150, 8.6)], [(174, 108, 22), (176, 130, 13.5), (180, 148, 9.4), (186, 162, 8.2)],
    [(104, 104, 20), (82, 120, 12.5), (64, 130, 9.4), (48, 138, 8.6)], [(114, 108, 18), (104, 130, 11.5), (93, 146, 9), (84, 158, 8.2)], hrot=-2, turn=.55, hsize=1.05, crease=(22, 7, 26))
brace = pose([(180, 100, 32), (156, 95, 34.5), (131, 95, 33), (108, 99, 28.5), (90, 95, 26)], (67, 88), (196, 90, 112, 62, 26, 14, 30, 17, 12.5, 16.5),
    [(186, 108, 26), (194, 136, 14.5), (195, 160, 9.8), (197, 178, 8.6)], [(174, 112, 22), (174, 138, 13.5), (171, 160, 9.4), (170, 178, 8.2)],
    [(104, 108, 21), (94, 134, 12.8), (88, 158, 9.4), (82, 180, 8.6)], [(112, 112, 19), (114, 138, 11.8), (112, 160, 9), (110, 180, 8.2)], hrot=-5, turn=.6, hsize=1.05, crease=(24, 7, 28))
S["splay"], S["brace"] = splay, brace

# ---------- landing ----------
# The legs fold, the belly nearly touches the line, the head follows a beat later, and it comes back up to standing.
stood = L["stand"]
S["fold"] = but(stood, body=((183, 156, 34), (158, 156, 36), (131, 158, 34.5), (106, 160, 30), (86, 154, 27)), head=(63, 140), hrot=-4, tail=(199, 146, 112, 40, 40, 30, 50, 17, 12.5, 16.5),
    b1=hind(186, 166, 200, heel=.2), b2=hind(176, 168, 176, th=.95), f1=fore(104, 170, 78), f2=fore(112, 172, 108, th=.95))
S["dent"] = but(S["fold"], body=((184, 163, 32), (158, 163, 34), (131, 165, 32.5), (105, 168, 28.5), (84, 164, 26)), head=(60, 158), hrot=-2, tail=(200, 158, 112, 14, 30, 36, 70, 17, 12.5, 16.5),
    b1=hind(188, 174, 203, heel=.1), b2=hind(178, 176, 178, th=.95), f1=fore(102, 177, 73), f2=fore(110, 178, 105, th=.95))
S["bounce"] = but(stood, body=stood["body"] - [[0, 5, 0], [0, 6, 0], [0, 6, 0], [0, 5, 0], [0, 5, 0]], head=stood["head"] - [0, 6], tail=stood["tail"] + A(0, -5, 0, 14, -4, -10, -14, 0, 0, 0))
S["stood0"] = stood

# ---------- being lifted off the ground ----------
# Pulled up by the neck with the back feet still on the line, so it gets longer and longer. Then the tail unrolls.
S["upright"] = lift(but(hang, tail=(162, 140, 122, -76, 16, 54, 8, 15, 11.5, 14), b1=((140, 134, 24), (130, 160, 14.5), (125, 182, 9.8), (121, 199, 8.6)), b2=((152, 138, 22), (149, 162, 13.5), (147, 184, 9.4), (144, 199, 8.2))), -7.6)
S["rear"] = but({k: S["sit"][k] * .5 + S["upright"][k] * .5 for k in S["sit"]}, seat=2, tail=(172, 172, 116, -16, 16, 34, 40, 15, 12, 15),
    f1=((117, 92, 21), (98, 114, 13), (90, 134, 9.5), (87, 152, 8.5)), f2=((126, 92, 18), (111, 118, 11.5), (105, 140, 8.8), (102, 158, 8)))
S["press"] = but(S["sag"])
S["tip"] = but({k: S["hang"][k] * .5 + S["splay"][k] * .5 for k in S["sit"]}, body=((176, 60, 33), (166, 34, 34), (148, 14, 31.5), (128, 0, 27), (112, -8, 25)), head=(86, -20), hrot=-5, tail=(190, 74, 112, -20, 26, 10, 6, 16, 12, 15.5),
    b1=((172, 74, 25), (164, 98, 14.5), (156, 114, 9.8), (148, 124, 8.6)), b2=((180, 76, 22), (182, 100, 13.5), (180, 120, 9.4), (176, 134, 8.2)), f1=((112, 6, 20), (92, 22, 12.5), (78, 36, 9.4), (66, 46, 8.6)), f2=((122, 12, 18), (110, 34, 11.5), (101, 52, 9), (95, 66, 8.2)))
ALL.update(S)

# Moves that follow the hand or the height instead of a clock: each is a list of (place along the move, pose).
SCRUBS = dict(
    raise_=[(0, "press"), (.45, "sit"), (.85, "rear"), (1.3, "upright")],
    drop=[(0, "hang"), (.4, "tip"), (.8, "splay"), (1.2, "brace")],
)
LAND = [(0, "brace"), (.07, "fold"), (.15, "dent"), (.24, "dent"), (.5, "bounce"), (.74, "stood0"), (.9, "stood0")]
