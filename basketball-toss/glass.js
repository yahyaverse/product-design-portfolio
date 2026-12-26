// The glass that the round buttons and the windows are made of.
//
// It is drawn into the picture of the street instead of with CSS, so it can really bend and blur the signs behind it on
// every phone (Safari can't bend with CSS). The words on top are ordinary HTML. A window grows out of the button that
// opened it and goes back into it: any <dialog data-from="the button's id"> does that.

const Glass = (() => {
  // In CSS pixels. bezel: how wide the bent edge is; thick: how much it bends; frost: 0 clear, 1 misty, 2 frosted;
  // most: how bright the street may get behind the words, so white can always be read on it.
  const CHIP = { bezel: 17, thick: 15, frost: 1.05, most: .46, shade: .30, corner: 2 };
  const PANE = { bezel: 26, thick: 34, frost: 2, most: .37, shade: .46, corner: 2.5, round: 36 };
  const DIM = .34, SPRING = { response: .36, damping: .84 }; // how dark the street gets round a window, and how the glass moves

  const head = '#version 300 es\nprecision highp float; precision highp int;\n';
  const allV = head + 'layout(location = 0) in vec2 g; out vec2 uv; void main() { uv = g * .5 + .5; gl_Position = vec4(g, 0, 1); }';
  const smallF = head + `uniform sampler2D from; uniform vec2 step_; in vec2 uv; out vec4 paper;
    void main() { paper = (texture(from, uv + step_) + texture(from, uv - step_) + texture(from, uv + step_ * vec2(1, -1)) + texture(from, uv - step_ * vec2(1, -1))) * .25; }`;
  const blurF = head + `uniform sampler2D from; uniform vec2 step_; uniform float wide; in vec2 uv; out vec4 paper;
    void main() {
      vec4 sum = vec4(0); float all = 0.;
      for (int i = -8; i <= 8; i++) { float x = float(i), w = exp(-x * x / (2. * wide * wide)); sum += texture(from, uv + step_ * x) * w; all += w; }
      paper = sum / all;
    }`;
  const paneV = head + `layout(location = 0) in vec2 g; uniform vec2 whole; uniform vec4 box; uniform float dpr; out vec2 p;
    void main() { p = g * (box.zw + 64. * dpr); gl_Position = vec4((box.xy + p) / whole * 2. - 1., 0, 1); }`;
  const paneF = head + `
    uniform sampler2D plate, near, far; uniform vec2 whole; uniform vec4 box;
    uniform float dpr, round_, corner, bezel, thick, frost, most, shade, shown, bend, glow, solid, melt;
    in vec2 p; out vec4 paper;
    float away(vec2 p) {
      vec2 q = abs(p) - box.zw + round_, o = max(q, 0.);
      return min(max(q.x, q.y), 0.) + pow(pow(o.x, corner) + pow(o.y, corner), 1. / corner) - round_;
    }
    void main() {
      float d = away(p), inside = smoothstep(.6, -.6, d) * shown;
      // The shadow it casts on the street.
      float under = shade * exp(-pow(max(away(p + vec2(0., 12. * dpr)), 0.) / (26. * dpr), 2.)) * shown;
      if (melt > 0.) { float y = (box.y + p.y) / dpr; under *= smoothstep(3., melt, min(y, whole.y / dpr - y)); } // none on the bars of a phone's browser, see edges.js
      if (inside <= .001) { paper = vec4(0., 0., 0., under); return; }

      // Which way is out, and how light bends on the round edge: like a real lens, a little more at every step outwards.
      vec2 q = abs(p) - box.zw + round_;
      vec2 n = (q.x > 0. && q.y > 0. ? normalize(pow(q, vec2(corner - 1.))) : q.x > q.y ? vec2(1, 0) : vec2(0, 1)) * sign(p);
      float x = clamp(-d / bezel, 0., 1.), u = 1. - x, u4 = u * u * u * u;
      float slope = u * u * u / pow(max(1. - u4, .002), .75) * thick / bezel, a = atan(slope);
      float move = tan(a - asin(sin(a) / 1.5)) * thick * (.55 + .6 * pow(1. - u4, .25)) * bend;
      vec2 at = (box.xy + p - n * move) / whole, apart = n * move * .09 / whole;

      vec3 clear = vec3(texture(plate, at + apart).r, texture(plate, at).g, texture(plate, at - apart).b);
      vec3 mist = vec3(texture(near, at + apart).r, texture(near, at).g, texture(near, at - apart).b), soft = texture(far, at).rgb;
      float f = frost * mix(1., .16, smoothstep(.05, .95, u)) * shown;
      vec3 c = f < 1. ? mix(clear, mist, f) : mix(mist, soft, f - 1.);

      // Keep the colours, but never so bright that the words get lost. The edge may shine more, no words are there.
      const vec3 EYE = vec3(.2126, .7152, .0722);
      float top = mix(most, .95, u * u * .75), l = dot(c, EYE);
      c = max(mix(vec3(l), c, 1.5), 0.); l = max(dot(c, EYE), max(c.r, max(c.g, c.b)) * .62);
      c *= top * (1. - exp(-l / top)) / max(l, .001);
      c += vec3(.022, .024, .046) * (1. + .8 * p.y / box.w) + glow;
      c = mix(c, vec3(.105, .10, .17), solid);

      // Light runs along the rim, brightest at the top left, and comes out again on the other side.
      float lit = dot(n, vec2(-.51, .86)), line = smoothstep(-1.7 * dpr, -.5 * dpr, d);
      float ray = lit > 0. ? pow(lit, 2.2) : .62 * pow(-lit, 2.6);
      c += (line * (.13 + .72 * ray) + u4 * u * (.05 + .16 * ray)) * mix(vec3(1.), soft * 1.9 + .12, .45) * (1. - solid * .5);
      paper = vec4(c * inside, inside + under * (1. - inside));
    }`;

  function start(look, dabs, windows) {
    const { gl } = look, small = look.program(allV, smallF), blur = look.program(allV, blurF), glass = look.program(paneV, paneF);
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), plain = [matchMedia('(prefers-reduced-transparency: reduce)'), matchMedia('(prefers-contrast: more)')];

    // ---- The street, blurred: a little at half size, a lot at a quarter.
    let made = '', sheets = [];
    function sheet(w, h) {
      const picture = gl.createTexture(), frame = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      return { picture, frame, w, h };
    }
    function pass(which, from, to, more) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame); gl.viewport(0, 0, to.w, to.h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from); which.use({ from: 0, ...more }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // Each new drawing of the street goes through here.
    function soak(dpr) {
      if (!all().some((g) => g.shown > .004)) return;
      const { picture, W, H } = look.plate(), size = [W, H, dpr].join();
      if (size !== made) {
        made = size; for (const s of sheets) { gl.deleteTexture(s.picture); gl.deleteFramebuffer(s.frame); }
        sheets = [2, 2, 4, 4].map((n) => sheet(Math.max(1, Math.round(W / dpr / n)), Math.max(1, Math.round(H / dpr / n))));
      }
      const [near, spare, far, other] = sheets;
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(look.square);
      pass(small, picture, near, { step_: [dpr / 2 / W, dpr / 2 / H] });
      pass(small, near.picture, far, { step_: [.5 / near.w, .5 / near.h] });
      pass(blur, near.picture, spare, { step_: [1 / near.w, 0], wide: 1.1 }); pass(blur, spare.picture, near, { step_: [0, 1 / near.h], wide: 1.1 });
      pass(blur, far.picture, other, { step_: [1 / far.w, 0], wide: 2.5 }); pass(blur, other.picture, far, { step_: [0, 1 / far.h], wide: 2.5 });
    }

    // ---- The pieces of glass. Each one has numbers that are on their way somewhere, like on a spring.
    const NAMES = ['x', 'y', 'w', 'h', 'round', 'shown', 'bend', 'bezel', 'thick', 'frost', 'most', 'shade', 'corner', 'glow'];
    const piece = () => ({ ...Object.fromEntries(NAMES.map((n) => [n, 0])), speed: {}, corner: 2, bezel: 1, most: .4 });
    const chips = dabs.map((e) => ({ e, ...piece() })), pane = { ...piece(), from: null, open: null };
    const all = () => [...chips, pane];
    let dim = 0;
    function follow(g, aims, dt) {
      const w = 2 * Math.PI / SPRING.response, steps = Math.max(1, Math.ceil(dt / .004)), t = dt / steps; let still = true;
      for (const n in aims) {
        let v = g.speed[n] || 0, off = g[n] - aims[n];
        for (let k = 0; k < steps; k++) { v += (-w * w * off - 2 * SPRING.damping * w * v) * t; off += v * t; }
        if (Math.abs(off) < .002 && Math.abs(v) < .02) { off = 0; v = 0; } else still = false;
        g[n] = aims[n] + off; g.speed[n] = v;
      }
      return !still;
    }
    function put(g, values) { let changed = false; for (const n in values) if (Math.abs(g[n] - values[n]) > .001) { g[n] = values[n]; g.speed[n] = 0; changed = true; } return changed; }
    // Where something is on the picture, as a middle and half a size. (An iPhone pushes the picture up when the keyboard comes,
    // but not the windows.) The glass of a button is a little smaller than what you can hit.
    const place = (e, less) => { const r = e.getBoundingClientRect(), c = gl.canvas.getBoundingClientRect(); return { x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2, w: r.width / 2 - less, h: r.height / 2 - less }; };
    const chipLook = (at) => ({ ...at, ...CHIP, round: Math.min(at.w, at.h) }), paneLook = (at) => ({ ...at, ...PANE, round: Math.min(PANE.round, at.w, at.h) });

    // Says whether anything moved, so it has to be drawn again.
    function move(dt) {
      let moved = false; const open = windows.find((w) => w.open) || null;
      if (open) {
        const from = open.dataset.from ? dabs.find((e) => e.id === open.dataset.from) : null, aim = paneLook(place(open, 0));
        if (from) pane.from = from;
        if (pane.shown < .004) { // it starts as the button, or, without one, a little smaller and thin as air
          const start_ = pane.from && !calm.matches ? { ...chipLook(place(pane.from, 4)), shown: 1, bend: 1 } : { ...aim, ...(calm.matches ? {} : { w: aim.w * .94, h: aim.h * .94 }), shown: .005, bend: calm.matches ? 1 : 0 };
          put(pane, { ...start_, glow: 0 });
        }
        if (calm.matches) { moved = put(pane, aim) || moved; moved = follow(pane, { shown: 1, bend: 1, glow: 0 }, dt) || moved; }
        else moved = follow(pane, { ...aim, shown: 1, bend: 1, glow: 0 }, dt) || moved;
      } else if (pane.shown > 0) {
        const home = pane.from && !pane.from.hidden && !calm.matches;
        if (home) {
          const aim = chipLook(place(pane.from, 4)); moved = true;
          follow(pane, { ...aim, shown: 1, bend: 1 }, dt);
          // Home: from here it is the button again.
          if (Math.abs(pane.w - aim.w) < 1 && Math.abs(pane.x - aim.x) < 1 && Math.abs(pane.y - aim.y) < 1) { const chip = chips.find((c) => c.e === pane.from); put(chip, { ...aim, shown: 1, bend: 1 }); put(pane, { shown: 0 }); pane.from = null; }
        } else { moved = true; follow(pane, { shown: 0, ...(calm.matches ? {} : { bend: 0 }) }, dt); if (pane.shown < .01) { put(pane, { shown: 0 }); pane.from = null; } }
      } else pane.from = null;
      pane.open = open;
      for (const c of chips) {
        if (c.e.hidden) { moved = put(c, { shown: 0 }) || moved; continue; }
        const at = place(c.e, 4); moved = put(c, chipLook(at)) || moved;
        if (c.e === pane.from) { moved = put(c, { shown: 0 }) || moved; continue; } // it is the window now
        moved = follow(c, { shown: open ? 0 : 1, bend: 1, glow: c.e.matches(':active') ? .16 : 0 }, dt) || moved;
      }
      const was = dim; dim += ((open ? DIM : 0) - dim) * (1 - Math.exp(-14 * dt)); if (Math.abs(dim - (open ? DIM : 0)) < .002) dim = open ? DIM : 0;
      return moved || dim !== was;
    }

    function draw(dpr, melt) {
      const { picture, W, H } = look.plate(), seen = all().filter((g) => g.shown > .004);
      if (!seen.length || !sheets.length) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(look.square);
      [picture, sheets[0].picture, sheets[2].picture].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      glass.use({ plate: 0, near: 1, far: 2, whole: [W, H], dpr, melt, solid: plain.some((m) => m.matches) ? .94 : 0 });
      for (const g of seen) {
        const round = Math.max(1, Math.min(g.round, g.w, g.h));
        glass.use({ box: [g.x * dpr, H - g.y * dpr, g.w * dpr, g.h * dpr], round_: round * dpr, corner: Math.max(2, g.corner), bezel: Math.min(g.bezel, round) * dpr, thick: g.thick * dpr, frost: g.frost, most: g.most, shade: g.shade, shown: Math.min(1, Math.max(0, g.shown)), bend: g.bend, glow: g.glow });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);
    }
    return { soak, move, draw, get dim() { return dim; } };
  }
  return { start };
})();
