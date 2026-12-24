"""The poses the toy needs for playing: leaping straight up at a letter, pouncing on something on the line, batting at any height, and picking something up.

Same cat, same units as held.py: the ground is y=200, y goes down, facing left.
"""
from held import *

# ---------- straight up at a letter ----------
# The back legs drive it off the line, one arm goes all the way up, and then it swipes down through whatever is there.
S["spring"] = pose([(154, 132, 33), (150, 104, 32), (143, 76, 30), (134, 50, 27), (126, 28, 24.5)], (108, 6), (166, 142, 112, -24, 14, 26, 44, 16, 12, 15.5),
    [(152, 140, 24), (164, 164, 14.5), (165, 183, 9.8), (163, 199, 8.6)], [(160, 142, 22), (178, 164, 13.5), (183, 183, 9.4), (185, 199, 8.2)],
    [(116, 56, 20), (90, 44, 12.5), (72, 26, 9.4), (62, 6, 8.6)], [(124, 60, 18), (100, 60, 11.5), (82, 50, 9), (70, 36, 8.2)], hrot=16, turn=.9, hsize=1.05, crease=(18, 7, 20))
S["reach"] = pose([(156, 126, 33), (152, 98, 32), (145, 70, 30), (136, 44, 27), (127, 22, 24.5)], (110, 2), (168, 140, 112, -56, 2, 10, 20, 16, 12, 15.5),
    [(154, 134, 24), (168, 156, 14.5), (182, 172, 9.8), (192, 184, 8.6)], [(162, 136, 22), (184, 152, 13.5), (200, 164, 9.4), (212, 173, 8.2)],
    [(116, 46, 20), (86, 20, 12.5), (72, -10, 9.6), (68, -40, 9)], [(124, 54, 18), (101, 58, 11.5), (86, 50, 9), (76, 38, 8.2)], hrot=20, turn=.95, hsize=1.05, crease=(18, 7, 20))
S["swipe"] = but(S["reach"], body=((164, 118, 33), (157, 91, 32.5), (146, 65, 30.5), (131, 43, 27), (118, 26, 25)), head=(98, 12), hrot=2, turn=.8, tail=(178, 130, 112, -34, 10, 14, 24, 16, 12, 15.5),
    b1=((162, 126, 24), (180, 146, 14.5), (194, 162, 9.8), (204, 174, 8.6)), b2=((168, 128, 22), (190, 138, 13.5), (208, 148, 9.4), (221, 156, 8.2)),
    f1=((110, 52, 20), (80, 60, 12.5), (54, 72, 9.6), (32, 86, 9)), f2=((120, 60, 18), (100, 74, 11.5), (86, 82, 9), (72, 84, 8.2)))

# ---------- on top of something on the line ----------
S["plunge"] = pose([(180, 84, 32.5), (158, 84, 34), (135, 93, 32.5), (114, 106, 28), (98, 112, 25.5)], (75, 111), (196, 74, 112, 62, 22, 20, 44, 17, 12.5, 16.5),
    [(188, 92, 25), (208, 112, 14.5), (218, 130, 9.8), (226, 146, 8.6)], [(176, 98, 22), (188, 120, 13.5), (200, 136, 9.4), (210, 149, 8.2)],
    [(104, 118, 20), (82, 138, 12.5), (68, 157, 9.4), (58, 175, 8.6)], [(112, 124, 18), (96, 146, 11.5), (84, 164, 9), (74, 180, 8.2)], hrot=-13, turn=.8, hsize=1.05, crease=(22, 7, 26))
S["pin"] = but(L["squat"], body=((183, 143, 34), (160, 143, 35.5), (134, 151, 33), (110, 160, 28), (92, 163, 25)), head=(70, 146), hrot=-13, turn=.85, tail=(199, 132, 112, 46, 26, 40, 62, 17, 12.5, 16.5),
    b1=hind(187, 152, 200), b2=hind(179, 156, 176, th=.95), f1=fore(101, 169, 52), f2=fore(108, 171, 68, th=.95))

