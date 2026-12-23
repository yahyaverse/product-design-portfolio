"""Round 5 boards: what changed and why, plus a player with held drawings.
Usage: build_boards.py <canvas root> <live canvas.json> <recording from record.js>"""
import importlib.util, json, re, sys
from pathlib import Path
import numpy as np, shapely
HERE = Path(__file__).parent
sys.path[:0] = [str(HERE.parent / "round-04"), str(HERE.parent / "round-02")]
sp = importlib.util.spec_from_file_location("boards4", HERE.parent / "round-04" / "build_boards.py"); b4 = importlib.util.module_from_spec(sp); sp.loader.exec_module(b4)
from body import *
from climb import C, H, walk, UP_PHASE
root = Path(sys.argv[1]) / "project"; REC = json.loads(Path(sys.argv[3]).read_text())
board, heading, FONT, G = b4.board, b4.heading, b4.FONT, b4.G
LINE, FARC = "#c4c4c4", "#a8a8a8"
from rig import eyes_svg
P_ = lambda g: "".join("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in shapely.get_coordinates(shapely.simplify(q.exterior, .12))[:-1]) + "Z" for q in getattr(g, "geoms", [g]) if not q.is_empty)

def cat5(s, lid=-1.5, look=(-.6, 0), tint=False):
    return f'<path d="{P_(far(s))}" fill="{FARC if tint else INK}"/><path d="{P_(near(s))}" fill="{INK}"/>' + eyes_svg(s, lid, look)
def art(inner, alt, box, w):
    x, y, bw, bh = box
    return f'<svg role="img" aria-label="{alt}" viewBox="{x} {y} {bw} {bh}" width="{w}" height="{bh*w/bw:.0f}" style="display: block">{inner}</svg>'
rule = lambda y, x0, x1: f'<path d="M{x0} {y}H{x1}" stroke="{LINE}" stroke-width="{1/K/1.6:.2f}"/>'
def cell(note, picture, w):
    return f'<div style="width: {w}px; display: flex; flex-direction: column; gap: 16px"><div style="font-size: 15px; line-height: 1.5; color: {G}">{note}</div>{picture}</div>'

CW = 724
# legs: round 4 and round 5 through half a stride
def legs_before():
    m = b4; cyc = m.STRIDE * m.K / ((m.PX[0][1] - m.PX[1][1]) / m.PX[1][0]); out = ""
    for i in range(5):
        st, lid, look, _, _ = sys.modules["scene"].at(1.9 + cyc * i / 5); out += f'<g transform="translate({270*i} 0)">{b4.svg(st, lid, look)}</g>'
    return art(rule(201, 0, 1350) + out, "Round 4 walk in five poses", (0, 6, 1350, 200), CW)
def legs_after():
    return art(rule(201, 0, 1350) + "".join(f'<g transform="translate({270*i} 0)">{cat5(walk(.04 + i / 5), tint=True)}</g>' for i in range(5)), "Round 5 walk in five poses, far legs in grey", (0, 6, 1350, 200), CW)
def leap():
    S4, out = b4.S, ""
    for i, (n, up) in enumerate((("crouch", 0), ("launch", .3), ("air", 1.12), ("touch", 1), ("squash", 1))): out += f'<g transform="translate({318*i+20} {-212*up:.0f})">{b4.svg(S4[n], -6.5, (-.7, -.5))}</g>'
    return art(rule(201, 0, 1590) + rule(-11, 0, 1590) + out, "Round 4 leap in five poses", (0, -215, 1590, 420), CW)
def climb():
    picks = (("lookup", -6.5, (-.4, -1)), ("rear", -11, (-.4, -.9)), ("hang", 7.6, (0, 0)), ("belly", 3, (-.8, -.2)), ("settle", -6.5, (-1, 0)))
    return art(rule(201, 0, 1590) + rule(201 - H, 0, 1590) + "".join(f'<g transform="translate({318*i} 0)">{cat5(C[n], l, k)}</g>' for i, (n, l, k) in enumerate(picks)), "Round 5 climb in five poses", (0, -215, 1590, 420), CW)

# weight: straight from the recording, before a flat line, after the page's own bent line
F = REC["frames"]; top, low = REC["top"], REC["low"]
def smooth_ring(r, m=4):
    """The same curve the page draws through its points."""
    p = np.array(r, float); a, b = np.roll(p, 1, 0), np.roll(p, -1, 0); lean = b - a; lean /= np.maximum(np.hypot(*lean.T), 1e-6)[:, None] * 3
    h = np.hypot(*(b - p).T)[:, None]; c1, c2 = p + lean * h, b - np.roll(lean, -1, 0) * h
    return np.concatenate([p * (1-u)**3 + c1 * 3*u*(1-u)**2 + c2 * 3*u*u*(1-u) + b * u**3 for u in np.arange(m) / m], 1).reshape(-1, 2)
def union(f, tol=.07):
    x, y = f["at"]; g = shapely.union_all([shapely.make_valid(shapely.Polygon(smooth_ring(r) * K + [x, y])) for r in f["rings"] if len(r) > 3])
    g = max(getattr(g, "geoms", [g]), key=lambda q: q.area); return shapely.simplify(shapely.Polygon(g.exterior, [h for h in g.interiors if shapely.Polygon(h).area > 1.2]), tol)
def P2(g, n=1): return "".join("M" + "L".join(f"{x:.{n}f} {y:.{n}f}" for x, y in np.array(r.coords)[:-1]) + "Z" for r in [g.exterior, *g.interiors])
def face(f):
    e, (d, shut, cx, cy) = f["face"], f["eye"]; x, y = f["at"]
    one = f'<path d="{d}" fill="{"none" if shut else EYE}" stroke="{EYE if shut else "none"}" stroke-width="2.8" stroke-linecap="round"/>' + ("" if shut else f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="5.2" fill="{INK}"/>')
    return f'<g transform="translate({x + e[0]*K:.2f} {y + e[1]*K:.2f}) rotate({e[2]:.1f}) scale({e[3]*K:.4f})">' + "".join(f'<g transform="translate({q} 0)">{one}</g>' for q in (-17, 17)) + "</g>"
TXT = f'font-family="{FONT}" fill="{INK}" font-size="22" font-weight="500"'
def words(f=None):
    return f'<g {TXT} text-anchor="middle">' + "".join(f'<text x="{x+w/2:.1f}" y="{top-7 + (f["dy"][i] if f else 0):.2f}">{c}</text>' for i, (c, x, w) in enumerate(REC["xs"]) if c.strip()) + "</g>"
def rest_before():
    s = b4.S["sit"]; return art(f'<path d="M0 {top+.5}H400" stroke="{LINE}"/>{words()}<g transform="translate({REC["edge"]-17.4} {top+.5-200*K}) scale({K})">{b4.svg(s, -1.5)}</g>', "Round 4: sitting on a straight line", (96, top - 84, 240, 100), CW)
def rest_after():
    f = F[-1]; return art(f'<path d="{f["cords"][0]}" fill="none" stroke="{LINE}"/>{words(f)}<path d="{P2(union(f, .01), 2)}" fill="{INK}"/>{face(f)}', "Round 5: the line and the last letters sink under the cat", (96, top - 84, 240, 100), CW)

# pace: speed over the ground, measured from the recording
def pace():
    k = [i for i, f in enumerate(F) if f["clip"] in ("setoff", "walk")]; x = np.array([F[i]["at"][0] for i in k]); clip = [F[i]["clip"] for i in k]
    v = np.where(np.array(clip[1:]) == "walk", -np.diff(x) * 60, 0); v = np.where(np.abs(v) > 140, 0, v); v = np.r_[v, np.linspace(v[-1], 0, 8)[1:]]; return np.convolve(np.r_[v[:1], v, v[-1:]], np.ones(3) / 3, "valid")
def chart(v, note, alt, marks):
    sx, sy, X, Y = 100, 1.15, 62, 150; n = len(v)
    g = "".join(f'<path d="M{X} {Y-s*sy:.1f}H700" stroke="{"#0b0b0b" if s == 0 else "#e2e2e2"}"/><text x="{X-10}" y="{Y-s*sy+5:.1f}" text-anchor="end" font-size="13" fill="{G}">{s}</text>' for s in (0, 50, 100))
    g += "".join(f'<text x="{X+s*sx}" y="{Y+20}" text-anchor="middle" font-size="13" fill="{G}">{s}s</text>' for s in range(0, 7))
    g += f'<path d="M' + "L".join(f"{X+i/60*sx:.1f} {Y-max(0,a)*sy:.1f}" for i, a in enumerate(v)) + f'" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    g += "".join(f'<text x="{X+t*sx:.0f}" y="{Y-s*sy:.0f}" text-anchor="{an}" font-size="14" fill="{INK}">{w}</text>' for t, s, w, an in marks)
    return art(f'<g font-family="{FONT}">{g}</g>', alt, (0, 0, CW, 178), CW)

CLS = "// One outline per frame at 60 frames a second, recorded from the homepage by record.js.\n// Held drawings show every fifth frame while the cat walks and climbs.\n"
def player():
    shapes, frames, cords = {}, [], {}
    for f in F:
        i = shapes.setdefault(P2(union(f, .12)), len(shapes)); e, y = f["face"], f["at"]
        c = tuple(re.sub(r"(\d+\.\d)\d", r"\1", d) for d in f["cords"]); j = cords.setdefault(c, len(cords))
        frames.append([i, *(round(v, 2) for v in (y[0] + e[0]*K, y[1] + e[1]*K, e[2], e[3]*K)), f["eye"][0].replace("0000", ""), f["eye"][1], round(f["eye"][2], 2), round(f["eye"][3], 2), j, 1 if f["clip"] in ("setoff", "walk", "clamber") else 0, [round(v, 1) for v in f["dy"][-5:]]])
    J = lambda v: json.dumps(v, separators=(",", ":")); START = next(i for i, f in enumerate(F) if f["clip"] == "clamber") + 160; f = F[START]; W = 544
    e = f["face"]; x, y = f["at"]; n = len(REC["xs"])
    still = (f'<path data-c="0" d="{f["cords"][0]}" fill="none" stroke="{LINE}"/><path data-c="1" d="{f["cords"][1]}" fill="none" stroke="{LINE}"/>'
        + f'<g {TXT} text-anchor="middle">' + "".join(f'<text {"data-l=%s" % json.dumps(str(i-n+5)) if i >= n-5 else ""} x="{a+w/2:.1f}" y="{top-7}">{c}</text>' for i, (c, a, w) in enumerate(REC["xs"]) if c.strip()) + "</g>"
        + f'<text x="0" y="{top+42}" font-family="{FONT}" fill="{INK}" font-size="16" font-weight="500">A black cat</text><text x="0" y="{top+68}" font-family="{FONT}" fill="#666666" font-size="16">Designing the one asleep here.</text>'
        + f'<path data-body="" d="{P2(union(f))}" fill="{INK}"/>' + face(f).replace("<g transform", '<g data-face="" transform', 1))
    live = lambda k, px: f'<svg ref="{{{{ svg{k} }}}}" role="img" aria-label="The cat gets up, wanders, stops, hurries, climbs up a line and sits by the heading" viewBox="0 {top-78:.0f} {W} 188" width="{px}" height="{px*188/W:.1f}" style="display: block; flex: none; overflow: visible">{still}</svg>'
    cls = (CLS + "const SHAPES = " + J(list(shapes)) + ";\nconst CORDS = " + J(list(cords)) + ";\nconst FRAMES = " + J(frames) + ";\n" + b4.CLS[b4.CLS.index("class Component"):b4.CLS.index("draw() {")] % START)
    cls = cls.replace("slow: false };", "slow: false, held: false };").replace("this.seek = ", "this.hold = () => { this.setState((s) => ({ held: !s.held })); this.shown = -1; };\nthis.seek = ").replace("%%", "%")
    cls += """draw() {
let n = Math.floor(this.f);
if (this.range) this.range.value = n;
if (this.state.held && FRAMES[n][10]) n -= n % 5;
if (n === this.shown) return;
this.shown = n;
const [i, x, y, rot, k, eye, shut, cx, cy, c, , dy] = FRAMES[n];
for (const svg of Object.values(this.svgs)) {
if (!svg) continue;
svg.querySelector('[data-body]').setAttribute('d', SHAPES[i]);
svg.querySelectorAll('[data-c]').forEach((p) => p.setAttribute('d', CORDS[c][+p.getAttribute('data-c')]));
svg.querySelectorAll('[data-l]').forEach((t) => t.setAttribute('transform', `translate(0 ${dy[+t.getAttribute('data-l')]})`));
const face = svg.querySelector('[data-face]');
face.setAttribute('transform', `translate(${x} ${y}) rotate(${rot}) scale(${k})`);
for (const one of face.children) {
const [p, c] = one.children;
p.setAttribute('d', eye); p.setAttribute('fill', shut ? 'none' : '#ffd21f'); p.setAttribute('stroke', shut ? '#ffd21f' : 'none');
if (c) { c.setAttribute('visibility', shut ? 'hidden' : 'inherit'); c.setAttribute('cx', cx); c.setAttribute('cy', cy); }
}
}
}
renderVals() {
return { ...this.refs_, toggle: this.toggle, slow: this.slow, hold: this.hold, seek: this.seek, isSlow: this.state.slow, isHeld: this.state.held, playLabel: this.state.playing ? 'Pause' : 'Play', slowLabel: this.state.slow ? 'Full speed' : 'Slow motion', heldLabel: this.state.held ? 'Show smooth' : 'Show held drawings' };
}
}"""
    BTN = "height: 44px; padding: 0 20px; border: 1px solid #0b0b0b; border-radius: 22px; font: inherit; font-size: 15px; cursor: pointer"
    btn = lambda act, lab, w, dark="", pressed="": f'<button type="button" onClick="{{{{ {act} }}}}" {pressed} style="{BTN}; width: {w}px; {"background: #0b0b0b; color: #ffffff" if dark else "background: #ffffff; color: #0b0b0b"}">{{{{ {lab} }}}}</button>'
    inner = (heading("The new climb", "Recorded from the homepage. Try the held drawings: the same movement, shown 12 times a second.") + live("A", 968)
        + f'<div style="display: flex; align-items: center; gap: 16px">{btn("toggle", "playLabel", 92, 1)}{btn("slow", "slowLabel", 132, "", chr(97)+"ria-pressed=" + chr(34) + "{{ isSlow }}" + chr(34))}{btn("hold", "heldLabel", 190, "", "aria-pressed=" + chr(34) + "{{ isHeld }}" + chr(34))}'
        + f'<label for="scrub" style="font-size: 15px; color: {G}; margin-left: 16px">Time</label><input id="scrub" ref="{{{{ scrub }}}}" onInput="{{{{ seek }}}}" type="range" min="0" max="{len(frames)-1}" step="1" style="flex: 1; min-width: 0; height: 44px; accent-color: #0b0b0b"></div>'
        + f'<div style="display: flex; flex-direction: column; gap: 4px"><p style="margin: 0; font-size: 15px; color: {G}">At life size</p>{live("B", W)}</div>')
    board("Climb.dc.html", "The new climb", 1080, 900, inner, cls); return len(frames), len(shapes)

def main():
    v = pace(); s = sys.modules["scene"]; old = np.r_[np.linspace(0, 42, 30), np.full(177, 42.), np.linspace(42, 0, 30)]
    walkt = [i for i, a in enumerate(v) if a > 60]; stop = [i for i, a in enumerate(v) if a < 1 and 100 < i < walkt[0]]; print("top speed %.0f px/s, stopped %.2fs" % (v.max(), len(stop) / 60))
    rows = [("Legs", "Four legs fused into one shape. They merged as they crossed.", "Near and far legs are separate shapes, tinted here to show it. Each has real joints and a paw.", legs_before(), legs_after()),
        ("Getting up", "One leap, with 0.7 seconds in the air.", "It looks, reaches, hangs there and blinks, then heaves itself over. It never leaves the page.", leap(), climb()),
        ("Weight", "The line stayed straight. The cat could have been a sticker.", "The line dips 3px and stays down. The nearest letters sink with it.", rest_before(), rest_after()),
        ("Pace", "One speed all the way, in px a second.", "It dawdles, stops with a paw in the air, then hurries. The timing changes every visit.", chart(old, "", "Constant walking speed of 42 pixels a second", [(3.4, 52, "42 px a second", "middle")]),
         chart(v, "", "Walking speed: slow, stopped, then fast", [(1.75, 46, "Dawdle", "middle"), ((stop[0] + stop[-1]) / 120, 8, "Stop", "middle"), (int(np.argmax(v)) / 60 + .3, 108, "Hurry", "middle")]))]
    body = f'<div style="display: flex; gap: 40px; font-size: 20px; font-weight: 600"><div style="width: {CW}px">Round 4</div><div style="width: {CW}px">Round 5</div></div>'
    for n, a, b, x, y in rows:
        body += f'<div style="border-top: 1px solid #0b0b0b; padding-top: 16px; display: flex; flex-direction: column; gap: 4px"><h2 style="margin: 0; font-size: 15px; line-height: 1.5; font-weight: 600">{n}</h2><div style="display: flex; gap: 40px">{cell(a, x, CW)}{cell(b, y, CW)}</div></div>'
    BH = 1484
    board("Rework.dc.html", "What the rework changed", 1600, BH, heading("Giving the cat weight", "Four lessons from watching the bear on lovefrom.com, applied to the cat. Every drawing here is the cat’s own.") + f'<div style="display: flex; flex-direction: column; gap: 32px">{body}</div>')
    n, m = player()
    idx = json.loads(Path(sys.argv[2]).read_text()); Y = 9470
    idx["boards"].update({"Rework.dc.html": dict(x=0, y=Y, w=1600, h=BH, title="Rework: before and after"), "Climb.dc.html": dict(x=1680, y=Y, w=1080, h=900, title="Rework: the climb", is_interactive=True)})
    idx["order"] += [k for k in ("Rework.dc.html", "Climb.dc.html") if k not in idx["order"]]
    idx["notes"]["round5"] = {"x": 0, "y": Y - 240, "text": "Round 5: giving the cat weight", "kind": "title1", "maxW": 2760}
    (root / "canvas.json").write_text(json.dumps(idx, indent=1)); print(n, "frames", m, "outlines", (root / "Climb.dc.html").stat().st_size // 1024, "KB,", (root / "Rework.dc.html").stat().st_size // 1024, "KB")

if __name__ == "__main__": main()
