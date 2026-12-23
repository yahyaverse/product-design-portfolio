"""Round 7: every pose the page needs, drawn with the fuller cat.

Leaps start from the round 6 poses, so the tuned timing and balance carry over: each old pose is read
as "how far from standing", and the new cat takes the same step from its own way of standing.
"""
import sys
from pathlib import Path
HERE = Path(__file__).parent
sys.path[:0] = [str(HERE), str(HERE.parent / "round-06")]
from plush import *
import leap as r6                                   # round 6 poses and jump timing
F = walk(0); FOOT = TOE - 1
hind = lambda hx, hy, tx, ty=FOOT, heel=0., th=1.: reach(A(hx, hy), A(tx, ty), heel, "hind") * A(1, 1, th)
fore = lambda hx, hy, tx, ty=FOOT, heel=0., th=1.: reach(A(hx, hy), A(tx, ty), heel, "fore") * A(1, 1, th)
arm = lambda *p: np.c_[A(*p), (18, 12, 9, 8.2)]
hide = lambda x, y=196, r=3.: A(*[(x, y, r)] * 4)
def but(s, **kw):
    """The same pose with something changed."""
    o = dict(s); o.update({k: (A(*v) if isinstance(v, (tuple, list)) else np.array(v, float) if isinstance(v, np.ndarray) else float(v)) for k, v in kw.items()}); return o

# ---------- sitting ----------
S = P                                                # the approved poses
S["sit"] = but(S["sit"], seat=5)                      # and flat on the line
lean = lambda dx, dy: S["sit"]["body"] + A((0, 0, 0), (0, 0, 0), (dx * .3, dy * .2, 0), (dx * .7, dy * .6, 0), (dx, dy, 0))
S["curious"] = but(S["sit"], body=lean(-4, 2), head=(105, 68), hrot=-20, turn=.25)
S["prick"] = but(S["sit"], body=lean(3, -3), head=(114, 60), hrot=11, turn=.8, ears=(1.06, 1.06))                 # sits up, chin raised
S["notice"] = but(S["sit"], body=lean(-13, 9), head=(94, 78), hrot=-11, turn=.95)
S["paw"] = but(S["notice"], f1=arm((107, 130), (84, 146), (68, 148), (57, 153)), head=(96, 75), hrot=-9)
S["tap"] = but(S["notice"], body=lean(-17, 12), f1=arm((103, 132), (74, 150), (50, 158), (31, 165)), head=(89, 82), hrot=-14)
S["hook"] = but(S["notice"], body=lean(-21, 15), f1=arm((100, 132), (68, 141), (42, 144), (18, 152)), head=(84, 87), hrot=-15)
S["flick"] = but(S["notice"], body=lean(-12, 8), f1=arm((107, 130), (84, 143), (67, 140), (51, 134)), head=(97, 74), hrot=-8)
S["hover"] = but(S["notice"], body=lean(-14, 10), f1=arm((106, 131), (86, 149), (72, 151), (59, 148)), head=(93, 79), hrot=-13)
S["lick"] = but(S["sit"], body=lean(-3, 9), f1=arm((106, 131), (86, 136), (67, 130), (52, 121)), head=(100, 85), hrot=-13, turn=.75)
S["lap"] = but(S["lick"], body=lean(-6, 14), f1=arm((106, 131), (86, 134), (66, 126), (51, 115)), head=(94, 94), hrot=-19)
S["flat"] = but(S["sit"], tail=(176, 187, 92, -3, 2, 6, 10, 14, 12, 14))                                           # tail laid out along the ground
S["front"] = but(S["sit"], body=((126, 160, 44), (126, 138, 39), (126, 116, 34.5), (126, 97, 31), (126, 82, 28)), head=(126, 63), turn=0, tail=(134, 176, 10, 0, 0, 0, 0, 10, 10, 10),
    b1=((112, 178, 20), (108, 186, 12), (106, 190, 9), (104, 191.6, 8.4)), b2=((140, 178, 20), (144, 186, 12), (146, 190, 9), (148, 191.6, 8.4)), f1=((118, 128, 18), (116, 154, 12), (115, 177, 9.4), (115, 191.6, 8.4)), f2=((134, 128, 18), (136, 154, 12), (137, 177, 9.4), (137, 191.6, 8.4)))