# ---------- picking something up ----------
stood = S["stood"]
S["nose"] = but(stood, body=stood["body"] + [[0, 0, 0], [0, 3, 0], [-1, 10, 0], [-4, 24, -1], [-9, 40, -2]], head=(stood["head"][0] - 13, 158), hrot=-15, turn=.8, f1=fore(stood["f1"][0, 0] - 1, 146, 84), f2=fore(stood["f2"][0, 0], 148, stood["f2"][-1, 0], th=.95))
S["proud"] = but(stood, head=stood["head"] + A(3, -6), hrot=7, turn=.75)

# ---------- batting, sitting down ----------
# The same swing at four heights. The page blends between neighbours, so the paw goes exactly where the thing is.
reaching = lambda dx, dy: S["sit"]["body"] + A((0, 0, 0), (0, 0, 0), (dx * .3, dy * .2, 0), (dx * .7, dy * .6, 0), (dx, dy, 0))
S["cock"] = but(S["sit"], body=reaching(4, 0), f1=arm((108, 126), (84, 124), (70, 112), (64, 96)), head=(114, 64), hrot=4, turn=.9)
S["bat0"] = but(S["notice"], body=reaching(-19, 14), f1=arm((101, 134), (72, 154), (46, 168), (24, 180)), head=(88, 86), hrot=-13)
S["bat1"] = but(S["notice"], body=reaching(-15, 7), f1=arm((103, 128), (72, 128), (45, 124), (20, 120)), head=(97, 72), hrot=-5)
S["bat2"] = but(S["sit"], body=reaching(-3, -4), f1=arm((104, 116), (74, 94), (57, 68), (46, 42)), head=(109, 60), hrot=8, turn=.95)
S["bat3"] = but(S["rear"], body=((150, 158, 40), (148, 130, 37), (142, 100, 33.5), (134, 73, 29.5), (127, 52, 26)), head=(118, 32), hrot=17, turn=.95, seat=5, tail=(178, 182, 118, -2, 22, 78, 66, 15, 12.5, 17), f1=((112, 78, 20), (84, 50, 12.5), (70, 20, 9.6), (62, -10, 9)), f2=((122, 84, 18), (100, 84, 11.5), (86, 74, 9), (78, 60, 8.2)))
S["cock3"] = but(S["bat3"], body=((148, 159, 40), (145, 134, 38), (138, 107, 34.5), (129, 82, 30.5), (122, 62, 27)), head=(116, 43), hrot=13, f1=((112, 90, 20), (88, 80, 12.5), (74, 64, 9.6), (67, 46, 9)))

# Between swats it doesn't go back to sitting: it leans at the thing, low or tall, with a paw up. "keen" goes from sitting to leaning to that raised paw.
S["perk"] = but(S["sit"], body=reaching(1, -4), head=(112, 59), hrot=8, turn=.9)
S["poise"] = but(S["perk"], f1=arm((107, 124), (86, 137), (70, 135), (59, 124)))
# The same swings with the other paw, the one behind.
other = lambda n: but(S[n], f1=S["sit"]["f1"], f2=S[n]["f1"] * A(1, 1, .93) + A(7, 1, 0))
for n, b in (("pat0", "bat0"), ("pat1", "bat1"), ("pat2", "bat2"), ("pcock", "cock"), ("pafter", "tap")): S[n] = other(b)

# The poses in the air are drawn higher, so the ground never cuts them, and the homepage's leaping poses are moved to where this cat stands.
for n in ("reach", "swipe"): S[n] = lift(S[n], -44)
for n in ("crouch", "coil", "launch", "soar"): S["leap_" + n] = shift(L[n], STEP)
S["leap_soar"] = lift(S["leap_soar"], -20); S["plunge"] = lift(S["plunge"], -8)
ALL.update(S)

