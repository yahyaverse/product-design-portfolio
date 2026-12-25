"""Round 4 boards: the tuned scene, the tuned wake-up, and what changed. Usage: build_boards.py <canvas root> <live canvas.json>"""
import json, sys
from multiprocessing import Pool
from pathlib import Path
import importlib.util, re
def load(name, path):
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "round-02"))
old = load("old_scene", HERE.parent / "round-03" / "scene.py")
old.S = dict(old.S)          # freeze round 3 poses before the new ones replace them
import timeline as old_wake
import wake
from scene import *
from rig import svg, outline, poly, d, INK, EYE
root = Path(sys.argv[1]) / "project"
FONT = "Inter, 'Helvetica Neue', Arial, sans-serif"
G = "#555555"
FPS = 60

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


def glyphs(m, t):
    return [f'<text x="{(a+b)/2:.1f}" y="{BASE}" transform="translate({x:.1f} {y:.1f}) rotate({r:.1f} {(a+b)/2:.1f} {BASE-6})">{c}</text>'
            for c, a, b, (x, y, r) in zip(WORD, XS, XS[1:], m.letters(t)) if c != " "]
EDGE = 'stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" style="paint-order: stroke"'
TXT = f'font-family="{FONT}" fill="{INK}"'
def page(letters_svg, rows=True):
    return (f'<path d="M0 {TOP+.5}H{W}M0 {LOW+.5}H{W}" stroke="#d4d4d4"/><g {TXT} font-size="22" font-weight="500" text-anchor="middle">{letters_svg}</g>'
            + f'<text x="0" y="{TOP+32}" {TXT} font-size="16">[Project one]</text><text x="0" y="{TOP+56}" font-family="{FONT}" fill="#666666" font-size="16">[One line about it]</text>' * rows)
def cat_at(t, px=None, m=None, py=None):
    st, lid, look, x, y = (m or sys.modules["scene"]).at(t)
    return f'<g transform="translate({x if px is None else px:.1f} {y if py is None else py:.1f}) scale({K:.4f})">{svg(st, lid, look)}</g>'
def big(inner, edge=False):
    return f'<g {TXT} font-size="22" font-weight="500" text-anchor="middle" {EDGE if edge else ""}>{inner}</g>'

def bake_wake(i):
    st, lid, look = wake.at(i / FPS)
    return d(poly(outline(st), .16)), [round(float(v), 2) for v in (*st["eyes"], st["rot"][0], lid, *look)]

def bake(i):
    st, lid, look, x, y = at(i / FPS)
    L = [v for l in letters(i / FPS) for v in l]
    return d(poly(outline(st), .16)), [round(float(v), 2) for v in (*st["eyes"], st["rot"][0], lid, *look, x, y)], [round(v, 1) for v in L]

