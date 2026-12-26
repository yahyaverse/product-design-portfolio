// The street round the hoop: Shibuya Crossing at night, in 3D. The shapes of the buildings are real, from Japan's open
// city model PLATEAU; design/shibuya paints them and saves what is loaded here. This draws them, wets the road, has
// Kengo watch the game from two of the video screens, lets the signs glow, and makes one of them jump now and then.

const Street = (() => {
  const POLE = { z: -4.5, half: [.5, 1], foot: .06 };
  const LOOKING = 0, BLINKING = 1, PLEASED = 2, SORRY = 3;
  const MOST = 2.8e6, FEWER = .75e6; // the street is drawn with at most this many points, or fewer on a phone that can't keep up
  const { CAMERA, TOOLS } = Look, head = '#version 300 es\nprecision highp float;\nprecision highp sampler2DArray;\n';

  // The lit air over the street: pink to the right, where Q-FRONT is, and blue to the left. side is which way you look, in radians.
  const HAZE = `
    vec3 dusk(float side) { return mix(mix(vec3(.040, .185, .560), vec3(.270, .080, .540), smoothstep(-.75, .10, side)), vec3(.580, .080, .460), smoothstep(-.05, .70, side)); }
    vec3 haze(float side) { return mix(mix(vec3(.020, .165, .400), vec3(.070, .100, .390), smoothstep(-.75, .10, side)), vec3(.230, .070, .360), smoothstep(-.05, .70, side)); }
    // Mist: thicker further away and lower down. Bright signs come through it better than dark walls.
    float mist(float away, float up) { return (1. - exp(-max(0., away - 17.) * .024)) * mix(1., .62, smoothstep(0., 26., up)); }
    vec3 far(vec3 c, float away, float side, float up) {
      float lit = smoothstep(.34, .72, max(c.r, max(c.g, c.b)));
      return mix(c, haze(side) * mix(1.06, .92, smoothstep(0., 20., up)), mist(away, up) * (1. - .93 * lit));
    }
  `;
  // ---- The walls.
  const wallV = head + CAMERA + `
    layout(location = 0) in vec3 p; layout(location = 1) in vec4 q; uniform float mirror;
    out vec2 at; flat out vec2 how; out float away; out vec3 way;
    void main() { at = q.xy; how = q.zw; away = distance(p, eye); way = p - eye; gl_Position = see(vec3(p.x, p.y * mirror, p.z)); }`;
  const wallF = head + TOOLS + HAZE + `
    uniform sampler2D sheet; uniform sampler2DArray tiles; uniform vec2 sheetSize; uniform vec4 off; uniform float mood, jolt;
    in vec2 at; flat in vec2 how; in float away; in vec3 way; out vec4 paper;
    void main() {
      vec3 c; vec2 t = at / 2400., s = vec2(t.x, at.y / 420.);          // 24 metres of wall, or 4.2 of shops
      vec4 painted = texture(sheet, at / sheetSize), plain = texture(tiles, vec3(t.x, -t.y, max(how.x, 0.))), shops = texture(tiles, vec3(s.x, -s.y, 6.));
      if (how.x < -1.5) c = vec3(.030, .034, .092);
      else if (how.x < -.5) {
        // The sign that jumps: slices of it knocked sideways, even past its edge, with red and blue torn apart.
        vec2 k = (at - off.xy) / max(off.zw, 1.);
        if (jolt > 0. && k.y > 0. && k.y < 1. && k.x > -.09 && k.x < 1.09) {
          float band = floor(k.y * 13. + hash(vec2(jolt, 2.)) * 4.), hit = step(.52, hash(vec2(band, jolt))), move = hit * (hash(vec2(band, jolt + 5.)) - .5) * .17, tear = .010 + .022 * hit;
          vec2 dx = dFdx(at) / sheetSize, dy = dFdy(at) / sheetSize; vec3 x = k.x + vec3(move - tear, move, move + tear);
          if (k.x > 0. && k.x < 1. || x.y > 0. && x.y < 1.) { x = clamp(x, .004, .996); vec4 mid = textureGrad(sheet, vec2(off.x + x.y * off.z, at.y) / sheetSize, dx, dy);
            painted = vec4(textureGrad(sheet, vec2(off.x + x.x * off.z, at.y) / sheetSize, dx, dy).r, mid.g, textureGrad(sheet, vec2(off.x + x.z * off.z, at.y) / sheetSize, dx, dy).b, mid.a) * mix(1., 1.22, hit); }
        }
        if (painted.a < .5) discard;
        c = painted.rgb / painted.a;
      } else if (how.x > 6.5) { // the video screens
        vec2 k = vec2(at.x, 100. - at.y) / 100.; float band = floor(k.y * 15. + hash(vec2(jolt, 2.)) * 4.), hit = step(.5, jolt) * step(off.z, 0.) * step(.5, hash(vec2(band, jolt))), move = hit * (hash(vec2(band, jolt + 5.)) - .5) * .2, tear = .007 + .02 * hit;
        c = vec3(texture(tiles, vec3(k.x + move - tear, k.y, 7. + mood)).r, texture(tiles, vec3(k.x + move, k.y, 7. + mood)).g, texture(tiles, vec3(k.x + move + tear, k.y, 7. + mood)).b); c *= mix(.86, 1.10, step(.34, fract(k.y * 46.)));
      }
      else c = mix(plain.rgb, shops.rgb, step(at.y, 420.));
      c *= how.y;
      // Far away it all sinks into the lit haze over the city.
      paper = vec4(far(c, away, atan(way.x, -way.z), way.y), min(.9, mist(away, 0.) * 1.3)); // and how far off it is, for the printing
    }`;

  // ---- The road.
  const roadV = head + CAMERA + `
    layout(location = 0) in vec2 g; out vec3 p; void main() { p = vec3(g.x * 150., 0., g.y * 150. - 60.); gl_Position = see(p); }`;
  const roadF = head + TOOLS + HAZE + `
    uniform vec3 eye; uniform mat3 turning; uniform vec2 lens; uniform sampler2D road, marks, wet; uniform vec4 map; uniform mat3 real; uniform vec2 screen; uniform float ready; uniform vec4 signals[12];
    in vec3 p; out vec4 paper;
    float cut(float v) { float w = max(fwidth(v) * .7, .015); return smoothstep(.5 - w, .5 + w, v); } // a clean edge, however near
    // Where in the upside-down street you see what lies in direction a, e below the horizon.
    vec2 below(float a, float e) { vec3 v = turning * vec3(sin(a), -e, -cos(a)); return v.xy * lens / -v.z * .5 + .5; }
    // A wet road takes the violet out of the light: what is left is red, yellow, teal or blue.
    vec3 clear(vec3 c) { return mix(vec3(c.r * .34, c.g * .21, max(c.b * .55, c.r * .20)), vec3(c.r * .30, max(c.g * .85, c.b * .58), c.b), smoothstep(-.06, .10, c.b - c.r * .96)); }
    // The road is cut into upright strips. A piece of a strip has one flat colour, that of the light it stands under, and w
    // is how strong that light is.
    vec4 patched(float a, float e) {
      float x = a * 21., i = floor(x); i -= step(x - i, hash(vec2(i, 3.)) * .55); float h = hash(vec2(i, 8.)), k = hash(vec2(i, 12.));
      float y = e * 5.2 + h * 3. + (hash(vec2(floor(a * 300.), 5.)) - .5) * .05, j = floor(y);
      vec3 c = textureLod(wet, below((i + 1.) / 21., max(.075, (j + .5 - h * 3.) / 5.2 * .52)), 2.8).rgb; float most = max(c.r, max(c.g, c.b)), least = min(c.r, min(c.g, c.b));
      vec3 cool = k < .45 ? vec3(.05, .60, .72) : k < .80 ? vec3(.06, .28, .80) : vec3(.16, .80, .76), warm = c.g > c.r * .50 ? (k < .42 ? vec3(1., .62, .10) : k < .66 ? vec3(.95, .36, .08) : vec3(.92, .11, .20)) : (k < .75 ? vec3(.92, .11, .24) : vec3(.72, .06, .46));
      vec3 flat_ = least > most * .66 ? (k < .30 ? vec3(1., .62, .14) : cool) : mix(warm, cool, step(c.r * 1.02, max(c.b, c.g)));
      return vec4(flat_ * mix(.86, 1.06, hash(vec2(j, i))), smoothstep(.34, .42, max(c.r, max(c.g, c.b * .90))) * step(.36, hash(vec2(i, j))));
    }
    void main() {
      vec2 at = (real * vec3(p.xz, 1.)).xy; float away = distance(p, eye);
      vec2 u = (at + (vec2(noise(at * .9), noise(at * .9 + 7.)) - .5) * .05 - map.xy) / map.z; u.y = 1. - u.y;
      float inside = step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.) * ready;
      vec3 m = mix(vec3(0., .25, 0.), texture(road, u).rgb, inside);
      float paint = m.r - .502, side = (m.g - .502) * 4., yellow = m.b - .502, soft = max(fwidth(paint) * .7, .003), edge = max(fwidth(side) * .7, .012);
      // Flat marks of a wide brush, along the bars: lighter and darker.
      vec3 mark = texture(marks, turn(at, -.1745) / 6.).rgb; float light = cut(mark.r), dark = cut(mark.g);
      // The signs in the wet road, twice: as a soft light, and on top of it in flat patches, printed a little out of line.
      vec3 way = p - eye; float a = atan(way.x, -way.z), e = -way.y / length(way.xz); vec2 s = gl_FragCoord.xy / screen; vec3 shine = vec3(0.);
      for (int i = 0; i < 6; i++) shine += textureLod(wet, s - vec2(0., .04 * float(i)), 3.7).rgb; shine /= 6.;
      // Long flat bands of the road are nearly dry, and cut them off.
      vec2 v = vec2(a * 1.1, log2(away) * .62); float dry = max(cut(texture(marks, v).r), cut(texture(marks, v * .57 + .31).r));
      // Three looks side by side, a little different for every point, so the patches have soft grainy edges, with red leaning left and blue leaning right.
      vec3 piece = vec3(0.), full = vec3(0.); if (dry < .98 && inside > .5) { float grain = hash(gl_FragCoord.xy * .37) - .5; for (int i = 0; i < 3; i++) { float k = float(i) - 1.; vec4 one = patched(a + (k + grain) * .0036, e + (k * .5 + grain) * .012); vec3 weigh = (vec3(.33) + vec3(-.13, 0., .13) * k) * one.w; piece += one.rgb * weigh; full += weigh; } }
      piece = piece / max(full.g, .02) * mix(.95, 1.04, hash(vec2(floor(a * 300.), 2.))); float on = min(full.g, 1.) * step(.5, inside) * mix(1., .82, smoothstep(.12, .55, e)) * (1. - dry); // fainter towards you
      // Under every traffic light a thin strip of its red or green: x where, y how far down it starts, z which, w how wide.
      for (int i = 0; i < 12; i++) { vec4 l = signals[i]; if (l.w > 0.) { float d = abs(a - l.x) + (hash(vec2(floor(e * 90.), float(i))) - .5) * .0016, long_ = step(l.y * .85, e) * step(e, l.y * 2.6 + .12) * step(.22, hash(vec2(floor(e * 11.), float(i) + 3.))) * (1. - dry); float here = smoothstep(l.w + .003, l.w - .003, d) * long_ * .72; piece = mix(piece, l.z > .5 ? vec3(.10, .72, .44) : vec3(.95, .12, .20), here); on = max(on, here); } }
      shine = clear(max(shine - vec3(.05, .045, .15), 0.));
      vec3 tint = max(mix(vec3(dot(shine, vec3(.33))), shine, 1.6), 0.); tint *= mix(vec3(1.), tint / max(.001, max(tint.r, max(tint.g, tint.b))), .65) * 1.35; vec3 pool = tint * 1.7; float much = max(tint.r, max(tint.g, tint.b)); pool /= 1. + pool * .7;
      float near = smoothstep(9., 2.2, away);
      vec3 c = mix(vec3(.026, .088, .140), vec3(.012, .044, .078), near); c = mix(c, c * 1.30, light * near); c = mix(c, c * .66, dark * near);
      c = mix(c, vec3(.044, .130, .190), dry * .66);
      c = c * (1. - .35 * min(1., much * 1.6)) + pool * mix(.55, .48, near) * (1. - .5 * dry); c = mix(c, piece, on * .68);
      // Drops of the same light, scattered round it.
      vec2 g = vec2(a, e) * 74., cell = floor(g); float h = hash(cell), drop = length(fract(g) - .5 - (vec2(hash(cell + 3.), hash(cell + 7.)) - .5) * .6), big = .05 + .20 * hash(cell + 9.) * hash(cell + 4.);
      float spray = smoothstep(big + .04, big, drop) * step(h, .26 * smoothstep(.07, .28, much)) * smoothstep(9., 5., away); float hue = hash(cell + 21.);
      vec3 bead = tint.r > tint.b * .95 ? (hue < .4 ? vec3(.97, .74, .32) : hue < .7 ? vec3(.93, .50, .28) : vec3(.92, .28, .34)) : (hue < .5 ? vec3(.36, .76, .84) : vec3(.30, .56, .86)); c = mix(c, bead, spray * .65);
      vec3 white = mix(vec3(.530, .725, .745), vec3(.440, .590, .660), near);
      white = mix(white, mix(white, vec3(.80, .90, .93), .50), light); white = mix(white, white * vec3(.68, .73, .78), dark);
      white = mix(white, white * mix(vec3(1.), tint / max(much, .001), .20) * (1. + much * .40) + tint * .10, smoothstep(.0, .22, much)); white = mix(white, piece, on * .29); white = mix(white, bead, spray * .35);
      c = mix(c, white, smoothstep(-soft, soft, paint));
      // The pavement is a little lighter, with a pale kerb.
      vec3 stone = mix(vec3(.036, .082, .138), vec3(.054, .112, .178), light) * (1. - .25 * dark) + pool * .45; stone = mix(stone, piece, on * .28);
      vec2 slab = abs(fract(at / .9) - .5); stone *= 1. - .22 * smoothstep(.478, .486, max(slab.x, slab.y)) * smoothstep(30., 12., away);
      c = mix(c, stone, smoothstep(-edge, edge, side)); c = mix(c, vec3(.19, .32, .44), smoothstep(-edge, edge, .11 - abs(side - .05)) * .85);
      c = mix(c, vec3(.92, .62, .08), smoothstep(-.01, .01, yellow) * .85);
      // Printed dots where the light on it gets thin.
      float faint = smoothstep(.02, .10, much) * smoothstep(.50, .16, much); c += (tint * .40 + vec3(.01, .02, .035)) * dots(gl_FragCoord.xy, screen.y / 260., .5, faint * .26);
      // Slate, not violet: where red and blue both beat green, trade some of the red for green. The patches keep their colour.
      c += max(min(c.r, c.b) - c.g, 0.) * (1. - max(on, spray)) * vec3(-.80, .55, -.10);
      paper = vec4(mix(c, mix(haze(a), vec3(.024, .120, .230), .80), mist(away, 0.)), min(.9, mist(away, 0.) * 1.3));
    }`;

  // ---- Lamps and traffic lights: a bright dot in two flat rings of its own light.
  const lampV = head + CAMERA + `
    layout(location = 0) in vec2 g; layout(location = 1) in vec3 p; layout(location = 2) in vec2 size; layout(location = 3) in vec3 colour; uniform float mirror;
    out vec2 q; flat out vec2 r; flat out vec3 c; out float away;
    void main() {
      vec3 at = vec3(p.x, p.y * mirror, p.z), z = normalize(eye - at), x = normalize(cross(vec3(0., 1., 0.), z)), y = cross(z, x); float far = max(size.x, size.y) * 1.08;
      q = g * far; r = size; c = colour; away = distance(p, eye); gl_Position = see(at + x * q.x + y * q.y + z * .05);
    }`;
  const lampF = head + TOOLS + `
    in vec2 q; flat in vec2 r; flat in vec3 c; in float away; out vec4 paper;
    void main() {
      float d = length(q), aa = fwidth(d) * .8, solid = smoothstep(r.x + aa, r.x - aa, d), t = clamp(1. - d / max(r.y, .001), 0., 1.) * step(.01, r.y);
      vec3 light = c * (t * t * t * .60 + t * .14 + .13 * smoothstep(r.y * .52 + aa, r.y * .52 - aa, d) * step(.01, r.y));
      paper = vec4(mix(light, mix(c, vec3(1.), r.y > 0. ? .6 : 0.), solid), solid);
    }`;

  // ---- The sky, drawn behind everything, and later the light in the air over the whole street. ray is the way the eye looks there.
  const rayV = head + `
    layout(location = 0) in vec2 g; uniform mat3 turning; uniform vec2 lens; out vec3 ray; out vec2 uv;
    void main() { ray = vec3(g / lens, -1.) * turning; uv = g * .5 + .5; gl_Position = vec4(g, 1., 1.); }`;
  const RAY = `
    uniform sampler2D strokes; uniform vec2 screen; uniform float dpr; in vec3 ray; in vec2 uv; out vec4 paper;
    vec2 around() { return vec2(atan(ray.x, -ray.z), ray.y / length(ray.xz)); } // stays with the street as you look around
  `;
  const skyF = head + RAY + HAZE + `
    void main() {
      vec2 k = around(); vec4 a = texture(strokes, k * vec2(.42, .62)), b = texture(strokes, k * vec2(1.1, 1.5) + .4);
      float up = clamp(k.y + (a.b - .5) * .34 + (b.b - .5) * .10, 0., 1.4); up = floor(up * 10. + .5) / 10.;
      vec3 c = mix(dusk(k.x), vec3(.085, .070, .390), smoothstep(.02, .42, up)); c = mix(c, vec3(.022, .026, .185), smoothstep(.35, .95, up));
      a = texture(strokes, k * .95); paper = vec4(c * (1. + (a.b - .5) * .26), 1.);
    }`;
  // ---- The glow. First only what is bright, then that blurred, narrow and wide.
  const plainV = head + 'layout(location = 0) in vec2 g; out vec2 uv; void main() { uv = g * .5 + .5; gl_Position = vec4(g, 1., 1.); }';
  const brightF = head + `
    uniform sampler2D street; in vec2 uv; out vec4 paper;
    void main() { vec3 c = textureLod(street, uv, 1.6).rgb; float m = max(c.r, max(c.g, c.b)), least = min(c.r, min(c.g, c.b)); c = max(c - least * .45, 0.); float window = smoothstep(.12, .30, c.r - c.g) * smoothstep(.18, .40, c.g - c.b); paper = vec4(c * smoothstep(.42, .82, m) * mix(1.15, .55, window), 1.); }`; // the windows less than the signs
  const haloF = head + `
    uniform sampler2D bright; in vec2 uv; out vec4 paper;
    vec3 soft(float l) { vec2 o = exp2(l) / vec2(textureSize(bright, 0)) * .75; vec3 c = textureLod(bright, uv, l).rgb * 2.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + .4; c += textureLod(bright, uv + vec2(cos(a), sin(a)) * o, l).rgb + textureLod(bright, uv + vec2(cos(a + .785), sin(a + .785)) * o * 1.7, l).rgb * .5; } return c / 8.; }
    void main() { paper = vec4(soft(1.) * .30 + soft(2.6) * .40 + soft(4.) * .50, 1.); }`;
  const airF = head + TOOLS + RAY + `
    uniform sampler2D street, halo; uniform vec2 reach; uniform float strength;
    vec3 at(vec2 u, float soft) { return textureLod(street, clamp(u, .001, .999), soft).rgb; }
    void main() {
      // Straight edges, but laid down by hand: some strokes land a little off, and some are softer than others. What is far
      // off is softer still, with its three colours out of line.
      vec2 k = around(); vec4 a = texture(strokes, k * 1.3), b = texture(strokes, k * vec2(2.9, 3.1) + .37); float away = textureLod(street, uv, 1.).a;
      vec2 o = (a.rg - .5) * step(.46, a.b) * reach, slip = vec2(dpr * mix(.45, .95, away) / screen.x, 0.); float soft = mix(.0, .55, away) + step(.62, b.b) * .45;
      vec3 c = vec3(at(uv + o - slip, soft).r, at(uv + o, soft).g, at(uv + o + slip, soft).b);
      c *= 1. + ((a.b - .5) * .13 + (b.b - .5) * .08) * smoothstep(-.10, .04, k.y);
      // The light of the signs hangs in the night air, printed in dots where it gets thin.
      vec3 glow = texture(halo, uv).rgb * mix(1., .55, smoothstep(-.02, -.09, k.y)); float l = dot(c, vec3(.3, .5, .2)), g = max(glow.r, max(glow.g, glow.b));
      float self = smoothstep(.40, .85, max(c.r, max(c.g, c.b))); // it falls round a sign, not on it, or the sign would turn pale
      c = 1. - (1. - min(c, 1.)) * (1. - min(glow * .70, .9) * (1. - .88 * self));
      c += glow * .34 * dots(gl_FragCoord.xy, 5. * dpr, .5, smoothstep(.03, .26, g) * smoothstep(.46, .10, l) * .5);
      c = vec3(.006, .008, .024) + c * .985;
      paper = vec4(c, 1.) * strength;
    }`;

  function start(look) {
    const { gl, program, buffer, attribute, square } = look, pictures = {};
    const walls = program(wallV, wallF), road = program(roadV, roadF), sky = program(rayV, skyF), air = program(rayV, airF), bright = program(plainV, brightF), halo = program(plainV, haloF), lamp = program(lampV, lampF);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    let city = null, corners = null, count = 0, lamps = null, lit = 0, missing = false, old = true, begun = false, strength = 0, mood = LOOKING, left = 0, blink = 30, tired = { wait: 20, jolt: 0, which: 0 };

    // One dark point until the real picture is there.
    const dot = document.createElement('canvas'); dot.width = dot.height = 1; { const q = dot.getContext('2d'); q.fillStyle = '#808080'; q.fillRect(0, 0, 1, 1); }
    for (const name of ['walls', 'road', 'marks', 'strokes']) pictures[name] = look.load(dot);
    const tiles = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tiles); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

    const get = async (name, use) => { const found = await Paint.picture('scene/' + name); if (!found) return false; use(found); old = true; return true; };
    const wrap = (t, how, much) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, how); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, how); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, much); };
    const there = Promise.all([
      get('walls', (p) => { look.load(p, pictures.walls); }),
      get('road', (p) => { look.load(p, pictures.road); wrap(pictures.road, gl.CLAMP_TO_EDGE, 8); pictures.isRoad = true; }),
      get('marks', (p) => { look.load(p, pictures.marks); wrap(pictures.marks, gl.REPEAT, 8); }),
      get('strokes', (p) => { look.load(p, pictures.strokes); wrap(pictures.strokes, gl.REPEAT, 2); }),
      get('pole', (p) => { pictures.pole = look.load(p); }),
      get('tiles', (p) => {
        const side = p.width, n = Math.round(p.height / side), c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = side;
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, tiles); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, side, side, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (let i = 0; i < n; i++) { q.drawImage(p, 0, i * side, side, side, 0, 0, side, side); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, side, side, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (sharp) gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      }),
      Paint.shapes('scene/city.json').then((c) => {
        if (!c) return;
        const n = c.points.length / 7, all = new Float32Array(n * 7);
        for (let i = 0; i < n * 7; i++) all[i] = c.points[i] * (i % 7 < 3 ? .001 : i % 7 === 6 ? .01 : 1);
        corners = gl.createVertexArray(); gl.bindVertexArray(corners); buffer(all); attribute(0, 3, 7, 0); attribute(1, 4, 7, 3);
        const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(c.index), gl.STATIC_DRAW);
        lamps = gl.createVertexArray(); gl.bindVertexArray(lamps); buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attribute(0, 2, 2, 0);
        buffer(new Float32Array(c.lights)); attribute(1, 3, 8, 0, true); attribute(2, 2, 8, 3, true); attribute(3, 3, 8, 5, true); lit = c.lights.length / 8;
        gl.bindVertexArray(null); count = c.index.length; old = true;
        // From a place in the game to metres east and north on the real crossing.
        const s = Math.sin(c.turn) / c.scale, k = Math.cos(c.turn) / c.scale, z = -3.72;
        c.real = [k, s, 0, s, -k, 0, c.hoop[0] - s * z, c.hoop[1] + k * z, 1]; city = c;
      }),
    ]);

    there.then(() => { missing = !corners; }); // then there is only the sky and the road

    // ---- Where the street is drawn before it goes on the screen: once with smooth edges, and once upside down for the wet road.
    let W = 0, H = 0, smooth, flat, picture, store = [], mirrored, wet, wetDepth, brightly, lit_, glowing, around_, small;
    const texture = (w, h, levels) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const keep = (samples, format, w, h, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, format, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); store.push(r); };
    const target = () => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); return f; };
    const levels = (w, h) => Math.floor(Math.log2(Math.max(w, h))) + 1;
    let most = MOST, last = 0, pace = 16, asked = [1, 1];
    function size(width, height) {
      asked = [width, height]; const k = Math.min(1, Math.sqrt(most / (width * height))), w = Math.max(2, Math.round(width * k)), h = Math.max(2, Math.round(height * k));
      if (w === W && h === H) return;
      W = w; H = h; old = true; gl.activeTexture(gl.TEXTURE0);
      if (smooth) { [smooth, flat, mirrored, brightly, glowing].forEach((f) => gl.deleteFramebuffer(f)); [picture, wet, lit_, around_].forEach((t) => gl.deleteTexture(t)); store.forEach((r) => gl.deleteRenderbuffer(r)); store = []; }
      smooth = target(); const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); keep(samples, gl.RGBA8, w, h, gl.COLOR_ATTACHMENT0); keep(samples, gl.DEPTH_COMPONENT24, w, h, gl.DEPTH_ATTACHMENT);
      picture = texture(w, h, levels(w, h)); flat = target(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      const mw = Math.max(1, w >> 2), mh = Math.max(1, h >> 2); wetDepth = [mw, mh];
      wet = texture(mw, mh, levels(mw, mh)); mirrored = target(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, wet, 0); keep(0, gl.DEPTH_COMPONENT24, mw, mh, gl.DEPTH_ATTACHMENT);
      const gw = Math.max(1, w >> 2), gh = Math.max(1, h >> 2); small = [gw, gh]; lit_ = texture(gw, gh, levels(gw, gh)); brightly = target(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lit_, 0);
      around_ = texture(gw, gh, 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); glowing = target(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, around_, 0);
    }

    const bind = (i, t, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(kind, t); };
    function buildings(view, mirror) {
      if (!corners) return;
      bind(0, pictures.walls); bind(1, tiles, gl.TEXTURE_2D_ARRAY); gl.bindVertexArray(corners);
      walls.use({ ...view, mirror, sheet: 0, tiles: 1, sheetSize: city.sheet, mood, jolt: tired.jolt, off: tired.jolt && tired.which >= 0 ? city.tired[tired.which].slice(0, 4) : [0, 0, 0, 0] });
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    }
    function lights(view, mirror) {
      if (!corners) return;
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.bindVertexArray(lamps); lamp.use({ ...view, mirror }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lit); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    function heaven(view) { bind(2, pictures.strokes); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(square); sky.use({ ...view, strokes: 2 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); }

    // The traffic lights that are on, for their strips on the wet road: seen from the eye, which way, how low, green or not, how wide.
    function signals(eye) {
      const all = new Float32Array(48); let n = 0;
      for (let i = 0; city && i < city.lights.length && n < 12; i += 8) {
        const [x, y, z, , glow, red, green, blue] = city.lights.slice(i, i + 8), go = green > red * 1.5, stop = red > green * 2; if (!glow || !(go || stop) || blue > .7) continue;
        const dx = x - eye[0], dz = z - eye[2], d = Math.hypot(dx, dz); all.set([Math.atan2(dx, -dz), (y + eye[1]) / d, go ? 1 : 0, Math.min(.011, .10 / d)], n++ * 4);
      }
      return all;
    }

    // The signs that are in the picture, and not too small in it.
    let from = null;
    const insight = () => !city || !from ? [] : city.tired.map((s, i) => { const d = [0, 1, 2].map((k) => s[4 + k] - from.eye[k]), v = [0, 1, 2].map((k) => from.turning[k] * d[0] + from.turning[k + 3] * d[1] + from.turning[k + 6] * d[2]), z = -v[2]; return z > 1 && Math.abs(v[0] * from.lens[0]) < z * .95 && Math.abs(v[1] * from.lens[1]) < z * .95 && s[7] / z > .055 ? i : -1; }).filter((i) => i >= 0);

    let seen = '';
    return {
      there, size,
      begin() { begun = true; },
      watch(what) { mood = what === 'in' ? PLEASED : SORRY; left = 26; tired.which = -1; tired.wait = 0; old = true; }, // the screens jump too
      // One more drawing.
      step(calm) {
        const was = mood + ' ' + tired.jolt;
        if (corners || missing) strength = begun && !calm ? Math.min(1, strength + .2) : 1;
        if (left && !--left) mood = LOOKING;
        if (!calm) {
          if (!left) { blink--; mood = blink < 2 ? BLINKING : LOOKING; if (blink < 0) blink = 24 + Math.random() * 50; }
          // Every few seconds a sign you can see jumps, for three or four drawings.
          tired.wait--; tired.jolt = city && tired.wait < 0 ? 1 + Math.floor(Math.random() * 90) : 0;
          if (tired.wait < -3) { tired.wait = 14 + Math.random() * 28; tired.jolt = 0; const seen = insight(); tired.which = seen.length && Math.random() < .88 ? seen[Math.floor(Math.random() * seen.length)] : -1; }
        }
        if (was !== mood + ' ' + tired.jolt) old = true;
      },
      // Draws the street on its own, but only if something in it has changed since the last time.
      prepare(view) {
        from = view;
        const key = [...view.eye, ...view.turning].map((v) => v.toFixed(5)).join();
        if (!old && key === seen) return;
        // While you look around every frame is new. If those come too slowly, draw fewer points from then on.
        if (key !== seen) { const now = performance.now(), gap = now - last; last = now; if (gap < 200) pace += (gap - pace) * .08; if (pace > 42 && most === MOST) { most = FEWER; size(...asked); } }
        old = false; seen = key;
        gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, mirrored); gl.viewport(0, 0, wetDepth[0], wetDepth[1]); gl.clearColor(.045, .045, .17, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        buildings(view, -1); lights(view, -1); bind(0, wet); gl.generateMipmap(gl.TEXTURE_2D);
        gl.bindFramebuffer(gl.FRAMEBUFFER, smooth); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); heaven(view); buildings(view, 1); // the road comes after them, so none of it is painted where they stand in front
        bind(0, pictures.road); bind(2, pictures.marks); bind(3, wet); gl.bindVertexArray(square);
        road.use({ ...view, road: 0, marks: 2, wet: 3, screen: [W, H], ready: city && pictures.isRoad ? 1 : 0, 'signals[0]': signals(view.eye), map: city ? [...city.map, 0] : [0, 0, 1, 0], real: city ? city.real : [1, 0, 0, 0, 1, 0, 0, 0, 1] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        lights(view, 1);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        bind(0, picture); gl.generateMipmap(gl.TEXTURE_2D);
        gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, ...small); gl.bindVertexArray(square);
        gl.bindFramebuffer(gl.FRAMEBUFFER, brightly); bright.use({ street: 0 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); bind(0, lit_); gl.generateMipmap(gl.TEXTURE_2D);
        gl.bindFramebuffer(gl.FRAMEBUFFER, glowing); halo.use({ bright: 0 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST);
      },
      // Puts it on the screen, behind everything else.
      draw(view) {
        gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); bind(0, picture); bind(1, around_); bind(2, pictures.strokes); gl.bindVertexArray(square);
        air.use({ ...view, street: 0, halo: 1, strokes: 2, reach: [.0019 * H / W, .0019], screen: [gl.drawingBufferWidth, gl.drawingBufferHeight], strength: strength || (begun ? 0 : 1) }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      },
      // It always turns its flat side to you, like a round pole.
      drawPole(across) { if (pictures.pole) look.drawPicture(pictures.pole, { place: [0, POLE.half[1] - POLE.foot, POLE.z], half_: POLE.half, across, strength: strength || 1 }); },
    };
  }
  return { start, POLE };
})();
