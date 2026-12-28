/* The inspect stage: the medal stands on a polished floor, turns with the hand, and a hard pull throws it.
   Two painters draw it. The 2027 medal is the model of medals/medal.js. The 2026 one is struck from the game's flat art: it gets thickness,
   an engraved back and relief that reacts to light. Its two fixed lights come from the wordmark: sky from the top left, gold from the bottom right.
   Plain WebGL2, no library. If anything here fails the page keeps showing the ordinary <img>. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const VIEW = { l: -1.42, r: 1.42, b: -1.86, t: 1.3, eye: 4.4, floor: -1.12 }; // medal spans -1..1
  const THICK = 0.085, LAYERS = 11;

  const VS = `#version 300 es
  in vec2 p; uniform mat4 uView; uniform mat4 uModel; uniform float uZ; out vec2 v; out float vy;
  void main(){ v = p; vec4 w = uModel * vec4(p, uZ, 1.0); vy = w.y; gl_Position = uView * w; }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 v; in float vy; out vec4 o;
  uniform sampler2D uArt, uMap;
  uniform int uPart;                        // 0 rim layer, 1 front, 2 back
  uniform vec3 uKey, uSky, uGold, uEye, uTier;
  uniform float uSweep, uPulse, uMirror, uFloor, uBias;
  void main(){
    vec2 uv = v * .5 + .5;
    float side = 1.;
    if (uPart == 2) { uv.x = 1. - uv.x; side = -1.; }
    vec4 art = texture(uArt, uv, uBias);
    if (art.a < .004) discard;
    vec3 base = art.rgb / art.a;
    vec4 m = texture(uMap, uv, uBias);
    vec2 slope = m.xy * 2. - 1.;
    vec3 c;
    if (uPart == 0) {
      vec2 e = slope / max(length(slope), .001);
      float lit = max(dot(vec3(e, 0.), uKey), 0.);
      float cool = max(dot(vec3(e, 0.), uSky), 0.), warm = max(dot(vec3(e, 0.), uGold), 0.);
      c = mix(vec3(.15, .11, .055), base * .5, .45) * (.5 + lit * 1.1);
      c += vec3(.25, .42, .5) * cool * .34 + vec3(.6, .44, .2) * warm * .42;
    } else {
      vec3 n = normalize(vec3(slope.x * side, slope.y, side * sqrt(max(1. - dot(slope, slope), .05))));
      float gem = uPart == 1 ? m.b : 0., metal = 1. - gem;
      float key = max(dot(n, uKey), 0.);
      float spec = pow(max(dot(n, normalize(uKey + uEye)), 0.), 110.);
      float cool = pow(max(dot(n, normalize(uSky + uEye)), 0.), 16.);
      float warm = pow(max(dot(n, normalize(uGold + uEye)), 0.), 16.);
      float lum = dot(base, vec3(.3, .59, .11));
      c = base * (.52 + .56 * key);
      c += (base * .95 + .08) * spec * metal * smoothstep(.08, .6, lum);
      c += vec3(.54, .85, .98) * cool * metal * (.1 + .34 * lum);
      c += vec3(.95, .74, .4) * warm * metal * (.12 + .42 * lum);
      c += base * gem * (.06 + .12 * uPulse) + mix(uTier, vec3(1.), .45) * spec * gem * .4;
      float d = (uv.x - (uv.y - .5) * .21) - uSweep;          // the wordmark's slant
      float band = exp(-d * d * 120.) + .5 * exp(-(d + .13) * (d + .13) * 900.);
      c += band * (vec3(1., .97, .9) * (.05 + .5 * smoothstep(.2, .9, lum) * (.3 + key)));
      c = mix(c, c * c * (3. - 2. * c), .3 * step(max(c.r, max(c.g, c.b)), 1.));
    }
    float a = art.a;
    if (uMirror > 0.) {
      float depth = uFloor - vy;
      if (depth < 0.) discard;
      float k = uMirror * pow(clamp(1. - depth / .82, 0., 1.), 1.7);
      c *= k; a *= k;
      o = vec4(c * art.a, a * .6);
      return;
    }
    o = vec4(c * a, a);
  }`;

  /* ---------- matrices (column major) ---------- */
  function mul(a, b) {
    const r = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[c * 4 + i] += a[k * 4 + i] * b[c * 4 + k];
    return r;
  }
  function viewMatrix() {
    const near = .1, far = 20, s = near / VIEW.eye;
    const l = VIEW.l * s, r = VIEW.r * s, b = VIEW.b * s, t = VIEW.t * s;
    const P = new Float32Array([2 * near / (r - l), 0, 0, 0, 0, 2 * near / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]);
    const T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -VIEW.eye, 1]);
    return mul(P, T);
  }
  function rotation(yaw, pitch, roll) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
    const Y = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
    const X = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
    const Z = [cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    return mul(mul(X, Y), Z);
  }
  const unit = v => { const d = Math.hypot(...v); return v.map(x => x / d); };
  // World direction → medal space: multiply by the transposed rotation.
  const local = (R, v) => [0, 1, 2].map(i => R[i * 4] * v[0] + R[i * 4 + 1] * v[1] + R[i * 4 + 2] * v[2]);

  /* ---------- relief from artwork ---------- */
  const board = size => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  function blur(src, size, radius, passes = 3) {
    let a = Float32Array.from(src), b = new Float32Array(src.length);
    const w = radius * 2 + 1;
    for (let pass = 0; pass < passes; pass++) {
      for (let y = 0; y < size; y++) {
        let sum = 0; const row = y * size;
        for (let x = -radius; x <= radius; x++) sum += a[row + Math.min(size - 1, Math.max(0, x))];
        for (let x = 0; x < size; x++) { b[row + x] = sum / w; sum += a[row + Math.min(size - 1, x + radius + 1)] - a[row + Math.max(0, x - radius)]; }
      }
      for (let x = 0; x < size; x++) {
        let sum = 0;
        for (let y = -radius; y <= radius; y++) sum += b[Math.min(size - 1, Math.max(0, y)) * size + x];
        for (let y = 0; y < size; y++) { a[y * size + x] = sum / w; sum += b[Math.min(size - 1, y + radius + 1) * size + x] - b[Math.max(0, y - radius) * size + x]; }
      }
    }
    return a;
  }
  // The reach of every blur follows MAP, so finer relief keeps the same depth. Only the front of sharper art needs it:
  // the work is done on the main thread, and the back is seen for a moment while the medal turns.
  function reliefMap(source, gemTest, strength, fold = 1) {
    const MAP = 384 * fold, c = board(MAP), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(source, 0, 0, MAP, MAP);
    const px = g.getImageData(0, 0, MAP, MAP).data, N = MAP * MAP;
    const lum = new Float32Array(N), alpha = new Float32Array(N), gem = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = px[i * 4] / 255, gr = px[i * 4 + 1] / 255, b = px[i * 4 + 2] / 255, a = px[i * 4 + 3] / 255;
      alpha[i] = a; lum[i] = (r * .3 + gr * .59 + b * .11) * a;
      if (gemTest) gem[i] = gemTest(r, gr, b, (i % MAP) / MAP - .5, Math.floor(i / MAP) / MAP - .5) * a;
    }
    const fine = blur(lum, MAP, fold, 1), broad = blur(lum, MAP, 4 * fold, 2), dome = blur(alpha, MAP, 5 * fold), soft = blur(gem, MAP, fold, 2);
    const h = new Float32Array(N);
    for (let i = 0; i < N; i++) h[i] = (fine[i] * 1.5 + broad[i] * 4.2 + dome[i] * 7.5) * strength * fold;
    const out = new Uint8Array(N * 4);
    for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
      const i = y * MAP + x;
      const gx = h[y * MAP + Math.max(0, x - 1)] - h[y * MAP + Math.min(MAP - 1, x + 1)];
      const gy = h[Math.min(MAP - 1, y + 1) * MAP + x] - h[Math.max(0, y - 1) * MAP + x];
      const d = Math.hypot(gx, gy, 1), o = ((MAP - 1 - y) * MAP + x) * 4;   // flipped for GL
      out[o] = (gx / d * .5 + .5) * 255; out[o + 1] = (gy / d * .5 + .5) * 255;
      out[o + 2] = soft[i] * 255; out[o + 3] = 255;
    }
    return { size: MAP, data: out };
  }
  // The star: anything inside the centre that is not gold. Silver has no hue, so it is found by greyness.
  function starTest(tier) {
    return (r, g, b, x, y) => {
      const d = Math.hypot(x, y + .015);
      if (d > .29) return 0;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
      if (tier === 1) return d < .25 && sat < .16 && max > .3 ? .55 : 0;
      const goldish = r > g && g > b && r - b > .12 && g / Math.max(r, .01) > .55;
      return sat > .34 && max > .16 && !goldish ? 1 : 0;
    };
  }
  function squareArt(img, shift, trim) {
    const k = img.naturalHeight / 384, ART = k > 1 ? img.naturalHeight : 768, c = board(ART), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, shift * k, 0, 384 * k, 384 * k, 0, 0, ART, ART);
    if (trim) {
      const d = g.getImageData(0, 0, ART, ART), p = d.data;
      for (let i = 3; i < p.length; i += 4) p[i] = Math.max(0, Math.min(255, (p[i] - 150) * 2.6));
      g.putImageData(d, 0, 0);
    }
    return c;
  }
  // The reverse: same outline, dark struck plate, the wordmark raised in gold.
  function reverse(front, year) {
    const ART = front.width, c = board(ART), g = c.getContext('2d'), k = ART / 2;
    g.translate(ART, 0); g.scale(-1, 1); g.drawImage(front, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    const plate = g.createLinearGradient(0, 0, ART, ART);
    plate.addColorStop(0, '#5a4a2b'); plate.addColorStop(.45, '#2b2417'); plate.addColorStop(1, '#4a3a1e');
    g.globalAlpha = .86; g.fillStyle = plate; g.fillRect(0, 0, ART, ART); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(232,192,121,.5)'; g.lineWidth = ART / 154;
    for (const r of [.5, .455]) { g.beginPath(); g.arc(k, k, k * r, 0, TAU); g.stroke(); }
    g.fillStyle = 'rgba(12,11,9,.55)'; g.beginPath(); g.arc(k, k, k * .45, 0, TAU); g.fill();
    const s = k * .72 / 201, mark = (paths, ox, oy, shear) => {
      g.save(); g.translate(k - 201 * s / 2, k - 30 * s); g.scale(s, s); g.transform(1, 0, shear, 1, ox, oy);
      for (const d of paths) g.fill(new Path2D(d)); g.restore();
    };
    g.fillStyle = '#E8C079';
    mark(['M0 0H10V29H24V38H0ZM17 0H28L35 26 42 0H53L41 38H29Z', 'M56 0H66V29H84V38H56Z'], 8, 0, -.21);
    mark(['M8 0H38L36 9H17L13 29H32L30 38H0Z', 'M41 0H71L69 9H49L48 14H68L63 38H33L35 29H54L55 23H36Z', 'M74 0H105L100 22H80L79 29H99L97 38H66L71 14H91L92 9H72Z'], 96, 0, 0);
    g.font = '400 ' + k * .105 + 'px LVL, sans-serif'; g.textAlign = 'center'; g.fillText(String(year), k, k + k * .24);
    return c;
  }

  /* ---------- the painters ---------- */
  // Struck from the game's flat art: the 2026 medal, and the 2027 one where the model cannot run.
  function relief(canvas) {
    // A machine that would have to draw it without its graphics chip shows the ordinary picture instead.
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (!gl) throw new Error('WebGL2 is not available');
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(['uView', 'uModel', 'uZ', 'uArt', 'uMap', 'uPart', 'uKey', 'uSky', 'uGold', 'uEye', 'uTier', 'uSweep', 'uPulse', 'uMirror', 'uFloor', 'uBias'].map(n => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(U.uArt, 0); gl.uniform1i(U.uMap, 1); gl.uniform1f(U.uFloor, VIEW.floor);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(U.uView, false, viewMatrix());

    const tilt = gl.getExtension('EXT_texture_filter_anisotropic');       // keeps the art crisp while the medal is turned away
    const texture = (source, map) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !map); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !map);
      if (map) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, map.size, map.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, map.data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      if (tilt) gl.texParameteri(gl.TEXTURE_2D, tilt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(tilt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    };
    const cache = new Map();
    async function strike({ key, tier, year, color }, art) {
      if (!cache.has(key)) {
        const img = await art(), front = squareArt(img, year === 2026 ? 58 : 64, year === 2026), back = reverse(front, year);
        cache.set(key, {
          tint: color.match(/\w\w/g).map(h => parseInt(h, 16) / 255),
          front: texture(front), frontMap: texture(null, reliefMap(front, starTest(tier), 1, front.width > 768 ? 2 : 1)),
          back: texture(back), backMap: texture(null, reliefMap(back, null, 1.5))
        });
      }
      return cache.get(key);
    }
    function pass(piece, R, lift, mirror) {
      const M = new Float32Array(R); M[13] = lift;
      if (mirror) { for (const i of [1, 5, 9]) M[i] = -M[i]; M[13] = 2 * VIEW.floor - lift; }
      gl.uniformMatrix4fv(U.uModel, false, M);
      gl.uniform1f(U.uMirror, mirror); gl.uniform1f(U.uBias, mirror ? 1.6 : -.35);
      const facing = R[10] > 0;
      const bind = (a, b) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b); };
      // Parallel layers, so painting far to near is exact at every angle.
      bind(piece.front, piece.frontMap); gl.uniform1i(U.uPart, 0);
      for (let i = 0; i < LAYERS; i++) {
        gl.uniform1f(U.uZ, (facing ? 1 : -1) * THICK * (i / LAYERS - .5)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (facing) gl.uniform1i(U.uPart, 1); else { bind(piece.back, piece.backMap); gl.uniform1i(U.uPart, 2); }
      gl.uniform1f(U.uZ, (facing ? 1 : -1) * THICK / 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    return {
      strike, most: 3,
      paint(piece, { yaw, pitch, roll, lift, hover, sweep, pulse, glow }) {
        gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        const R = rotation(yaw, pitch, roll), key = unit([hover[0] * .9 - .18, hover[1] * .8 + .5, .95]);
        gl.uniform3fv(U.uKey, local(R, key));
        gl.uniform3fv(U.uSky, local(R, unit([-.86, .62, .34])));
        gl.uniform3fv(U.uGold, local(R, unit([.88, -.56, .3])));
        gl.uniform3fv(U.uEye, local(R, [0, 0, 1])); gl.uniform3fv(U.uTier, piece.tint);
        gl.uniform1f(U.uSweep, sweep); gl.uniform1f(U.uPulse, pulse + glow * 3);
        pass(piece, R, lift, .34); pass(piece, R, lift, 0);
      }
    };
  }
  // The 2027 medal is the model of the Service Medal page, here on the same floor.
  async function model(canvas) {
    const Metal = root.LvlMedal, medal = await Metal.create(canvas);
    if (!medal) throw new Error('no graphics chip');
    const P = Metal.PARTS, TALL = VIEW.t - VIEW.b, pieces = new Map(); let engraved = '';
    const whole = { move: Array.from({ length: P }, () => [0, 0, 0, 0]), fly: new Float32Array(P), show: new Float32Array(P).fill(1), heat: new Float32Array(P) };
    return {
      strike({ key, color, lines }) {
        if (engraved !== lines.join('\n')) { engraved = lines.join('\n'); medal.engrave(lines); }
        if (!pieces.has(key)) pieces.set(key, { color: Metal.linear(color) });
        return pieces.get(key);
      },
      most: 2,
      paint(piece, { yaw, pitch, roll, lift, hover, sweep, pulse, glow }) {
        // Now and then the light swings past, as the band of light does on a struck medal.
        const swing = Math.sin(TAU * Math.max(0, Math.min(1, (sweep + .4) / 1.75)));
        medal.draw({ ...whole, x: -VIEW.l / (VIEW.r - VIEW.l), y: (VIEW.t - lift) / TALL, size: 2 / TALL, floor: (VIEW.floor - lift) * Metal.HIGH / 2, yaw, pitch, roll, light: [hover[0] + swing * .7, hover[1]], color: piece.color, glow: glow + pulse * .06 });
      }
    };
  }

  /* ---------- the stage ---------- */
  // `lost` is told when nothing can be drawn any more, so the page can go back to its picture.
  // `own`: a painter from outside (medals/coin.js), used for everything this stage shows. `heavy`: a solid piece with something to read on both faces:
  // it follows the hand a little late, hardly sways, turns once at most and comes to rest on either face.
  function create(host, { still = false, sharp = false, lost = () => {}, own = null, heavy = false } = {}) {
    // The spring that brings it back to a face (its pull, the most it can pull, its brake) and the one that sets it upright; how far it leans to the pointer, how much it
    // sways at rest, how far a hand turns it and how late it follows; the speeds of a throw and how far it runs past; and how far its faces lie apart.
    const M = heavy ? { turn: [18, 21, 6.9], tilt: [30, 9.5], lean: .17, sway: .4, hand: .45, late: 8, ease: 3.5, throw: 4.5, most: 7, past: .06, face: Math.PI }
      : { turn: [34, 1e9, 8.6], tilt: [60, 12], lean: .3, sway: 1, hand: .62, late: 0, ease: 6, throw: 7, most: 38, past: .24, face: TAU };
    // Each painter has a canvas of its own, made when the first medal needs it.
    const kinds = { model, relief, own }, made = {};
    const painter = kind => made[kind] ||= (async () => {
      const canvas = document.createElement('canvas'); canvas.hidden = true; host.append(canvas);
      try {
        const p = { canvas, quality: 1, ...await kinds[kind](canvas) };
        p.keepUp = root.LvlMedal ? root.LvlMedal.pacer(q => { p.quality = q; }, lost) : () => {};
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost(); });
        return p;
      } catch (e) { canvas.remove(); throw e; }
    })();

    let now = null, next = null, asked = 0;                               // a piece and the painter that draws it
    let yaw = 0, spin = 0, rest = 0, pitch = 0, tip = 0, swapAt = null, fling = null;
    let hover = [0, 0], aim = [0, 0], drag = null, clock = 0, sweep = -.4, sweepWait = 1.4, glow = 0, raf = 0, last = 0, busy = false, on = false;

    // Large screens draw at no less than two pixels per page pixel.
    // The room it has is read once and again when it changes, not in every picture.
    let room = null;
    new ResizeObserver(() => { room = null; draw(); }).observe(host);
    function size({ canvas, quality, most }) {
      const r = room ||= host.getBoundingClientRect(), own = root.devicePixelRatio || 1, d = Math.min(sharp ? most : 2, Math.max(sharp ? 2 : 1, own)) * quality;
      const w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function draw() {
      if (!now) return;
      const idle = still ? 0 : M.sway;
      size(now.by);
      now.by.paint(now.piece, {
        yaw: yaw + hover[0] * M.lean + Math.sin(clock * .55) * .13 * idle, pitch: pitch - hover[1] * M.lean / 1.5 + Math.sin(clock * .8) * .025 * idle, roll: Math.sin(clock * .42) * .008 * idle,
        lift: Math.sin(clock * 1.15) * .03 * idle, hover, sweep, pulse: .5 + .5 * Math.sin(clock * 1.7) * idle, glow
      });
    }
    function step(dt) {
      clock += dt; glow = glow < .004 ? 0 : glow * Math.exp(-dt * 2.3);
      for (const i of [0, 1]) hover[i] += (aim[i] - hover[i]) * Math.min(1, dt * M.ease);
      if (drag && M.late) { const k = 1 - Math.exp(-dt * M.late); yaw += (drag.yaw - yaw) * k; pitch += (drag.pitch - pitch) * k; }
      if (!drag) {
        // Substeps keep the spring stable after a dropped frame.
        for (let left = dt; left > 0; left -= .008) {
          const h = Math.min(.008, left);
          if (!fling) { spin += (Math.max(-M.turn[1], Math.min(M.turn[1], M.turn[0] * (rest - yaw))) - M.turn[2] * spin) * h; yaw += spin * h; }
          tip += (-M.tilt[0] * pitch - M.tilt[1] * tip) * h; pitch += tip * h;
        }
        if (fling) {
          fling.t = Math.min(fling.time, fling.t + dt);
          yaw = fling.from + fling.way * (1 - (1 - fling.t / fling.time) ** 3);
          if (fling.t === fling.time) { fling = null; spin = 0; if (next) { rest += TAU; swapAt = rest - Math.PI; } }
        }
      }
      // A new medal takes the old one's place while its back is turned, and its star lights up.
      if (next && (fling ? Math.cos(yaw) < -.75 : yaw >= swapAt)) { put(next); glow = .5; }
      sweepWait -= dt;
      if (sweepWait < 0) { sweep += dt * .62; if (sweep > 1.35) { sweep = -.4; sweepWait = 5.5; } }
    }
    function put(item) { now = item; next = null; for (const c of host.children) c.hidden = c !== item.by.canvas; }
    function loop(ts) {
      raf = on ? requestAnimationFrame(loop) : 0;
      const was = busy; busy = !!(drag || fling || next || glow || now?.by.busy?.() || sweep > -.4 || Math.abs(spin) > .2 || Math.abs(aim[0] - hover[0]) + Math.abs(aim[1] - hover[1]) > .02);
      // At rest it moves so slowly that thirty pictures a second show all of it, and the machine stays cool.
      if (last && !busy && ts - last < 28) return;
      const gap = (ts - (last || ts)) / 1000; last = ts;
      if (now && gap && busy && was) now.by.keepUp(gap);
      step(Math.min(.05, gap)); draw();
    }
    function run(state) {
      on = state && !still && !document.hidden;
      if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); }
      if (!on) { cancelAnimationFrame(raf); raf = 0; draw(); }
    }
    let wanted = false;
    document.addEventListener('visibilitychange', () => run(wanted));

    // Inspect: drag to turn, let go and it settles on the nearest face. Thrown hard, it keeps the speed of the hand,
    // slows down turn by turn, runs a little past the middle and the spring brings it back to rest there.
    function toss(v) {
      v = Math.max(-M.most, Math.min(M.most, v));
      const way = Math.sign(v), time = Math.min(5.2, 1.8 + Math.abs(v) * .11);
      rest = Math.round((yaw + v * time / 3) / M.face) * M.face;
      if ((rest - yaw) * way < M.face / 2) rest += way * M.face;
      const far = rest + way * M.past - yaw;
      fling = { from: yaw, way: far, t: 0, time: 3 * far / v };     // the cubic leaves at exactly the speed of the hand
    }
    host.addEventListener('pointerdown', e => {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, yaw, pitch, trail: [[e.timeStamp, yaw]] }; spin = 0; tip = 0; fling = null; aim = [0, 0];
      host.setPointerCapture(e.pointerId); host.classList.add('held');
    });
    host.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = TAU / host.clientWidth * M.hand;
      drag.yaw += dx * k; drag.pitch = Math.max(-.7, Math.min(.7, drag.pitch + dy * k * .5)); if (!on || !M.late) { yaw = drag.yaw; pitch = drag.pitch; }
      drag.x = e.clientX; drag.y = e.clientY; drag.trail.push([e.timeStamp, drag.yaw]);
      while (drag.trail.length > 2 && e.timeStamp - drag.trail[0][0] > 90) drag.trail.shift();
      if (!on) draw();
    });
    const release = e => {
      if (!drag) return;
      // The speed of the last moment only: a hand that stopped before letting go throws nothing.
      const [t0, a0] = drag.trail[0], [t1, a1] = drag.trail.at(-1);
      const v = e.type === 'pointerup' && e.timeStamp - t1 < 110 && t1 > t0 ? (a1 - a0) / Math.max(.012, (t1 - t0) / 1000) : 0;
      const held = drag.yaw; drag = null; host.classList.remove('held');
      if (next) put(next);
      if (!still && on && Math.abs(v) >= M.throw) return toss(v);
      spin = v; rest = Math.round((held + spin * .16) / M.face) * M.face;
      if (still) { yaw = rest; pitch = 0; spin = tip = 0; draw(); }
    };
    host.addEventListener('pointerup', release); host.addEventListener('pointercancel', release);

    return {
      // `info`: key, tier, year, color, solid (there is a model of it) and the lines on its back. `art` fetches its picture, which only the relief needs.
      async show(info, art) {
        const turn = ++asked;
        const by = own ? await painter('own') : info.solid && await painter('model').catch(e => { console.info('No 3D model here:', e.message); }) || await painter('relief');
        const piece = await by.strike(info, art);
        if (turn !== asked) return;
        if (info.same && now) { (next || now).piece = piece; return draw(); }              // the same medal, a little further on
        if (!now || still || !on) { put({ by, piece }); return draw(); }
        if (piece === now.piece && !next) return;
        next = { by, piece };
        if (!fling) { rest = (Math.round(yaw / TAU) + 1) * TAU; swapAt = rest - Math.PI; spin = Math.max(spin, 5); }
        sweepWait = 1; sweep = -.4;
      },
      turn() { if (fling) return; rest += M.face; if (!heavy) spin = Math.max(spin, 4); if (still) { yaw = Math.abs(yaw % TAU) > 1 ? 0 : Math.PI; rest = 0; } if (!on) draw(); },
      behind: () => Math.cos(yaw) < 0,                                      // whether its back is towards the viewer
      light(x, y) { if (!drag) aim = [x, y]; },
      run(state) { wanted = state; run(state); },
      draw
    };
  }
  root.LvlStage = { create };
})(globalThis);
