"""Still pictures for the black cat case study (black-cat.html), drawn again from each round's own scripts.

Needs numpy, shapely and scipy. Run from anywhere:  python cat-character/case-study/stills.py
Writes SVG files to black-cat/stills/ and the old walk to black-cat/old-walk.js.
"""
import importlib.util, json, re, subprocess, sys
from pathlib import Path
CAT = Path(__file__).resolve().parent.parent / "cat"; SITE = CAT.parent.parent / "black-cat"; OUT = SITE / "stills"
LINE = "#c9cac7"
wrap = lambda inner, box: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str, box))}">{inner}</svg>'
rule = lambda y, x0, x1, w=2: f'<path d="M{x0} {y}H{x1}" stroke="{LINE}" stroke-width="{w}"/>'
def slim(s): return re.sub(r"\d+\.\d+", lambda m: f"{float(m[0]):.1f}".rstrip("0").rstrip("."), s)
def save(name, inner, box): (OUT / f"{name}.svg").write_text(slim(wrap(inner, box)))

def centred(svg):
    """Slide a cat sideways so it sits in the middle of a 300-wide picture."""
    xs = [float(x) for d in re.findall(r' d="([^"]+)"', svg.split("<g")[0]) for x, _ in re.findall(r"(-?[\d.]+)[ ,](-?[\d.]+)", d)]
    return rule(200, 0, 300) + f'<g transform="translate({150 - (min(xs) + max(xs)) / 2:.1f} 0)">{svg}</g>'

def round_1_and_2():
    sys.path.insert(0, str(CAT / "round-02")); from rig import S, svg
    cats = json.loads((CAT / "round-01" / "cats.json").read_text())
    for k in ("round", "block", "long"): save(f"style-{k}", centred(cats[k]["sitting"]["svg"]), (0, -10, 300, 230))
    save("style-pick", centred(svg(S["sit"], -1.5)), (0, -10, 300, 230))

def round_5():
    sys.path[:0] = [str(CAT / "round-05")]; from climb import C, H; from body import near, far, INK; from rig import eyes_svg; import shapely
    P = lambda g: "".join("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in shapely.get_coordinates(shapely.simplify(q.exterior, .1))[:-1]) + "Z" for q in getattr(g, "geoms", [g]))
    picks = (("lookup", -6.5, (-.4, -1)), ("hang", 7.6, (0, 0)), ("belly", 3, (-.8, -.2)), ("settle", -6.5, (-1, 0)))
    for i, (n, lid, look) in enumerate(picks, 1):
        save(f"climb-{i}", rule(201, 0, 330, 2.4) + rule(201 - H, 0, 330, 2.4) + f'<g transform="translate(20 0)"><path d="{P(far(C[n]))}{P(near(C[n]))}" fill="{INK}"/>{eyes_svg(C[n], lid, look)}</g>', (0, -200, 330, 420))

def round_6():
    sys.path[:0] = [str(CAT / "round-06")]; from body import near, far, walk; from rig import eyes_svg; import shapely
    P = lambda g: "".join("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in shapely.get_coordinates(shapely.simplify(q.exterior, .25))[:-1]) + "Z" for q in getattr(g, "geoms", [g]))
    frames = [[P(far(s)) + P(near(s)), eyes_svg(s, -1.5, (-.6, 0))] for s in (walk(i / 30) for i in range(30))]
    (SITE / "old-walk.js").write_text("// The round 6 walk, one stride in 30 drawings. Made by cat-character/case-study/stills.py.\nwindow.OLD_WALK = " + slim(json.dumps(frames)) + ";\n")

def round_7():
    sys.path[:0] = [str(CAT / "round-07")]; from shape_options import OPTIONS, vary; from plush import svg, walk
    for i, (_, kw) in enumerate(OPTIONS, 1): save(f"shape-{i}", rule(200.6, 0, 270) + f'<g transform="translate(8 0)">{svg(vary(walk(.2), **kw), "sleepy")}</g>', (0, -22, 270, 236))

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    if len(sys.argv) > 1: globals()[sys.argv[1]]()
    else:       # every round has its own body.py, so each one runs by itself
        for part in ("round_1_and_2", "round_5", "round_6", "round_7"): subprocess.run([sys.executable, "-B", __file__, part], check=True)
