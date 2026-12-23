"""Round 6 boards: what changed since round 5, and a player of one trip up and back.
Usage: build_boards.py <canvas root> <live canvas.json> <round 6 recording> <round 5 recording>"""
import importlib.util, json, re, sys
from pathlib import Path
import numpy as np, shapely
HERE = Path(__file__).parent; ROOT, LIVE, REC6, REC5 = sys.argv[1:5]
def load(name, path):
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
# round 5's own drawings, for the "before" side
sys.path.insert(0, str(HERE.parent / "round-05")); sys.argv = ["", ROOT, LIVE, REC5]; b5 = load("boards5", HERE.parent / "round-05" / "build_boards.py")
sys.path.remove(str(HERE.parent / "round-05"))
for m in ("body", "climb"): sys.modules.pop(m, None)
sys.path.insert(0, str(HERE)); from body import *; from leap import *
b4, art, rule, cell, CW, FONT, G, LINE, TXT, eyes_svg = b5.b4, b5.art, b5.rule, b5.cell, b5.CW, b5.FONT, b5.G, b5.LINE, b5.TXT, b5.eyes_svg
root = Path(ROOT) / "project"; REC = json.loads(Path(REC6).read_text()); F6 = REC["frames"]; top, low = REC["top"], REC["low"]
cat6 = lambda s, lid=-1.5, look=(-.6, 0): f'<path d="{b5.P_(far(s))}{b5.P_(near(s))}" fill="{INK}"/>' + eyes_svg(s, lid, look)

# ---- one recorded frame, in the drawing's own units ----
def shape(f, tol):
    g = shapely.union_all([shapely.make_valid(shapely.Polygon(b5.smooth_ring(r))) for r in f["rings"] if len(r) > 3]); g = max(getattr(g, "geoms", [g]), key=lambda q: q.area)
    return b5.P2(shapely.simplify(shapely.Polygon(g.exterior, [h for h in g.interiors if shapely.Polygon(h).area > 6]), tol))
at = lambda f: f'translate({f["at"][0]:.2f} {f["at"][1]:.2f}) scale({f["dir"]*K:.5f} {K:.5f}) translate(-126 -200)'
def eyes(f):
    e, (d, shut, cx, cy) = f["face"], f["eye"]
    one = f'<path d="{d}" fill="{"none" if shut else EYE}" stroke="{EYE if shut else "none"}" stroke-width="2.8" stroke-linecap="round"/><circle cx="{cx:.2f}" cy="{cy:.2f}" r="5.2" fill="{INK}" visibility="{"hidden" if shut else "inherit"}"/>'
    return f'<g transform="translate({e[0]} {e[1]}) rotate({e[2]}) scale({e[3]})">' + "".join(f'<g transform="translate({q} 0)">{one}</g>' for q in (-17, 17)) + "</g>"
cat = lambda f, tol=.12: f'<path d="{shape(f, tol)}" fill="{INK}"/>{eyes(f)}'

# ---- the strips ----
def walk5():
    return art(rule(201, 0, 1350) + "".join(f'<g transform="translate({270*i} 0)">{b5.cat5(b5.walk(.04 + i / 5))}</g>' for i in range(5)), "Round 5 walk in five poses", (0, 6, 1350, 200), CW)
def walk6():
    return art(rule(201, 0, 1350) + "".join(f'<g transform="translate({270*i} 0)">{cat6(walk(.04 + i / 5))}</g>' for i in range(5)), "Round 6 walk in five poses", (0, 6, 1350, 200), CW)
def flight_strip(clip, alt):
    """Equal steps of time from left to right, so the balance point draws a true gravity curve."""
    fs = [f for f in F6 if f["clip"] == clip and "balance" in f]; allf = [f for f in F6 if f["clip"] == clip]; first = allf.index(fs[0]); n = len(fs) - 1; W, gap, left = 1800, 296, 118 if fs[0]["dir"] > 0 else 190; H = (low - top) / K
    pick = [(-1, allf[first - 10])] + [(i, fs[round(n * i / 4)]) for i in range(5)]; out = ""; base = lambda y: 200 - (low - y) / K        # page px to drawing units
    X = lambda i: left + gap * (i + 1)
    curve = "M" + "L".join(f"{X(4 * j / n):.1f} {base(f['balance'][1]):.1f}" for j, f in enumerate(fs))
    dots = "".join(f'<circle cx="{X(i):.1f}" cy="{base(f["balance"][1]):.1f}" r="6" fill="#ffffff"/>' for i, f in pick if i >= 0)
    for i, f in pick:
        mid = X(i) - (0 if i < 0 else (f["balance"][0] - f["at"][0]) / K)
        out += f'<g transform="translate({mid:.1f} {base(f["at"][1]):.1f}) scale({f["dir"]} 1) translate(-126 -200)">{cat(f)}</g>'
    return art(rule(201, 0, W) + rule(201 - H, 0, W) + f'<path d="{curve}" fill="none" stroke="#9a9a9a" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/>' + out + dots, alt, (0, -196, W, 402), CW)
