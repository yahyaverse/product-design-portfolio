"""Round 3 boards. Usage: build_boards.py <canvas root> <live canvas.json>"""
import json, sys
from multiprocessing import Pool
from pathlib import Path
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


def word(t):
    return "".join(f'<text x="{(a+b)/2:.1f}" y="{BASE}" transform="translate({x:.1f} {y:.1f}) rotate({r:.1f} {(a+b)/2:.1f} {BASE-6})">{c}</text>'
                   for c, a, b, (x, y, r) in zip(WORD, XS, XS[1:], letters(t)) if c != " ")
TXT = f'font-family="{FONT}" fill="{INK}"'
def page(letters_svg, rows=True):
    return (f'<path d="M0 {TOP+.5}H{W}M0 {LOW+.5}H{W}" stroke="#d4d4d4"/><g {TXT} font-size="22" font-weight="500" text-anchor="middle">{letters_svg}</g>'
            + f'<text x="0" y="{TOP+32}" {TXT} font-size="16">[Project one]</text><text x="0" y="{TOP+56}" font-family="{FONT}" fill="#666666" font-size="16">[One line about it]</text>' * rows)
def cat_at(t, px=None):
    st, lid, look, x, y = at(t)
    return f'<g transform="translate({x if px is None else px:.1f} {y:.1f}) scale({K:.4f})">{svg(st, lid, look)}</g>'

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
    with Pool() as pool: raw = pool.map(bake, range(int(END * FPS)), 8)
    shapes, words, frames = {}, {}, []
    for p, f, l in raw:
        si = shapes.setdefault(p, len(shapes)); li = words.setdefault(tuple(l), len(words))
        frames.append([si, *f, li])
    J = lambda v: json.dumps(v, separators=(",", ":"))
    START = int(6.7 * FPS)
    p, f, _ = raw[START]
    still = (page("".join(f'<text data-i="{i}" x="{(a+b)/2:.1f}" y="{BASE}">{c}</text>' for i, (c, a, b) in enumerate(zip(WORD, XS, XS[1:])) if c != " "))
             + f'<g data-cat="" transform="translate({f[7]} {f[8]}) scale({K:.4f})"><path d="{p}" fill="{INK}"/><g transform="translate({f[0]} {f[1]}) rotate({f[3]}) scale({f[2]})">'
             + "".join(f'<g transform="translate({x} 0)"><path d="M-10.9 -1.5A11 11 0 1 0 10.9 -1.5Z" fill="{EYE}" stroke="none" stroke-width="2.8" stroke-linecap="round"/><circle cy="-0.6" r="5.2" fill="{INK}"/></g>' for x in (-17, 17)) + "</g></g>")
    live = lambda n, px: f'<svg ref="{{{{ svg{n} }}}}" role="img" aria-label="The cat walks in, jumps up a line and steals a letter" viewBox="0 34 {W} 202" width="{px}" height="{px*202/W:.1f}" style="display: block; flex: none">{still}</svg>'
    BTN = "height: 44px; padding: 0 20px; border: 1px solid #0b0b0b; border-radius: 22px; font: inherit; font-size: 15px; cursor: pointer"
    inner = (heading("Motion test: the letter thief", "It walks in, jumps up a line, and pulls a letter out of your heading. Then it naps beside it.")
      + live("A", 968)
      + f'<div style="display: flex; gap: 56px; align-items: center"><div style="display: flex; flex-direction: column; gap: 4px"><p style="margin: 0; font-size: 15px; color: {G}">At life size</p>{live("B", W)}</div>'
      + f'<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 20px"><div style="display: flex; gap: 16px"><button type="button" onClick="{{{{ toggle }}}}" style="{BTN}; width: 92px; background: #0b0b0b; color: #ffffff">{{{{ playLabel }}}}</button>'
      + f'<button type="button" onClick="{{{{ slow }}}}" aria-pressed="{{{{ isSlow }}}}" style="{BTN}; width: 132px; background: #ffffff; color: #0b0b0b">{{{{ slowLabel }}}}</button></div>'
      + f'<div style="display: flex; align-items: center; gap: 16px"><label for="scrub" style="font-size: 15px; color: {G}">Time</label><input id="scrub" ref="{{{{ scrub }}}}" onInput="{{{{ seek }}}}" type="range" min="0" max="{len(frames)-1}" step="1" style="flex: 1; min-width: 0; height: 44px; accent-color: #0b0b0b"></div></div></div>')
    board("Thief.dc.html", "Motion test: the letter thief", 1080, 960, inner, CLS % (J(list(shapes)), J(frames), J(list(words)), START, f"{K:.4f}", BASE - 6))

    FR = [(2.9, "Walks in", "Slow and sleepy, from the edge of the page."), (4.1, "Looks up", "The lids lift. Something is up there."), (4.7, "Winds up", "It crouches and wiggles its rump."), (5.2, "Jumps", "The body stretches out like liquid."),
          (6.75, "Settles", "It sits down next to the heading."), (8.1, "Taps", "Two taps. The letter wobbles."), (9.1, "Steals", "It hooks the s and pulls it out."), (11.4, "Naps", "It falls asleep by the letter, then melts away.")]
    cells = "".join(f'<div style="display: flex; flex-direction: column; gap: 14px"><div style="border: 1px solid #d4d4d4">{pic(page(word(t), False) + cat_at(t), a, (95, 40, 331, 206), 349, False)}</div>'
        f'<div style="font-size: 15px; line-height: 1.5"><div style="display: flex; justify-content: space-between"><span style="font-weight: 600">{a}</span><span style="color: {G}">{t:.1f}s</span></div><div style="color: {G}">{b}</div></div></div>' for t, a, b in FR)
    board("ThiefStory.dc.html", "Storyboard: the letter thief", 1600, 860, heading("Storyboard: the letter thief", f"One {END:.0f}-second loop. At the end the letter hops back into place.")
        + f'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 36px 28px">{cells}</div>')

    # movement strips: real frames, spread sideways so every pose can be seen
    def strip(ts, gap, y0, y1, ground, extra=lambda t, i: ""):
        w = gap * len(ts); s = 1488 / w
        g = "".join(f'<path d="M0 {y+.5}H{w}" stroke="#d4d4d4"/>' for y in ground)
        return f'<svg role="img" aria-label="Movement strip" viewBox="0 {y0} {w} {y1-y0}" width="1488" height="{(y1-y0)*s:.0f}" style="display: block">{g}' + "".join(cat_at(t, gap * i + (gap - 118) / 2 + 2) + extra(t, i) for i, t in enumerate(ts)) + "</svg>"
    cyc = STRIDE * K / ((PX[0][1] - PX[1][1]) / PX[1][0])
    sect = lambda a, b, s: f'<div style="display: flex; flex-direction: column; gap: 16px"><div style="font-size: 15px; line-height: 1.5"><span style="font-weight: 600">{a}</span> <span style="color: {G}">{b}</span></div>{s}</div>'
    def theft(ts):
        return '<div style="display: flex; justify-content: space-between">' + "".join(pic(f'<path d="M0 {TOP+.5}H{W}" stroke="#d4d4d4"/><g {TXT} font-size="22" font-weight="500" text-anchor="middle">{word(t)}</g>' + cat_at(t), "Stealing the letter", (130, 46, 146, 88), 286, False) for t in ts) + "</div>"
    board("Moves.dc.html", "How it moves", 1600, 1050, heading("How it moves", "Real frames from the motion test, spread out so each pose can be seen.")
        + sect("Walk.", "One full stride. Each paw stays planted while it carries weight.", strip([2.0 + cyc * i / 8 for i in range(8)], 124, LOW - 82, LOW + 3, [LOW]))
        + sect("Pounce.", "Crouch, stretch, tuck, reach, squash. The tail always arrives last.", strip([4.7, 5.05, 5.12, 5.2, 5.28, 5.38, 5.48, 5.6], 134, TOP - 92, LOW + 3, [TOP, LOW]))
        + sect("Theft.", "The eyes go fully wide for the first time as it pulls.", theft([7.5, 8.1, 8.76, 8.93, 9.1])))

    idx = json.loads(Path(sys.argv[2]).read_text()); Y = 4640
    idx["boards"].update({"Moves.dc.html": dict(x=0, y=Y, w=1600, h=1050, title="How it moves"), "ThiefStory.dc.html": dict(x=0, y=Y+1170, w=1600, h=860, title="Storyboard: letter thief"),
        "Thief.dc.html": dict(x=1680, y=Y, w=1080, h=960, title="Motion test: letter thief", is_interactive=True)})
    idx["order"] += [k for k in ("Moves.dc.html", "ThiefStory.dc.html", "Thief.dc.html") if k not in idx["order"]]
    idx["notes"]["round3"] = {"x": 0, "y": Y - 240, "text": "Round 3: the letter thief", "kind": "title1", "maxW": 2760}
    (root / "canvas.json").write_text(json.dumps(idx, indent=1))
    print(len(frames), "frames", len(shapes), "outlines", (root / "Thief.dc.html").stat().st_size // 1024, "KB", "stride", round(cyc, 2), "s")

if __name__ == "__main__": main()
