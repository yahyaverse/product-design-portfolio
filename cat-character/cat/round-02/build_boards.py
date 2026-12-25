"""Round 2 boards. Usage: build_boards.py <canvas root> <live canvas.json>"""
import json, sys
from pathlib import Path
from rig import S, LID, svg, outline, poly, d, eyes_svg, INK, EYE
from timeline import at, END
root = Path(sys.argv[1]) / "project"
FONT = "Inter, 'Helvetica Neue', Arial, sans-serif"
G = "#555555"

def board(name, title, w, h, inner, cls="class Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}", gap=40):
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
<div style="width: {w}px; height: {h}px; box-sizing: border-box; padding: 56px; background: #ffffff; color: #0b0b0b; font-family: {FONT}; display: flex; flex-direction: column; gap: {gap}px">
{inner}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
{cls}
</script>
</body>
</html>
''')

def heading(t, s):
    return (f'<div style="display: flex; flex-direction: column; gap: 8px"><h1 style="margin: 0; font-size: 32px; line-height: 1.15; font-weight: 600; letter-spacing: -0.02em">{t}</h1>'
            f'<p style="margin: 0; font-size: 17px; line-height: 1.5; color: {G}">{s}</p></div>')
def pic(inner, alt, box, px, line=True):
    x, y, w, h = box
    g = f'<path d="M{x} 200.5H{x+w}" stroke="#d4d4d4"/>' if line else ""
    return f'<svg role="img" aria-label="{alt}" viewBox="{x} {y} {w} {h}" width="{px}" height="{px*h/w:.0f}" style="display: block">{g}{inner}</svg>'

# ---------- the chosen cat ----------
import numpy as np
POSES = [("peek", "sleepy", (0, 0), "Puddle, waking up"), ("asleep", "shut", (0, 0), "Asleep"), ("curious", "sleepy", (.5, 0), "Sitting"), ("walk", "sleepy", (-.6, 0), "Walking"), ("stretch", "shut", (0, 0), "Stretching")]
row = ""
for n, lid, look, label in POSES:
    b = outline(S[n]).bounds; cx = (b[0] + b[2]) / 2
    row += f'<div style="width: 297px; display: flex; flex-direction: column; gap: 16px">{pic(svg(S[n], LID[lid], look), label, (round(cx-148), -6, 296, 212), 297)}<div style="text-align: center; font-size: 15px; color: {G}">{label}</div></div>'
LIDS = [("shut", (0, 0), "Asleep", "Closed line"), ("drowsy", (0, 0), "Waking", "Lids barely open"), ("sleepy", (0, 0), "Sleepy", "Its resting face"), ("curious", (.5, -.3), "Curious", "Lids lift, pupils move"), ("wide", (0, 0), "Startled", "No lids at all")]
eyes = ""
for lid, look, a, b in LIDS:
    eyes += (f'<div style="width: 297px; display: flex; flex-direction: column; align-items: center; gap: 16px">{pic(svg(S["sit"], LID[lid], look), a + " face", (70, 12, 120, 96), 200, False)}'
             f'<div style="text-align: center; font-size: 15px; line-height: 1.5"><div style="font-weight: 600">{a}</div><div style="color: {G}">{b}</div></div></div>')
board("Chosen.dc.html", "Round, with sleepy lids", 1600, 780, heading("Round, with sleepy lids", "Round’s body and tail with Block’s heavy eyelids. How far the lids open sets the mood.")
      + f'<div style="display: flex">{row}</div><div style="display: flex">{eyes}</div>')

# ---------- storyboard ----------
FR = [(.5, "Puddle", "Flat and still, with a slow breath."), (2.3, "Eyes open", "It looks left, blinks, then looks right."), (3.2, "Ears up", "The head lifts and the ears pop out."), (3.85, "Rising", "The body pulls up. The tail slides out last."),
      (5.7, "Curious", "The lids lift and the head tilts."), (8.3, "Stretch", "Paws slide forward, rump goes up, eyes shut."), (10.2, "Back to sleep", "It sinks down into a nap."), (11.17, "Melt", "It loses its shape and becomes the puddle again.")]
cells = ""
for t, a, b in FR:
    cells += (f'<div style="display: flex; flex-direction: column; gap: 14px"><div style="border: 1px solid #d4d4d4; padding: 12px 0">{pic(svg(*at(t)), a, (-32, -14, 326, 232), 351)}</div>'
              f'<div style="font-size: 15px; line-height: 1.5"><div style="display: flex; justify-content: space-between"><span style="font-weight: 600">{a}</span><span style="color: {G}">{t:.1f}s</span></div><div style="color: {G}">{b}</div></div></div>')
board("Storyboard.dc.html", "Storyboard: waking up", 1600, 930, heading("Storyboard: waking up", f"One {END:.0f}-second loop. Every frame is taken from the motion test.")
      + f'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 36px 28px">{cells}</div>')

# ---------- motion test ----------
FPS = 60
frames, uniq, seen = [], [], {}
for i in range(int(END * FPS)):
    st, lid, look = at(i / FPS)
    p = d(poly(outline(st), .16))
    if p not in seen: seen[p] = len(uniq); uniq.append(p)
    frames.append([seen[p], *(round(float(v), 2) for v in (*st["eyes"], st["rot"][0], lid, *look))])
print(len(frames), "frames,", len(uniq), "outlines,", sum(map(len, uniq)) // 1024, "KB")
st, lid, look = at(4.8)
still = f'<path ref="{{{{ BODY }}}}" d="{d(poly(outline(st), .16))}" fill="{INK}"/><g ref="{{{{ EYES }}}}" transform="translate({st["eyes"][0]:.1f} {st["eyes"][1]:.1f}) scale({st["eyes"][2]:.2f})">' + "".join(
    f'<g transform="translate({x} 0)"><path d="M-10.9 -1.5A11 11 0 1 0 10.9 -1.5Z" fill="{EYE}" stroke="none" stroke-width="2.8" stroke-linecap="round"/><circle cy="-0.6" r="5.2" fill="{INK}"/></g>' for x in (-17, 17)) + "</g>"
def live(n, px, box):
    x, y, w, h = box
    return f'<svg role="img" aria-label="The cat waking up" viewBox="{x} {y} {w} {h}" width="{px}" height="{px*h/w:.1f}" style="display: block">{still.replace("BODY", "body"+n).replace("EYES", "eyes"+n)}</svg>'
k = 78 / 172
BTN = "height: 44px; padding: 0 20px; border: 1px solid #0b0b0b; border-radius: 22px; font: inherit; font-size: 15px; cursor: pointer"
inner = (heading("Motion test: waking up", "A rough pass to check the morph and the timing. Drag the slider to go frame by frame.")
  + f'<div style="display: flex; gap: 56px; align-items: flex-end"><div style="border-bottom: 1px solid #d4d4d4">{live("A", 620, (-32, -14, 326, 214))}</div>'
  + f'<div style="flex: 1; min-width: 0; font-size: 16px; line-height: 26px"><p style="margin: 0 0 12px; font-size: 15px; color: {G}">At life size</p><p style="margin: 0 0 28px">The same cat at three lines of text, sitting on a divider the way it might on your homepage.</p>'
  + f'<div style="border-bottom: 1px solid #d4d4d4">{live("B", round(326*k,1), (-32, -14, 326, 214))}</div><div style="display: flex; justify-content: space-between; padding: 11px 0"><span>[Project one]</span><span style="color: #666666">[Year]</span></div></div></div>'
  + f'<div style="display: flex; align-items: center; gap: 16px"><button type="button" onClick="{{{{ toggle }}}}" style="{BTN}; width: 92px; background: #0b0b0b; color: #ffffff">{{{{ playLabel }}}}</button>'
  + f'<button type="button" onClick="{{{{ slow }}}}" aria-pressed="{{{{ isSlow }}}}" style="{BTN}; width: 132px; background: #ffffff; color: #0b0b0b">{{{{ slowLabel }}}}</button>'
  + f'<label for="scrub" style="font-size: 15px; color: {G}">Time</label><input id="scrub" ref="{{{{ scrub }}}}" onInput="{{{{ seek }}}}" type="range" min="0" max="{len(frames)-1}" step="1" style="flex: 1; min-width: 0; height: 44px; accent-color: #0b0b0b"></div>')
cls = """// One outline per frame at 60 frames a second, made by rig.py and timeline.py.
const SHAPES = %s;
const FRAMES = %s;
class Component extends DCLogic {
constructor(props) {
super(props);
this.state = { playing: false, slow: false };
this.f = %d;
this.bodies = {}; this.eyes = {};
const keep = (box, k) => (el) => { box[k] = el; };
this.refs_ = { bodyA: keep(this.bodies, 'A'), bodyB: keep(this.bodies, 'B'), eyesA: keep(this.eyes, 'A'), eyesB: keep(this.eyes, 'B'), scrub: (el) => { this.range = el; if (el) el.value = Math.floor(this.f); } };
this.toggle = () => this.setState((s) => ({ playing: !s.playing }));
this.slow = () => this.setState((s) => ({ slow: !s.slow }));
this.seek = (e) => { this.f = +e.target.value; this.setState({ playing: false }); this.draw(); };
}
componentDidMount() {
this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
this.onMq = () => this.setState({ playing: !this.mq.matches });
this.mq.addEventListener('change', this.onMq);
this.onMq();
let last = 0;
const tick = (now) => {
const dt = Math.min(50, now - last); last = now;
if (this.state.playing) { this.f = (this.f + dt * 0.06 * (this.state.slow ? 0.25 : 1)) %% FRAMES.length; this.draw(); }
this.raf = requestAnimationFrame(tick);
};
this.raf = requestAnimationFrame(tick);
}
componentWillUnmount() { cancelAnimationFrame(this.raf); this.mq.removeEventListener('change', this.onMq); }
draw() {
const n = Math.floor(this.f);
if (n === this.shown) return;
this.shown = n;
const [i, x, y, k, rot, lid, lx, ly] = FRAMES[n];
const shut = lid > 5.5, a = 11 * Math.sqrt(Math.max(0, 1 - (lid / 11) ** 2));
const eye = shut ? 'M-9 2.5Q0 10.5 9 2.5' : `M${-a} ${lid}A11 11 0 ${lid < 0 ? 1 : 0} 0 ${a} ${lid}Z`;
for (const key of ['A', 'B']) {
const b = this.bodies[key], g = this.eyes[key];
if (!b || !g) continue;
b.setAttribute('d', SHAPES[i]);
g.setAttribute('transform', `translate(${x} ${y}) rotate(${rot}) scale(${k})`);
g.setAttribute('visibility', lid >= 10.9 ? 'hidden' : 'visible');
for (const one of g.children) {
const [p, c] = one.children;
p.setAttribute('d', eye);
p.setAttribute('fill', shut ? 'none' : '#ffd21f');
p.setAttribute('stroke', shut ? '#ffd21f' : 'none');
c.setAttribute('visibility', shut ? 'hidden' : 'inherit');
c.setAttribute('cx', lx * 4); c.setAttribute('cy', ly * 4 - 0.6);
}
}
if (this.range) this.range.value = n;
}
renderVals() {
return { ...this.refs_, toggle: this.toggle, slow: this.slow, seek: this.seek, isSlow: this.state.slow, playLabel: this.state.playing ? 'Pause' : 'Play', slowLabel: this.state.slow ? 'Full speed' : 'Slow motion' };
}
}""" % (json.dumps(uniq, separators=(",", ":")), json.dumps(frames, separators=(",", ":")), int(4.8 * FPS))
board("Motion.dc.html", "Motion test: waking up", 1080, 740, inner, cls)

# ---------- index: add to the live one ----------
idx = json.loads(Path(sys.argv[2]).read_text())
Y = 2450
idx["boards"].update({"Chosen.dc.html": dict(x=0, y=Y, w=1600, h=780, title="Chosen cat"), "Storyboard.dc.html": dict(x=0, y=Y+900, w=1600, h=930, title="Storyboard"),
                      "Motion.dc.html": dict(x=1680, y=Y, w=1080, h=740, title="Motion test", is_interactive=True)})
idx["order"] += [k for k in ("Chosen.dc.html", "Storyboard.dc.html", "Motion.dc.html") if k not in idx["order"]]
idx["notes"]["round2"] = {"x": 0, "y": Y-240, "text": "Round 2: the chosen cat wakes up", "kind": "title1", "maxW": 2760}
(root / "canvas.json").write_text(json.dumps(idx, indent=1))
