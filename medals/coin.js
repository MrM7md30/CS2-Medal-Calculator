/* The Premier season medal in 3D, on the stage of stage.js. Like the 2027 medal it is built here and not downloaded. The outlines of the number and
   the word and the place of the bars are those of the game's own medal; everything else is made as a real one would be: a steel plate with a rolled
   rim, a dial brushed outwards like a sun, five cells filled with coloured glass, and the number and the word standing on it with polished edges that
   mirror the glass below them. The back is engraved with the season, its days and the player's name.
   A bar that is complete is filled in the colour of the rating, the one being worked on is filled faintly. A bar that has just been completed is
   drawn from its lower end to its upper one, with a glint on the tip of the line.
   One unit is one unit of the game's model; x is right, y up and z points at the viewer. Plain WebGL2, no library. */
(function (root) {
  'use strict';
  const { sin, cos, max, min, hypot, sqrt, round, abs, PI } = Math;
  // The five bars, from the lower right to the upper left: the lower end, the upper end, and how wide the bar is.
  const BARS = [[[0, -3.81], [4.65, 0], [-1.29, 1.06]], [[-1.55, -2.54], [3.09, 1.28], [-.84, .69]], [[-2.66, -1.63], [1.99, 2.18], [-.64, .53]], [[-3.56, -.89], [1.09, 2.92], [-.5, .41]], [[-4.32, -.27], [.33, 3.54], [-.33, .27]]];
  // Outlines in 200ths of a unit, each point as the way from the one before. "|" parts the pieces, "/" the holes from their piece.
  const FIVE = '-561 -276 -13 -1 -16 -8 -12 -15 -38 -82 -3 -8 0 -8 6 -8 6 -2 70 -2 -184 -228 446 361|-480 -66 15 -3 421 -2 146 118 -166 1 81 179 307 -1 163 132 -757 3 -19 -3 -15 -10 -11 -16 -168 -370 -3 -12 0 -8|207 -456 36 2 35 4 33 7 31 10 30 13 29 14 26 17 25 18 23 19 20 21 19 22 16 23 15 23 11 24 10 23 7 24 4 23 1 23 -1 25 -6 25 -9 23 -13 21 -18 18 -22 15 -27 12 -32 7 -36 3 -312 2 -146 -119 175 0 14 -2 12 -3 10 -5 9 -6 11 -17 5 -20 0 -20 -4 -21 -9 -21 -12 -22 -16 -20 -20 -18 -23 -15 -12 -6 -28 -8 -14 -3 -353 1 -164 -132|665 182 13 2 11 5 9 7 9 15 37 82 -4 17 -5 3 -12 1 -168 1 129 160 -360 -291';
  const WORD = '-369 451 6 2 12 5 11 9 8 14 4 19 -2 20 -3 8 -8 13 -11 9 -18 7 -71 3 -2 7 7 11 95 0 0 42 -97 0 -9 -1 -9 -4 -13 -10 -9 -16 -2 -7 -1 -15 1 -14 2 -7 9 -16 13 -10 13 -5 75 -4 1 -9 -2 -7 -6 -1 -105 -1 0 -42|-180 451 0 42 -101 1 0 21 89 0 0 42 -89 0 -1 21 102 0 0 42 -121 1 -9 -3 -9 -10 -1 -9 0 -102 1 -13 2 -6 8 -13 11 -9 8 -4 8 -1|-37 621 -57 0 -14 -2 -21 -7 -11 -7 -9 -8 -8 -11 -6 -12 -7 -23 -1 -15 1 -85 37 0 0 38 77 0 0 -38 38 0 1 148 -2 10 -5 7/-56 531 -77 0 3 21 3 7 9 11 10 5 9 2 43 1|37 620 -9 -1 -9 -4 -13 -10 -6 -10 -5 -13 -1 -22 3 -14 3 -6 10 -14 14 -8 13 -4 70 -3 2 -7 -7 -10 -107 -1 0 -42 111 0 10 3 8 4 11 9 8 14 4 19 -2 20 -3 8 -8 13 -11 9 -18 7 -71 3 -2 7 7 11 95 0 0 42|273 619 -15 3 -48 0 -7 -1 -14 -5 -13 -8 -10 -10 -8 -13 -5 -16 -2 -16 0 -41 3 -16 7 -15 9 -12 11 -10 13 -6 14 -4 50 0 15 4 7 3 12 8 10 11 7 13 5 16 2 17 -1 38 -3 16 -6 15 -9 12 -11 10/263 494 -9 -3 -38 0 -9 2 -14 11 -3 9 0 39 1 10 6 11 7 5 10 2 37 0 9 -2 10 -6 6 -11 1 -11 -1 -37 -1 -6 -5 -8|443 620 1 -103 -83 100 -8 5 -7 1 -7 -2 -5 -4 -5 -9 -1 -7 0 -150 38 0 -1 106 91 -107 8 -1 12 6 4 8 1 7 0 150';
  const lines = text => text.split('|').map(piece => piece.split('/').map(loop => { const v = loop.split(' ').map(Number), out = []; let x = 0, y = 0; for (let i = 0; i < v.length; i += 2) out.push([(x += v[i]) / 200, (y += v[i + 1]) / 200]); return out; }));
  const RIM = 0, WALL = 1, DIAL = 2, FACE = 3, WORDS = 4, CUT = 5, CELL = 6, REAR = 7;                                       // materials
  const W = 5.42, H = 4.44;                                                                                                   // half the plate, from its middle to its corners

  /* ---------- the shape ---------- */
  // Moves every edge of a loop inwards by d, or outwards if d is negative; a hole runs the other way round, so it grows. A sharp point goes out no further than its due.
  function inset(loop, d) {
    const n = loop.length, out = [];
    for (let i = 0; i < n; i++) {
      const [ax, ay] = loop[(i + n - 1) % n], [bx, by] = loop[i], [cx, cy] = loop[(i + 1) % n], u = hypot(bx - ax, by - ay), v = hypot(cx - bx, cy - by);
      const p = [-(by - ay) / u, (bx - ax) / u], q = [-(cy - by) / v, (cx - bx) / v]; let k = d / max(.02, 1 + p[0] * q[0] + p[1] * q[1]);
      const x = p[0] + q[0], y = p[1] + q[1], far = hypot(x, y) * abs(k); if (d < 0 && far > -d * 2.4) k *= -d * 2.4 / far;
      out.push([bx + x * k, by + y * k]);
    }
    // An edge that is shorter than what the corners beside it take away has turned round: its points go to where the edges around it meet.
    const back = i => { const a = loop[i], b = loop[(i + 1) % n], c = out[i], e = out[(i + 1) % n]; return (b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) < 0; }, gone = loop.map((_, i) => d > 0 && back(i));
    for (let i = 0; i < n; i++) if (gone[i] && !gone[(i + n - 1) % n]) {
      let j = i; while (gone[(j + 1) % n] && j - i < n) j++;
      const a = (i + n - 1) % n, b = (j + 1) % n, side = e => { const p = loop[e], q = loop[(e + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [p[0] - u[1] * d, p[1] + u[0] * d, ...u]; };
      const [x, y, u, v] = side(a), [X, Y, s, t] = side(b), cross = u * t - v * s; if (abs(cross) < .05) continue;
      const k = ((X - x) * t - (Y - y) * s) / cross; for (let m = i; m <= j + 1; m++) out[m % n] = [x + u * k, y + v * k];
    }
    return out;
  }
  // Triangles of an outline with its holes: each hole is joined to the outline by a cut, then corner after corner is taken off.
  function fill(loops) {
    const P = loops.flat(), first = []; let at = 0; for (const l of loops) { first.push(at); at += l.length; }
    const far = (a, b) => (P[a][0] - P[b][0]) ** 2 + (P[a][1] - P[b][1]) ** 2, area = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
    let ring = loops[0].map((_, i) => i);
    loops.slice(1).forEach((hole, h) => {
      const inner = hole.map((_, i) => first[h + 1] + i); let best = [1e9, 0, 0];
      ring.forEach((a, i) => inner.forEach((b, j) => { const d = far(a, b); if (d < best[0]) best = [d, i, j]; }));
      const [, i, j] = best; ring = [...ring.slice(0, i + 1), ...inner.slice(j), ...inner.slice(0, j + 1), ...ring.slice(i)];
    });
    const out = [];
    for (let guard = 0; ring.length > 3 && guard < 4000; guard++) {
      let pick = -1, good = -1;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[(i + ring.length - 1) % ring.length], b = ring[i], c = ring[(i + 1) % ring.length], s = area(a, b, c); if (s <= 1e-9) continue;
        if (ring.some(p => p !== a && p !== b && p !== c && !(P[p][0] === P[a][0] && P[p][1] === P[a][1]) && !(P[p][0] === P[c][0] && P[p][1] === P[c][1]) && area(a, b, p) >= -1e-9 && area(b, c, p) >= -1e-9 && area(c, a, p) >= -1e-9)) continue;
        const q = s / max(far(a, b), far(b, c), far(a, c)); if (q > good) { good = q; pick = i; }
      }
      if (pick < 0) pick = ring.findIndex((b, i) => abs(area(ring[(i + ring.length - 1) % ring.length], b, ring[(i + 1) % ring.length])) < 1e-6); if (pick < 0) break;
      const n = ring.length; out.push(ring[(pick + n - 1) % n], ring[pick], ring[(pick + 1) % n]); ring.splice(pick, 1);
    }
    if (ring.length === 3) out.push(...ring);
    return out;
  }
  function build() {
    const V = [];                                                                     // x y z, u v, material: six numbers for every corner of every triangle
    let mat = RIM, uv = null, turn = null;
    const corner = p => { const q = turn ? turn(p) : p, t = uv ? uv(q) : [0, 0]; V.push(q[0], q[1], q[2], t[0], t[1], mat); }, flat = (a, b, c) => hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-7;
    const tri = (a, b, c) => { if (!flat(a, b, c)) { corner(a); corner(b); corner(c); } };                             // what an inset has folded to nothing is left out
    // One outline at several heights: [how far it has moved in, height, material of the band below it]. Then its face, and the one underneath.
    function rise(loops, steps, face, under) {
      const at = steps.map(([d, z]) => loops.map(l => (d ? inset(l, d) : l).map(p => [p[0], p[1], z])));
      for (let i = 1; i < steps.length; i++) { mat = steps[i][2]; loops.forEach((l, k) => { const a = at[i - 1][k], b = at[i][k], n = l.length; for (let j = 0; j < n; j++) { const m = (j + 1) % n; tri(a[j], a[m], b[m]); tri(a[j], b[m], b[j]); } }); }
      const cap = (level, back) => { const P = level.flat(), t = fill(level.map(l => l.map(p => [p[0], p[1]]))); for (let i = 0; i < t.length; i += 3) back ? tri(P[t[i]], P[t[i + 2]], P[t[i + 1]]) : tri(P[t[i]], P[t[i + 1]], P[t[i + 2]]); };
      if (face !== undefined) { mat = face; cap(at.at(-1)); } if (under !== undefined) { mat = under; cap(at[0], true); }
    }
    const plate = [[[0, -H], [W, 0], [0, H], [-W, 0]]];
    /* the plate: its wall, a rolled rim that slopes to both sides, and the dial inside it */
    rise(plate, [[0, -.74], [0, -.2, WALL], [.025, -.13, RIM], [.17, .1, RIM], [.2, .125, RIM], [.25, .13, RIM], [.29, .12, RIM], [.38, -.03, RIM], [.4, -.09, RIM]], DIAL);
    /* the bars: cells with a polished edge, filled to the brim */
    for (const [i, [a, b, w]] of BARS.entries()) {
      const d = [b[0] - a[0], b[1] - a[1]], l = d[0] * w[1] - d[1] * w[0], box = [[a, b, [b[0] + w[0], b[1] + w[1]], [a[0] + w[0], a[1] + w[1]]]], e = [1, .9, .85, .8, .7][i];
      uv = p => [((p[0] - a[0]) * w[1] - (p[1] - a[1]) * w[0]) / l, i];
      rise(box, [[-.05 * e, -.09], [-.045 * e, -.02, RIM], [-.02 * e, .005, RIM], [.02 * e, .005, RIM], [.045 * e, -.02, RIM]]);
      rise(box, [[.044 * e, -.03], [.07 * e, -.016, CELL], [.12 * e, -.004, CELL], [.2 * e, 0, CELL]], CELL);
    }
    uv = null;
    /* the number and the word */
    for (const p of lines(FIVE)) rise(p, [[0, -.04], [0, .6, WALL], [.02, .645, CUT], [.145, .765, CUT], [.165, .775, CUT]], FACE, WALL);
    for (const p of lines(WORD)) rise(p, [[0, -.08], [0, .4, WALL], [.012, .425, CUT], [.04, .45, CUT]], WORDS, WALL);
    /* the back: the same rim, and a field for what is engraved */
    turn = p => [-p[0], p[1], -p[2]]; uv = p => [.5 - p[0] / W / 2, .5 + p[1] / H / 2];
    rise(plate, [[0, .74], [.025, .8, RIM], [.13, .9, RIM], [.16, .915, RIM], [.2, .92, RIM], [.24, .915, RIM], [.34, .8, RIM]], REAR);
    return finish(V);
  }
  // A corner is smooth where its faces meet at a small angle and sharp elsewhere. Corners that are the same are kept once.
  function finish(V) {
    const n = V.length / 6, face = new Float32Array(n * 3), size = new Float32Array(n), spots = new Map(), spot = new Array(n), data = [], index = new Uint16Array(n), SOFT = cos(33 * PI / 180);
    for (let i = 0; i < n; i += 3) {
      const o = i * 6, u = [0, 1, 2].map(k => V[o + 6 + k] - V[o + k]), v = [0, 1, 2].map(k => V[o + 12 + k] - V[o + k]);
      face[i] = u[1] * v[2] - u[2] * v[1]; face[i + 1] = u[2] * v[0] - u[0] * v[2]; face[i + 2] = u[0] * v[1] - u[1] * v[0]; size[i] = sqrt(face[i] ** 2 + face[i + 1] ** 2 + face[i + 2] ** 2);
      for (let k = 0; k < 3; k++) { const q = o + k * 6, key = (round(V[q] * 900) * 16384 + round(V[q + 1] * 900)) * 4096 + round(V[q + 2] * 900); let s = spots.get(key); if (!s) spots.set(key, s = { faces: [], kept: [] }); s.faces.push(i); spot[i + k] = s; }
    }
    for (let j = 0; j < n; j++) {
      const f = j - j % 3, o = j * 6, { faces, kept } = spot[j]; let x = 0, y = 0, z = 0;
      for (const g of faces) if (face[f] * face[g] + face[f + 1] * face[g + 1] + face[f + 2] * face[g + 2] >= SOFT * size[f] * size[g]) { x += face[g]; y += face[g + 1]; z += face[g + 2]; }
      const m = sqrt(x * x + y * y + z * z) || 1; x /= m; y /= m; z /= m;
      let id = kept.find(k => { const d = k * 9; return data[d + 8] === V[o + 5] && abs(data[d + 3] - x) + abs(data[d + 4] - y) + abs(data[d + 5] - z) < .01 && abs(data[d + 6] - V[o + 3]) + abs(data[d + 7] - V[o + 4]) < 1e-4; });
      if (id === undefined) { kept.push(id = data.length / 9); data.push(V[o], V[o + 1], V[o + 2], x, y, z, V[o + 3], V[o + 4], V[o + 5]); }
      index[j] = id;
    }
    return { v: new Float32Array(data), index };
  }

  /* ---------- what is engraved on the back ---------- */
  // Red: the letters, cut into the steel. Green: enamel in the colour of the rating, blue: the cells of the bars that are still empty.
  // Every row is as large as the slanted plate lets it be at its height; without a name the others stand a little lower.
  function engraving({ over, title, from, to, name }, bars) {
    const K = 110, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = round(W * 2 * K); c.height = round(H * 2 * K); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const paint = (how, color) => { g.globalCompositeOperation = how; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; };
    const down = name ? 0 : -.3, mid = c.width / 2, at = y => (H - y - down) * K, room = (y, tall) => 2 * 4.36 * (1 - (abs(y + down) + tall) / 3.57) * K, FONT = 'Kufi, "Segoe UI", system-ui, sans-serif';
    const set = (weight, size, gap, face) => { g.font = weight + ' ' + size * K + 'px ' + face; g.letterSpacing = gap * K + 'px'; };
    const fit = (text, y, size, weight, gap = 0, face = FONT) => { set(weight, size, gap, face); return min(1, room(y, size * .36) / g.measureText(text).width); };
    const row = (text, y, size, weight, gap = 0, face = FONT, k = fit(text, y, size, weight, gap, face)) => { if (!text) return; set(weight, size * k, gap * k, face); g.fillStyle = '#fff'; g.fillText(text, mid + gap * k * K / 2, at(y - size * k * .355)); };
    paint('source-over', '#000');
    row(over, 1.98, .46, 700, /[^\u0000-\u024f]/.test(over) ? 0 : .1); row(title, 1.0, 1.02, 800, 0, '"LVL Digits", ' + FONT);
    const days = min(fit(from, -.5, .6, 700), fit(to, -1.24, .6, 700)); row(from, -.5, .6, 700, 0, FONT, days); row(to, -1.24, .6, 700, 0, FONT, days); row(name, -2.08, .56, 800);
    paint('multiply', '#f00');                                                       // a sign in a name may bring colours of its own
    // The five bars once more, as the line between the season and its days.
    const w = .62, h = .2, lean = .13, step = .8;
    for (let i = 0; i < BARS.length; i++) { g.fillStyle = i < bars ? '#0f0' : '#00f'; g.beginPath(); for (const [a, b] of [[-w - lean, -h], [w - lean, -h], [w + lean, h], [lean - w, h]]) g.lineTo(mid + ((i - 2) * step + a / 2) * K, at(.17 + b / 2)); g.fill(); }
    return c;
  }

  /* ---------- light ---------- */
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 u;
  uniform mat4 uSee, uSun; uniform mat3 uTurn, uSunTurn; uniform vec4 uSpark; uniform highp int uPass;                     // 0 picture, 1 the light's view, 2 heights, 3 glint
  out vec3 vPos, vNrm, vObj; out vec4 vSun; out vec2 vUV; flat out int vMat;
  void main(){
    vec3 q = uPass == 3 ? uSpark.xyz + p * 2.7 : p; vObj = q; vUV = u.xy; vMat = int(u.z + .5); vNrm = uTurn * n; vPos = uTurn * q; vSun = uSun * vec4(uSunTurn * q, 1.);
    gl_Position = uPass == 1 ? vSun : uPass == 2 ? vec4(p.xy / 5.6, -p.z / 2., 1.) : uSee * vec4(vPos, 1.);
  }`;
  const vec = p => 'vec2(' + p.map(x => x.toFixed(3)) + ')';
  const FS = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow;
  in vec3 vPos, vNrm, vObj; in vec4 vSun; in vec2 vUV; flat in int vMat; out vec4 o;
  uniform sampler2D uHigh, uText; uniform sampler2DShadow uShade; uniform highp int uPass; uniform mat3 uTurn; uniform vec3 uEye, uKey, uColor; uniform vec4 uSpark; uniform float uDone[5], uPart[5], uHeat[5], uGlow, uGold;
  float box(vec3 d, vec3 f, float w, float h, float s){
    float k = dot(d, f); if (k <= .05) return 0.;
    vec3 r = normalize(cross(vec3(0., 1., 0.), f)), v = cross(f, r); vec2 p = vec2(dot(d, r), dot(d, v)) / k, e = smoothstep(vec2(w, h) + s, vec2(w, h) - s, abs(p)); return e.x * e.y;
  }
  // The studio of the service medal with whiter lamps, for silver. A wide panel hangs over the viewer; its lower edge is the horizon that runs over every face.
  vec3 room(vec3 d, float r){
    float s = .04 + r * .9; vec3 c = mix(vec3(.085, .088, .095), vec3(.25, .28, .32), smoothstep(-.8, .8, d.y));
    c += vec3(.90, .91, .92) * smoothstep(-.1 - r * .5, .9, d.z) * mix(.24, 1., smoothstep(-.16 - r * .5, .16 + r * .5, d.y + uKey.y * .35 - .20));
    c += vec3(1., .985, .96) * 4.4 * box(d, uKey, .34, .2, s) + vec3(.66, .87, 1.) * 2.1 * box(d, normalize(vec3(-1., .12, .30)), .16, .95, s);
    c += vec3(1., .93, .84) * 1.5 * box(d, normalize(vec3(1., -.18, .34)), .13, .8, s) + vec3(1., .985, .96) * 2.2 * box(d, normalize(vec3(.2, 1., .1)), .8, .14, s);
    c += vec3(.92, .96, 1.) * (.75 + .4 * d.y) * (box(d, normalize(vec3(-1., .2, -.42)), .46, .9, s + .12) + box(d, normalize(vec3(1., .2, -.42)), .46, .9, s + .12));
    return c;
  }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
  float shade(){
    vec3 p = vSun.xyz * .5 + .5; float a = hash(gl_FragCoord.xy) * 6.283, s = 0.; mat2 t = mat2(cos(a), sin(a), -sin(a), cos(a));
    const vec2 k[8] = vec2[8](vec2(.14, .1), vec2(-.32, .28), vec2(.42, -.34), vec2(-.5, -.42), vec2(.12, .74), vec2(.86, .18), vec2(-.88, .12), vec2(.06, -.94));
    for (int i = 0; i < 8; i++) s += texture(uShade, vec3(p.xy + t * k[i] * .0065, p.z - .002)); return s / 8.;
  }
  // How deep this spot lies between its neighbours, from a blurred picture of the heights.
  float cavity(){
    vec2 q = vObj.xy / 5.6 * .5 + .5; float d = 0.; for (int i = 2; i < 6; i++) d += max(0., textureLod(uHigh, q, float(i)).r * 2. - 1. - vObj.z) * (i < 4 ? 1.5 : 1.); return clamp(1. - d * .5, 0., 1.);
  }
  vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  // What a face brushed along T shows: the room, drawn out across the strokes.
  vec3 brushed(vec3 V, vec3 N, vec3 T, float wide, float r){
    vec3 B = normalize(cross(N, T)), c = vec3(0.); for (int i = -2; i < 3; i++) c += room(reflect(-V, normalize(N + B * float(i) * wide)), r) * (i == 0 ? .3 : i * i == 1 ? .22 : .13); return c;
  }
  // How much of a bar's colour lies on this spot of the dial, and whether it is a bar at all.
  const vec2 A[5] = vec2[5](${BARS.map(b => vec(b[0])).join()}), D[5] = vec2[5](${BARS.map(b => vec([b[1][0] - b[0][0], b[1][1] - b[0][1]])).join()}), S[5] = vec2[5](${BARS.map(b => vec(b[2])).join()});
  float cross2(vec2 a, vec2 b){ return a.x * b.y - a.y * b.x; }
  float ink(int i, float t){ return uDone[i] > 0. && t <= uDone[i] ? 1. : uPart[i] > 0. && t <= uPart[i] ? .42 : 0.; }
  // What polished metal sees: the dial, where its reflection falls on it, and the room elsewhere.
  vec3 mirror(vec3 R, float r){
    vec3 d = transpose(uTurn) * R, c = room(R, r); if (vObj.z < -.2 || d.z > 0.) return c;
    vec2 h = vObj.xy - d.xy / min(d.z, -.03) * max(vObj.z, .02); vec3 g = vec3(.20, .204, .212);
    for (int i = 0; i < 5; i++) { float k = cross2(D[i], S[i]), t = cross2(h - A[i], S[i]) / k, s = cross2(D[i], h - A[i]) / k; if (t > 0. && t < 1. && s > 0. && s < 1.) g = mix(vec3(.12, .122, .128), uColor * .8, ink(i, t)); }
    float in2 = 1. - smoothstep(.86, 1.02, abs(h.x) / 5.42 + abs(h.y) / 4.44); return mix(c, g, in2 * smoothstep(-.12, -.42, d.z));
  }
  void main(){
    if (uPass == 1) return;
    if (uPass == 2) { o = vec4(vObj.z * .5 + .5, 0., 0., 1.); return; }
    if (uPass == 3) {                                                               // a long and a short ray that cross
      vec2 d = abs(vUV * 2. - 1.), e = max(1. - d, 0.); float k = exp(-d.y * 46.) * e.x * e.x * e.x + .8 * exp(-d.x * 60.) * pow(max(1. - d.y * 2., 0.), 3.) + 1.2 * exp(-dot(d, d) * 110.);
      vec3 l = mix(uColor, vec3(1.), min(1., .45 + k * .5)) * k * uSpark.w; o = vec4(l, min(1., max(l.r, max(l.g, l.b)))); return;
    }
    vec3 V = normalize(uEye - vPos), N = normalize(vNrm), f0 = vec3(.93, .932, .935), X = uTurn * vec3(1., 0., 0.), Y = uTurn * vec3(0., 1., 0.); float rough = .16, hair = 0.; if (vMat == ${FACE}) { vec2 g = vec2(dot(vObj.xy, vec2(.773, .634)), dot(vObj.xy, vec2(-.634, .773))); hair = noise(vec2(g.x * 1.1, g.y * 60.)) - .5 + .6 * (noise(vec2(g.x * .6, g.y * 150.)) - .5); }
    vec3 T = uTurn * vec3(normalize(vObj.xy + vec2(.0001, .3)), 0.);                 // the dial is brushed outwards from its middle, like a sun
    if (vMat == ${WALL}) { f0 *= .80; rough = .28; if (vObj.z > -.1 && (transpose(uTurn) * N).z < -.9) f0 *= .42; }      // the undersides of the number and the word stand back
    else if (vMat == ${FACE}) { N = normalize(N + X * vObj.x * .018 + Y * vObj.y * .055); N = normalize(N + uTurn * vec3(-.634, .773, 0.) * hair * .035); rough = .19; }        // ground a little round, so that light runs over it
    else if (vMat == ${WORDS}) { N = normalize(N + Y * (vObj.y - 2.68) * .34 + X * vObj.x * .02); rough = .20; }
    else if (vMat == ${DIAL}) { f0 = vec3(.25, .254, .262); rough = .30; }
    else if (vMat == ${REAR}) { f0 = vec3(.60, .604, .615); rough = .32; T = X; }      // the back is brushed from side to side
    vec3 dx = dFdx(N), dy = dFdy(N); float soft = sqrt(min(1., rough * rough + min(.25, .35 * (dot(dx, dx) + dot(dy, dy)))));
    float rear = (transpose(uTurn) * N).z < -.25 ? 1. : 0., nv = max(dot(N, V), .001), sun = shade(), deep = mix(cavity(), 1., rear), nl = max(dot(N, uKey), 0.);
    vec3 R = reflect(-V, N), F = f0 + (max(vec3(1. - soft), f0) - f0) * pow(1. - nv, 5.), r = transpose(uTurn) * R; float open = smoothstep(-.35, .35, r.z * (1. - 2. * rear) + .1);
    vec3 H = normalize(uKey + V); float nh = max(dot(N, H), 0.), a2 = soft * soft * soft * soft + .0004, dd = nh * nh * (a2 - 1.) + 1., spec = a2 / (3.1416 * dd * dd) * .25 / max(.12, nv * .6 + nl * .4);
    vec3 c;
    if (vMat == ${DIAL} || vMat == ${CELL} || vMat == ${REAR}) {
      float ray = vMat == ${REAR} ? noise(vec2(vObj.x * 1.4, vObj.y * 80.)) - .5 + .5 * (noise(vec2(vObj.x * .6, vObj.y * 190.)) - .5) : noise(vec2(atan(vObj.y + .3, vObj.x) * 90., length(vObj.xy) * .6)) - .5; vec3 B = normalize(cross(N, T)), M = normalize(N + B * ray * .10);
      vec3 cut = vec3(0.);
      if (vMat == ${REAR}) {                                                       // letters: their walls turn the light, their ground is dark
        vec2 e = vec2(.00119, .00145); cut = texture(uText, vUV).rgb; vec2 s = vec2(texture(uText, vUV + vec2(e.x, 0.)).r - texture(uText, vUV - vec2(e.x, 0.)).r, texture(uText, vUV + vec2(0., e.y)).r - texture(uText, vUV - vec2(0., e.y)).r);
        M = normalize(M + (-X * s.x + Y * s.y) * .9);
      }
      vec3 sheen = brushed(V, M, T, .26, .22);
      c = sheen * f0 * mix(1., deep, .8) * mix(.55, 1., sun);
      if (vMat == ${REAR}) { float lum = dot(sheen, vec3(.3, .5, .2)); c *= mix(1., .15, cut.r); c = mix(c, uColor * (.25 + .9 * lum), cut.g); c = mix(c, c * .42, cut.b); }
      if (vMat == ${CELL}) {
        int i = int(vUV.y + .5); float t = vUV.x, fill = ink(i, t), heat = step(1., fill) * uHeat[i] * (.25 + 1.5 * exp((t - uDone[i]) * 7.));
        vec3 bare = sheen * vec3(.15, .153, .16) * mix(1., deep, .8) * mix(.55, 1., sun);
        // Coloured glass over the brushed ground, or gold for the highest colour.
        float lum = dot(sheen, vec3(.3, .5, .2)); vec3 glass = uColor * (.20 + .95 * lum) * mix(1.10, .74, smoothstep(.2, 1., abs(vObj.x) / 5.42 + abs(vObj.y) / 4.44)) * mix(.50, 1., sun) * mix(1., deep, .7);
        vec3 gold = sheen * vec3(.90, .515, .13) * mix(1., deep, .8) * mix(.55, 1., sun);
        float fr = .04 + .96 * pow(1. - nv, 5.); glass += room(R, .05) * fr * .8 + vec3(1.) * spec * .06 * sun;
        vec3 paint = mix(glass, gold, uGold) + uColor * uGlow * .5; c = mix(bare, paint, fill) + mix(uColor, vec3(1.), .55) * heat;
      }
    } else {
      c = mirror(R, soft) * mix(vec3(.55), vec3(1.), open) * F * mix(1., deep, .8) * mix(.60, 1., sun) + vec3(1., .985, .95) * spec * F * nl * 1.2 * sun * deep;
    }
    c += uColor * uGlow * .12 * f0; vec3 l = uSpark.xyz - vObj; c += mix(uColor, vec3(1.), .5) * uSpark.w * min(f0, .5) * deep / (1. + dot(l, l) * 2.2);
    o = vec4(pow(film(c * 1.08), vec3(1. / 2.2)), 1.);
  }`;
  const unit = v => { const d = hypot(...v); return v.map(x => x / d); }, linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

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

  // A painter for LvlStage.create; `tell` is what the pen takes.
  let mesh = null;
  const painter = (tell = {}) => async canvas => {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL2');
    const program = gl.createProgram(), both = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); return s; }); gl.linkProgram(program);
    // The driver takes its time for the shaders. Where the browser lets it work beside the page, the page goes on meanwhile.
    const beside = gl.getExtension('KHR_parallel_shader_compile'); mesh ||= build();
    while (beside && !gl.isContextLost() && !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 20));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(both.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(program) || 'no shader');
    gl.useProgram(program); const U = new Proxy({}, { get: (o, k) => k in o ? o[k] : o[k] = gl.getUniformLocation(program, k) });
    const body = (v, index) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); return a; };
    const coin = body(mesh.v, mesh.index), all = () => gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
    const flare = body(new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [x, y, 0, 0, 0, 1, (x + 1) / 2, (y + 1) / 2, 0])), new Uint16Array([0, 1, 2, 0, 2, 3]));
    const texture = (slot, set) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], ...set]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    gl.uniform1i(U.uHigh, 0); gl.uniform1i(U.uShade, 1); gl.uniform1i(U.uText, 2); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // The heights are drawn once: they tell the shader where metal lies in a hollow. A texture must not be bound for reading while it is drawn.
    const S = 512, SUN = 1024, high = texture(0, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]); gl.texStorage2D(gl.TEXTURE_2D, 8, gl.R8, S, S); gl.bindTexture(gl.TEXTURE_2D, null);
    const one = gl.createFramebuffer(), depth = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, high, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.viewport(0, 0, S, S); gl.clearColor(.13, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1i(U.uPass, 2); gl.bindVertexArray(coin); all();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(one); gl.deleteRenderbuffer(depth); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, high); gl.generateMipmap(gl.TEXTURE_2D); gl.clearColor(0, 0, 0, 0);
    const dark = texture(1, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SUN, SUN);
    const sunBox = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sunBox); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dark, 0); gl.drawBuffers([gl.NONE]);

    const text = texture(2, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    let cut = '';
    function engrave(back, bars) {
      const key = JSON.stringify([back, bars]); if (key === cut) return; cut = key; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, text); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, engraving(back, bars)); gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.generateMipmap(gl.TEXTURE_2D);      // smooth until something is engraved

    const FAR = 21, WIDE = 12.1, TALL = 10.1, pens = pen(tell), hue = [0, 0, 0]; let last = 0, lit = null, gold = 0, flows = false;
    return {
      most: 2.5, busy: () => flows || pens.moving(), strike({ color, gold, bars, part, back }) { if (back) engrave(back, bars); return { color: linear(color), gold: +gold, bars, part }; },
      paint(piece, { yaw, pitch, roll, lift, hover, sweep, glow }) {
        const t = performance.now(), dt = last ? min(.05, (t - last) / 1000) : 0; pens.move(piece, dt);
        // Another colour flows in where the medal stands.
        const k = last && !tell.still ? 1 - Math.exp(-dt * 4.5) : 1; for (let i = 0; i < 3; i++) hue[i] += (piece.color[i] - hue[i]) * k; gold += (piece.gold - gold) * k; flows = hue.some((x, i) => abs(x - piece.color[i]) > .004); last = t;
        // The tip of the line that is being drawn lights the metal around it.
        const tip = i => { const [p, q, s] = BARS[i], k = pens.done[i]; return [p[0] + (q[0] - p[0]) * k + s[0] / 2, p[1] + (q[1] - p[1]) * k + s[1] / 2, .1, pens.heat[i]]; }, bright = pens.heat.indexOf(max(...pens.heat));
        const w = canvas.width, h = canvas.height, half = max(WIDE / w, TALL / h) / 2 / FAR, sx = 1 / (half * w), sy = 1 / (half * h), n = 10, f = 34;
        const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), g = sin(roll), turn = [a * e, c * g + d * b * e, d * g - c * b * e, -a * g, c * e - d * b * g, d * e + c * b * g, b, -d * a, c * a];
        const swing = sin(6.2832 * max(0, min(1, (sweep + .4) / 1.75))), key = unit([hover[0] * .8 - .46 + swing * .9, hover[1] * .6 + .72, .85]);
        gl.bindVertexArray(coin); gl.depthMask(true); gl.uniformMatrix3fv(U.uTurn, false, turn); gl.activeTexture(gl.TEXTURE1);
        // The light's view is drawn again once the medal or the light has moved by a hair.
        const now = [...turn, ...key];
        if (!lit || now.some((v, i) => abs(v - lit[i]) > .002)) {
          lit = now; const right = unit([key[2], 0, -key[0]]), up = [key[1] * right[2] - key[2] * right[1], key[2] * right[0] - key[0] * right[2], key[0] * right[1] - key[1] * right[0]];
          gl.uniformMatrix3fv(U.uSunTurn, false, turn); gl.uniformMatrix4fv(U.uSun, false, [0, 1, 2].flatMap(i => [right[i] / 5.8, up[i] / 5.8, -key[i] / 7, 0]).concat(0, 0, 0, 1)); gl.uniform1i(U.uPass, 1); gl.bindTexture(gl.TEXTURE_2D, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, sunBox); gl.viewport(0, 0, SUN, SUN); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); all(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, dark);
        }
        gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(U.uSee, false, [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, lift * 4 * sy, (f + n) / (f - n) * FAR - 2 * f * n / (f - n), FAR]);
        gl.uniform3f(U.uEye, 0, 0, FAR); gl.uniform3fv(U.uKey, key); gl.uniform3fv(U.uColor, hue); gl.uniform1f(U.uGlow, glow); gl.uniform4fv(U.uSpark, tip(bright)); gl.uniform1f(U.uGold, gold);
        gl.uniform1fv(U.uDone, pens.done); gl.uniform1fv(U.uPart, pens.part); gl.uniform1fv(U.uHeat, pens.heat); gl.uniform1i(U.uPass, 0); all();
        if (a * c > 0 && pens.heat[bright]) {
          gl.bindVertexArray(flare); gl.uniform1i(U.uPass, 3); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
          for (let i = 0; i < 5; i++) if (pens.heat[i]) { gl.uniform4fv(U.uSpark, tip(i)); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
          gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
        }
      }
    };
  };
  root.LvlCoin = { painter, chime, pen, build };
})(globalThis);
