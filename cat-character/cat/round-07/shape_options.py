"""One change at a time to the round 7 cat, so its proportions can be judged side by side. Writes an HTML sheet.
Usage: shape_options.py <out.html>"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from plush import *

def vary(s, head=1., tail=1., body=1., legs=1., ears=1.):
    s = {k: np.array(v, float) if isinstance(v, np.ndarray) else v for k, v in s.items()}; up = (legs - 1) * 62                       # longer legs lift everything above them
    s["hsize"] *= head; s["ears"] = s["ears"] * ears; s["tail"][7:] *= tail; s["body"][:, 2] *= body
    grow = max(0, tail - 1) * 60 + max(0, body - 1) * 100; s["tail"][0] += grow; s["tail"][2] += grow * .9                          # room for the curl to stay open
    s["body"][:, 1] -= up
    s["head"][1] -= up + (head - 1) * 14; s["tail"][1] -= up
    for k in ("b1", "b2", "f1", "f2"): s[k][:, 1] -= up * np.clip((193 - s[k][:, 1]) / 62, 0, 1); s[k][:-1, 2] *= 1 - (legs - 1) * .25
    return s

OPTIONS = (("As it is now", {}), ("Smaller head", dict(head=.86)), ("Bigger head", dict(head=1.16)), ("Longer legs", dict(legs=1.28)),
           ("Thinner tail", dict(tail=.76)), ("Thicker tail", dict(tail=1.25)), ("Slimmer body", dict(body=.88)), ("Rounder body", dict(body=1.12)))
def cell(n, name, kw):
    sit = {k: v for k, v in kw.items() if k != "legs"}
    w = f'<g transform="translate(-6 0)">{svg(vary(walk(.2), **kw), "sleepy")}</g><g transform="translate(212 0)">{svg(vary(P["sit"], **sit), "open")}</g>'
    return f'<div><svg viewBox="0 -20 500 224" width="720" height="323" style="display:block"><path d="M0 200.6H500" stroke="#c4c4c4"/>{w}</svg><p><b>{n}</b>{name}</p></div>'
if __name__ == "__main__":
    Path(sys.argv[1]).write_text('<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:40px 48px;width:1480px;font:400 20px Inter,"Helvetica Neue",Arial,sans-serif;color:#0b0b0b;background:#fff}div.g{display:grid;grid-template-columns:720px 720px;gap:28px 40px}p{margin:12px 0 0}b{display:inline-block;width:32px;font-weight:600}</style><div class="g">'
        + "".join(cell(i + 1, *o) for i, o in enumerate(OPTIONS)) + "</div>")