S["swish"] = but({k: S["flat"][k] * .55 + S["front"][k] * .45 for k in S["flat"]}, tail=(160, 187, 62, -2, 2, 4, 6, 13, 11.5, 12.5))
S["perch"] = but({k: S["sit"][k] * .5 + F[k] * .5 for k in S["sit"]}, seat=0, body=((160, 154, 38), (145, 137, 38.5), (128, 122, 36.5), (111, 108, 32), (99, 95, 28)), head=(88, 78), hrot=-3,
    tail=(188, 158, 114, 4, 38, 52, 74, 16, 12.5, 16.8), b1=hind(160, 164, 155.1), b2=hind(166, 162, 190, th=.95), f1=F["f1"], f2=fore(116, 126, 126, th=.95))
STEP = 93 - float(F["f1"][-1, 0])
def shift(s, dx, dy=0.):
    o = but(s)
    for k in ("body", "b1", "b2", "f1", "f2"): o[k] = o[k] + [dx, dy, 0]
    o["head"] = o["head"] + [dx, dy]; o["tail"] = o["tail"] + A(dx, dy, *[0] * 8); return o
S["stood"] = shift(F, STEP)

# ---------- stretching and lying down ----------
def dome(cx, cy, r, *parts):
    """Circles that all touch one big arc from the inside, so the back is that arc and nothing sticks out of it."""
    return [(cx + (r - q) * math.cos(math.radians(a)), cy - (r - q) * math.sin(math.radians(a)), q) for a, q in parts]
S["asleep"] = but(S["asleep"], body=(*dome(137, 204, 85, (28, 38), (52, 43), (82, 44)), (105, 168, 33), (85, 175, 25)), head=(59, 170), rest=7,
    tail=(198, 184, 82, -80, -8, -26, -62, 14, 11.5, 14.5), hang=1)                                             # flat on the line, tail over the edge and curled in under it
S["heave"] = but({k: S["sit"][k] * .5 + S["stretch"][k] * .5 for k in S["sit"]}, seat=0, body=((170, 137, 38), (154, 134, 37), (136, 133, 33.5), (117, 132, 29), (102, 129, 25)), head=(88, 118), hrot=2, tail=(190, 136, 118, 20, 32, 46, 84, 18, 12.5, 17),
    b1=hind(174, 146, 182), b2=hind(168, 146, 158, th=.95), f1=fore(110, 146, 58), f2=fore(116, 148, 78, th=.95))
S["sink"] = but({k: S["stretch"][k] * .45 + S["asleep"][k] * .55 for k in S["sit"]}, body=((182, 140, 38), (160, 143, 40), (132, 154, 36), (108, 165, 28), (86, 174, 23)), head=(66, 168), tail=(200, 146, 96, 2, 14, 22, 30, 17, 12.5, 15), hang=0, rest=0,
    b1=hind(186, 158, 192), b2=hind(178, 160, 174, th=.95), f1=fore(104, 176, 44), f2=fore(108, 178, 58, th=.95))
mix_ = lambda a, b, u: {k: a[k] * (1 - u) + b[k] * u for k in a}
S["sag"] = but(mix_(S["sit"], S["asleep"], .55), tail=(184, 187, 88, -3, 2, 6, 10, 14, 12, 14), hang=0, rest=0, seat=5)                   # half down, tail along the ground
S["ground"] = but(S["asleep"], tail=(192, 187, 78, -2, 2, 4, 8, 14, 12, 13.5), hang=0)                              # tail resting on the line, before it slips off
S["reel"] = but(S["asleep"], tail=(195, 185, 80, -50, 0, -2, -8, 14, 11.5, 14), hang=.8)                    # and on its way back up