# Leaps follow their own flight instead of a clock, so each is a list of (place along the move, pose), like the falling ones.
SCRUBS.update(
    up=[(0, "leap_coil"), (.2, "spring"), (.5, "reach"), (.63, "swipe"), (.95, "splay"), (1.35, "brace")],
    over=[(0, "leap_coil"), (.2, "leap_launch"), (.45, "leap_soar"), (.8, "plunge")],
)
bat = lambda n, cock, after, ready: [(0, ready), (.1, cock), (.13, cock), (.2, n), (.235, n), (.34, after), (.54, ready)]
# name: poses, faces, where it looks. Seconds.
PLAY = dict(
    spy=([(0, "sit"), (.05, "sit"), (.4, "lookup"), (1.15, "lookup")], [(0, "open"), (.1, "open"), (.35, "curious"), (.8, "curious"), (1.05, "focus"), (1.15, "focus")]),
    hunker=([(0, "sit"), (.03, "sit"), (.44, "leap_crouch")], [(0, "open"), (.05, "open"), (.25, "focus"), (.44, "focus")]),
    lower=([(0, "stood"), (.03, "stood"), (.34, "leap_crouch")], [(0, "open"), (.03, "open"), (.2, "focus"), (.34, "focus")]),
    aim=([(0, "leap_crouch"), (.5, "leap_crouch"), (.66, "leap_coil")], [(0, "focus")]),
    pinned=([(0, "plunge_down"), (.09, "pin"), (.42, "pin")], [(0, "focus"), (.1, "focus"), (.2, "startled"), (.36, "startled"), (.42, "curious")]),
    take=([(0, "pin"), (.04, "pin"), (.3, "nose"), (.42, "nose"), (.78, "proud"), (.95, "proud")], [(0, "curious"), (.3, "focus"), (.45, "focus"), (.7, "content"), (.95, "content")]),
    getup=([(0, "pin"), (.1, "pin"), (.45, "stood"), (.55, "stood")], [(0, "startled"), (.2, "startled"), (.4, "open"), (.55, "open")]),
    putdown=([(0, "stood"), (.05, "stood"), (.36, "nose"), (.5, "nose"), (.85, "stood"), (.95, "stood")], [(0, "content"), (.3, "open"), (.6, "open"), (.95, "open")]),
    bat0=(bat("bat0", "cock", "tap", "hover"), [(0, "focus")]), bat1=(bat("bat1", "cock", "tap", "hover"), [(0, "focus")]), bat2=(bat("bat2", "cock", "bat1", "poise"), [(0, "focus")]), bat3=(bat("bat3", "cock3", "bat2", "poise"), [(0, "focus")]),
    pat0=(bat("pat0", "pcock", "pafter", "notice"), [(0, "focus")]), pat1=(bat("pat1", "pcock", "pafter", "notice"), [(0, "focus")]), pat2=(bat("pat2", "pcock", "pat1", "perk"), [(0, "focus")]),
    keen0=([(0, "sit"), (.5, "notice"), (1, "hover")], [(0, "open")]), keen1=([(0, "sit"), (.5, "perk"), (1, "poise")], [(0, "open")]),
)
WIGGLE = (.03, .52)                                                    # when its hips wiggle, in "aim"
def wiggled(st, t):
    a, b = WIGGLE
    if not a < t < b: return st
    v = (t - a) / (b - a); x = math.sin(math.pi * v) * math.sin(6 * math.pi * v); st = dict(st)
    st["body"] = st["body"] + np.outer([1, .7, .25, 0, 0], [5 * x, 0, 0]); st["tail"] = st["tail"] + A(4 * x, 0, 0, 0, 9 * x, -14 * x, -20 * x, 0, 0, 0)
    for k in ("b1", "b2"): st[k] = st[k] + np.outer([1, .5, 0, 0], [4.5 * x, 0, 0])
    return st

# ---------- everyday cat things ----------
# A bow: the chest goes down, the front paws walk out, and at the end it pushes a little further.
S["stretch"] = but(S["stretch"], body=S["stretch"]["body"] + A((-5, 0, -.5), *[(0, 0, 0)] * 4), b1=((186, 117, 31), (194, 145, 20), (199, 171, 11), (201, 191, 8.6)))        # a rounder thigh, so there is no knob under the tail
S["bow"] = but(S["stretch"], body=S["stretch"]["body"] + A((3, -5, 0), (0, -3, 0), (-2, 1, 0), (-3, 2, 0), (-4, 1, 0)), head=S["stretch"]["head"] + A(-5, 1), hrot=2, f1=S["stretch"]["f1"] + A((-2, 1, 0), (-5, 1, 0), (-8, 0, 0), (-9, 0, 0)))
# Coming back up: the chest lifts off the line, and then the back half gathers in under it, ready to sit.
S["unfold"] = but(S["stretch"], body=((187, 112, 34), (165, 117, 36), (140, 128, 34), (115, 137, 29), (97, 134, 26)), head=(76, 121), hrot=0, tail=(196, 104, 116, 40, 34, 30, 84, 18, 12.5, 17),
    b1=hind(187, 118, 201), b2=hind(180, 120, 174, th=.95), f1=fore(110, 146, 58), f2=fore(114, 148, 84, th=.95), crease=(24, 15, 26))
