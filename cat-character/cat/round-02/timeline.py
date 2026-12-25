"""The wake-up loop. Every group of parts has its own keys, so the head leads and the tail follows."""
import numpy as np
from rig import S, LID

END = 12.0
SWAY = 7.8
MAIN = [(0, "puddle"), (.9, "puddle"), (1.35, "peek"), (2.5, "peek"), (2.95, "ears"), (3.5, "ears"), (4.1, "tall"), (4.6, "sit"),
        (5.1, "sit"), (5.5, "curious"), (6.4, "curious"), (6.8, "sit"), (7.0, "sit"), (7.35, "lift"), (7.8, "stretch"), (8.8, "stretch"),
        (9.2, "sink"), (9.6, "asleep"), (10.7, "asleep"), (11.2, "melt"), (11.6, "puddle"), (END, "puddle")]
LAG = dict(head=-.03, rot=-.03, eyes=-.03, skull=-.03, ears=0, body=0, haunch=.02, hsize=.02, b1=0, b2=.04, f1=0, f2=.05, tail=.1)
LIDS = [(0, "none"), (1.15, "none"), (1.4, "drowsy"), (1.6, "sleepy"), (1.95, "sleepy"), (2.0, "shut"), (2.08, "shut"), (2.16, "sleepy"),
        (5.1, "sleepy"), (5.35, "curious"), (5.9, "curious"), (5.95, "shut"), (6.03, "shut"), (6.12, "curious"), (6.5, "curious"), (6.8, "sleepy"),
        (7.1, "sleepy"), (7.4, "shut"), (11.05, "shut"), (11.2, "none"), (END, "none")]
LOOK = [(0, (0, 0)), (1.6, (0, 0)), (1.72, (-1, 0)), (1.95, (-1, 0)), (2.16, (1, 0)), (2.45, (1, 0)), (2.7, (0, 0)), (3.4, (0, -.2)), (4.6, (0, 0)),
        (5.2, (0, 0)), (5.4, (.9, -.5)), (6.4, (.9, -.5)), (6.7, (0, 0)), (END, (0, 0))]


def pchip(ts, ys, t):
    """Smooth through the keys, still at every hold, never overshooting a pose."""
    ts, ys = np.array(ts, float), np.array(ys, float)
    if t <= ts[0]: return ys[0]
    if t >= ts[-1]: return ys[-1]
    h = np.diff(ts).reshape(-1, *[1] * (ys.ndim - 1)); d = np.diff(ys, axis=0) / h
    m = np.zeros_like(ys)
    same = d[:-1] * d[1:] > 0
    w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
    with np.errstate(all="ignore"):
        m[1:-1] = np.where(same, (w1 + w2) / (w1 / d[:-1] + w2 / d[1:]), 0)
    i = np.searchsorted(ts, t) - 1; H = ts[i + 1] - ts[i]; u = (t - ts[i]) / H
    return ys[i] * (2*u**3 - 3*u**2 + 1) + m[i] * H * (u**3 - 2*u**2 + u) + ys[i+1] * (3*u**2 - 2*u**3) + m[i+1] * H * (u**3 - u**2)


def at(t):
    ts = [k[0] for k in MAIN]
    st = {c: pchip(ts, [S[n][c] for _, n in MAIN], t - lag) for c, lag in LAG.items()}
    # life in the holds: a slow breath in the puddle and a tail sway in the stretch
    st["hsize"] = st["hsize"] + np.array([1.5, .8]) * np.sin(2 * np.pi * t * 4 / END)
    if SWAY < t < SWAY + 1.05:
        w = np.sin(np.pi * (t - SWAY) / 1.05) ** 2 * np.sin(2 * np.pi * (t - SWAY) / .7)
        st["tail"] = st["tail"] + np.outer(np.array([0, .15, .4, .7, 1, 1.1]), [7, 0, 0]) * w
    lid = float(pchip([a for a, _ in LIDS], [LID[b] for _, b in LIDS], t))
    look = pchip([a for a, _ in LOOK], [b for _, b in LOOK], t)
    return st, lid, look