# ---------- the puddle it rises from, once ----------
def puddle(w, h, hd=(126, 228), hsize=.9, ears=0., soft=1.):
    """A flat pool: one leg lies out to each side, so when it rises both sides draw in together."""
    r = h + 1.2; side = lambda d: [(126 + d * q * (w - r * .5), 200, max(.4, r * (1 - .5 * q * q))) for q in (.05, .4, .7, 1)]
    return pose([(126, 200, r)] * 5, hd, (146, 200 - h * .62, 6, 0, 0, 0, 0, *[min(2.5, h * .2)] * 3), side(1), hide(132, 200, min(3, h * .5)), side(-1), hide(120, 200, min(3, h * .5)), hsize=hsize, ears=(ears, ears), turn=0, soft=soft, crease=(9, 9, 14))
S["gone"] = puddle(30, .2, soft=.05); S["puddle"] = puddle(84, 14, soft=.8); S["peek"] = puddle(76, 15, (126, 183), .98); S["ears"] = puddle(66, 19, (126, 172), 1.0, 1.); S["dip"] = puddle(74, 20, (126, 179), 1.02, .9)
S["tall"] = but(S["front"], body=((128, 162, 38), (127, 138, 33), (126, 112, 28.5), (125, 90, 25.5), (124, 73, 24)), head=(123, 52), hrot=0, turn=.2, b1=S["front"]["b2"], b2=S["front"]["b1"])
S["swell"] = but(mix_(S["dip"], S["tall"], .5), body=((126, 178, 30), (126, 162, 31), (126, 146, 30), (125.5, 132, 28), (125, 122, 27)), head=(125, 108), ears=(1, 1), hsize=1.05,
    b1=((138, 184, 18), (152, 190, 13), (164, 193, 9), (174, 195, 6)), f1=((114, 184, 18), (100, 190, 13), (88, 193, 9), (78, 195, 6)))

# ---------- leaping ----------
OF = r6.F; L = {"stand": F}
TAILS = dict(crouch=(-18, 10, 44, 78), coil=(-20, 8, 52, 88), launch=(-40, 0, 24, 58), soar=(-30, 0, 34, 62), apex=(4, -12, 26, 60), touch=(26, 2, 24, 48), absorb=(22, 22, 34, 44),
    ready=(26, 28, 40, 60), lean=(16, 28, 42, 56), dive=(34, 18, 36, 76), reachdown=(40, 18, 40, 84), buckle=(36, 12, 38, 62), squat=(28, 26, 40, 62))
def adapt(name):
    """The new cat takes the same step away from standing that the old one did."""
    o = r6.L[name]; d = o["body"][:, :2] - OF["body"][:, :2]; dh = o["head"] - OF["head"]; b = F["body"].copy()
    b[:4, :2] += d; b[:4, 2] *= np.clip(o["body"][:, 2] / OF["body"][:, 2], .9, 1.04); b[4, :2] += d[3] * .45 + dh * .55
    b[:, 1] = np.minimum(b[:, 1], 198.5 - b[:, 2]); s = but(F, body=b, head=F["head"] + dh, hrot=F["hrot"] + float(o["rot"][0] - OF["rot"][0]))
    s["head"][1] = min(s["head"][1], 170)
    for k, make in (("b1", hind), ("b2", hind), ("f1", fore), ("f2", fore)):
        hip = F[k][0, :2] + (o[k][:2] - OF[k][:2]); foot = A(F[k][-1, 0], FOOT) + (o[k][2:4] - A(OF[k][2], r6.TOE)); hip[1] = min(hip[1], 176)
        s[k] = make(*hip, *foot, heel=float(np.clip(-o[k][4] / 34, 0, 1)), th=1 if k[1] == "1" else .95)
    if name in TAILS:
        u, v = b[0, :2] - b[1, :2], F["body"][0, :2] - F["body"][1, :2]; a = math.atan2(u[1], u[0]) - math.atan2(v[1], v[0]); c, q = math.cos(a), math.sin(a); r = F["tail"][:2] - F["body"][0, :2]
        root = b[0, :2] + A(r[0] * c - r[1] * q, r[0] * q + r[1] * c); s["tail"] = A(*root, 112, *TAILS[name], *F["tail"][7:])
    return s
for n in r6.L:
    if n != "stand": L[n] = adapt(n)
L["lookup"]["turn"] = 1.; L["crouch"]["turn"] = L["coil"]["turn"] = .95
ALL = {**S, **L}
