/* The Premier season medal in 3D, on the stage of stage.js. Its shape and metal are the game's own, packed small: assets/premier/season-N.bin
   (gzip: vertices, then triangles, the plate first) and season-N.webp (three grey pictures above each other: the slope to the side, the slope
   up, the metal with its shade). A bar that is complete is filled in the colour of the rating, the one being worked on is filled faintly.
   A bar that has just been completed is drawn from its lower end to its upper one, with a glint on the tip of the line.
   One unit is one unit of the game's model; x is right, y up and z points at the viewer. Plain WebGL2, no library. */
(function (root) {
  'use strict';
  const { sin, cos, max, min, hypot, round } = Math;
  // The five bars, from the lower right to the upper left: the lower end, the upper end, and how wide the bar is.
  const BARS = [[[0, -3.81], [4.65, 0], [-1.29, 1.06]], [[-1.55, -2.54], [3.09, 1.28], [-.84, .69]], [[-2.66, -1.63], [1.99, 2.18], [-.64, .53]], [[-3.56, -.89], [1.09, 2.92], [-.5, .41]], [[-4.32, -.27], [.33, 3.54], [-.33, .27]]];
  const VS = `#version 300 es
  in vec3 p; in vec2 n, u; uniform mat4 uSee; uniform mat3 uTurn; uniform vec3 uEye; uniform vec4 uFall, uSpark; uniform highp int uKind; out vec3 vPos, vNrm, vObj; out vec2 vUV;
  void main(){
    vec3 q = p; vec3 k = vec3(n, 1. - abs(n.x) - abs(n.y)); float t = max(-k.z, 0.); k.x += k.x >= 0. ? -t : t; k.y += k.y >= 0. ? -t : t;
    if (uFall.w > 0.) { q.xy += uFall.xy * max(0., p.z); q.z = uFall.z; }          // the shadow a raised piece throws on the plate
    if (uKind == 4) q = uSpark.xyz + p * 2.7;                                       // the glint lies on the medal
    vObj = q; vUV = u; vNrm = uTurn * normalize(k); vPos = uTurn * q; gl_Position = uSee * vec4(vPos, 1.);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vPos, vNrm, vObj; in vec2 vUV; out vec4 o;
  uniform sampler2D uSkin; uniform highp int uKind; uniform vec3 uEye, uKey, uColor; uniform vec4 uFall, uSpark; uniform float uDone, uPart, uHeat, uGlow, uGold;   // 0 plate, 1 what stands on it, 2 a bar, 3 shadow, 4 glint
  float box(vec3 d, vec3 f, float w, float h, float s){
    float k = dot(d, f); if (k <= .05) return 0.;
    vec3 r = normalize(cross(vec3(0., 1., 0.), f)), v = cross(f, r); vec2 p = vec2(dot(d, r), dot(d, v)) / k, e = smoothstep(vec2(w, h) + s, vec2(w, h) - s, abs(p)); return e.x * e.y;
  }
  // The same dark studio the service medal stands in: a key light above, sky from the left, warm light from the right.
  vec3 room(vec3 d, float r){
    float s = .04 + r * .9; vec3 c = mix(vec3(.11, .10, .09), vec3(.20, .23, .27), smoothstep(-.7, .8, d.y));
    c += vec3(.62, .61, .60) * smoothstep(.1 - r * .5, 1., d.z) * (.35 + .65 * smoothstep(-.7, .8, d.y + uKey.y * .5 - .3));
    c += vec3(1., .98, .95) * 3. * box(d, uKey, .34, .2, s) + vec3(.62, .86, 1.) * 1.7 * box(d, normalize(vec3(-1., .12, .30)), .16, .95, s);
    c += vec3(1., .80, .52) * 1.4 * box(d, normalize(vec3(1., -.18, .34)), .13, .8, s);
    c += vec3(.9, .95, 1.) * (.7 + .4 * d.y) * (box(d, normalize(vec3(-1., .2, -.42)), .46, .9, s + .12) + box(d, normalize(vec3(1., .2, -.42)), .46, .9, s + .12));
    return c;
  }
  vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  void main(){
    if (uKind == 3) { if (abs(vObj.x) / 4.95 + abs(vObj.y) / 4.05 > 1.) discard; o = vec4(0., 0., 0., uFall.w); return; }
    if (uKind == 4) {                                                               // a long and a short ray that cross
      vec2 d = abs(vUV * 2. - 1.), e = max(1. - d, 0.); float k = exp(-d.y * 46.) * e.x * e.x * e.x + .8 * exp(-d.x * 60.) * pow(max(1. - d.y * 2., 0.), 3.) + 1.2 * exp(-dot(d, d) * 110.);
      vec3 l = mix(uColor, vec3(1.), min(1., .45 + k * .5)) * k * uSpark.w; o = vec4(l, min(1., max(l.r, max(l.g, l.b)))); return;
    }
    vec3 V = normalize(uEye - vPos), N = normalize(vNrm), c;
    if (uKind == 2) {
      float t = vUV.x; bool full = uDone > 0. && t <= uDone; if (!full && (uPart <= 0. || t > uPart)) discard;
      float nl = max(dot(N, uKey), 0.); vec3 R = reflect(-V, N), e = room(R, .34), paint = full ? uColor : mix(vec3(.10, .10, .095), uColor, .42);
      c = paint * (.30 + .58 * nl) + e * .03; c = mix(c, paint * (.25 + e * 1.15), uGold); c += uColor * uGlow * .5;
      if (full) c += mix(uColor, vec3(1.), .55) * uHeat * (.25 + 1.5 * exp((t - uDone) * 7.));
      o = vec4(pow(film(c * 1.1), vec3(1. / 2.2)), 1.); return;
    }
    vec2 a = vec2(vUV.x, vUV.y / 3.); vec2 k = vec2(texture(uSkin, a).r, texture(uSkin, a + vec2(0., 1. / 3.)).r) * 2. - 1.; float skin = texture(uSkin, a + vec2(0., 2. / 3.)).r;
    vec3 dx = dFdx(vPos), dy = dFdy(vPos); vec2 ux = dFdx(vUV), uy = dFdy(vUV); vec3 b = cross(dy, N), d = cross(N, dx), T = b * ux.x + d * uy.x, B = b * ux.y + d * uy.y; float s = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
    N = normalize(N * sqrt(max(.05, 1. - dot(k, k))) + (T * k.x + B * k.y) * s * 1.3);
    float rough = uKind == 0 ? .42 : .30, nl = max(dot(N, uKey), 0.), nv = max(dot(N, V), .02);
    vec3 metal = uKind == 0 ? vec3(.34, .335, .32) : vec3(.97, .965, .95) * (.72 + .28 * smoothstep(-1.2, 2.2, vObj.y + vObj.x * .35 - 2. * smoothstep(.1, -.6, vObj.y) * (vObj.y + .3))), R = reflect(-V, N), F = metal + (1. - metal) * pow(1. - nv, 5.) * .35, H = normalize(uKey + V);
    float shade = skin * skin;
    c = room(R, rough) * F * (.30 + .70 * shade) + metal * (.10 + .55 * nl) * shade * (uKind == 0 ? .9 : .86) + vec3(1., .98, .94) * pow(max(dot(N, H), 0.), 48.) * F * .8 * shade;
    c += uColor * uGlow * .12 * F;
    vec3 l = uSpark.xyz - vObj; c += mix(uColor, vec3(1.), .5) * uSpark.w * F * shade / (1. + dot(l, l) * 1.4); o = vec4(pow(film(c), vec3(1. / 2.2)), 1.);
  }`;
  const unit = v => { const d = hypot(...v); return v.map(x => x / d); }, linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

  // The words were written as differences, low bytes first: that packs best.
  async function shape(address) {
    const r = await fetch(address); if (!r.ok) throw new Error('the coin did not arrive');
    const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), head = new DataView(b.buffer).getUint16.bind(new DataView(b.buffer));
    const n = head(0, true), tris = head(2, true), plate = head(8, true), all = n * 6 + tris * 3, out = new Uint16Array(all); if (b.length !== 10 + all * 2) throw new Error('the coin is not whole');
    for (let i = 0; i < all; i++) out[i] = b[10 + i] | b[10 + all + i] << 8;
    for (let k = 0; k < 5; k++) for (let i = 1; i < n; i++) out[k * n + i] += out[k * n + i - 1];
    for (let i = 1; i < n; i++) out[5 * n + i] += out[5 * n + i - 1];
    for (let i = 6 * n + 1; i < all; i++) out[i] += out[i - 1];
    const v = new Float32Array(n * 7), short = x => (x << 16 >> 16) / 32767, byte = x => (x << 24 >> 24) / 127;
    for (let i = 0; i < n; i++) v.set([short(out[i]) * 5.2, short(out[n + i]) * 5.2, short(out[2 * n + i]) * 5.2, byte(out[5 * n + i] & 255), byte(out[5 * n + i] >> 8), out[3 * n + i] / 65535, out[4 * n + i] / 65535], i * 7);
    return { v, index: out.slice(6 * n), plate: plate * 3 };
  }

  // How far every bar is drawn. `line(i)` is called when a bar starts to be drawn and `struck(i)` when it is complete.
  // The bars that are complete at the start are shown faintly first and then drawn one after the other.
  const DRAW = .85, NEXT = .72;                                                   // seconds a bar takes; how far it is when the next one starts
  function pen({ still = false, seen = () => true, line = () => {}, struck = () => {} } = {}) {
    const run = [0, 0, 0, 0, 0], done = [0, 0, 0, 0, 0], part = [0, 0, 0, 0, 0], heat = [0, 0, 0, 0, 0]; let wait = .5, first = true, moving = false;
    function move({ bars, part: more }, dt) {
      let free = wait <= 0 && seen(); if (seen()) wait = max(0, wait - dt); moving = false;
      for (let i = 0; i < BARS.length; i++) {
        const full = i < bars, goal = full ? 1 : i === bars ? more : 0;
        if (still) { if (full && !done[i] && !first) struck(i); run[i] = done[i] = +full; part[i] = goal; continue; }
        if (first) part[i] = goal; else part[i] = Math.abs(goal - part[i]) < .002 ? goal : full && run[i] < 1 ? part[i] : part[i] + (goal - part[i]) * min(1, dt * 9);
        if (full && run[i] < 1) {
          if (free) { if (!run[i]) line(i); run[i] = min(1, run[i] + dt / DRAW); done[i] = (1 - cos(Math.PI * run[i])) / 2; heat[i] = min(1, run[i] * 5); if (run[i] === 1) { done[i] = 1; struck(i); } }
          free &&= run[i] >= NEXT;
        } else {
          if (!full && done[i]) { done[i] = max(0, done[i] - dt * 4); run[i] = Math.acos(1 - 2 * done[i]) / Math.PI; }
          heat[i] = heat[i] < .01 || !full ? 0 : heat[i] * Math.exp(-dt * 3.4);
        }
        moving ||= heat[i] > 0 || part[i] !== goal && !full || done[i] !== +full;
      }
      first = false;
    }
    return { done, part, heat, move, moving: () => moving };
  }

  // The sound of a bar, made here and not taken from the game, whose sounds may not be handed out: a faint stroke along the metal and a small
  // bell where it ends, one step higher for every bar. It is quiet, and it is only asked for right after the visitor did something.
  function chime() {
    const Context = root.AudioContext || root.webkitAudioContext, NOTES = [659.3, 740, 880, 987.8, 1174.7]; let ctx = null, out = null, sleep = 0;
    const ready = () => ctx && ctx.state === 'running';
    function fade(node, from, at, peak, rise, time) { const g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.exponentialRampToValueAtTime(1e-4, at + time); node.connect(g).connect(out); from.start(at); from.stop(at + time + .02); }
    return {
      // Browsers let a page make a sound only from inside a press or a key.
      wake() {
        try { if (!ctx) { if (!Context) return Promise.resolve(); ctx = new Context(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); } clearTimeout(sleep); sleep = setTimeout(() => ctx.suspend().catch(() => {}), 9000); return ctx.state === 'running' ? Promise.resolve() : ctx.resume().catch(() => {}); } catch (e) { console.info('No sound:', e.message); ctx = null; return Promise.resolve(); }
      },
      line() {
        if (!ready()) return; const n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0), f = ctx.createBiquadFilter(), at = ctx.currentTime; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        n.buffer = b; f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(1500, at); f.frequency.exponentialRampToValueAtTime(5200, at + DRAW); n.connect(f); fade(f, n, at, .035, DRAW * .8, DRAW + .1);
      },
      struck(i) {
        if (!ready()) return; const at = ctx.currentTime;
        for (const [k, loud, time] of [[1, .10, 1.1], [2.76, .045, .55], [5.4, .02, .25]]) { const o = ctx.createOscillator(); o.frequency.value = NOTES[i] * k; fade(o, o, at, loud, .004, time); }
      }
    };
  }

  // A painter for LvlStage.create: `files(kind)` gives the address of season-N.bin and season-N.webp, `tell` is what the pen takes.
  const painter = (files, tell) => async canvas => {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL2');
    const [mesh, skin] = await Promise.all([shape(files('bin')), (async () => { const img = new Image(); img.src = files('webp'); await img.decode(); return img; })()]);
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; }, program = gl.createProgram();
    gl.attachShader(program, make(gl.VERTEX_SHADER, VS)); gl.attachShader(program, make(gl.FRAGMENT_SHADER, FS)); ['p', 'n', 'u'].forEach((k, i) => gl.bindAttribLocation(program, i, k)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'no shader');
    gl.useProgram(program); const U = new Proxy({}, { get: (o, k) => k in o ? o[k] : o[k] = gl.getUniformLocation(program, k) });
    const body = (v, index) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); [[3, 0], [2, 12], [2, 20]].forEach(([size, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, at); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); return a; };
    const coin = body(mesh.v, mesh.index), bars = body(new Float32Array(BARS.flatMap(([a, b, w]) => [[a, 0], [b, 1], [[b[0] + w[0], b[1] + w[1]], 1], [[a[0] + w[0], a[1] + w[1]], 0]].flatMap(([q, t]) => [q[0], q[1], .012, 0, 0, t, 0]))), new Uint16Array(BARS.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(k => i * 4 + k))));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, skin); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    const flare = body(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1].flatMap((x, i, a) => i % 2 ? [] : [x, a[i + 1], 0, 0, 0, (x + 1) / 2, (a[i + 1] + 1) / 2])), new Uint16Array([0, 1, 2, 0, 2, 3]));
    const FAR = 26, WIDE = 11.3, TALL = 9.2, eye = [0, 0, FAR], lines = pen(tell); let last = 0;
    return {
      most: 3, busy: lines.moving, strike: ({ color, gold, bars, part }) => ({ color: linear(color), gold: +gold, bars, part }),
      paint(piece, { yaw, pitch, roll, lift, hover, sweep, glow }) {
        const t = performance.now(); lines.move(piece, last ? min(.05, (t - last) / 1000) : 0); last = t;
        // The tip of the line that is being drawn lights the metal around it.
        const tip = i => { const [p, q, s] = BARS[i], k = lines.done[i]; return [p[0] + (q[0] - p[0]) * k + s[0] / 2, p[1] + (q[1] - p[1]) * k + s[1] / 2, .3, lines.heat[i]]; }, bright = lines.heat.indexOf(max(...lines.heat));
        const w = canvas.width, h = canvas.height, half = max(WIDE / w, TALL / h) / 2 / FAR, sx = 1 / (half * w), sy = 1 / (half * h), n = 14, f = 40;
        gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), g = sin(roll);
        gl.uniformMatrix3fv(U.uTurn, false, [a * e, c * g + d * b * e, d * g - c * b * e, -a * g, c * e - d * b * g, d * e + c * b * g, b, -d * a, c * a]);
        gl.uniformMatrix4fv(U.uSee, false, [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, lift * 4 * sy, (f + n) / (f - n) * FAR - 2 * f * n / (f - n), FAR]);
        const swing = sin(6.2832 * max(0, min(1, (sweep + .4) / 1.75))), key = unit([hover[0] * .9 - .3 + swing * .9, hover[1] * .8 + .62, .9]);
        gl.uniform3fv(U.uEye, eye); gl.uniform3fv(U.uKey, key); gl.uniform3fv(U.uColor, piece.color); gl.uniform1f(U.uGlow, glow); gl.uniform4fv(U.uSpark, tip(bright)); gl.uniform1f(U.uGold, piece.gold); gl.uniform4f(U.uFall, 0, 0, 0, 0);
        gl.bindVertexArray(coin); gl.uniform1i(U.uKind, 0); gl.drawElements(gl.TRIANGLES, mesh.plate, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(bars); gl.uniform1i(U.uKind, 2); gl.enable(gl.CULL_FACE);
        for (let i = 0; i < 5; i++) { gl.uniform1f(U.uDone, lines.done[i]); gl.uniform1f(U.uPart, lines.part[i]); gl.uniform1f(U.uHeat, lines.heat[i]); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, i * 12); }
        gl.disable(gl.CULL_FACE); gl.bindVertexArray(coin); const rest = [mesh.index.length - mesh.plate, mesh.plate * 2];
        // The shadow of the number and the word, softened by laying a few faint ones side by side.
        if (a * c > 0) { gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1i(U.uKind, 3); for (let i = 0; i < 12; i++) { gl.uniform4f(U.uFall, .2 - i * .055, -.35 - i * .07, .02, .055); gl.drawElements(gl.TRIANGLES, rest[0], gl.UNSIGNED_SHORT, rest[1]); } gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform4f(U.uFall, 0, 0, 0, 0); }
        gl.uniform1i(U.uKind, 1); gl.drawElements(gl.TRIANGLES, rest[0], gl.UNSIGNED_SHORT, rest[1]);
        if (a * c > 0 && lines.heat[bright]) {
          gl.bindVertexArray(flare); gl.uniform1i(U.uKind, 4); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
          for (let i = 0; i < 5; i++) if (lines.heat[i]) { gl.uniform4fv(U.uSpark, tip(i)); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
          gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
        }
      }
    };
  };
  root.LvlCoin = { painter, chime, pen };
})(globalThis);
