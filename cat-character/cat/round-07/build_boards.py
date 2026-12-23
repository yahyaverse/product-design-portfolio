"""Round 7 boards: the fuller cat, the walk next to the old one, and the white eyes.
Usage: build_boards.py <canvas root> <live canvas.json>"""
import importlib.util, json, sys
from pathlib import Path
import numpy as np, shapely
from shapely.geometry import LineString
HERE = Path(__file__).parent; ROOT, LIVE = sys.argv[1:3]; root = Path(ROOT) / "project"
sys.path.insert(0, str(HERE)); import plush as p7; from plush import *
sys.path.insert(0, str(HERE.parent / "round-06")); import body as b6
from rig import eyes_svg
FONT, G, LINE = "Inter, 'Helvetica Neue', Arial, sans-serif", "#555555", "#c4c4c4"; J = lambda v: json.dumps(v, separators=(",", ":"))

EMPTY = "class Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}"
def board(name, title, w, h, inner, cls=EMPTY, gap=40, css=""):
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
a{{color:#0b0b0b}}a:hover{{color:#555555}}{css}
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
h2 = lambda t: f'<h2 style="margin: 0; font-size: 15px; line-height: 1.5; font-weight: 600">{t}</h2>'
note = lambda t: f'<p style="margin: 0; font-size: 15px; line-height: 1.5; color: {G}">{t}</p>'
def art(inner, alt, box, px): x, y, w, h = box; return f'<svg role="img" aria-label="{alt}" viewBox="{x} {y} {w} {h}" width="{px}" height="{px*h/w:.0f}" style="display: block; flex: none">{inner}</svg>'
floor = lambda x0, x1, y=200.6: f'<path d="M{x0} {y}H{x1}" stroke="{LINE}"/>'
def path6(s, tol=.12): return p7.path(shapely.simplify(shapely.union(b6.far(s), b6.near(s)), tol))
def cat6(s, lid=-1.5, look=(-.6, 0)): return f'<path fill-rule="evenodd" d="{path6(s)}" fill="{INK}"/>' + eyes_svg(s, lid, look)

# ---------- the back, over one whole stride ----------
def backline(shape_, x0, x1):
    out = []
    for x in np.arange(x0, x1, 1.5):
        c = shape_.intersection(LineString([(x, -50), (x, 220)])); out.append((x, c.bounds[1]))
    return np.array(out)
def backs(full, line, alt):
    """The silhouette in grey with the line of its back drawn over it."""
    return art(floor(-160, 460) + f'<g><path fill-rule="evenodd" d="{full}" fill="#e6e6e6"/><path d="M' + "L".join(f"{x:.1f} {y:.1f}" for x, y in line) + f'" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>', alt, (-150, -12, 600, 218), 724)
def sag(line):
    """How far the middle of the back sits below a straight line from shoulders to rump. Negative means it arches."""
    x, y = line.T; d = y - np.interp(x, [x[0], x[-1]], [y[0], y[-1]]); return round(float(d[np.abs(d).argmax()]), 1)
B6 = backline(shapely.union(b6.near(b6.walk(.2)), b6.far(b6.walk(.2))), 110, 166); B7 = backline(shape(walk(.2)), 116, 172)
row = lambda cells, step: "".join(f'<g transform="translate({step*i} 0)">{c}</g>' for i, c in enumerate(cells))

# ---------- the poses ----------
SHOW = (("sit", "open", "Awake"), ("tilt", "curious", "Curious"), ("lookup", "open", "Looking up"), ("wrapped", "sleepy", "Settled"), ("loaf", "calm", "Lying down"),
        ("asleep", "asleep", "Asleep"), ("stretch", "content", "Stretching"), ("roll", "open", "Rolling over"), ("peer", "focus", "Peering over the edge"), ("leap", "startled", "Leaping"))
def poses():
    def one(n, e, cap):
        edge = f'<path d="M108 200.6H320" stroke="{LINE}"/>' if n == "peer" else "" if n == "leap" else floor(0, 320)
        return f'<div style="display: flex; flex-direction: column; gap: 8px">{art(edge + svg(P[n], e), cap, (0, 6, 316, 204) if n in ("sit", "tilt", "lookup", "wrapped", "loaf") else (0, -16, 316, 280), 278)}{note(cap)}</div>'
    return '<div style="display: grid; grid-template-columns: repeat(5, 278px); column-gap: 24px; row-gap: 24px">' + "".join(one(*q) for q in SHOW) + "</div>"
def life():
    w = 1488; out = ""; x = 0
    for n, e, _ in SHOW:
        if n == "peer": continue
        out += f'<g transform="translate({x} 100) scale({K:.4f}) translate(0 -200)">{svg(P[n], e)}</g>'; x += 152
    out += f'<g transform="translate({x-4} 100) scale({K:.4f}) translate(0 -200)">{svg(walk(.2), "sleepy")}</g>'
    return f'<svg role="img" aria-label="The cat at life size in ten poses" viewBox="0 0 {w} 112" width="{w}" height="112" style="display: block; flex: none"><path d="M0 100.5H{w}" stroke="{LINE}"/>{out}</svg>'

def fuller():
    CW = 724; b = f'<div style="display: flex; gap: 40px; font-size: 20px; font-weight: 600"><div style="width: {CW}px">Round 6</div><div style="width: {CW}px">Round 7</div></div>'
    cell = lambda t, *a: f'<div style="width: {CW}px; display: flex; flex-direction: column; gap: 12px">{note(t)}{"".join(a)}</div>'
    def rows(t, x, y): return f'<div style="border-top: 1px solid #0b0b0b; padding-top: 16px; display: flex; flex-direction: column; gap: 4px">{h2(t)}<div style="display: flex; gap: 40px">{x}{y}</div></div>'
    b += rows("The walk", cell("Hips, back and shoulders were separate pieces, and the head was heavy for the body.", art(floor(0, 1200) + row([cat6(b6.walk(.04 + i / 4)) for i in range(4)], 300), "Round 6 walk in four poses", (0, -12, 1200, 218), CW)),
        cell("One spine from neck to tail. The back rides up and down as a single curve.", art(floor(0, 1200) + row([svg(walk(.04 + i / 4), "sleepy") for i in range(4)], 300), "Round 7 walk in four poses", (0, -12, 1200, 218), CW)))
    b += rows("The back", cell("It sagged in the middle, then rose to a hump over the hips.", backs(path6(b6.walk(.2)), B6, "Round 6: the back sags")), cell("It arches softly, like the back of a loaf, and runs on into the tail.", backs(path(shape(walk(.2))), B7, "Round 7: the back arches")))
    b += f'<div style="border-top: 1px solid #0b0b0b; padding-top: 16px; display: flex; flex-direction: column; gap: 8px">{h2("Poses")}{poses()}</div>'
    b += f'<div style="border-top: 1px solid #0b0b0b; padding-top: 16px; display: flex; flex-direction: column; gap: 24px">{h2("Life size")}{life()}</div>'
    board("Plush.dc.html", "A fuller cat", 1600, 1660, heading("A fuller cat", "Drawn again from new references: one flowing back, a thick brush of a tail, ears that stand apart, and plain white eyes.") + f'<div style="display: flex; flex-direction: column; gap: 32px">{b}</div>')

# ---------- the live walk ----------
N = 64                                                                  # frames in one stride, at 60 a second
def live_walk():
    thin = lambda g, t=.1: path(shapely.simplify(g, t)); lo = [0, .9]; new = [[thin(shape(walk(i / N, l))) for i in range(N)] for l in lo]; old = [path6(b6.walk(i / N), .1) for i in range(N)]
    face = lambda s: [round(float(v), 2) for v in (*s["head"], s["hrot"])]; F7 = [[face(walk(i / N, l)) for i in range(N)] for l in lo]; F6 = [[round(float(v), 2) for v in (*b6.walk(i / N)["eyes"], b6.walk(i / N)["rot"][0])] for i in range(N)]
    s0, o0 = walk(0), b6.walk(0); eye = eyes(dict(s0, head=A(0, 0), hrot=0), EYES["sleepy"], EYES["sleepy"]).replace("translate(0.0 0.0) rotate(0) ", "").replace("translate(0.0 0.0) rotate(0.0) ", "")
    focus = eyes(dict(s0, head=A(0, 0), hrot=0), EYES["focus"], EYES["focus"])
    old_eye = eyes_svg(dict(o0, eyes=A(0, 0, o0["eyes"][2]), rot=A(0)), -1.5, (-.6, 0))
    ticks = lambda y=200.6: f'<g data-ground="">' + "".join(f'<path d="M{x} {y+5}h7" stroke="{LINE}" stroke-width="1.6"/>' for x in np.arange(-156, 900, 39)) + "</g>"
    big_ = f'<svg ref="{{{{ svgA }}}}" role="img" aria-label="The new cat walking" viewBox="-40 -14 420 226" width="968" height="521" style="display: block; flex: none; overflow: hidden">{floor(-60, 500)}{ticks()}<path data-body="" fill-rule="evenodd" d="{new[0][0]}" fill="{INK}"/><g data-face="" transform="translate({F7[0][0][0]} {F7[0][0][1]}) rotate({F7[0][0][2]})"><g data-calm="">{eye}</g><g data-keen="" visibility="hidden">{focus}</g></g></svg>'
    def small(ref, d, f, e, label):
        return f'<div style="display: flex; flex-direction: column; gap: 8px">{note(label)}<svg ref="{{{{ {ref} }}}}" role="img" aria-label="{label}" viewBox="0 0 464 108" width="464" height="108" style="display: block; flex: none; overflow: hidden"><path d="M0 100.5H464" stroke="{LINE}"/><g data-walker="" transform="translate(180 100) scale({K:.5f}) translate(0 -200)"><path data-body="" fill-rule="evenodd" d="{d}" fill="{INK}"/><g data-face="" transform="translate({f[0]} {f[1]}) rotate({f[2]})">{e}</g></g></svg></div>'
    lanes = f'<div style="display: flex; gap: 40px">{small("svgB", old[0], [F6[0][0], F6[0][1], F6[0][3]], old_eye, "Round 6, life size")}{small("svgC", new[0][0], F7[0][0], eye, "Round 7, life size")}</div>'
    BTN = "height: 44px; padding: 0 20px; border: 1px solid #0b0b0b; border-radius: 22px; font: inherit; font-size: 15px; cursor: pointer"
    btn = lambda act, lab, w, on=False: f'<button type="button" onClick="{{{{ {act} }}}}" style="{BTN}; width: {w}px; background: {"#0b0b0b" if on else "#ffffff"}; color: {"#ffffff" if on else "#0b0b0b"}">{{{{ {lab} }}}}</button>'
    cls = "// One outline per frame, 64 frames to a stride, made by plush.py. OLD is round 6 at the same speed.\nconst NEW = " + J(new) + ";\nconst FACES = " + J(F7) + ";\nconst OLD = " + J(old) + ";\nconst OLDFACES = " + J([[f[0], f[1], f[3]] for f in F6]) + f";\nconst K = {K:.5f}, STRIDE = {STRIDE}, OLDSTRIDE = {b6.STRIDE};\n" + """class Component extends DCLogic {
constructor(props) {
super(props);
this.state = { playing: false, slow: false, creep: false };
this.f = 0; this.gone = 0; this.svgs = {};
this.refs_ = { svgA: (el) => { this.svgs.A = el; }, svgB: (el) => { this.svgs.B = el; }, svgC: (el) => { this.svgs.C = el; } };
this.toggle = () => this.setState((s) => ({ playing: !s.playing }));
this.slow = () => this.setState((s) => ({ slow: !s.slow }));
this.creep = () => this.setState((s) => ({ creep: !s.creep }));
}
componentDidMount() {
this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
this.onMq = () => this.setState({ playing: !this.mq.matches });
this.mq.addEventListener('change', this.onMq);
this.onMq();
let last = 0;
const tick = (now) => {
const dt = Math.min(50, now - last); last = now;
if (this.state.playing) { this.f += dt * 0.06 * (this.state.slow ? 0.2 : this.state.creep ? 0.7 : 1); }
this.draw();
this.raf = requestAnimationFrame(tick);
};
this.raf = requestAnimationFrame(tick);
}
componentWillUnmount() { cancelAnimationFrame(this.raf); this.mq.removeEventListener('change', this.onMq); }
draw() {
const n = Math.floor(this.f) % 64, far = this.f / 64, low = this.state.creep ? 1 : 0, { A, B, C } = this.svgs, key = this.f + ':' + low + ':' + !!(A && B && C);
if (key === this.shown) return;
this.shown = key;
const put = (svg, d, face) => { svg.querySelector('[data-body]').setAttribute('d', d); svg.querySelector('[data-face]').setAttribute('transform', `translate(${face[0]} ${face[1]}) rotate(${face[2]})`); };
if (A) {
put(A, NEW[low][n], FACES[low][n]);
A.querySelector('[data-ground]').setAttribute('transform', `translate(${(far * STRIDE) % 39} 0)`);
A.querySelector('[data-calm]').setAttribute('visibility', low ? 'hidden' : 'inherit');
A.querySelector('[data-keen]').setAttribute('visibility', low ? 'inherit' : 'hidden');
}
const lane = (svg, stride) => { const x = 470 - (far * stride * K + 290) % 620; svg.querySelector('[data-walker]').setAttribute('transform', `translate(${x.toFixed(2)} 100) scale(${K}) translate(0 -200)`); };
if (B) { put(B, OLD[n], OLDFACES[n]); lane(B, OLDSTRIDE); }
if (C) { put(C, NEW[0][n], FACES[0][n]); lane(C, STRIDE); }
}
renderVals() {
return { ...this.refs_, toggle: this.toggle, slow: this.slow, creep: this.creep, playLabel: this.state.playing ? 'Pause' : 'Play', slowLabel: this.state.slow ? 'Full speed' : 'Slow motion', creepLabel: this.state.creep ? 'Stroll' : 'Creep' };
}
}"""
    board("WalkPlush.dc.html", "The new walk", 1080, 960, heading("The new walk", "One smooth back, with the tail following a beat behind the hips.") + big_ + f'<div style="display: flex; gap: 16px">{btn("toggle","playLabel",92,True)}{btn("slow","slowLabel",132)}{btn("creep","creepLabel",92)}</div>' + lanes, cls, 32)
    return new

# ---------- the eyes ----------
NAMES = dict(open="Awake", sleepy="Sleepy", drowsy="Drowsy", asleep="Asleep", content="Content", curious="Curious", startled="Startled", focus="Focused", calm="Calm", cross="Not amused")
def live_eyes():
    s = P["wrapped"]; body = path(shape(s)); sit = path(shape(P["sit"])); hx, hy = s["head"]
    ex = f'<g data-eyes="" fill="#ffffff" transform="translate({hx} {hy}) rotate({s["hrot"]}) scale({s["hsize"]})">' + "".join(f'<path transform="translate({side*12.6-6.5*s["turn"]:.2f} 3) scale({side} 1) rotate(-6)" d="{eye_path(EYES["open"])}"/>' for side in (-1, 1)) + "</g>"
    big_ = f'<svg ref="{{{{ svgA }}}}" role="img" aria-label="The cat’s face changing expression" viewBox="44 4 150 112" width="560" height="418" style="display: block; flex: none; background: #ffffff"><path fill-rule="evenodd" d="{body}" fill="{INK}"/>{ex}</svg>'
    small = f'<svg ref="{{{{ svgB }}}}" role="img" aria-label="The same face at life size" viewBox="40 0 270 210" width="{270*K:.1f}" height="{210*K:.1f}" style="display: block; flex: none">{floor(40, 310)}<path fill-rule="evenodd" d="{sit}" fill="{INK}"/>{ex}</svg>'
    chips = "".join(f'<button type="button" data-chip="" onClick="{{{{ pick_{k} }}}}" aria-pressed="{{{{ on_{k} }}}}" style="height: 44px; border-radius: 22px; font: inherit; font-size: 15px; cursor: pointer">{v}</button>' for k, v in NAMES.items())
    strip = '<div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px 24px">' + "".join(f'<div style="display: flex; flex-direction: column; gap: 8px">{art(f"""<path d="{body}" fill="{INK}"/>{eyes(s, EYES[k])}""", v, (62, 6, 100, 92), 174)}{note(v)}</div>' for k, v in NAMES.items()) + "</div>"
    cls = "// Each eye is two curves: half width, height above and below the corners, tilt, roundness, how much bigger the near eye is, how far both are raised. Then which way it looks.\nconst EYES = " + J({k: [*v, s["turn"]] for k, v in EYES.items()}) + """;
// How long each change takes, in milliseconds. Falling asleep is slow, a fright is not.
const TIME = { open: 260, sleepy: 700, drowsy: 900, asleep: 900, content: 450, curious: 320, startled: 90, focus: 280, calm: 500, cross: 400 };
const LOOP = [['sleepy', 1500], ['drowsy', 1300], ['asleep', 1800], ['drowsy', 700], ['open', 1100], ['open', 900, 1.15], ['open', 900, -0.3], ['curious', 1700], ['focus', 1500], ['startled', 1100], ['calm', 1400], ['content', 1600], ['cross', 1300]];
class Component extends DCLogic {
constructor(props) {
super(props);
this.state = { playing: false, face: 'open' };
this.now = EYES.open.slice(); this.from = this.now; this.to = this.now; this.t = 1; this.ms = 1; this.step = -1; this.left = 700; this.blink = 0; this.next = 2600; this.svgs = {};
this.refs_ = { svgA: (el) => { this.svgs.A = el; }, svgB: (el) => { this.svgs.B = el; } };
this.toggle = () => this.setState((s) => ({ playing: !s.playing }));
this.picks = {}; for (const k of Object.keys(TIME)) this.picks['pick_' + k] = () => { this.setState({ playing: false, face: k }); this.go(k); };
}
go(k, turn) { this.from = this.now.slice(); this.to = EYES[k].slice(); if (turn !== undefined) this.to[7] = turn; this.t = 0; this.ms = this.mq && this.mq.matches ? 1 : TIME[k]; }
componentDidMount() {
this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
this.onMq = () => this.setState({ playing: !this.mq.matches });
this.mq.addEventListener('change', this.onMq);
this.onMq();
let last = 0;
const tick = (now) => {
const dt = Math.min(50, now - last); last = now;
if (this.state.playing && (this.left -= dt) <= 0) {
this.step = (this.step + 1) % LOOP.length;
const [k, hold, turn] = LOOP[this.step];
this.left = hold + TIME[k]; this.go(k, turn); if (k !== this.state.face) this.setState({ face: k });
}
if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.ms); const e = 1 - (1 - this.t) ** 3; this.now = this.from.map((v, i) => v + (this.to[i] - v) * e); }
if ((this.next -= dt) < 0 && !this.mq.matches) { this.blink = 1; this.next = 2600 + Math.random() * 3200; }
if (this.blink > 0) this.blink = Math.max(0, this.blink - dt / 210);
this.draw();
this.raf = requestAnimationFrame(tick);
};
this.raf = requestAnimationFrame(tick);
}
componentWillUnmount() { cancelAnimationFrame(this.raf); this.mq.removeEventListener('change', this.onMq); }
draw() {
const [w, up0, dn0, tilt, rnd, bias, lift, turn] = this.now, open = up0 + dn0 > 9 ? 1 - 0.92 * Math.sin(Math.PI * this.blink) : 1, up = up0 * open, dn = dn0 * open;
const c = w * (1 - 0.55 * (1 - rnd)), n = (v) => v.toFixed(2);
const d = `M${n(-w)} 0C${n(-c)} ${n(-up * 1.333)} ${n(c)} ${n(-up * 1.333)} ${n(w)} 0C${n(c)} ${n(dn * 1.333)} ${n(-c)} ${n(dn * 1.333)} ${n(-w)} 0Z`;
for (const svg of Object.values(this.svgs)) {
if (!svg) continue;
[...svg.querySelector('[data-eyes]').children].forEach((p, i) => {
const side = i ? 1 : -1, k = 1 + side * bias, sx = side * k * (1 - 0.24 * Math.max(0, -side * turn));
p.setAttribute('d', d); p.setAttribute('transform', `translate(${n(side * 12.6 - 6.5 * turn)} ${n(3 - lift)}) scale(${sx.toFixed(3)} ${k.toFixed(3)}) rotate(${n(-tilt)})`);
});
}
}
renderVals() {
const out = { ...this.refs_, ...this.picks, toggle: this.toggle, playLabel: this.state.playing ? 'Pause' : 'Play' };
for (const k of Object.keys(TIME)) { const on = this.state.face === k; out['on_' + k] = on ? 'true' : 'false'; }
return out;
}
}"""
    side = (f'<div style="display: flex; flex-direction: column; gap: 24px; flex: 1; min-width: 0"><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">{chips}</div>'
            f'<div style="display: flex; align-items: flex-end; justify-content: space-between"><button type="button" onClick="{{{{ toggle }}}}" style="height: 44px; width: 92px; border: 1px solid #0b0b0b; border-radius: 22px; background: #0b0b0b; color: #ffffff; font: inherit; font-size: 15px; cursor: pointer">{{{{ playLabel }}}}</button>{small}</div></div>')
    board("Eyes.dc.html", "White eyes", 1080, 1090, heading("White eyes", "No pupils. The outline does the acting, and the cat looks around by moving its eyes across its face.") + f'<div style="display: flex; gap: 40px">{big_}{side}</div>' + strip, cls, css="\n[data-chip]{border:1px solid #8a8a8a;background:#ffffff;color:#0b0b0b}\n[data-chip][aria-pressed=\"true\"]{border-color:#0b0b0b;background:#0b0b0b;color:#ffffff}")

# ---------- the storyboard of every move ----------
def moves():
    import moves as M
    U = 1 / K; edge = 126 - M.LEDGE * U; ease_ = [(a, v) for a, v in M.scene.STEAL]
    def cat(n, t):
        st, v = M.at(n, t); s = dict(st, head=A(*v[:2]), hsize=v[2], hrot=v[3], turn=v[4], lift=v[5]); e = np.array(v[6:13]); e[1:3] = e[1:3] * (1 - v[13]) + A(.4, 1.2) * v[13]
        thin = lambda g: path(shapely.simplify(g, .12)); return f'<path d="{thin(M.far(st))}{thin(M.near(st))}" fill="{INK}"/>' + (eyes(s, tuple(e)) if e[1] + e[2] > .05 else "")
    def word(n, t):
        at = t + 7.25 if n == "steal" else 13.8 if t < 1.49 else 13.95 + t - 1.49; x, y, r = (float(q) for q in M.pchip([a for a, _ in ease_], [q for _, q in ease_], at)); cx, cy = edge - 12.5, 167
        font = f'font-family="{FONT}" font-size="{22*U:.1f}" font-weight="500" letter-spacing="0"'
        return f'<text x="{edge-25:.1f}" y="182.4" text-anchor="end" fill="{INK}" {font}>project</text><text transform="translate({x*U:.1f} {y*U:.1f}) rotate({r:.0f} {cx:.1f} {cy})" x="{cx:.1f}" y="182.4" text-anchor="middle" fill="{INK}" {font}>s</text>'
    ROWS = [("Rising from the puddle", "Once, when the page opens. After that it is always a cat.", "rise", [(.8, "A puddle"), (1.9, "Eyes"), (3.1, "Ears"), (4.02, "Up it comes"), (4.5, "Wide awake"), (5.5, "Sleepy again")], (-24, -10, 316, 222)),
        ("Falling asleep", "It is already asleep when its tail slips off the line, swings and curls in underneath.", "doze", [(.3, "Nods"), (1.25, "Lies down"), (1.9, "Asleep"), (2.42, "The tail slips"), (2.72, "Swings"), (3.95, "Hangs")], (-24, -8, 316, 292)),
        ("Washing", "It stops halfway with a paw in the air, as if it had been caught.", "wash", [(.1, "Sits"), (.5, "Paw up"), (.68, "Licks"), (2.5, "Stops"), (3.24, "Carries on"), (4.7, "Done")], (-24, -10, 316, 222)),
        ("Stretching", "Front paws out, tail up, then straight down to sleep, tail and all.", "stretch", [(.1, "Sits"), (.6, "Reaches"), (1.25, "Stretches"), (2.66, "Sinks"), (3.2, "Tail down"), (5.3, "Asleep")], (-24, -14, 316, 298)),
        ("Stealing the letter", "Curious, then sly, then startled that it worked, then pleased.", "steal", [(.6, "What is that"), (1.02, "Taps it"), (2.34, "Hooks it"), (2.56, "It came off"), (3.62, "Inspects it"), (4.2, "Pleased")], (-24, -10, 316, 222)),
        ("Giving it back", "It returns the letter, but it is not happy about it.", "giveback", [(.7, "Looks it over"), (1.3, "Paw up"), (1.53, "Pushes"), (1.84, "It went back"), (2.4, "Not amused"), (3.3, "Forgets")], (-24, -10, 316, 222)),
        ("Jumping up", "Same gravity as before. The tail follows, and the front paws land first.", "leapup", [(.6, "Looks up"), (1.6, "Wiggles"), (2.05, "Pushes off"), (2.3, "In the air"), (2.55, "Front paws first"), (3.2, "Lands")], (-20, -40, 336, 252))]
    out = ""
    for title, line, n, frames, box in ROWS:
        cells = "".join(f'<div style="display: flex; flex-direction: column; gap: 8px">{art((floor(-60, 340) if not (n == "leapup" and 2.1 < t < 2.5) else "") + (word(n, t) if n in ("steal", "giveback") else "") + cat(n, t), f"{title}: {cap}", box, 228)}{note(cap)}</div>' for t, cap in frames)
        out += f'<div style="border-top: 1px solid #0b0b0b; padding-top: 16px; display: flex; flex-direction: column; gap: 12px"><div style="display: flex; gap: 16px; align-items: baseline">{h2(title)}{note(line)}</div><div style="display: grid; grid-template-columns: repeat(6, 228px); column-gap: 24px">{cells}</div></div>'
    board("MovesPlush.dc.html", "Every move, redrawn", 1600, H_MOVES, heading("Every move, redrawn", "The same timing and jump physics, with the fuller cat. The eyes now carry the story.") + f'<div style="display: flex; flex-direction: column; gap: 32px">{out}</div>')
H_MOVES = 2250

def main():
    fuller(); new = live_walk(); live_eyes(); moves(); print("middle of the back below a straight line:", sag(B6), "units before,", sag(B7), "now")
    idx = json.loads(Path(LIVE).read_text()); Y = 13314
    add = {"Plush.dc.html": dict(x=0, y=Y, w=1600, h=1660, title="A fuller cat"), "WalkPlush.dc.html": dict(x=1680, y=Y, w=1080, h=960, title="The new walk", is_interactive=True), "Eyes.dc.html": dict(x=1680, y=Y + 1080, w=1080, h=1090, title="White eyes", is_interactive=True), "MovesPlush.dc.html": dict(x=0, y=Y + 1780, w=1600, h=H_MOVES, title="Every move, redrawn")}
    idx["boards"].update(add); idx["order"] += [k for k in add if k not in idx["order"]]; idx["notes"]["round7"] = {"x": 0, "y": Y - 240, "text": "Round 7: a fuller cat with white eyes", "kind": "title1", "maxW": 2760}
    (root / "canvas.json").write_text(json.dumps(idx, indent=1)); print({n: (root / n).stat().st_size // 1024 for n in add}, "KB")
if __name__ == "__main__": main()
