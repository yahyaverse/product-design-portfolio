"""Lay the round 1 drawings out as canvas artboards. Usage: build_boards.py <canvas root> <first-pass cats.json>"""
import json, sys, datetime
from pathlib import Path
root = Path(sys.argv[1]) / "project"; here = Path(__file__).parent
new, old = json.loads((here / "cats.json").read_text()), json.loads(Path(sys.argv[2]).read_text())
FONT = "Inter, 'Helvetica Neue', Arial, sans-serif"
POSES = ["puddle", "asleep", "sitting", "walking", "stretching"]
LABEL = dict(puddle="Puddle, waking up", asleep="Asleep", sitting="Sitting", walking="Walking", stretching="Stretching")
STYLES = [("round", "Round", "Big head, thick curled tail. Wide eyes with pupils that can look around."),
          ("block", "Block", "Squared head and straight tail. Heavy lids, so it looks half asleep even when awake."),
          ("long", "Long", "Small head, thin legs, long neck. Plain yellow eyes with no pupils.")]

def board(name, title, w, h, inner):
    (root / name).write_text(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#0b0b0b}}a:hover{{color:#555555}}
</style>
</helmet>
<div style="width: {w}px; height: {h}px; box-sizing: border-box; padding: 56px; background: #ffffff; color: #0b0b0b; font-family: {FONT}; display: flex; flex-direction: column; gap: 40px">
{inner}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
''')

def cell(d, px, vw=294, y0=-10, y1=256, line=True, alt=""):
    x0, _, x1, _ = d["box"]; L = (x0 + x1) / 2 - vw / 2
    g = f'<path d="M{L:.1f} 200.5H{L+vw:.1f}" stroke="#d4d4d4" stroke-width="1"/>' if line else ""
    return (f'<svg role="img" aria-label="{alt}" viewBox="{L:.1f} {y0} {vw} {y1-y0}" width="{px}" height="{px*(y1-y0)/vw:.0f}" style="display: block">{g}{d["svg"]}</svg>')

def heading(t, s):
    return (f'<div style="display: flex; flex-direction: column; gap: 8px"><h1 style="margin: 0; font-size: 32px; line-height: 1.15; font-weight: 600; letter-spacing: -0.02em">{t}</h1>'
            f'<p style="margin: 0; font-size: 17px; line-height: 1.5; color: #555555">{s}</p></div>')

# 1. comparison sheet
rows = ""
for k, n, note in STYLES:
    cells = "".join(f'<div style="width: 250px">{cell(new[k][p], 250, alt=f"{n} cat, {LABEL[p].lower()}")}</div>' for p in POSES)
    rows += (f'<div style="display: flex; align-items: flex-start"><div style="width: 238px; box-sizing: border-box; padding: 72px 28px 0 0; display: flex; flex-direction: column; gap: 8px">'
             f'<h2 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.01em">{n}</h2><p style="margin: 0; font-size: 15px; line-height: 1.5; color: #555555">{note}</p></div>{cells}</div>')
labels = '<div style="display: flex; padding-left: 238px">' + "".join(f'<div style="width: 250px; text-align: center; font-size: 15px; color: #555555">{LABEL[p]}</div>' for p in POSES) + "</div>"
board("Main.dc.html", "Three silhouettes, five poses", 1600, 1010,
      heading("Three silhouettes, five poses", "Solid black, yellow eyes, no shading. Every pose has to read from its outline alone.")
      + f'<div style="display: flex; flex-direction: column; gap: 20px">{labels}{rows}</div>')

# 2. life size: sitting cat is exactly three 26px lines (78px) tall
def life(k, pose):
    d = new[k][pose]; s = 78 / (200 - new[k]["sitting"]["box"][1]); x0, y0, x1, y1 = d["box"]
    w, h = x1 - x0 + 2, max(y1, 200) - y0 + 2
    drop = (max(y1, 200) - 200) * s
    return (f'<svg aria-hidden="true" viewBox="{x0-1:.1f} {y0-1:.1f} {w:.1f} {h:.1f}" width="{w*s:.1f}" height="{h*s:.1f}" style="display: block; flex: none; margin-bottom: {-drop:.1f}px">{d["svg"]}</svg>')
T = "margin: 0; font-size: 16px; line-height: 26px"
def item(a, b, last=False):
    return f'<div style="display: flex; justify-content: space-between; border-top: 1px solid #d4d4d4; padding: 11px 0; font-size: 16px; line-height: 26px"><span>{a}</span><span style="color: #666666">{b}</span></div>'
cols = ""
for k, n, _ in STYLES:
    cols += (f'<div style="width: 440px; display: flex; flex-direction: column"><p style="margin: 0 0 32px; font-size: 15px; color: #555555">{n}</p>'
             f'<div style="display: flex; align-items: center; gap: 24px">{life(k,"sitting")}<p style="{T}">These three lines of body text<br>set the height of the cat<br>when it is sitting down.</p></div>'
             f'<div style="height: 128px; display: flex; align-items: flex-end; justify-content: space-between; padding: 0 12px; position: relative; z-index: 1">{life(k,"stretching")}{life(k,"walking")}</div>{item("[Project one]","[Year]")}'
             f'<div style="height: 88px; border-top: 1px solid #d4d4d4; display: flex; align-items: flex-end; justify-content: space-between; padding: 0 12px 0 140px; position: relative; z-index: 1">{life(k,"asleep")}{life(k,"puddle")}</div>{item("[Project two]","[Year]")}</div>')
board("LifeSize.dc.html", "Life size, three lines of text tall", 1520, 700,
      heading("Life size, three lines of text tall", "View at 100% zoom. The text is 16px on 26px lines, so the sitting cat is 78px tall.")
      + f'<div style="display: flex; justify-content: space-between">{cols}</div>')

# 3. what changed inside the round
PAIRS = [("round", "sitting", "Ears", "The ears stuck out past the head and left bumps. Now they grow out of it."),
         ("round", "asleep", "Sleeping tail", "A raised stub looked like a second head. Now the tail lies flat and curls at the tip."),
         ("long", "stretching", "Back legs", "The legs merged into one block. Spreading them brings back the gap.")]
rows = '<div style="display: flex; padding-left: 300px; font-size: 15px; color: #555555"><div style="width: 330px; text-align: center">First pass</div><div style="width: 330px; text-align: center">Refined</div></div>'
for k, p, t, note in PAIRS:
    rows += (f'<div style="display: flex; align-items: flex-start"><div style="width: 300px; box-sizing: border-box; padding: 80px 40px 0 0; display: flex; flex-direction: column; gap: 8px"><h2 style="margin: 0; font-size: 20px; font-weight: 600">{t}</h2>'
             f'<p style="margin: 0; font-size: 15px; line-height: 1.5; color: #555555">{note}</p></div>'
             + "".join(f'<div style="width: 330px">{cell(s[k][p], 330, y0=-24, y1=212, alt=f"{t}, {a}")}</div>' for s, a in ((old, "first pass"), (new, "refined"))) + '</div>')
board("Refinements.dc.html", "What changed in this round", 1072, 1090,
      heading("What changed in this round", "Three fixes made between the first pass and the sheet.") + f'<div style="display: flex; flex-direction: column; gap: 16px">{rows}</div>')

B = {"Main.dc.html": (0, 0, 1600, 1010, "Silhouettes"), "LifeSize.dc.html": (0, 1210, 1520, 700, "Life size"), "Refinements.dc.html": (1680, 0, 1072, 1090, "Refinements")}
idx = {"v": 3, "createdOnFiles": {"v": 1, "at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}, "title": "Black cat character",
       "launch": {"view": "canvas"}, "pages": [], "boards": {k: dict(x=x, y=y, w=w, h=h, title=t) for k, (x, y, w, h, t) in B.items()}, "order": list(B),
       "notes": {"round1": {"x": 0, "y": -240, "text": "Round 1: finding the silhouette", "kind": "title1", "maxW": 2752}}, "designSystems": []}
(root / "canvas.json").write_text(json.dumps(idx, indent=1))
