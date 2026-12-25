"""Turning round, sitting or standing: one real rotation, seen from the side.

His eyes go first, then his head, and his body bends round after it, shoulders before hips, with the tail last. Every part goes round
the same upright line, so it moves slowly at both ends and quickly in the middle, and he is never squeezed flat.
The page draws the second half mirrored, because that is how it draws him facing the other way. Each half is a clip: "about" and "about2", "turn" and "turn2".
"""
from held import *
import plush
from moves import near_pins, far_pins

# A tail can now also be seen from an angle: an 11th number squeezes it sideways, from 1 (side on) through 0 (pointing at you) to -1 (the other way).
_line = plush.brush_line
def brush_line(v):
    p, a = _line(v[:10])
    if len(v) > 10: p = p.copy(); p[:, 0] = v[0] + (p[:, 0] - v[0]) * v[10]; a = math.atan2(math.sin(a), math.cos(a) * v[10])
    return p, a
plush.brush_line = brush_line

MID = 126.
ease = lambda u: (lambda v: v * v * v * (v * (6 * v - 15) + 10))(min(1., max(0., u)))
swell = lambda t, a, b: math.sin(math.pi * min(1., max(0., (t - a) / (b - a)))) ** 2
# When each part starts to go round and how long it takes, in seconds: eyes, head, then the spine from the hips to the neck, then the tail.
# low: how the tail hangs on its way round, clear of his head, and when it goes down and comes back up.
# steps: (leaves the ground, lands, where), for each foot, seen from the front of the page. END is where that foot belongs once he faces the other way.
END = None
TURNS = dict(
    about=dict(end=.98, half=.42, pose="stood", front=None, eyes=(0, .40), head=(.03, .54), spine=[(.14, .60), (.12, .59), (.10, .58), (.08, .57), (.06, .56)], tail=(.14, .62), dip=4, nod=5,
        low=((-8, 8, 16, 26), (.04, .34), (.52, .98)), up=9, steps=dict(f1=[(.08, .22, 112), (.36, .50, END)], f2=[(.18, .34, END)], b2=[(.24, .38, 150), (.46, .60, END)], b1=[(.30, .46, 122), (.55, .70, END)])),
    turn=dict(end=1.12, half=.62, pose="sit", front="front", eyes=(0, .42), head=(.04, .56), spine=[(.26, .64), (.22, .64), (.18, .62), (.13, .60), (.08, .58)], tail=(.30, .74), dip=-3, nod=4,
        low=((-3, 2, 8, 16), (.36, .66), (.70, 1.06)), up=6, steps=dict(f1=[(.14, .30, 114), (.46, .62, END)], f2=[(.28, .44, 134), (.60, .74, END)])))
OFF = dict(b1=0, b2=0, f1=3, f2=3)                                    # which end of the spine a leg hangs from

def mirrored(s):
    """The same drawing the other way round. The legs nearest to you become the furthest ones."""
    o = dict(s); flip = lambda v: v * [-1, 1, 1] + [2 * MID, 0, 0]
    o["body"] = flip(s["body"]); o["head"] = s["head"] * [-1, 1] + [2 * MID, 0]; o["ears"] = s["ears"][::-1]
    for a, b in (("f1", "f2"), ("f2", "f1"), ("b1", "b2"), ("b2", "b1")): o[a] = flip(s[b])
    o["tail"] = s["tail"] * np.r_[-1, np.ones(9), -1] + np.r_[2 * MID, np.zeros(10)]; o["hrot"], o["turn"] = -s["hrot"], -s["turn"]; return o