CLS = """// One outline per frame at 60 frames a second, made by scene.py. Letters move separately.
const SHAPES = %s;
const FRAMES = %s;
const LETTERS = %s;
class Component extends DCLogic {
constructor(props) {
super(props);
this.state = { playing: false, slow: false };
this.f = %d;
this.svgs = {};
this.refs_ = { svgA: (el) => { this.svgs.A = el; }, svgB: (el) => { this.svgs.B = el; }, scrub: (el) => { this.range = el; if (el) el.value = Math.floor(this.f); } };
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
const [i, x, y, k, rot, lid, lx, ly, px, py, li] = FRAMES[n];
const shut = lid > 5.5, a = 11 * Math.sqrt(Math.max(0, 1 - (lid / 11) ** 2));
const eye = shut ? 'M-9 2.5Q0 10.5 9 2.5' : lid < -10.9 ? 'M-11 0A11 11 0 1 0 11 0A11 11 0 1 0 -11 0Z' : `M${-a} ${lid}A11 11 0 ${lid < 0 ? 1 : 0} 0 ${a} ${lid}Z`;
for (const svg of Object.values(this.svgs)) {
if (!svg) continue;
const cat = svg.querySelector('[data-cat]'), [body, eyes] = cat.children;
cat.setAttribute('transform', `translate(${px} ${py}) scale(%s)`);
body.setAttribute('d', SHAPES[i]);
eyes.setAttribute('transform', `translate(${x} ${y}) rotate(${rot}) scale(${k})`);
eyes.setAttribute('visibility', lid >= 10.9 ? 'hidden' : 'visible');
for (const one of eyes.children) {
const [p, c] = one.children;
p.setAttribute('d', eye);
p.setAttribute('fill', shut ? 'none' : '#ffd21f');
p.setAttribute('stroke', shut ? '#ffd21f' : 'none');
c.setAttribute('visibility', shut ? 'hidden' : 'inherit');
c.setAttribute('cx', lx * 4); c.setAttribute('cy', ly * 4 - 0.6);
}
const L = LETTERS[li];
svg.querySelectorAll('[data-i]').forEach((t) => { const j = 3 * t.getAttribute('data-i'); t.setAttribute('transform', `translate(${L[j]} ${L[j + 1]}) rotate(${L[j + 2]} ${t.getAttribute('x')} %d)`); });
}
if (this.range) this.range.value = n;
}
renderVals() {
return { ...this.refs_, toggle: this.toggle, slow: this.slow, seek: this.seek, isSlow: this.state.slow, playLabel: this.state.playing ? 'Pause' : 'Play', slowLabel: this.state.slow ? 'Full speed' : 'Slow motion' };
}
}"""