def melt5():
    P5, H = b5.P, 96 / K; rows = (("asleep", 7.6, 1), ("melt", 7.6, 1), ("puddle", 7.6, 1), ("ears", -1.5, 0), ("sit", -1.5, 0))
    return art(rule(201, 0, 1800) + rule(201 - H, 0, 1800) + "".join(f'<g transform="translate({350*i+20} {-H*u:.1f})">{b5.cat5(P5[n], l)}</g>' for i, (n, l, u) in enumerate(rows)), "Round 5: it melts on the heading and rises below", (0, -196, 1800, 402), CW)
def climb5():
    picks = (("lookup", -6.5, (-.4, -1)), ("rear", -11, (-.4, -.9)), ("hang", 7.6, (0, 0)), ("belly", 3, (-.8, -.2)), ("settle", -6.5, (-1, 0))); H = 96 / K
    return art(rule(201, 0, 1800) + rule(201 - H, 0, 1800) + "".join(f'<g transform="translate({350*i+20} 0)">{b5.cat5(b5.C[n], l, k)}</g>' for i, (n, l, k) in enumerate(picks)), "Round 5 climb in five poses", (0, -196, 1800, 402), CW)
words = lambda: f'<g {TXT} text-anchor="middle">' + "".join(f'<text x="{x+w/2:.1f}" y="{top-7}">{c}</text>' for c, x, w in REC["xs"] if c.strip()) + "</g>"
def line6():
    f = next(f for f in F6[::1] if f["clip"] in ("wash", "look") and f["at"][1] < low - 5); return art(f'<path d="M0 {top+.5}H400" stroke="{LINE}"/>{words()}<g transform="{at(f)}">{cat(f, .02)}</g>', "Round 6: the line stays straight", (96, top - 84, 240, 100), CW)

# ---- the player ----
def player():
    f0 = next(i for i, f in enumerate(F6) if f["clip"] == "leapup" and f.get("air", 0) > .3); shapes, frames, eyed = {}, [], {}; W = 544; J = lambda v: json.dumps(v, separators=(",", ":"))
    for f in F6:
        i = shapes.setdefault(shape(f, .22), len(shapes)); j = eyed.setdefault((f["eye"][0].replace("0000", ""), f["eye"][1]), len(eyed))
        frames.append([i, round(f["at"][0], 2), round(f["at"][1], 2), f["dir"], *(round(v, 2) for v in f["face"][:4]), j, round(f["eye"][2], 2), round(f["eye"][3], 2)])
    f = F6[f0]; dots = "".join(f'<circle cx="{g["balance"][0]:.1f}" cy="{g["balance"][1]:.1f}" r="1.3" fill="#a8a8a8"/>' for c in ("leapup", "leapdown") for g in [q for q in F6 if q["clip"] == c and "balance" in q][::2])
    still = (f'<path d="M0 {top+.5}H{W}M0 {low+.5}H{W}" stroke="{LINE}"/>{words()}<text x="0" y="{top+42}" font-family="{FONT}" fill="{INK}" font-size="16" font-weight="500">A black cat</text><text x="0" y="{top+68}" font-family="{FONT}" fill="#666666" font-size="16">Designing the one asleep here.</text>'
        + dots + f'<g data-cat="" transform="{at(f)}">{cat(f, .22)}</g>')
    live = lambda k, px: f'<svg ref="{{{{ svg{k} }}}}" role="img" aria-label="The cat walks, leaps up to the heading, sits, turns around, hops down and walks home" viewBox="0 {top-92:.0f} {W} 202" width="{px}" height="{px*202/W:.1f}" style="display: block; flex: none; overflow: visible">{still}</svg>'
    cls = ("// One outline per frame at 60 frames a second, recorded from the homepage by record.js.\nconst SHAPES = " + J(list(shapes)) + ";\nconst EYES = " + J([list(k) for k in eyed]) + ";\nconst FRAMES = " + J(frames) + ";\n"
        + b4.CLS[b4.CLS.index("class Component"):b4.CLS.index("draw() {")] % f0) + """draw() {
const n = Math.floor(this.f);
if (this.range) this.range.value = n;
if (n === this.shown) return;
this.shown = n;
const [i, x, y, dir, ex, ey, rot, k, e, cx, cy] = FRAMES[n], [eye, shut] = EYES[e];
for (const svg of Object.values(this.svgs)) {
if (!svg) continue;
const cat = svg.querySelector('[data-cat]'), [body, eyes] = cat.children;
cat.setAttribute('transform', `translate(${x} ${y}) scale(${dir * SCALE} ${SCALE}) translate(-126 -200)`);
body.setAttribute('d', SHAPES[i]);
eyes.setAttribute('transform', `translate(${ex} ${ey}) rotate(${rot}) scale(${k})`);
for (const one of eyes.children) {
const [p, c] = one.children;
p.setAttribute('d', eye); p.setAttribute('fill', shut ? 'none' : '#ffd21f'); p.setAttribute('stroke', shut ? '#ffd21f' : 'none');
c.setAttribute('visibility', shut ? 'hidden' : 'inherit'); c.setAttribute('cx', cx); c.setAttribute('cy', cy);
}
}
}
renderVals() {
return { ...this.refs_, toggle: this.toggle, slow: this.slow, seek: this.seek, isSlow: this.state.slow, playLabel: this.state.playing ? 'Pause' : 'Play', slowLabel: this.state.slow ? 'Full speed' : 'Slow motion' };
}
}""".replace("SCALE", f"{K:.5f}")
    BTN = "height: 44px; padding: 0 20px; border: 1px solid #0b0b0b; border-radius: 22px; font: inherit; font-size: 15px; cursor: pointer"
    inner = (b4.heading("There and back", "Recorded from the homepage. The dots follow its balance point through the air, 30 a second.") + live("A", 968)
        + f'<div style="display: flex; align-items: center; gap: 16px"><button type="button" onClick="{{{{ toggle }}}}" style="{BTN}; width: 92px; background: #0b0b0b; color: #ffffff">{{{{ playLabel }}}}</button><button type="button" onClick="{{{{ slow }}}}" aria-pressed="{{{{ isSlow }}}}" style="{BTN}; width: 132px; background: #ffffff; color: #0b0b0b">{{{{ slowLabel }}}}</button>'
        + f'<label for="scrub" style="font-size: 15px; color: {G}; margin-left: 16px">Time</label><input id="scrub" ref="{{{{ scrub }}}}" onInput="{{{{ seek }}}}" type="range" min="0" max="{len(frames)-1}" step="1" style="flex: 1; min-width: 0; height: 44px; accent-color: #0b0b0b"></div>'
        + f'<div style="display: flex; flex-direction: column; gap: 4px"><p style="margin: 0; font-size: 15px; color: {G}">At life size</p>{live("B", W)}</div>')
    b4.board("Leap.dc.html", "There and back", 1080, 930, inner, cls); return len(frames), len(shapes), len(eyed)