def spin(name, t):
    """Him at any moment of the whole turn, as you see it: facing left at 0, and right at the end."""
    T = TURNS[name]; a, b = S[T["pose"]], S[T["front"] or T["pose"]]; s = but(a); go = lambda k: math.pi * ease((t - k[0]) / k[1]); spine = [go(k) for k in T["spine"]]
    dip = T["dip"] * swell(t, .1, T["end"] - .1); c = np.cos(spine); f = np.sin(spine)
    s["body"] = np.c_[MID + (a["body"][:, 0] - MID) * c, a["body"][:, 1] + (b["body"][:, 1] - a["body"][:, 1]) * f + dip, a["body"][:, 2] + (b["body"][:, 2] - a["body"][:, 2]) * f]
    h, e = go(T["head"]), go(T["eyes"]); s["head"] = A(MID + (a["head"][0] - MID) * math.cos(h), a["head"][1] + (b["head"][1] - a["head"][1]) * math.sin(h) + .6 * dip + T["nod"] * math.sin(h) ** 2)
    s["turn"] = a["turn"] * math.cos(e) * (1 + .35 * math.sin(e)); s["hrot"] = a["hrot"] * math.cos(h) + 5 * math.sin(2 * h) * (1 if h < math.pi / 2 else .6)
    w = go(T["tail"]); hang, down, back = T["low"]; q = smooth((t - down[0]) / (down[1] - down[0])) * (1 - smooth((t - back[0]) / (back[1] - back[0]))); tail = a["tail"].copy(); tail[3:7] += (A(*hang) - tail[3:7]) * q
    tail[0] = MID + (tail[0] - MID) * math.cos(.6 * spine[0] + .4 * w); tail[1] += dip; s["tail"] = np.r_[tail, math.cos(w)]
    line = A(0, .41, .75, 1)[:, None]; bent = lambda leg: a[leg][:, :2] - (a[leg][0, :2] + (a[leg][-1, :2] - a[leg][0, :2]) * line)                # how far a leg is from straight
    for leg, other in (("f1", "f2"), ("f2", "f1"), ("b1", "b2"), ("b2", "b1")):
        k = spine[OFF[leg]]; c_ = math.cos(k); m = (1 - c_) / 2; side = 1 if leg[1] == "1" else -1; own = a[leg] * (1 - m) + a[other] * m           # by the end, the leg nearest to you is the furthest one
        if leg not in T["steps"]: s[leg] = np.c_[MID + (own[:, 0] - MID) * c_ + 9 * side * math.sin(k), own[:, 1:]]; continue                      # sitting, its back legs are tucked in under it
        x, up = float(a[leg][-1, 0]), 0.
        for lift_, land, to in T["steps"][leg]:
            if t <= lift_: break
            v = min(1., (t - lift_) / (land - lift_)); to = 2 * MID - float(a[other][-1, 0]) if to is END else to; up = T["up"] * math.sin(math.pi * v) ** .9 if v < 1 else 0.; x += (to - x) * smooth(v)
        top, foot = A(MID + (own[0, 0] - MID) * c_ + 9 * side * math.sin(k), own[0, 1] + dip), A(x, own[-1, 1] - up)
        s[leg] = np.c_[top + (foot - top) * line + (bent(leg) * (1 - m) + bent(other) * m) * [c_, 1], own[:, 2]]
    s["crease"] = a["crease"] + (A(14, 7, 22) - a["crease"]) * math.sin(spine[2]); return s

def half(name, t):
    """One of the two clips, drawn the way the page wants it: always as if he faces left."""
    k = name.rstrip("2"); return spin(k, t) if k == name else mirrored(spin(k, TURNS[k]["half"] + t))
def spans(): return {n + s: (T["half"] if not s else round(T["end"] - T["half"], 4)) for n, T in TURNS.items() for s in ("", "2")}

def pins(s_, side):
    """Where the outline's points go: the paws in the order you meet them, whichever way he is facing at that moment."""
    s = dict(s_, tail=s_["tail"][:10]); first = near_pins(s)[:2] if side == "near" else far_pins(s)[:1]
    if side == "near": end, way = plush.brush_tip(s_["tail"]); first.append(end + way * s_["tail"][9])
    toe_ = lambda v: v[-1, :2] + A(0, v[-1, 2]); n = "1" if side == "near" else "2"; right, left = sorted((toe_(s["b" + n]), toe_(s["f" + n])), key=lambda p: -p[0]); return first + [right, left]
