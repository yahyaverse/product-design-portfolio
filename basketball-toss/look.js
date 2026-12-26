// How everything is drawn. Plain WebGL 2, no library.
//
// Everything should look painted by hand: flat overlapping brush patches instead of smooth shading, raked lines and dots
// that slide past the edge, loose pen lines, and no black outline. The painted board itself is in paint.js.

const Look = (() => {
  const COLOURS = `
    const vec3 NAVY = vec3(.082, .090, .235);
    const vec3 PLUM = vec3(.165, .070, .215);
    const vec3 LAVENDER = vec3(.62, .55, .95);
    const vec3 GREEN = vec3(.36, .80, .45);
    const vec3 RED = vec3(.90, .27, .25);
    const vec3 CREAM = vec3(1., .925, .72);
    const vec3 LIGHT = vec3(-.50, .72, .48);
    const vec3 GRAPE = vec3(.265, .012, .245);  // the lines and the name
    const vec3 LILAC = vec3(.655, .420, .900);  // light bouncing into the shadow
    // Paint from dark to light, for the orange things: plum, burgundy, crimson, vermilion, orange, golden yellow, cream.
    // The colours are measured from the ball in design/ball-filmzephyr.png. They stay pure until the very lightest strokes.
    vec3 fire(float l) {
      vec3 c = mix(vec3(.37, .02, .30), vec3(.62, .04, .21), smoothstep(-.95, -.52, l));
      c = mix(c, vec3(.82, .09, .16), smoothstep(-.52, -.20, l));
      c = mix(c, vec3(.96, .24, .05), smoothstep(-.20, .10, l));
      c = mix(c, vec3(1., .42, .01), smoothstep(.10, .38, l));
      c = mix(c, vec3(1., .57, .01), smoothstep(.38, .66, l));
      c = mix(c, vec3(1., .70, .04), smoothstep(.66, .86, l));
      return mix(c, vec3(1., .90, .56), smoothstep(.90, 1.02, l));
    }
  `;
  const TOOLS = `
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
    // Printed dots. p and cell are in pixels; the dots grow with amount, 0 to 1.
    float dots(vec2 p, float cell, float angle, float amount) {
      vec2 c = fract(turn(p, angle) / cell) - .5;
      float r = .72 * sqrt(clamp(amount, 0., 1.)), soft = .7 / cell;
      return amount <= .004 ? 0. : smoothstep(r + soft, r - soft, length(c));
    }
  `;
  // The camera: the world is moved so that the eye is in the middle, turned the way it looks, scaled, and divided by its distance.
  const CAMERA = `
    uniform vec3 eye; uniform mat3 turning; uniform vec2 lens;
    vec4 see(vec3 p) {
      vec3 v = turning * (p - eye);
      float n = .1, f = 300.;
      return vec4(v.xy * lens, -v.z * (f + n) / (f - n) - 2. * f * n / (f - n), -v.z);
    }
  `;
  const head = '#version 300 es\nprecision highp float;\n', out = 'out vec4 paper;\n';

  // ---- Cords: the rim, the net and the pen marks are all short round-ended strokes between two points.
  const cordV = head + CAMERA + `
    layout(location = 0) in vec3 g;   // which end, across, along the round end
    layout(location = 1) in vec4 A;   // one end and its thickness
    layout(location = 2) in vec4 B;   // the other
    layout(location = 3) in vec4 C;   // kind, line around it, random, unused
    uniform float outline;
    out vec2 across; out vec3 S, D, T; flat out vec4 info; out float deep;
    void main() {
      vec3 p = mix(A.xyz, B.xyz, g.x);
      float r = mix(A.w, B.w, g.x);
      T = normalize(eye - p);
      D = B.xyz - A.xyz; D -= T * dot(D, T);
      float len = length(D); D = len > 1e-5 ? D / len : vec3(1, 0, 0);
      S = cross(T, D);
      across = g.yz; info = C;
      p += (S * g.y + D * g.z) * (r + outline * C.y);
      // The dark line sits behind, low and to the right, so it only shows on the shadow side. Round the notes it goes nearly all the way.
      p += outline * (vec3(.62, -.78, 0.) * C.y * (C.x > 1.5 ? .5 : 1.) - T * (r * 1.6 + .004));
      deep = p.z;
      gl_Position = see(p);
    }`;
  const cordF = head + out + COLOURS + TOOLS + `
    uniform float outline, rimZ;
    in vec2 across; in vec3 S, D, T; flat in vec4 info; in float deep;
    void main() {
      vec3 c;
      if (info.x > 4.5) { // the pole's arms
        float k = dot(normalize(S * across.x + D * across.y + T * sqrt(max(0., 1. - dot(across, across)))), normalize(LIGHT));
        paper = vec4(outline > .5 ? vec3(.055, .035, .150) : mix(vec3(.14, .11, .33), vec3(.50, .43, .76), floor(clamp(k * .5 + .5, 0., .99) * 4.) / 3.), 1.); return;
      }
      if (info.x > 1.5) { paper = vec4(outline > .5 ? vec3(.055, .035, .150) : info.x > 3.5 ? vec3(1., .20, .53) : info.x > 2.5 ? vec3(1., .975, .91) : vec3(1., .84, .20), 1.); return; }
      float far = smoothstep(rimZ + .03, rimZ - .12, deep);
      if (outline > .5) { paper = vec4(info.x < .5 ? PLUM : mix(PLUM, vec3(.33, .25, .62), far), 1.); return; }
      vec3 n = normalize(S * across.x + D * across.y + T * sqrt(max(0., 1. - dot(across, across))));
      float l = dot(n, normalize(LIGHT));
      if (info.x < .5) {
        // The rim: each piece is one brush stroke, a little lighter or darker than the next.
        float t = floor(l * 3.2 + info.z * .9) / 3.2;
        c = fire(t * .92 + (info.z - .5) * .22 - .06 - far * .18);
        c = mix(c, LAVENDER, step(l, -.42) * step(.35, info.z) * .8);
      } else {
        // The net: pale cord, half in lavender shadow. The far side is darker all over, so the near side stands out.
        vec3 lit = mix(vec3(1., .985, .96), vec3(.72, .70, .97), far), shade = mix(vec3(.66, .61, .93), vec3(.46, .38, .78), far);
        c = mix(shade, lit, step(.30 + (info.z - .5) * .3, l));
      }
      paper = vec4(c, 1.);
    }`;

  // ---- A flat painted picture: the board, the number sprayed on it, and the pole. part is the piece of it that is used,
  // across and upward are the ways its sides run.
  const pictureV = head + CAMERA + `
    layout(location = 0) in vec2 g; uniform vec3 place, across, upward; uniform vec2 half_; uniform vec4 part; out vec2 uv;
    void main() { uv = part.xy + part.zw * (vec2(g.x, -g.y) * .5 + .5); gl_Position = see(place + across * g.x * half_.x + upward * g.y * half_.y); }`;
  const pictureF = head + out + `
    uniform sampler2D picture; uniform float strength; in vec2 uv;
    void main() { paper = texture(picture, uv) * strength; if (paper.a < .02) discard; }`;

  // ---- The brush patches of the ball. They are painted once onto a round map. Each keeps where its middle is, so
  // later the whole patch gets one flat colour: the light at its middle.
  const patchV = head + `
    layout(location = 0) in vec2 g; layout(location = 1) in vec3 c; layout(location = 2) in vec3 t; layout(location = 3) in vec3 s;
    uniform vec3 right, up, ahead; out vec2 at; flat out vec4 middle;
    void main() {
      vec3 p = c + t * g.x * s.x + cross(c, t) * g.y * s.y;
      at = g; middle = vec4(c * .5 + .5, s.z);
      gl_Position = vec4(dot(p, right), dot(p, up), 0., dot(p, ahead));
    }`;
  const patchF = head + out + TOOLS + `
    in vec2 at; flat in vec4 middle;
    void main() {
      // The ends of a stroke are ragged where the bristles lift off.
      float bristle = hash(vec2(floor(at.y * 9.), middle.a * 91.));
      if (abs(at.x) > 1. - bristle * .22) discard;
      paper = middle;
    }`;

  // ---- The ball: one flat square that always faces you, with a whole ball worked out on it.
  const REACH = 1.42;
  const ballV = head + CAMERA + `
    layout(location = 0) in vec2 g;
    uniform vec3 place, X, Y; uniform float radius; uniform vec4 pull; // which way it is stretched, and how much
    out vec2 q;
    void main() {
      q = g * ${REACH};
      vec2 a = pull.xy, b = vec2(-a.y, a.x);
      vec2 s = a * dot(q, a) * (1. + pull.z) + b * dot(q, b) * (1. - pull.z * .55);
      gl_Position = see(place + (X * s.x + Y * s.y) * radius);
    }`;
  const ballF = head + out + COLOURS + TOOLS + `
    uniform samplerCube patches; uniform sampler2D name;
    uniform vec3 X, Y, Z; uniform mat3 spin; uniform float px, dpr, seed, gone; uniform vec2 middle;
    in vec2 q;
    // The lines of a basketball: two straight round it, two curved. How far the nearest one is.
    float seam(vec3 b) {
      float c = abs(b.x) - .50 - .30 * b.y * b.y;
      return min(min(abs(b.x), abs(b.y)), abs(c) / length(vec2(1., .6 * b.y)));
    }
    // The name is printed along the middle of a long panel, between two lines, and again on the opposite one.
    // Where a point on the ball falls in that print: across 0 to 1, down 0 to 1.
    vec2 print(vec3 b) {
      const vec3 M = vec3(.3665, .9304, 0.);
      if (dot(b, M) < 0.) b.xy = -b.xy;
      float along = atan(-b.z, dot(b, M)), up = asin(clamp(dot(b, vec3(-M.y, M.x, 0.)), -1., 1.));
      return vec2(along / 1.92 + .5, .5 - up / .56);
    }
    float named(vec2 t) { return t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1. ? 0. : smoothstep(.36, .64, texture(name, t).a); }
    vec3 light() { return normalize(LIGHT); }
    // The colour of the paint at one point.
    vec3 painted(vec2 k) {
      float rr = min(dot(k, k), .998);
      vec3 N = X * k.x + Y * k.y + Z * sqrt(1. - rr);
      vec4 m = texture(patches, spin * N);
      vec3 M = normalize((m.xyz * 2. - 1.) * spin);            // the middle of this patch, back in the world
      float l = dot(M, light()) * .80 + dot(N, light()) * .20;  // mostly flat, turning a little with the ball
      l = floor((l * 1.10 - .13 + (m.a - .5) * .46) * 8.) / 8. + .06;
      vec3 c = fire(l);
      // Lavender light bouncing back into the shadow, in a few patches only.
      vec2 away = vec2(dot(M, X), dot(M, Y));
      float back = dot(away, vec2(.62, -.78));
      c = mix(c, LILAC, step(.60, back) * step(.36, fract(m.a * 7.3)) * .92);
      // Now and then a patch of a colour that has no business being there.
      float odd = fract(m.a * 31.7);
      c = mix(c, vec3(1., .31, .30), step(.93, odd) * step(.1, l) * .9);
      c = mix(c, vec3(.52, .16, .72), step(odd, .06) * step(l, .25) * .8);
      return c;
    }
    void main() {
      float aa = 1.3 / px, r = length(q);
      vec2 way = q / max(r, 1e-4);
      float around = atan(q.y, q.x);
      vec2 toLight = normalize(vec2(dot(light(), X), dot(light(), Y)));
      // The edge is cut with a few straight strokes, so it is not quite a circle.
      float sides = 15., k = around / 6.28318 * sides + hash(vec2(floor(seed), 3.));
      float cut = 1. - .012 * (1. - pow(abs(fract(k) * 2. - 1.), 2.)) - .008 * hash(vec2(floor(k), floor(seed)));
      float whole = smoothstep(cut + aa, cut - aa, r);

      vec2 o = vec2(.375, .125) / px;
      vec3 c = (painted(q + o) + painted(q + vec2(-o.y, o.x)) + painted(q - o) + painted(q + vec2(o.y, -o.x))) * .25;

      float rr = min(r * r, .998);
      vec3 N = X * q.x + Y * q.y + Z * sqrt(1. - rr);
      float l = dot(N, light());
      vec2 p = gl_FragCoord.xy - middle;
      float cell = clamp(px / 13., 2.4 * dpr, 6. * dpr);
      // Small printed dots, only where the light turns into shadow.
      c = mix(c, vec3(.36, .0, .26), dots(p, cell, .35, smoothstep(.26, -.06, l) * smoothstep(-.50, -.16, l) * .30) * .55);
      c = mix(c, LILAC, dots(p, cell, .35, smoothstep(-.34, -.62, l) * .24) * .7);

      // The lines: dark plum, painted by hand, with a thin warm light along the side that faces it.
      vec3 b = spin * N;
      float d = seam(b), soft = max(fwidth(d), .004);
      float w = .024 + .020 * noise(b.xy * 3.4 + b.z * 2.1);
      float lit = smoothstep(w + .030 + soft, w + .030 - soft, seam(spin * normalize(N + .030 * light())));
      c = mix(c, fire(l + .36), lit * step(.0, l) * step(.40, noise(b.yz * 7. + 5.)) * .85);
      c = mix(c, mix(GRAPE * .82, GRAPE * 1.12, smoothstep(.1, .8, l)), smoothstep(w + soft, w - soft, d));

      // Bright strokes on top: a slab of cream and a small one next to it.
      vec2 s = turn(q - toLight * .60, -atan(toLight.y, toLight.x) - 1.40);
      float rag = (hash(vec2(floor(s.y * 60.), 1.)) - .5) * .07;
      c = mix(c, CREAM, smoothstep(aa, -aa, max(abs(s.x + rag) - .17, abs(s.y + s.x * s.x * .7) - .040)));
      c = mix(c, vec3(1.), smoothstep(aa, -aa, max(abs(s.x - .27 + rag * .5) - .045, abs(s.y + .05) - .030)));

      // The name, in the same paint as the lines. A pale second print sits behind it, a little off, and moves with every drawing.
      vec2 t = print(b), miss = vec2(.007, .040) + (vec2(hash(vec2(floor(seed), 21.)), hash(vec2(floor(seed), 22.))) - .5) * vec2(.010, .045);
      c = mix(c, fire(l + .42), named(t - miss) * .80);
      c = mix(c, mix(GRAPE * .78, GRAPE, smoothstep(.1, .8, l)), named(t));

      vec4 all = vec4(c, 1.) * whole;

      // Marks that slide past the edge. They are redrawn with every new drawing.
      float big = smoothstep(16. * dpr, 34. * dpr, px); // too fine to see once the ball is far away
      float jump = (hash(vec2(floor(seed), 8.)) - .5);
      float at = atan(way.x * toLight.y - way.y * toLight.x, dot(way, toLight)); // 0 towards the light
      // Raked lines on the light side.
      float line = (r - .895) / .040, i = floor(line);
      float from = .42 + .10 * hash(vec2(i, floor(seed))) + jump * .2, to = from + .46 - .05 * i + .12 * hash(vec2(i, 5.));
      float rake = step(0., line) * step(line, 5.) * step(from, at) * step(at, to) * smoothstep(.30 + aa / .040, .30, abs(fract(line) - .5) + .22 * smoothstep(to - .3, to, at));
      vec4 mark = vec4(mix(vec3(1., .82, .34), vec3(1., .54, .04), step(1., r)), 1.) * rake * big;
      all = mark + all * (1. - mark.a);
      // Dots on the shadow side, shrinking as they leave.
      vec2 grid = vec2((r - .84) / .052, at / .055);
      vec2 near = fract(grid) - .5;
      float size = .40 - .055 * abs(floor(grid.x) - 1.) - .10 * hash(floor(grid) + floor(seed));
      float side = smoothstep(2.05, 2.35, at) * smoothstep(3.05, 2.75, at);
      float spots = step(0., grid.x) * step(grid.x, 5.) * step(.04, side) * smoothstep(size * side + .12, size * side - .06, length(near));
      mark = vec4(mix(LILAC, vec3(.56, .36, .92), step(1., r)), 1.) * spots * big;
      all = mark + all * (1. - mark.a);
      // One loose green stroke that misses the edge.
      float g1 = 1.075 + .030 * (at + 1.7) + .008 * sin(at * 9.);
      float green = smoothstep(.021 + aa, .021, abs(r - g1)) * step(-2.02 + jump * .12, at) * step(at, -1.18 + jump * .2 + .02 * hash(vec2(floor(r * 90.), 2.)));
      mark = vec4(GREEN, 1.) * green * smoothstep(9. * dpr, 16. * dpr, px);
      all = mark + all * (1. - mark.a);
      // Thin pen lines round it, not quite following it.
      for (int n = 0; n < 2; n++) {
        float f = float(n), h = hash(vec2(f + 1., floor(seed) + 2.));
        float where = 1.012 + .030 * sin(around + h * 6.28) + .010 * sin(around * 3. + f * 2.) - f * .012;
        float start = h * 6.28318, run = mod(around - start, 6.28318);
        float pen = smoothstep(.0055 + aa, .0055, abs(r - where)) * step(run, 2.5 + f) * smoothstep(0., .4, run);
        mark = vec4(NAVY, 1.) * pen * .85 * big;
        all = mark + all * (1. - mark.a);
      }
      if (gone > 0.) all *= dots(p, cell * 2., .4, 1.02 - gone);
      if (all.a < .004) discard;
      paper = all;
    }`;

  // ---- Its shadow on the road: one dark dab with a pink line that has slipped off its far side.
  const shadeV = head + CAMERA + `
    layout(location = 0) in vec2 g; uniform vec3 place; uniform float radius; out vec2 q;
    void main() { q = g * 1.5; gl_Position = see(place + vec3(q.x, 0., -q.y) * radius); }`;
  const shadeF = head + out + COLOURS + TOOLS + `
    uniform float dpr, strength, seed; uniform vec2 middle;
    in vec2 q;
    void main() {
      // Its ends are cut by a few broad bristles.
      vec2 k = q; k.x += ((hash(vec2(floor(q.y * 5.5 + .3), floor(seed) + sign(q.x))) - .5) * .12 + (noise(vec2(q.y * 16., seed)) - .5) * .035) * smoothstep(.35, .9, abs(q.x));
      float r = length(k), aa = fwidth(length(q)), around = atan(k.y, k.x);
      float body = smoothstep(1. + aa, 1. - aa, r);
      // As the ball goes up the paint breaks into dots.
      float a = body * (strength > .93 ? 1. : dots(gl_FragCoord.xy - middle, 5. * dpr, .35, strength * 1.1));
      float slip = smoothstep(.042 + aa, .042, abs(length(q - vec2(.10, .02)) - 1.03 + .012 * noise(vec2(around * 6., seed)))) * step(-1.15, around) * step(around, .75) * smoothstep(.55, .85, strength);
      vec4 all = vec4(1., .20, .53, 1.) * slip * (1. - body);
      all += vec4(.035, .025, .100, 1.) * a;
      if (all.a < .004) discard;
      paper = all;
    }`;

  // ---- The last step prints it, with red, green and blue a hair out of line. On a hit they jump apart.
  const pressV = head + 'layout(location = 0) in vec2 g; out vec2 uv; void main() { uv = g * .5 + .5; gl_Position = vec4(g, 0, 1); }';
  const pressF = head + out + TOOLS + `
    uniform sampler2D plate; uniform vec2 one; uniform float dpr, slip, seed, shock, dim, melt; uniform vec3 sky, road;
    in vec2 uv;
    void main() {
      vec2 at = uv;
      if (shock > .01) {
        float band = floor(uv.y * 26. + hash(vec2(seed, 1.)) * 9.);
        at.x += step(.82, hash(vec2(band, seed))) * (hash(vec2(band, seed + 5.)) - .5) * .06 * shock;
      }
      vec2 o = one * dpr * (slip + 5. * shock);
      paper = vec4(texture(plate, at + o * vec2(-1., .3)).r, texture(plate, at).g, texture(plate, at + o * vec2(1., -.3)).b, 1.);
      paper.rgb *= 1. - dim; // behind an open window
      // Towards the bars of a phone's browser it becomes one colour, see edges.js. They don't get darker behind a window, so neither do the edges.
      if (melt > 0.) { float low = gl_FragCoord.y / dpr, high = 1. / one.y / dpr - low; paper.rgb = mix(mix(paper.rgb, road, 1. - smoothstep(3., melt, low)), sky, 1. - smoothstep(3., melt, high)); }
    }`;

  function start(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    const program = (vertex, fragment) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, text); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const where = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const u = gl.getActiveUniform(p, i);
        where[u.name] = [gl.getUniformLocation(p, u.name), u.type];
      }
      return {
        use(values) {
          gl.useProgram(p);
          for (const name in values) {
            const u = where[name], v = values[name];
            if (!u) continue;
            if (u[1] === gl.FLOAT) gl.uniform1f(u[0], v);
            else if (u[1] === gl.FLOAT_VEC2) gl.uniform2fv(u[0], v);
            else if (u[1] === gl.FLOAT_VEC3) gl.uniform3fv(u[0], v);
            else if (u[1] === gl.FLOAT_VEC4) gl.uniform4fv(u[0], v);
            else if (u[1] === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u[0], false, v);
            else gl.uniform1i(u[0], v);
          }
        },
      };
    };
    const buffer = (data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); return b; };
    const attribute = (at, size, stride, offset, each) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4); if (each) gl.vertexAttribDivisor(at, 1); };

    const cords = program(cordV, cordF), picture = program(pictureV, pictureF), ball = program(ballV, ballF);
    const shade = program(shadeV, shadeF), press = program(pressV, pressF);

    const corners = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const square = gl.createVertexArray();
    gl.bindVertexArray(square); buffer(corners); attribute(0, 2, 2, 0);

    // One cord: a strip with a round cap at each end.
    const cap = [];
    for (const [end, way] of [[0, -1], [1, 1]]) for (let i = 0; i < 7; i++) {
      const a = (i / 7 - .5) * Math.PI, b = ((i + 1) / 7 - .5) * Math.PI;
      cap.push(end, 0, 0, end, Math.sin(a), way * Math.cos(a), end, Math.sin(b), way * Math.cos(b));
    }
    cap.push(0, -1, 0, 0, 1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 1, -1, 0);
    const MOST = 900, each = new Float32Array(MOST * 12);
    const cord = gl.createVertexArray();
    gl.bindVertexArray(cord); buffer(new Float32Array(cap)); attribute(0, 3, 3, 0);
    const eachBuffer = buffer(each, gl.DYNAMIC_DRAW);
    attribute(1, 4, 12, 0, true); attribute(2, 4, 12, 4, true); attribute(3, 4, 12, 8, true);
    let count = 0;

    // Paint the ball's patches: big ones all over, then smaller ones, then dabs.
    const patches = gl.createTexture();
    (() => {
      let s = 11; const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const list = [], unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
      for (const [n, long, wide] of [[240, .52, .31], [130, .36, .17], [70, .14, .085]]) for (let i = 0; i < n; i++) {
        const y = 1 - 2 * (i + .5) / n, a = i * 2.399963 + random() * .8, r = Math.sqrt(1 - y * y);
        const c = unit([r * Math.cos(a) + (random() - .5) * .2, y + (random() - .5) * .2, r * Math.sin(a) + (random() - .5) * .2]);
        const near = unit([.3 + random() * .5, 1, (random() - .5) * .8]); // strokes mostly run the same way
        const t = unit([near[1] * c[2] - near[2] * c[1], near[2] * c[0] - near[0] * c[2], near[0] * c[1] - near[1] * c[0]]);
        list.push(...c, ...t, long * (.7 + random() * .6), wide * (.7 + random() * .6), random());
      }
      const SIDE = 384, painter = program(patchV, patchF), array = gl.createVertexArray();
      gl.bindVertexArray(array); buffer(corners); attribute(0, 2, 2, 0);
      buffer(new Float32Array(list)); attribute(1, 3, 9, 0, true); attribute(2, 3, 9, 3, true); attribute(3, 3, 9, 6, true);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, patches); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.RGBA8, SIDE, SIDE);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, SIDE, SIDE);
      [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]],
        [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]].forEach(([right, up, ahead], i) => {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, patches, 0);
        gl.clearColor(.5, 1, .5, .5); gl.clear(gl.COLOR_BUFFER_BIT);
        painter.use({ right, up, ahead }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 9);
      });
      gl.deleteFramebuffer(frame);
    })();

    // A picture painted on an ordinary canvas.
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    function load(source, texture) {
      const t = texture || gl.createTexture();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    }

    // Drawn with smooth edges first, then copied to a texture for the press.
    let W = 0, H = 0, smooth, flat, texture, store = [], view;
    function size(w, h) {
      if (w === W && h === H) return;
      W = w; H = h;
      if (smooth) { gl.deleteFramebuffer(smooth); gl.deleteFramebuffer(flat); gl.deleteTexture(texture); store.forEach((r) => gl.deleteRenderbuffer(r)); }
      const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      smooth = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
      store = [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([format, at]) => {
        const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r);
        return r;
      });
      gl.activeTexture(gl.TEXTURE0);
      texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      flat = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, flat);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }

    function begin(v) {
      view = v; count = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth); gl.viewport(0, 0, W, H);
      gl.depthMask(true); gl.clearColor(.051, .043, .133, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    // kind: 0 the rim, 1 the net, 2 yellow pen, 3 white pen, 4 pink pen, 5 the arms behind the board.
    function addCord(a, ra, b, rb, kind, around = 0, chance = .5) {
      if (count < MOST) each.set([a[0], a[1], a[2], ra, b[0], b[1], b[2], rb, kind, around, chance, 0], count++ * 12);
    }
    function drawCords(more) {
      gl.bindVertexArray(cord); gl.bindBuffer(gl.ARRAY_BUFFER, eachBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, each, 0, count * 12);
      for (const outline of [1, 0]) { cords.use({ ...view, ...more, outline }); gl.drawArraysInstanced(gl.TRIANGLES, 0, cap.length / 3, count); }
      count = 0;
    }
    function flatOn(which, more, deep) {
      gl.enable(gl.BLEND); gl.depthMask(!!deep);
      gl.bindVertexArray(square); which.use({ ...view, ...more }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
    function drawPicture(t, more) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); flatOn(picture, { strength: 1, part: [0, 0, 1, 1], across: [1, 0, 0], upward: [0, 1, 0], ...more, picture: 0 }, true); }
    function drawBall(print, more) {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_CUBE_MAP, patches); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, print);
      flatOn(ball, { ...more, patches: 1, name: 2 });
    }
    // The drawing is finished: keep it, for printing and for the glass.
    function take() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    function print(more) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.bindVertexArray(square); press.use({ dpr: view.dpr, ...more, plate: 0, one: [1 / W, 1 / H] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    return { gl, program, buffer, attribute, square, size, load, begin, addCord, drawCords, drawPicture, drawBall, take, print, plate: () => ({ picture: texture, W, H }), drawShade: (more) => flatOn(shade, more) };
  }
  return { start, CAMERA, TOOLS };
})();