S["gather"] = but(stood, body=((170, 134, 36), (151, 124, 38), (131, 117, 36.5), (112, 109, 32), (97, 96, 28)), head=(82, 80), hrot=-3, tail=(190, 126, 114, 14, 40, 40, 74, 16.5, 12.5, 16.8),
    b1=hind(172, 140, 152), b2=hind(168, 142, 136, th=.95), f1=fore(110, 125, 93), f2=fore(115, 126, 110, th=.95), crease=(22, 13, 28))
S["settle"] = but(S["sit"], body=S["sit"]["body"] + A((1, 1, 1), (0, 2.5, 1), (0, 3.5, .5), (0, 3.5, 0), (0, 3.5, 0)), head=S["sit"]["head"] + A(0, 4), tail=S["sit"]["tail"] + A(0, 1, 0, -2, -2, -4, -6, 0, 0, 0))      # its weight arrives, and then it sits up
shorter = lambda leg, k: leg[:1] * [0, 0, 1] + [*leg[0, :2], 0] * A(1, 1, 0) + (leg - leg[:1]) * [k, k, 0] + leg * [0, 0, 1] - leg[:1] * [0, 0, 1]        # the same leg, held in more
# On its side and then its back, paws in the air. The two wriggles push the paws opposite ways.
S["back"] = but(S["roll"], f1=shorter(S["roll"]["f1"], .82), b1=shorter(S["roll"]["b1"], .78), f2=shorter(S["roll"]["f2"], .84), b2=shorter(S["roll"]["b2"], .8))
S["flop"] = but({k: S["loaf"][k] * .45 + S["back"][k] * .55 for k in S["loaf"]}, f1=((106, 164, 19), (90, 154, 12.5), (70, 152, 9.2), (54, 158, 8.6)), f2=((116, 164, 16), (106, 148, 11), (90, 140, 8.6), (76, 142, 8)),
    b1=((178, 164, 22), (180, 172, 13), (168, 184, 9), (154, 188, 8)), b2=((172, 166, 19), (170, 176, 12), (158, 186, 8.8), (146, 189, 8)))
paws = lambda a, b, c, d: dict(f1=S["back"]["f1"] + np.outer([0, .5, 1, 1.2], [a, abs(a) * .25, 0]), f2=S["back"]["f2"] + np.outer([0, .5, 1, 1.2], [b, abs(b) * .25, 0]), b1=S["back"]["b1"] + np.outer([0, .5, 1, 1.2], [c, 0, 0]), b2=S["back"]["b2"] + np.outer([0, .5, 1, 1.2], [d, 0, 0]))
S["wrig0"] = but(S["back"], hrot=S["back"]["hrot"] + 9, **paws(-9, 7, 8, -6)); S["wrig1"] = but(S["back"], hrot=S["back"]["hrot"] - 7, **paws(8, -8, -7, 7))
# Turning round on its feet: the head comes round first, the body follows, and in the middle it stands facing you. That drawing is the same on both sides, so the other half is this one mirrored and backwards.
S["veer"] = but(stood, body=((163, 129, 35), (147, 122, 37), (130, 120, 36), (114, 117.5, 32), (102, 104, 28)), head=(90, 86), hrot=-1, turn=.35, tail=(177, 118, 98, 40, 34, 20, 52, 16, 12.5, 16), crease=(20, 7, 26),
    b1=hind(162, 130, 136), b2=hind(162, 130, 168, th=.95), f1=fore(114, 125, 104), f2=fore(118, 125, 134, th=.95))
