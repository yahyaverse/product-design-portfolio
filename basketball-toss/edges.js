// Safari on an iPhone has a bar above and below the page. It paints them in the colour of whatever is fixed to that edge
// of the page. So there is a thin strip at the top in the colour of the sky and one at the bottom in the colour of the road,
// and the picture melts into them. The colours are measured, because each basket shows you another piece of the street.
// The idea is Josh Puckett's: https://joshpuckett.me/seamless-mobile-safari

const Edges = (() => {
  const MELT = 40, BAND = 26; // how far the picture melts, and how deep the piece is that gives the colour, in CSS pixels
  const EVERY = 4, SLOW = .30; // measured at every fourth drawing, and how many seconds a new colour takes

  const V = '#version 300 es\nlayout(location = 0) in vec2 g; void main() { gl_Position = vec4(g, 0, 1); }';
  // Two points: the average of the top edge, and that of the bottom edge. Dark counts for more, so it is the colour of the
  // night sky and of the wet road, not of a sign or a white stripe, and the bars stay dark like the rest.
  const F = `#version 300 es
    precision highp float; uniform sampler2D plate; uniform float band; out vec4 paper;
    void main() {
      vec4 sum = vec4(0); bool low = gl_FragCoord.x < 1.;
      for (int i = 0; i < 40; i++) for (int j = 0; j < 4; j++) { float y = (float(j) + .5) / 4. * band; vec3 c = texture(plate, vec2((float(i) + .5) / 40., low ? y : 1. - y)).rgb; float w = pow(1.02 - dot(c, vec3(.3, .59, .11)), 6.); sum += vec4(c * w, w); }
      paper = vec4(sum.rgb / sum.a, 1);
    }`;

  function start(look) {
    // Only iPhones and iPads know this one.
    if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return { measure() {}, show: () => ({ melt: 0 }) };
    const { gl } = look, average = look.program(V, F), root = document.documentElement, theme = document.querySelector('meta[name="theme-color"]');
    const point = gl.createTexture(), frame = gl.createFramebuffer(), post = gl.createBuffer(), got = new Uint8Array(8);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, point); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 2, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, point, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, post); gl.bufferData(gl.PIXEL_PACK_BUFFER, 8, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    let n = 0, asked = false, aim = null, now = null, then = 0, last = '';

    // After a drawing. The answer is picked up at the next one, so the game never waits for it.
    function measure(dpr) {
      if (asked) {
        asked = false; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, post); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, got); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        aim = [...got.subarray(4, 7), ...got.subarray(0, 3)]; now = now || aim;
      }
      if (n++ % EVERY) return;
      const { picture, H } = look.plate();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, 2, 1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture); gl.bindVertexArray(look.square); average.use({ plate: 0, band: BAND * dpr / H }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, post); gl.readPixels(0, 0, 2, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); asked = true;
    }
    // Right before the picture goes on the screen: the strips get their colours, and the picture hears what to melt into.
    function show() {
      if (!now) return { melt: 0 };
      const t = performance.now(), k = 1 - Math.exp(-Math.min(1, (t - then) / 1000) / SLOW); then = t; now = now.map((v, i) => v + (aim[i] - v) * k);
      const css = (from) => `rgb(${now.slice(from, from + 3).map((v) => Math.round(v)).join(' ')})`, top = css(0), bottom = css(3);
      if (top + bottom !== last) { last = top + bottom; root.style.setProperty('--sky', top); root.style.setProperty('--road', bottom); theme.content = top; }
      return { melt: MELT, sky: now.slice(0, 3).map((v) => v / 255), road: now.slice(3).map((v) => v / 255) };
    }
    return { measure, show };
  }
  return { start };
})();