def main():
    with Pool() as pool: raw = pool.map(bake, range(int(END * FPS)), 8); wk = pool.map(bake_wake, range(int(wake.END * FPS)), 8)
    shapes, words, frames = {}, {}, []
    for p, f, l in raw:
        si = shapes.setdefault(p, len(shapes)); li = words.setdefault(tuple(l), len(words))
        frames.append([si, *f, li])
    J = lambda v: json.dumps(v, separators=(",", ":"))
    START = int(7.4 * FPS)
    p, f, _ = raw[START]
    still = (page("".join(f'<text data-i="{i}" x="{(a+b)/2:.1f}" y="{BASE}">{c}</text>' for i, (c, a, b) in enumerate(zip(WORD[:-1], XS, XS[1:])) if c != " "))
             + f'<g data-cat="" transform="translate({f[7]} {f[8]}) scale({K:.4f})"><path d="{p}" fill="{INK}"/><g transform="translate({f[0]} {f[1]}) rotate({f[3]}) scale({f[2]})">'
             + "".join(f'<g transform="translate({x} 0)"><path d="M-10.9 -1.5A11 11 0 1 0 10.9 -1.5Z" fill="{EYE}" stroke="none" stroke-width="2.8" stroke-linecap="round"/><circle cy="-0.6" r="5.2" fill="{INK}"/></g>' for x in (-17, 17)) + "</g></g>"
             + big(f'<text data-i="{len(WORD)-1}" x="{(XS[-2]+XS[-1])/2:.1f}" y="{BASE}">s</text>', True))
    live = lambda n, px: f'<svg ref="{{{{ svg{n} }}}}" role="img" aria-label="The cat walks in, jumps up a line and steals a letter" viewBox="0 34 {W} 202" width="{px}" height="{px*202/W:.1f}" style="display: block; flex: none">{still}</svg>'
    BTN = "height: 44px; padding: 0 20px; border: 1px solid #0b0b0b; border-radius: 22px; font: inherit; font-size: 15px; cursor: pointer"
    inner = (heading("Tuned: the letter thief", "A taller walk, a jump that hangs in the air, and a theft you can follow.")
      + live("A", 968)
      + f'<div style="display: flex; gap: 56px; align-items: center"><div style="display: flex; flex-direction: column; gap: 4px"><p style="margin: 0; font-size: 15px; color: {G}">At life size</p>{live("B", W)}</div>'
      + f'<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 20px"><div style="display: flex; gap: 16px"><button type="button" onClick="{{{{ toggle }}}}" style="{BTN}; width: 92px; background: #0b0b0b; color: #ffffff">{{{{ playLabel }}}}</button>'
      + f'<button type="button" onClick="{{{{ slow }}}}" aria-pressed="{{{{ isSlow }}}}" style="{BTN}; width: 132px; background: #ffffff; color: #0b0b0b">{{{{ slowLabel }}}}</button></div>'
      + f'<div style="display: flex; align-items: center; gap: 16px"><label for="scrub" style="font-size: 15px; color: {G}">Time</label><input id="scrub" ref="{{{{ scrub }}}}" onInput="{{{{ seek }}}}" type="range" min="0" max="{len(frames)-1}" step="1" style="flex: 1; min-width: 0; height: 44px; accent-color: #0b0b0b"></div></div></div>')
    board("ThiefTuned.dc.html", "Tuned: the letter thief", 1080, 960, inner, CLS % (J(list(shapes)), J(frames), J(list(words)), START, f"{K:.4f}", BASE - 6))

    # the wake-up reuses the round 2 player with new frames
    ws, wf = {}, []
    for p, f in wk: wf.append([ws.setdefault(p, len(ws)), *f])
    h = (root / "Motion.dc.html").read_text()
    h = re.sub(r"const SHAPES = .*?;\n", lambda _: f"const SHAPES = {J(list(ws))};\n", h, count=1)
    h = re.sub(r"const FRAMES = .*?;\n", lambda _: f"const FRAMES = {J(wf)};\n", h, count=1)
    h = re.sub(r'max="\d+"', f'max="{len(wf)-1}"', h)
    h = re.sub(r"this\.f = \d+;", f"this.f = {int(5.8*FPS)};", h, count=1)
    h = h.replace("Motion test: waking up", "Tuned: waking up").replace("A rough pass to check the morph and the timing. Drag the slider to go frame by frame.", "It gathers itself first, then climbs out slowly and takes its time to settle.").replace("made by rig.py and timeline.py", "made by rig.py and wake.py")
    (root / "WakeTuned.dc.html").write_text(h)

    # ---------- what changed ----------
    CW = 724
    def strip(items, gap, y0, y1, ground, width=CW, cols=None):
        w = gap * (cols or len(items))
        g = "".join(f'<path d="M0 {y+.5}H{w}" stroke="#d4d4d4"/>' for y in ground)
        return f'<svg role="img" aria-label="Movement strip" viewBox="0 {y0} {w} {y1-y0}" width="{width}" height="{(y1-y0)*width/w:.0f}" style="display: block">{g}{"".join(items)}</svg>'
    def walkers(m, hi):
        cyc = m.STRIDE * K / ((m.PX[0][1] - m.PX[1][1]) / m.PX[1][0])
        return strip([cat_at(1.9 + cyc * i / 5, 122 * i + 2, m) for i in range(5)], 122, LOW - 86, LOW + 3, [LOW])
    def jump(m, a, b, crouch, land):
        dots = []
        n = int(round((b - a) * 30))
        for i in range(n + 1):
            st, _, _, x, y = m.at(a + (b - a) * i / n)
            dots.append(f'<circle cx="{x + st["body"][2][0]*K:.1f}" cy="{y + st["body"][2][1]*K:.1f}" r="2.3" fill="#0b0b0b"/>')
        ghosts = f'<g opacity="0.13">{cat_at(crouch, m=m)}{cat_at(land, m=m)}</g>'
        return f'<svg role="img" aria-label="Path of the jump" viewBox="150 60 290 171" width="{CW}" height="{171*CW/290:.0f}" style="display: block"><path d="M150 {TOP+.5}H440M150 {LOW+.5}H440" stroke="#d4d4d4"/>{ghosts}{"".join(dots)}</svg>'
    def theft(m, ts, edge):
        out = ""
        for t in ts:
            g = glyphs(m, t); s_ = big(g[-1], edge); c = cat_at(t, m=m)
            out += pic(f'<path d="M0 {TOP+.5}H{W}" stroke="#d4d4d4"/>{big("".join(g[:-1]))}' + (c + s_ if edge else s_ + c), "Stealing the letter", (133, 41, 142, 93), 234, False)
        return f'<div style="display: flex; justify-content: space-between">{out}</div>'
    def rise(at_, a, b, step=.15):
        n = int(round((b - a) / step)) + 1; it = []
        for i in range(n):
            st, lid, look = at_(a + step * i)
            it.append(f'<g transform="translate({80*i - 16:.1f} {-200*K+100:.1f}) scale({K:.4f})">{svg(st, lid, look)}</g>')
        return strip(it, 80, 2, 104, [100], cols=9.2)
    air = lambda m: [k for k in m.UP]
    rows = [
        ("Walk", "The legs bunched into stubs.", "The cat stands taller, steps higher, and its legs are slimmer.", walkers(old, 0), walkers(sys.modules["scene"], 0)),
        ("Jump", "0.45 seconds in the air. Each dot is 1/30 of a second.", "0.68 seconds, slowing down at the top before it drops.", jump(old, 5.03, 5.48, 4.7, 5.66), jump(sys.modules["scene"], 5.22, 5.9, 4.9, 6.12)),
        ("Theft", "The paw covered the letter as it pulled.", "The letter pops out first, and a thin white edge keeps it visible.", theft(old, [8.76, 8.9, 9.05], False), theft(sys.modules["scene"], [9.66, 9.78, 9.95], True)),
        ("Rise", "Out of the puddle in 0.6 seconds. One pose every 0.15 seconds.", "A small dip first, then a full second to climb out.", rise(old_wake.at, 3.5, 4.1), rise(wake.at, 3.8, 5.0))]
    half = lambda note, art: f'<div style="width: {CW}px; display: flex; flex-direction: column; gap: 16px"><div style="font-size: 15px; line-height: 1.5; color: {G}">{note}</div>{art}</div>'
    body = f'<div style="display: flex; gap: 40px; font-size: 20px; font-weight: 600"><div style="width: {CW}px">Before</div><div style="width: {CW}px">After</div></div>'
    for n, a, b, x, y in rows:
        body += f'<div style="border-top: 1px solid #0b0b0b; padding-top: 16px; display: flex; flex-direction: column; gap: 4px"><h2 style="margin: 0; font-size: 15px; line-height: 1.5; font-weight: 600">{n}</h2><div style="display: flex; gap: 40px">{half(a, x)}{half(b, y)}</div></div>'
    BH = 1530
    board("Tuning.dc.html", "What I tuned", 1600, BH, heading("Tuning the motion", "Four things that felt off, before and after. Every pose is a real frame.") + f'<div style="display: flex; flex-direction: column; gap: 32px">{body}</div>')

    idx = json.loads(Path(sys.argv[2]).read_text()); Y = 7170
    idx["boards"].update({"Tuning.dc.html": dict(x=0, y=Y, w=1600, h=BH, title="Before and after"),
        "ThiefTuned.dc.html": dict(x=1680, y=Y, w=1080, h=960, title="Tuned: letter thief", is_interactive=True), "WakeTuned.dc.html": dict(x=1680, y=Y+1080, w=1080, h=740, title="Tuned: waking up", is_interactive=True)})
    idx["order"] += [k for k in ("Tuning.dc.html", "ThiefTuned.dc.html", "WakeTuned.dc.html") if k not in idx["order"]]
    idx["notes"]["round4"] = {"x": 0, "y": Y - 240, "text": "Round 4: tuning the motion", "kind": "title1", "maxW": 2760}
    (root / "canvas.json").write_text(json.dumps(idx, indent=1))
    print(len(frames), "frames", len(shapes), "outlines", (root / "ThiefTuned.dc.html").stat().st_size // 1024, "KB; wake", len(wf), len(ws), (root / "WakeTuned.dc.html").stat().st_size // 1024, "KB")

if __name__ == "__main__": main()