two = lambda x: ((126 + (x - 126) * .8, 128, 21), (126 + (x - 126) * .92, 154, 13), (x, 175, 9.2), (x, 191, 8.4))
S["facing"] = but(stood, body=((126, 134, 33), (126, 128, 35.5), (126, 121, 35), (126, 113, 32), (126, 101, 28)), head=(126, 85), hrot=0, turn=0, tail=(126, 122, 40, 90, 0, 0, 0, 12, 11, 12), crease=(14, 7, 22), b1=two(113), f1=two(113), b2=two(139), f2=two(139))
ALL.update(S)
PLAY.update(
    about=([(0, "stood"), (.04, "stood"), (.27, "veer"), (.5, "facing"), (.57, "facing")], [(0, "open"), (.32, "open"), (.46, "asleep"), (.57, "asleep")]),
    stretch=([(0, "sit"), (.1, "sit"), (.62, "heave"), (1.1, "stretch"), (1.75, "bow"), (2.1, "bow"), (2.5, "unfold"), (2.92, "gather"), (3.42, "settle"), (3.68, "sit"), (3.8, "sit")], [(0, "open"), (.25, "open"), (.6, "content"), (2.45, "content"), (2.8, "sleepy"), (3.2, "open")]),
    lie=([(0, "sit"), (.08, "sit"), (.9, "loaf"), (1.05, "loaf")], [(0, "open"), (.2, "open"), (.6, "calm"), (1.05, "calm")]),
    loaf=([(0, "loaf"), (5.2, "loaf")], [(0, "calm"), (.7, "calm"), (1.3, "asleep"), (2.1, "asleep"), (2.7, "calm"), (3.6, "calm"), (4.0, "content"), (4.7, "content"), (5.2, "calm")], dict(breath=1, loop=1)),
    roll=([(0, "loaf"), (.12, "loaf"), (.5, "flop"), (.95, "back"), (1.25, "wrig0"), (1.6, "wrig1"), (1.95, "wrig0"), (2.3, "wrig1"), (2.65, "back"), (3.5, "back"), (3.95, "flop"), (4.4, "loaf"), (4.55, "loaf")], [(0, "calm"), (.4, "content"), (2.6, "content"), (2.8, "open"), (3.6, "open"), (4.1, "content"), (4.55, "calm")]),
)

# ---------- feet that step ----------
# Blending from one drawing to the next moves all four feet at once, and it looks like it's skating. So in these moves every foot
# stays exactly where it is until it is picked up. For each foot: (lifts, lands, where it lands), and a 0 when it only tucks in under him,
# where nobody sees it. It starts and ends where the drawings do.
END = None                                                           # lands where the last drawing has it
STEPS = dict(
    stretch=dict(f1=[(.2, .42, 50), (.68, .92, 12), (1.2, 1.7, 3, 0), (2.34, 2.58, 52), (2.7, 2.9, END)], f2=[(.4, .66, 66), (.88, 1.08, 40), (2.16, 2.42, END)],
        b1=[(.08, .24, 152, 0), (.62, .84, 201), (2.54, 2.76, 152), (3.24, 3.4, END, 0)], b2=[(.08, .24, 136, 0), (.44, .68, 174), (2.8, 3.02, 136), (3.24, 3.4, END, 0)]),
    sitdown=dict(f1=[], f2=[(.3, .5, END)], b1=[(.7, .86, END, 0)], b2=[(.08, .34, 136), (.7, .86, END, 0)]),
    setoff=dict(f1=[], f2=[(.36, .56, END)], b1=[(.08, .22, END, 0)], b2=[(.08, .22, 136, 0), (.5, .76, END)]),
    about=dict(f1=[(.1, .3, END)], f2=[(.34, .48, END)], b1=[(.2, .4, END)], b2=[(.03, .2, 164), (.32, .5, END)]),
    lie=dict(f1=[(.14, .4, END)], f2=[(.34, .6, END)], b1=[(.1, .5, END, 0)], b2=[(.1, .5, END, 0)]))
HIGH = dict(f1=11, f2=9, b1=9, b2=8)                                   # how high each foot comes up
def stepped(steps, st, t, first, last):
    st = dict(st)
    for leg, moves in steps.items():
        x = float(first[leg][-1, 0]); up = 0.
        for a, b, to, *high in moves:
            if t <= a: break
            to = float(last[leg][-1, 0]) if to is END else to; v = min(1, (t - a) / (b - a))
            up = (high or [HIGH[leg] * min(1, abs(to - x) / 40)])[0] * math.sin(math.pi * v) ** .9 if v < 1 else 0.; x += (to - x) * smooth(v)
        st[leg] = st[leg] + np.outer([0, .42, .8, 1], [x - st[leg][-1, 0], -up, 0])
    return st