def main():
    rows = [("Legs", "Jointed legs with small paws. Up close they looked like boots.", "One soft leg with a round end. The walk keeps its rhythm.", walk5(), walk6()),
        ("Getting up", "It reached, hung there, then heaved itself over the line.", "It leaps. The white dots mark its balance point, an eighth of a second apart.", climb5(), flight_strip("leapup", "Round 6 leap up in six poses, with the balance point tracing a gravity curve")),
        ("Getting home", "It melted, then rose out of a puddle somewhere else.", "It leans out, hops down front feet first, and walks. The puddle happens once, when the page opens.", melt5(), flight_strip("leapdown", "Round 6 hop down in six poses, with the balance point tracing a gravity curve")),
        ("The line", "The line sagged 3px, and the nearest letters sank with it.", "Cats are light. The line stays straight.", b5.rest_after(), line6())]
    body = f'<div style="display: flex; gap: 40px; font-size: 20px; font-weight: 600"><div style="width: {CW}px">Round 5</div><div style="width: {CW}px">Round 6</div></div>'
    for n, a, b, x, y in rows:
        body += f'<div style="border-top: 1px solid #0b0b0b; padding-top: 16px; display: flex; flex-direction: column; gap: 4px"><h2 style="margin: 0; font-size: 15px; line-height: 1.5; font-weight: 600">{n}</h2><div style="display: flex; gap: 40px">{cell(a, x, CW)}{cell(b, y, CW)}</div></div>'
    BH = 1400; b4.board("Light.dc.html", "Soft and light", 1600, BH, b4.heading("Soft and light", "Round 5 gave the cat a bear’s weight. This round gives it back its softness, and its jump.") + f'<div style="display: flex; flex-direction: column; gap: 32px">{body}</div>')
    print(*player(), "frames, outlines, eye shapes")
    idx = json.loads(Path(LIVE).read_text()); Y = 11434
    idx["boards"].update({"Light.dc.html": dict(x=0, y=Y, w=1600, h=BH, title="Soft and light: before and after"), "Leap.dc.html": dict(x=1680, y=Y, w=1080, h=930, title="There and back", is_interactive=True)})
    idx["order"] += [k for k in ("Light.dc.html", "Leap.dc.html") if k not in idx["order"]]
    idx["notes"]["round6"] = {"x": 0, "y": Y - 240, "text": "Round 6: soft and light", "kind": "title1", "maxW": 2760}
    (root / "canvas.json").write_text(json.dumps(idx, indent=1)); print({n: (root / n).stat().st_size // 1024 for n in ("Light.dc.html", "Leap.dc.html")}, "KB")

if __name__ == "__main__": main()
