/* The 2027 Service Medal as a real 3D object. Every shape is built here from measurements of the game's artwork, so there is no
   model or texture to download. One unit is 100 pixels of that artwork; the middle of the star is the origin and z points at the viewer.
   Plain WebGL2, no library. create() gives null where WebGL2 is missing, and the page keeps its ordinary picture. */
(function (root) {
  'use strict';
  const HERE = typeof document === 'undefined' ? '' : document.currentScript?.src;
  const { PI, sin, cos, hypot, abs, min, max } = Math, TAU = PI * 2, RAD = PI / 180;
  const GOLD = 0, SATIN = 1, PANEL = 2, DISC = 3, BAND = 4, GEM = 5, DARK = 6, TITLE = 7, CASE = 8, BACK = 9;      // materials
  const PLATE = 0, ARMS = 1, RING = 2, LEAVES = 3, STAR = 4, STONE = 5, BANNER = 6, PARTS = 7;                     // parts that move on their own

  /* ---------- shapes ---------- */
  // A list of triangles: position, texture place, material, and the way the piece flies when the medal comes apart.
  function shape() {
    const P = [], U = [], M = [], F = [];
    const s = {
      P, U, M, F, mat: GOLD, fly: [0, 0, 0], uv: null,
      tri(a, b, c) { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); const t = s.uv ? s.uv(v) : [0, 0]; U.push(t[0], t[1]); M.push(s.mat); F.push(...s.fly); } },
      quad(a, b, c, d) { s.tri(a, b, c); s.tri(a, c, d); },
      // Skin between loops of points. `mats` names the material of each band.
      loft(loops, mats, open) {
        for (let i = 0; i + 1 < loops.length; i++) {
          if (mats !== undefined) s.mat = Array.isArray(mats) ? mats[min(i, mats.length - 1)] : mats;
          const a = loops[i], b = loops[i + 1], n = a.length;
          for (let j = 0; j < n - (open ? 1 : 0); j++) { const k = (j + 1) % n; s.quad(a[j], a[k], b[k], b[j]); }
        }
      },
      fan(loop, mid, mat) { if (mat !== undefined) s.mat = mat; for (let j = 0; j < loop.length; j++) s.tri(loop[j], loop[(j + 1) % loop.length], mid); },
      // Everything added inside `make` is turned and moved together.
      place(make, f) { const from = P.length; make(); for (let i = from; i < P.length; i += 3) { const v = f([P[i], P[i + 1], P[i + 2]]); P[i] = v[0]; P[i + 1] = v[1]; P[i + 2] = v[2]; } },
      // The same again for the right-hand side, seen in a mirror.
      mirror(make) {
        make(); const from = P.length / 3; const fly = s.fly; make();
        for (let i = from; i < P.length / 3; i++) { P[i * 3] *= -1; F[i * 3] *= -1; }
        for (let i = from; i < P.length / 3; i += 3) for (const [A, k] of [[P, 3], [U, 2], [F, 3]]) for (let j = 0; j < k; j++) { const t = A[(i + 1) * k + j]; A[(i + 1) * k + j] = A[(i + 2) * k + j]; A[(i + 2) * k + j] = t; }
        s.fly = fly;
      }
    };
    return s;
  }
  const at = (poly, z) => poly.map(p => [p[0], p[1], z]);
  // Moves every edge of a polygon inwards by d.
  function inset(poly, d) {
    const n = poly.length, out = [];
    for (let i = 0; i < n; i++) {
      const [ax, ay] = poly[(i + n - 1) % n], [bx, by] = poly[i], [cx, cy] = poly[(i + 1) % n];
      const u = hypot(bx - ax, by - ay), v = hypot(cx - bx, cy - by), n1 = [-(by - ay) / u, (bx - ax) / u], n2 = [-(cy - by) / v, (cx - bx) / v];
      const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
      out.push([bx + (n1[0] + n2[0]) * k, by + (n1[1] + n2[1]) * k]);
    }
    return out;
  }
  const star = (tips, valley, turn = 90) => { const n = tips.length, out = []; for (let i = 0; i < n; i++) { const a = (turn + i * 360 / n) * RAD, b = (turn + (i + .5) * 360 / n) * RAD; out.push([tips[i] * cos(a), tips[i] * sin(a)], [valley * cos(b), valley * sin(b)]); } return out; };
  const circle = (r, n, z) => Array.from({ length: n }, (_, i) => [r * cos(i / n * TAU), r * sin(i / n * TAU), z]);

  function build() {
    const list = [];
    const part = (id, crease, make) => { const s = shape(); make(s); list.push({ id, crease, s }); };
    // A round body along +y: [distance from its point, radius] pairs.
    const turned = (s, profile, n, mats) => s.loft(profile.map(([y, r]) => Array.from({ length: n }, (_, i) => [r * cos(-i / n * TAU), -y, r * sin(-i / n * TAU)])), mats);
    const cartridge = (s, x, y, lean, r, ogive, z, long) => {
      s.fly = [x * .32, y * .32, .5];
      const nose = [0, .3, .56, .78, .92, 1].map((t, i) => [ogive * t, r * [.03, .24, .43, .56, .62, .64][i]]), k = ogive;
      s.place(() => {
        turned(s, [...nose, [k + .01, r * .72], [k + .2, r * .72], [k + .23, r * .78], [k + .38, r], [k + .4, r * 1.02], [k + long, r * 1.04]], 18, [GOLD, GOLD, GOLD, GOLD, GOLD, DARK, CASE, CASE, CASE, CASE, CASE]);
        s.fan(Array.from({ length: 18 }, (_, i) => [r * 1.04 * cos(-i / 18 * TAU), -(k + long), r * 1.04 * sin(-i / 18 * TAU)]), [0, -(k + long), 0], CASE);
      }, ([a, b, c]) => [x + a * cos(lean) - b * sin(lean), y + a * sin(lean) + b * cos(lean), z + c]);
    };

    /* the plates behind everything */
    part(PLATE, 28, s => {
      const thin = star([5.02, 5.02, 5.02, 5.02], 2.95, 45);
      s.fly = [0, 0, -.6];
      s.fan(at(thin, -.82).reverse(), [0, 0, -.82], PANEL);
      s.loft([at(thin, -.82), at(thin, -.5), at(inset(thin, .03), -.46), at(inset(thin, .1), -.46), at(inset(thin, .13), -.54)], GOLD);
      s.fan(at(inset(thin, .13), -.54), [0, 0, -.1], PANEL);
      const wide = star([4.3, 5.74, 5.85, 5.74], 3.375, 90);
      s.fly = [0, 0, 0];
      s.fan(at(wide, -.66).reverse(), [0, 0, -.66], PANEL);
      s.loft([at(wide, -.66), at(wide, -.5), at(inset(wide, .03), -.46), at(inset(wide, .17), -.16), at(inset(wide, .19), -.13), at(inset(wide, .235), -.13), at(inset(wide, .26), -.24)], GOLD);
      s.fan(at(inset(wide, .26), -.24), [0, 0, .12], PANEL);
      const top = [[-2.64, 2.2], [2.64, 2.2], [2.64, 5.62], [-2.64, 5.62]];
      s.fly = [0, .4, .3];
      s.fan(at(top, -.7).reverse(), [0, 4, -.7], PANEL);
      s.loft([at(top, -.7), at(top, -.06), at(inset(top, .03), -.03), at(inset(top, .1), -.03), at(inset(top, .125), -.09)], GOLD);
      s.fan(at(inset(top, .125), -.09), [0, 4, -.09], PANEL);      // just over the edge of the plate below it
      // the ribbon on the upper plate
      const strip = (x0, x1, y0, y1, z0, z1, mat) => { const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], e = min(.025, (x1 - x0) / 4); s.loft([at(q, z0), at(q, z1 - e), at(inset(q, e), z1)], mat); s.fan(at(inset(q, e), z1), [(x0 + x1) / 2, (y0 + y1) / 2, z1], mat); };
      s.fly = [0, .4, .8];
      strip(-.71, .71, 2.4, 5.66, -.2, -.02, DARK);
      strip(-.25, .25, 2.4, 5.68, -.1, .06, SATIN);
      s.mirror(() => strip(-.58, -.47, 2.4, 5.68, -.1, .06, GOLD));
      s.mirror(() => {
        cartridge(s, -2.13, 5.38, 22 * RAD, .172, .66, -.04, 1.5);
        cartridge(s, -1.38, 5.19, 12.8 * RAD, .112, .46, -.06, 1.3);
        cartridge(s, -2.38, 4.6, 24.7 * RAD, .115, .46, -.06, 1.3);
        cartridge(s, -5.15, .03, 90 * RAD, .15, .48, -.1, 1.2);
        cartridge(s, -4.58, .4, 88 * RAD, .1, .42, -.12, .8);
        cartridge(s, -4.56, -.37, 98 * RAD, .1, .42, -.12, .8);
        cartridge(s, -.36, -4.95, 180 * RAD, .08, .4, -.13, .7);
      });
      cartridge(s, 0, -5.25, 180 * RAD, .09, .48, -.12, .9);
    });

    /* barrel, magazine and grip, set around the ring */
    part(ARMS, 34, s => s.mirror(() => {
      // Along the barrel: a runs from the muzzle inwards, b towards the front sight, c to the viewer.
      const axis = make => s.place(make, ([a, b, c]) => [-5.16 + .48 * a + .877 * b, 3.65 - .877 * a + .48 * b, .2 + c]);
      const tube = (profile, mats, n = 20) => { const loops = profile.map(([a, r]) => Array.from({ length: n }, (_, i) => [a, r * cos(i / n * TAU), r * sin(i / n * TAU)])); s.loft(loops, mats); };
      s.fly = [-1.5, 1.1, 0];
      axis(() => {
        s.fan(Array.from({ length: 20 }, (_, i) => [0, .1 * cos(i / 20 * TAU), .1 * sin(i / 20 * TAU)]).reverse(), [.1, 0, 0], DARK);
        tube([[0, .1], [0, .135], [.015, .15], [.44, .15], [.455, .135], [.46, .09], [.52, .09], [.525, .15], [.57, .155], [.575, .09], [.62, .09], [.64, .14], [.72, .145], [.76, .115], [.94, .105], [.98, .13], [1.06, .13], [1.08, .15], [1.56, .16], [1.6, .12], [1.72, .12]], GOLD);
        // slots of the flash hider
        for (const turn of [35, 80, 125]) s.place(() => { const q = [[.09, -.022], [.34, -.022], [.34, .022], [.09, .022]]; s.loft([at(q, .12), at(q, .153)], DARK); s.fan(at(q, .153), [.2, 0, .153], DARK); }, ([a, b, c]) => [a, b * sin(turn * RAD) + c * cos(turn * RAD), -b * cos(turn * RAD) + c * sin(turn * RAD)]);
        // front sight: a frame with a post
        const outer = [[.95, .05], [1.52, .05], [1.49, .29], [1.33, .52], [1.15, .75], [1.0, .76], [.93, .66]], hole = [[1.03, .12], [1.42, .12], [1.4, .27], [1.24, .5], [1.06, .56]];
        const rim = i => { const t = i / 28, seg = (poly, u) => { const L = poly.map((p, j) => hypot(poly[(j + 1) % poly.length][0] - p[0], poly[(j + 1) % poly.length][1] - p[1])), all = L.reduce((x, y) => x + y); let d = u * all, j = 0; while (d > L[j]) d -= L[j++]; const p = poly[j], q = poly[(j + 1) % poly.length]; return [p[0] + (q[0] - p[0]) * d / L[j], p[1] + (q[1] - p[1]) * d / L[j]]; }; return [seg(outer, t), seg(hole, t)]; };
        const O = [], I = []; for (let i = 0; i < 28; i++) { const [o, h] = rim(i); O.push(o); I.push(h); }
        s.loft([at(O, -.07), at(O, .05), at(O.map((p, i) => [p[0] + (I[i][0] - p[0]) * .3, p[1] + (I[i][1] - p[1]) * .3]), .08), at(O.map((p, i) => [p[0] + (I[i][0] - p[0]) * .75, p[1] + (I[i][1] - p[1]) * .75]), .08), at(I, .05), at(I, -.07)], GOLD);
        const post = [[1.12, .1], [1.2, .1], [1.2, .58], [1.12, .58]]; s.loft([at(post, -.05), at(post, .02)], GOLD); s.fan(at(post, .02), [1.16, .34, .02], GOLD);
        // handguard: a ribbed body between two rails
        const ribs = []; const side = (a, r, z) => Array.from({ length: 16 }, (_, i) => { const t = i / 16 * TAU, x = cos(t), y = sin(t); return [a, r * Math.sign(x) * abs(x) ** .55, z * Math.sign(y) * abs(y) ** .75]; });
        ribs.push(side(1.64, .15, .16), side(1.68, .23, .24));
        for (let a = 1.68; a < 3.4; a += .31) ribs.push(side(a + .02, .235, .27), side(a + .15, .24, .285), side(a + .26, .235, .27), side(a + .275, .2, .235), side(a + .3, .2, .235));
        s.loft(ribs, GOLD); s.fan(ribs[0].slice().reverse(), [1.64, 0, 0], GOLD); s.fan(ribs[ribs.length - 1], [3.53, 0, 0], GOLD);
        for (const [y0, y1, a0, a1] of [[-.395, -.31, 1.66, 3.52], [.31, .39, 1.62, 3.52], [.255, .285, 1.62, 3.52]]) { const q = [[a0, y0], [a1, y0], [a1, y1], [a0, y1]]; s.loft([at(q, -.12), at(q, .1), at(inset(q, .02), .13)], GOLD); s.fan(at(inset(q, .02), .13), [(a0 + a1) / 2, (y0 + y1) / 2, .13], GOLD); }
        const gap = [[1.7, -.32], [3.5, -.32], [3.5, .32], [1.7, .32]]; s.fan(at(gap, -.05), [2.6, 0, -.05], DARK);
      });
      // magazine: a bent box with pressed grooves; u runs from its outer end to the ring, v across it
      s.fly = [-2, -.5, .2];
      const mag = (u, v) => { const k = u * 1.32, tl = [-5.08, -1.19], tr = [-3.78, -.74], bl = [-4.88, -2.04], br = [-3.53, -1.58], sag = -.09 * 4 * k * (1 - k) * (k < 1 ? 1 : .4); return [tl[0] + (tr[0] - tl[0]) * k + (bl[0] - tl[0] + (br[0] - tr[0] - bl[0] + tl[0]) * k) * v, tl[1] + (tr[1] - tl[1]) * k + (bl[1] - tl[1] + (br[1] - tr[1] - bl[1] + tl[1]) * k) * v + sag]; };
      const cross = [[0, -.12, 0], [0, .12], [.03, .17], [.22, .18], [.25, .1], [.3, .1], [.33, .19], [.5, .19], [.52, .14], [.55, .14], [.57, .19], [.81, .19], [.83, .14], [.86, .14], [.88, .18], [.97, .17], [1, .12], [1, -.12]], cut = [];
      for (let i = 0; i <= 10; i++) cut.push(cross.map(([v, z]) => [...mag(i / 10, v), .1 + z]));
      s.loft(cut, SATIN); s.fan(cut[0].slice().reverse(), [...mag(0, .5), .1], SATIN); s.fan(cut[10], [...mag(1, .5), .1], SATIN);
      // grip
      s.fly = [-1.2, -1.6, 0];
      const g0 = [-3.84, -3.27], g1 = [-3.3, -3.86], along = [.565, .825];
      const slab = (d, wide, z) => { const m = [(g0[0] + g1[0]) / 2 + along[0] * d, (g0[1] + g1[1]) / 2 + along[1] * d], n = [.675, -.737]; return Array.from({ length: 16 }, (_, i) => { const t = i / 16 * TAU, x = cos(t), y = sin(t); return [m[0] + n[0] * wide * Math.sign(x) * abs(x) ** .6, m[1] + n[1] * wide * Math.sign(x) * abs(x) ** .6, .06 + z * Math.sign(y) * abs(y) ** .7]; }); };
      const grip = [slab(0, .37, .16), slab(.02, .4, .2), slab(.1, .4, .22), slab(.16, .33, .22), slab(.7, .33, .24), slab(.98, .34, .24), slab(1.04, .37, .25), slab(1.9, .35, .22)];
      s.loft(grip.map(l => l.slice().reverse()), SATIN); s.fan(grip[0], [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2, .06], SATIN); s.fan(grip[7].slice().reverse(), grip[7].reduce((a, p) => [a[0] + p[0] / 16, a[1] + p[1] / 16, a[2] + p[2] / 16], [0, 0, 0]), SATIN);
      // the guard between magazine and grip
      const bar = [[-3.6, -1.62], [-3.33, -2.08], [-3.36, -2.62]], wire = bar.map(([x, y], i) => Array.from({ length: 8 }, (_, k) => { const t = k / 8 * TAU, d = i === 0 ? [.86, .5] : i === 1 ? [.98, .2] : [1, -.05]; return [x + d[0] * .045 * cos(t), y + d[1] * .045 * cos(t), .1 + .05 * sin(t)]; }));
      s.loft(wire.map(l => l.slice().reverse()), GOLD);
    }));

    /* the ring with its motto */
    part(RING, 32, s => {
      const N = 180, ring = prof => prof.map(([r, z]) => circle(r, N, z));
      s.fly = [0, 0, 0];
      s.loft(ring([[2.9, -.3], [3.7, -.3], [3.83, -.24], [3.86, -.1], [3.86, .06], [3.84, .12], [3.8, .15], [3.765, .15], [3.75, .13], [3.6, .56], [3.575, .6], [3.545, .61], [3.525, .58], [3.51, .5], [3.495, .5], [3.485, .58], [3.465, .6], [3.44, .58], [3.425, .5], [3.42, .4]]), GOLD);
      s.uv = v => [Math.atan2(v[1], v[0]) / PI, (hypot(v[0], v[1]) - 2.94) / .48];
      const a = circle(3.42, N, .4), b = circle(2.94, N, .4);
      s.mat = BAND;
      for (let j = 0; j < N; j++) {                         // the texture runs along the upper half; the lower half is plain
        const k = (j + 1) % N, upper = j < N / 2, u0 = upper ? 1 - j / (N / 2) : 0, u1 = upper ? 1 - (j + 1) / (N / 2) : 0;
        const list = [[a[j], u0, 1], [a[k], u1, 1], [b[k], u1, 0], [a[j], u0, 1], [b[k], u1, 0], [b[j], u0, 0]];
        for (const [v, u, w] of list) { s.P.push(...v); s.U.push(u, upper ? w : 0); s.M.push(BAND); s.F.push(0, 0, 0); }
      }
      s.uv = null;
      s.loft(ring([[2.94, .4], [2.935, .5], [2.915, .56], [2.885, .575], [2.855, .56], [2.835, .5], [2.83, .1], [2.9, -.3]]), GOLD);
    });

    /* the brushed disc and the laurel */
    part(LEAVES, 20, s => {
      s.fly = [0, 0, -.25];
      s.uv = v => [v[0] / 6 + .5, v[1] / 6 + .5];
      s.fan(circle(2.83, 72, .2), [0, 0, .2], DISC);
      s.fan(circle(2.83, 72, -.02).reverse(), [0, 0, -.02], PANEL);
      s.loft([circle(2.83, 72, -.02), circle(2.83, 72, .2)], GOLD);
      s.uv = null;
      const leaf = (turn, tip, root0, w, lift, rise = 0) => {
        const T = 14, V = [-1, -.5, 0, .5, 1], rows = [], under = [];
        s.fly = [cos(turn) * 1.1, sin(turn) * 1.1, .5 + lift];
        for (let i = 0; i <= T; i++) {
          const t = i / T, y = root0 + (tip - root0) * t, half = w * max(.012, sin(PI * min(1, .16 + t * .84)) ** .82), bow = .22 + lift + rise * t * t + .17 * sin(PI * (.12 + .82 * t));
          rows.push(V.map(v => [v * half, y, bow + (1 - abs(v)) * .2 * (half / w) ** .8 - (abs(v) === 1 ? .02 : 0)]));
          under.push(V.map(v => [v * half, y, bow - .1]));
        }
        const c = cos(turn - PI / 2), n = sin(turn - PI / 2);
        s.place(() => { s.loft(rows, GOLD, true); s.loft(under.map(r => r.slice().reverse()), GOLD, true); for (const side of [0, 4]) { const e = rows.map(r => r[side]), f = under.map(r => r[side]); side ? s.loft([e.slice().reverse(), f.slice().reverse()], GOLD, true) : s.loft([e, f], GOLD, true); } }, ([x, y, z]) => [x * c - y * n, x * n + y * c, z]);
      };
      for (const deg of [126, 54, -18, -90, -162]) {
        for (const side of [-19.5, 19.5]) leaf((deg + side) * RAD, 2.6, 1.0, .27, 0);
        leaf(deg * RAD, deg === -90 ? 2.9 : 2.8, .95, .385, .09, deg === -90 ? .5 : 0);                // the last one lies over the ribbon
      }
    });

    /* the frame of the star */
    part(STAR, 24, s => {
      const S = star([3.12, 3.12, 3.12, 3.12, 3.12], 1.355, 90), L = (d, z) => at(d ? inset(S, d) : S, z);
      s.loft([L(.3, .46), L(0, .46), L(0, .86), L(.022, .9), L(.06, .9), L(.07, .84), L(.095, .84), L(.11, .92), L(.13, .94), L(.262, 1.0), L(.285, .99), L(.3, .9), L(.3, .46)], [GOLD, GOLD, GOLD, GOLD, DARK, DARK, GOLD, GOLD, GOLD, GOLD, GOLD, DARK]);
    });

    /* the stone */
    part(STONE, 4, s => {
      const S = star([3.12, 3.12, 3.12, 3.12, 3.12], 1.355, 90), g = inset(S, .302);
      s.fan(at(g, .93), [0, 0, 1.46], GEM);
      s.loft([at(g, .84), at(g, .93)], GEM);
      s.fan(at(g, .84).reverse(), [0, 0, .48], GEM);
    });

    /* the lower ribbon and the banner */
    part(BANNER, 30, s => {
      s.fly = [0, 0, 0];
      const strip = (x0, x1, z0, z1, mat) => { const q = [[x0, -3.62], [x1, -3.62], [x1, -2.42], [x0, -2.42]], e = .03; s.loft([at(q, z0), at(q, z1 - e), at(inset(q, e), z1)], mat); s.fan(at(inset(q, e), z1), [(x0 + x1) / 2, -2.9, z1], mat); };
      strip(-.74, .74, .5, .62, DARK); strip(-.385, .385, .55, .68, SATIN); s.mirror(() => strip(-.73, -.605, .55, .69, GOLD));
      // Across the banner: rolled edges, a flat face, and the back.
      const lip = [[0, -.12], [0, .02], [.012, .055], [.045, .075], [.08, .055], [.095, .01], [.11, 0], [.89, 0], [.905, .01], [.92, .055], [.955, .075], [.988, .055], [1, .02], [1, -.12]];
      const face = (u, v, lift) => [1.77 * u, -3.36 - .19 * u * u - v * (1.13 - .01 * u * u), 1.02 - .24 * u * u + lift], cols = [];
      s.uv = null;
      for (let i = 0; i <= 28; i++) { const u = i / 14 - 1; cols.push(lip.map(([v, z]) => face(u, v, z))); }
      for (let i = 0; i < 28; i++) for (let j = 0; j + 1 < lip.length; j++) {
        s.mat = lip[j][0] === .11 ? TITLE : SATIN;
        const q = [[cols[i][j], i, j], [cols[i][j + 1], i, j + 1], [cols[i + 1][j + 1], i + 1, j + 1], [cols[i + 1][j], i + 1, j]];
        for (const k of [0, 1, 2, 0, 2, 3]) { const [v, a, b] = q[k]; s.P.push(...v); s.U.push(a / 28, s.mat === TITLE ? (b === j ? 1 : 0) : 0); s.M.push(s.mat); s.F.push(0, 0, 0); }
      }
      s.mat = SATIN;
      s.loft([cols[0].slice().reverse(), cols[0].map(() => face(-1, .5, -.05))], SATIN); s.loft([cols[28], cols[28].map(() => face(1, .5, -.05))], SATIN);
      const back = cols.map(c => [c[13], c[0]]); s.loft(back, SATIN, true);
      s.mirror(() => {
        s.fly = [-.5, -.1, -.2];
        const tail = (u, v) => { const x0 = -2.63 + .36 * (1 - abs(2 * v - 1)), x = x0 + (-1.6 - x0) * u; return [x, -3.83 + (x + 2.63) * .13 - v * 1.07, .56 + .1 * u]; }, cut = [];
        const edge = [[0, -.1], [0, .02], [.02, .055], [.05, .06], [.085, .045], [.105, .0], [.3, 0], [.5, 0], [.7, 0], [.895, 0], [.915, .045], [.95, .06], [.98, .055], [1, .02], [1, -.1]];
        for (let i = 0; i <= 8; i++) cut.push(edge.map(([v, z]) => { const p = tail(i / 8, v); return [p[0], p[1], p[2] + z]; }));
        for (let i = 0; i < 8; i++) for (let j = 0; j + 1 < edge.length; j++) s.quad(cut[i][j], cut[i][j + 1], cut[i + 1][j + 1], cut[i + 1][j]);
        s.loft([cut[0].slice().reverse(), cut[0].map((p, i) => { const q = tail(0, edge[i][0]); return [q[0], q[1], .5]; }).reverse()], SATIN, true);
        s.loft(cut.map((c, i) => edge.map(([v]) => { const p = tail(i / 8, v); return [p[0], p[1], p[2] - .1]; }).reverse()), SATIN, true);
        // the fold that joins the tail to the front
        const fold = [[-1.77, -4.67, .74], [-1.62, -4.74, .7], [-1.5, -4.74, .62], [-1.5, -4.62, .58], [-1.77, -4.56, .6]]; s.fan(fold, [-1.65, -4.66, .7], SATIN);
      });
    });

    /* the back: a plain plate with the year */
    part(PLATE, 30, s => {
      const N = 96, ring = prof => prof.map(([r, z]) => circle(r, N, z).reverse());
      s.fly = [0, 0, -.6];
      s.loft(ring([[3.1, -.8], [3.1, -.98], [3.06, -1.03], [2.98, -1.03], [2.95, -.98]]), GOLD);
      s.uv = v => [.5 - v[0] / 6, .5 + v[1] / 6];
      s.fan(circle(2.95, N, -.98).reverse(), [0, 0, -.98], BACK);
    });

    return finish(list);
  }

  // Joins the parts into one buffer. A corner is smooth where its faces meet at less than the part's crease angle, and sharp elsewhere.
  const STRIDE = 32;
  function finish(list) {
    // From the front to the back, so the graphics chip can skip what lies behind.
    const DEEP = [STONE, STAR, BANNER, LEAVES, RING, ARMS, PLATE]; list = list.map((p, i) => [DEEP.indexOf(p.id), i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
    const total = list.reduce((a, p) => a + p.s.M.length, 0), buffer = new ArrayBuffer(total * STRIDE), view = new DataView(buffer);
    let o = 0;
    for (const { id, crease, s } of list) {
      const { P, U, M, F } = s, n = M.length, limit = cos(crease * RAD), faces = new Float32Array(n), near = new Map(), keys = new Array(n);
      for (let i = 0; i < n; i += 3) {
        const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2];
        faces[i] = uy * vz - uz * vy; faces[i + 1] = uz * vx - ux * vz; faces[i + 2] = ux * vy - uy * vx;     // length = twice the area
        for (let k = 0; k < 3; k++) { const j = i + k, key = (Math.round(P[j * 3] * 500) + 4096) * 67108864 + (Math.round(P[j * 3 + 1] * 500) + 4096) * 8192 + Math.round(P[j * 3 + 2] * 500) + 4096; keys[j] = key; let l = near.get(key); if (!l) near.set(key, l = []); l.push(i); }
      }
      for (let j = 0; j < n; j++) {
        const f = j - j % 3, fx = faces[f], fy = faces[f + 1], fz = faces[f + 2], fl = hypot(fx, fy, fz) || 1; let x = 0, y = 0, z = 0;
        for (const g of near.get(keys[j])) { const gx = faces[g], gy = faces[g + 1], gz = faces[g + 2], gl = hypot(gx, gy, gz); if (gl > 1e-9 && (gx * fx + gy * fy + gz * fz) / gl / fl >= limit) { x += gx; y += gy; z += gz; } }
        const l = hypot(x, y, z) || 1;
        view.setFloat32(o, P[j * 3], true); view.setFloat32(o + 4, P[j * 3 + 1], true); view.setFloat32(o + 8, P[j * 3 + 2], true);
        view.setInt8(o + 12, x / l * 127); view.setInt8(o + 13, y / l * 127); view.setInt8(o + 14, z / l * 127); view.setUint8(o + 15, 0);
        view.setInt8(o + 16, F[j * 3] * 40); view.setInt8(o + 17, F[j * 3 + 1] * 40); view.setInt8(o + 18, F[j * 3 + 2] * 40); view.setUint8(o + 19, 0);
        view.setFloat32(o + 20, U[j * 2], true); view.setFloat32(o + 24, U[j * 2 + 1], true);
        view.setUint8(o + 28, M[j]); view.setUint8(o + 29, id); o += STRIDE;
      }
    }
    return once(new Uint32Array(buffer), total);
  }
  // Two corners in three are the same as an earlier one. Each is kept once and the triangles name it by number, a third of the work for the graphics chip.
  function once(from, total) {
    const W = STRIDE / 4, seen = new Int32Array(1 << 18).fill(-1), index = new Uint32Array(total); let n = 0;
    for (let i = 0; i < total; i++) {
      const o = i * W; let h = 0; for (let k = 0; k < W; k++) h = Math.imul(h ^ from[o + k], 0x9E3779B1) ^ h >>> 15;
      for (let at = h >>> 14; ; at = at + 1 & 0x3FFFF) {
        const j = seen[at]; if (j < 0) { seen[at] = index[i] = n; from.copyWithin(n * W, o, o + W); n++; break; }
        let k = 0; while (k < W && from[j * W + k] === from[o + k]) k++;
        if (k === W) { index[i] = j; break; }
      }
    }
    return { corners: from.slice(0, n * W), index: n < 65536 ? new Uint16Array(index) : index };
  }

  // This file also runs as a worker: it works the shapes out beside the page, which goes on answering meanwhile, and sends them over.
  if (root.WorkerGlobalScope) { const mesh = build(); return root.postMessage(mesh, [mesh.corners.buffer, mesh.index.buffer]); }
  let mesh = null;
  const shapes = () => mesh ||= new Promise(done => {
    let helper = null; const here = () => { helper?.terminate(); done(build()); };                      // no worker to be had: the page does it itself
    if (!HERE || !root.Worker) return here();
    try { helper = new Worker(HERE); } catch { return here(); }
    helper.onmessage = e => { helper.terminate(); done(e.data); }; helper.onerror = e => { e.preventDefault(); here(); };
  });
  if (HERE && root.WebGL2RenderingContext) shapes();

  /* ---------- lettering ---------- */
  // White on black; the shader raises or cuts it into the metal.
  function lettering(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; paint(g, w, h); return c; }
  const FACE = '"Helvetica Neue", Arial, "Liberation Sans", sans-serif';
  const motto = () => lettering(2048, 96, (g, w) => { g.font = '600 66px ' + FACE; const text = 'EXEMPLARI VIRTUTE ET FORTITUDINE PRAESTANTI', room = w - 24, gap = (room - [...text].reduce((a, c) => a + g.measureText(c).width, 0)) / (text.length - 1); let x = 12; g.textAlign = 'left'; for (const c of text) { g.fillText(c, x, 71); x += g.measureText(c).width + gap; } });
  const title = () => lettering(1024, 256, (g, w) => { g.font = '600 98px ' + FACE; const text = 'COUNTER - STRIKE', room = w * .925, gap = (room - [...text].reduce((a, c) => a + g.measureText(c).width, 0)) / (text.length - 1); let x = (w - room) / 2; g.textAlign = 'left'; for (const c of text) { g.fillText(c, x, 156); x += g.measureText(c).width + gap; } });
  // The back: the year, a name over it and a line under it.
  const reverse = ([name, line]) => lettering(1024, 1024, (g, w) => {
    const fit = (text, size, face, y) => { do g.font = face.replace('#', size); while (g.measureText(text).width > 760 && (size -= 4) > 20); g.fillText(text, w / 2, y); };
    fit('2027', 236, '400 #px LVL, ' + FACE, 592); fit(name, 104, '800 #px Kufi, ' + FACE, 372); fit(line, 64, '400 #px "LVL Text", Kufi, ' + FACE, 716);
    g.fillRect(w / 2 - 300, 640, 600, 3);
  });

  /* ---------- shaders ---------- */
  const VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec3 aFly; layout(location=3) in vec2 aUV; layout(location=4) in uvec2 aId;
  uniform mat4 uParts[${PARTS}]; uniform mat3 uTurn, uSunTurn; uniform float uFly[${PARTS}]; uniform float uShow[${PARTS}];
  uniform mat4 uView; uniform vec3 uPlace; uniform mat4 uSun; uniform float uFloor; uniform int uPass;      // 0 picture, 1 light's view, 2 height, 3 its image in the floor
  out vec3 vPos, vNrm, vObj; out vec2 vUV; out vec4 vSun; flat out int vMat; flat out int vPart;
  void main(){
    int p = int(aId.y); vMat = int(aId.x); vPart = p; vUV = aUV; vObj = aPos;
    vec3 m = aPos + aFly * 3.175 * uFly[p];
    vec4 w = uParts[p] * vec4(m, 1.);
    vec3 n = mat3(uParts[p]) * aNrm;
    vPos = uTurn * w.xyz; vNrm = uTurn * n;
    vSun = uSun * vec4(uSunTurn * w.xyz, 1.);
    if (uPass == 1) gl_Position = vSun;
    else if (uPass == 2) gl_Position = vec4(aPos.xy / 6.2, -aPos.z / 4., 1.);
    else { vec3 q = vPos; if (uPass == 3) q.y = 2. * uFloor - q.y; gl_Position = uView * vec4(q, 1.); gl_Position.xy = gl_Position.xy * uPlace.z + uPlace.xy * gl_Position.w; }
    if (uShow[p] <= 0.001) gl_Position = vec4(2., 2., 2., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow;
  in vec3 vPos, vNrm, vObj; in vec2 vUV; in vec4 vSun; flat in int vMat; flat in int vPart; out vec4 o;
  uniform int uPass; uniform sampler2D uMotto, uTitle, uBack, uHigh; uniform sampler2DShadow uShade;
  uniform vec3 uKey, uTier, uEye; uniform mat3 uTurn; uniform float uFloor, uCavity, uShow[${PARTS}], uHeat[${PARTS}], uGlow;

  float box(vec3 d, vec3 f, vec3 u, float w, float h, float s){          // a soft rectangle of light in direction f
    float k = dot(d, f); if (k <= .05) return 0.;
    vec3 r = normalize(cross(u, f)), v = cross(f, r); vec2 p = vec2(dot(d, r), dot(d, v)) / k;
    vec2 e = smoothstep(vec2(w, h) + s, vec2(w, h) - s, abs(p)); return e.x * e.y;
  }
  // The room the metal reflects: a dark studio with a few panels of light. Rough metal sees them softer.
  vec3 room(vec3 d, float r){
    float s = .03 + r * .9;
    vec3 c = mix(vec3(.15, .095, .045), vec3(.10, .115, .145), smoothstep(-.7, .8, d.y));
    float front = smoothstep(.1 - r * .5, 1., d.z);
    c += vec3(.70, .61, .49) * front * (.16 + .84 * smoothstep(-.7, .8, d.y + uKey.y * .5 - .3));
    c += vec3(1., .965, .90) * 5.2 * box(d, uKey, vec3(0., 1., 0.), .34, .2, s);
    c += vec3(.62, .86, 1.) * 2.3 * box(d, normalize(vec3(-1., .12, .30)), vec3(0., 1., 0.), .16, .95, s);
    c += vec3(1., .74, .42) * 1.9 * box(d, normalize(vec3(1., -.18, .34)), vec3(0., 1., 0.), .13, .8, s);
    c += vec3(1., .95, .88) * 2.6 * box(d, normalize(vec3(.2, 1., -.25)), vec3(0., 0., 1.), .7, .12, s);
    // Two tall screens stand behind the shoulders: they light the faces of a medal that is turned away or taken apart.
    c += vec3(1., .93, .82) * (.75 + .5 * d.y) * box(d, normalize(vec3(-1., .2, -.42)), vec3(0., 1., 0.), .46, .9, s + .12);
    c += vec3(.80, .90, 1.) * (.60 + .4 * d.y) * box(d, normalize(vec3(1., .2, -.42)), vec3(0., 1., 0.), .46, .9, s + .12);
    c += uTier * .12 * box(d, normalize(vec3(.1, -.75, -.6)), vec3(0., 1., 0.), .9, .5, s + .2);
    return c;
  }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
  float shade(){
    vec3 p = vSun.xyz / vSun.w * .5 + .5; if (p.x <= 0. || p.x >= 1. || p.y <= 0. || p.y >= 1.) return 1.;
    float a = hash(gl_FragCoord.xy) * 6.283, s = 0.; mat2 t = mat2(cos(a), sin(a), -sin(a), cos(a));
    const vec2 k[8] = vec2[8](vec2(.14, .1), vec2(-.32, .28), vec2(.42, -.34), vec2(-.5, -.42), vec2(.12, .74), vec2(.86, .18), vec2(-.88, .12), vec2(.06, -.94));
    for (int i = 0; i < 8; i++) s += texture(uShade, vec3(p.xy + t * k[i] * .0042, p.z - .0016));
    return s / 8.;
  }
  // How deep this spot lies between its neighbours, from a blurred picture of the medal's heights.
  float cavity(){
    vec2 q = vObj.xy / 6.2 * .5 + .5; float h = vObj.z, d = 0.;
    for (int i = 2; i < 6; i++) { float n = textureLod(uHigh, q, float(i)).r * 4. - 2.; d += max(0., n - h) * (i < 4 ? 1.5 : 1.); }
    return clamp(1. - d * .85, 0., 1.);
  }
  vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }

  void main(){
    if (uPass == 1) return;
    if (uPass == 2) { o = vec4((vObj.z + 2.) / 4., 0., 0., 1.); return; }
    // A polished floor shows the lowest third of the medal and loses it with the distance.
    float seen = 1.;
    if (uPass == 3) { float far = (vPos.y - uFloor) / 4.7; if (far < 0. || far > 1.) discard; seen = .5 * pow(1. - far, 1.7); }
    // A part that is still arriving is poured: hot metal runs through its shape, and what lies behind the front cools.
    // The ring and the laurel fill around their middle, the stone from its heart, everything else from the bottom up.
    float show = uShow[vPart], heat = uHeat[vPart], hot = max(0., heat - 1.), edge = 0.;
    if (show < 1. || heat > 0.) {
      vec2 q = vObj.xy; float n = (q.y + 5.7) / 11.4;
      if (vPart == ${RING} || vPart == ${LEAVES}) n = fract(atan(-q.x, -q.y) / 6.2832 + 1.);
      else if (vPart == ${STAR}) n = (q.y + 3.4) / 6.8;
      else if (vPart == ${STONE}) n = length(q) / 3.;
      else if (vPart == ${BANNER}) n = (q.x + 3.6) / 7.2;
      n = clamp(n, 0., 1.) + (noise(q * 2.2 + vObj.z) - .5) * .05 + (noise(q * 11.) - .5) * .03;
      float age = show * 1.1 - .05 - n;
      if (show < 1. && age < 0.) discard;
      hot = max(hot, min(heat, 1.) * exp(-max(age, 0.) * 8.)); edge = show < 1. ? smoothstep(.016, 0., age) : 0.;
    }
    vec3 V = normalize(uEye - vPos), N = normalize(gl_FrontFacing ? vNrm : -vNrm);
    vec3 tint = vec3(1.), base = vec3(0.), f0 = vec3(1., .655, .235); float rough = .2, coat = 0.;
    float grain = noise(vObj.xy * 9.) * .6 + noise(vObj.xy * 34.) * .4;
    if (vMat == ${GOLD}) { rough = .17 + grain * .09; f0 *= .90 + .18 * grain; }
    else if (vMat == ${SATIN} || vMat == ${TITLE}) { rough = .36 + grain * .1; f0 = vec3(.90, .56, .185) * (.86 + .26 * grain); }
    else if (vMat == ${CASE}) { rough = .26; f0 = vec3(.66, .38, .14); }
    else if (vMat == ${PANEL}) { rough = .42 + grain * .08; f0 = vec3(.062, .064, .069); base = vec3(.010); }
    else if (vMat == ${DARK}) { rough = .6; f0 = vec3(.035, .036, .042); base = vec3(.006); }
    else if (vMat == ${DISC}) { rough = .3; f0 = vec3(.46, .47, .50); }
    else if (vMat == ${BAND}) { rough = .38; f0 = vec3(.21, .212, .222); }
    else if (vMat == ${BACK}) { rough = .32; f0 = vec3(.32, .325, .34); }
    vec3 X = uTurn * vec3(1., 0., 0.), Y = uTurn * vec3(0., 1., 0.);
    if (vMat == ${DISC} || vMat == ${BACK}) { float l = noise(vec2(vObj.x * 1.6, vObj.y * 95.)) - .5 + .5 * (noise(vec2(vObj.x * .7, vObj.y * 210.)) - .5); N = normalize(N + Y * l * .16); rough += l * .05; }
    if (vMat == ${BAND} && vUV.x > 0.) {
      vec2 e = vec2(1. / 2048., 1. / 96.) * 1.2; float a = texture(uMotto, vUV).r, ax = texture(uMotto, vUV + vec2(e.x, 0.)).r - texture(uMotto, vUV - vec2(e.x, 0.)).r, ay = texture(uMotto, vUV + vec2(0., e.y)).r - texture(uMotto, vUV - vec2(0., e.y)).r;
      vec3 out3 = normalize(uTurn * vec3(vObj.xy, 0.)), along = cross(uTurn * vec3(0., 0., 1.), out3);
      N = normalize(N + (along * ax - out3 * ay) * .8);
      float face = smoothstep(.45, .8, a), edge = smoothstep(.04, .4, a) * (1. - face);
      f0 = mix(f0, vec3(.9, .64, .3), edge); base = mix(base, vec3(.86, .85, .81), face); f0 = mix(f0, vec3(.05), face); rough = mix(rough, .42, face);
    }
    if (vMat == ${TITLE}) {
      vec2 e = vec2(1. / 1024., 1. / 256.) * 1.6; float a = texture(uTitle, vUV).r, ax = texture(uTitle, vUV + vec2(e.x, 0.)).r - texture(uTitle, vUV - vec2(e.x, 0.)).r, ay = texture(uTitle, vUV + vec2(0., e.y)).r - texture(uTitle, vUV - vec2(0., e.y)).r;
      N = normalize(N + (X * ax + Y * ay) * 1.1); f0 *= mix(1., .16, a); rough = mix(rough, .6, a);
    }
    if (vMat == ${BACK}) {
      vec2 e = vec2(1. / 1024.) * 1.6; float a = texture(uBack, vUV).r, ax = texture(uBack, vUV + vec2(e.x, 0.)).r - texture(uBack, vUV - vec2(e.x, 0.)).r, ay = texture(uBack, vUV + vec2(0., e.y)).r - texture(uBack, vUV - vec2(0., e.y)).r;
      N = normalize(N + (-X * ax + Y * ay) * 1.); f0 *= mix(1., .2, a);
    }
    // Small curved shapes would sparkle: where the surface turns within one pixel, it counts as rougher.
    vec3 dx = dFdx(N), dy = dFdy(N); rough = sqrt(min(1., rough * rough + min(.25, .35 * (dot(dx, dx) + dot(dy, dy)))));
    float rear = (transpose(uTurn) * N).z < -.25 ? 1. : 0.;                                    // the back has no hollows and faces the other way
    float nv = max(dot(N, V), .001), sun = shade(), deep = mix(1., cavity(), uCavity * (1. - rear));
    vec3 R = reflect(-V, N), F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
    // A reflection that points back into the medal sees the medal itself, not the room.
    vec3 r = transpose(uTurn) * R; float free = smoothstep(-.35, .35, r.z * (1. - 2. * rear) + .1);
    vec3 lit = room(R, rough) * mix(vec3(.16, .11, .06), vec3(1.), max(free, 1. - uCavity * .8));
    vec3 H = normalize(uKey + V); float nh = max(dot(N, H), 0.), a2 = rough * rough * rough * rough + .0004, dd = nh * nh * (a2 - 1.) + 1., nl = max(dot(N, uKey), 0.);
    float spec = a2 / (3.1416 * dd * dd) * .25 / max(.12, nv * .6 + nl * .4);
    vec3 c;
    if (vMat == ${GEM}) {
      // Coloured glass: what is seen through the face, the star's own folds behind it, and the room on its surface.
      vec3 T = refract(-V, N, .58), t = transpose(uTurn) * T; vec2 q = vObj.xy + t.xy / max(.25, abs(t.z)) * .5;
      float a = atan(q.x, q.y) * 5. / 6.2832, m = abs(fract(a) - .5) * 2., rad = length(q);
      float lamb = smoothstep(.36, .98, dot(N, uKey)), rays = .90 + .10 * sin(a * 6.2832 * 11.) * smoothstep(.2, 1.2, rad);
      vec3 low = uTier * (.03 + .10 * uTier), high = uTier * (.50 + .22 * uTier);
      c = mix(low, high, lamb) * rays;                                                          // each face by its own turn to the light
      c += high * .42 * pow(1. - m, 4.) * smoothstep(2.4, .2, rad);                             // the bright folds at the back
      c += uTier * room(normalize(T + N * .1), .3) * .13 + uTier * (.4 + .6 * uTier) * .55 * exp(-rad * rad * 1.1);
      c *= mix(.5, 1., sun);
      float fr = .05 + .95 * pow(1. - nv, 5.); c += room(R, .05) * fr * mix(vec3(1.), uTier * 1.6, .7) + vec3(1., .98, .94) * spec * .12 * sun;
      c += uTier * uGlow * (.5 + .9 * exp(-rad * rad * .9));
    } else {
      c = lit * F * mix(1., deep, .85) * mix(.62, 1., sun);
      c += vec3(1., .96, .88) * spec * F * nl * 1.5 * sun * deep;
      c += base * (nl * .95 * sun + .30 + .25 * max(N.y, 0.)) * deep;
      if (f0.r > f0.b * 1.6) c *= mix(vec3(.62, .46, .30), vec3(1.), smoothstep(.25, .95, deep * (.86 + .28 * grain)));   // old gold darkens in its corners
      c += uTier * uGlow * .35 * exp(-dot(vObj.xy, vObj.xy) * .12) * f0;
    }
    hot *= .8 + .2 * grain;
    c = c * mix(vec3(1.), vec3(.55, .22, .06), min(1., hot * 1.3)) + mix(vec3(.34, .03, 0.), vec3(1.5, .5, .08), hot * hot) * hot * (.55 + .6 * nl) + vec3(2.6, 1.5, .6) * edge;
    c = film(c * 1.16); o = vec4(pow(c, vec3(1. / 2.2)) * seen, uPass == 3 ? seen * .6 : 1.);
  }`;

  /* ---------- matrices ---------- */
  const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3]; return r; };
  const unit = v => { const d = hypot(...v); return v.map(x => x / d); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function look(eye, up) { const z = unit(eye), x = unit(cross(up, z)), y = cross(z, x), d = a => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]); }
  const turn3 = (yaw, pitch, roll) => { const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), f = sin(roll); /* pitch after yaw after roll */ const Y = [[a, 0, b], [0, 1, 0], [-b, 0, a]], X = [[1, 0, 0], [0, c, -d], [0, d, c]], Z = [[e, -f, 0], [f, e, 0], [0, 0, 1]], m = (p, q) => p.map((r, i) => q[0].map((_, j) => r[0] * q[0][j] + r[1] * q[1][j] + r[2] * q[2][j])), M = m(X, m(Y, Z)); return new Float32Array([M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]]); };
  const HIGH = 11.5;                                                                    // the whole medal, in units
  const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

  /* A machine that cannot keep up draws fewer pixels. If that makes it no faster, the pixels were not the reason (a phone that saves
     its battery shows 30 pictures a second, whatever is in them), and the drawing gets them back. Where it still crawls, the pictures
     take over. The function it gives back is told the time since the last picture, in seconds. */
  function pacer(resize, giveUp) {
    const gaps = []; let quality = 1, took = 0, slow = 0, before = null, settled = false;
    return gap => {
      if (settled || gap > (document.hasFocus() ? 1 : .3)) return;                       // a longer gap is a pause, or a window nobody sees
      took += gap; if (gaps.push(gap) < 24 && took < 1.5) return;
      const n = gaps.length, usual = gaps.splice(0).slice(n >> 2).sort((a, b) => a - b).slice(0, Math.ceil(n * .55));      // single hitches do not count
      const pace = usual.reduce((a, b) => a + b) / usual.length; took = 0;
      if (before) {
        if (pace > before.pace * .9) { if (pace > .125) return giveUp(); settled = true; resize(quality = before.quality); }
        before = null; slow = 0;
      } else if (pace < .021) slow = 0;
      else if (++slow > 1) {
        if (quality > .55) { before = { pace, quality }; resize(quality = max(.55, quality * Math.sqrt(.016 / pace))); }
        else if (pace > .125) giveUp();
      }
    };
  }

  async function create(canvas) {
    // A machine that would have to draw it without its graphics chip gets the ordinary pictures instead.
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (!gl) return null;
    const prog = gl.createProgram(), both = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); return s; });
    gl.linkProgram(prog);
    // The driver needs up to a second for the shaders. Where the browser lets it work beside the page, the page goes on meanwhile.
    const beside = gl.getExtension('KHR_parallel_shader_compile'), { corners, index } = await shapes(), COUNT = index.length, KIND = index.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
    while (beside && !gl.isContextLost() && !gl.getProgramParameter(prog, beside.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 20));
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(both.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(prog) || 'context lost');
    gl.useProgram(prog);
    const U = {}; for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(prog, i).name.replace('[0]', ''); U[name] = gl.getUniformLocation(prog, name); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    const triangles = () => gl.drawElements(gl.TRIANGLES, COUNT, KIND, 0);
    for (const [i, size, type, norm, off] of [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 3, gl.BYTE, true, 16], [3, 2, gl.FLOAT, false, 20]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, norm, STRIDE, off); }
    gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 2, gl.UNSIGNED_BYTE, STRIDE, 28);

    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function letters(slot, picture) {
      const t = letters[slot] || (letters[slot] = gl.createTexture());
      gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    letters(0, motto()); letters(1, title()); letters(2, reverse(['', '']));

    // The picture of the light's view. It has as much detail as the canvas can show: a phone's needs a quarter of a large window's.
    const sunMap = gl.createTexture(); let detail = 0; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, sunMap);
    function sunSize() { const d = canvas.width * canvas.height > 1.3e6 ? 2048 : 1024; if (d === detail) return false; detail = d; gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, d, d, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); return true; }
    sunSize();
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const sunBox = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sunBox); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sunMap, 0); gl.drawBuffers([gl.NONE]);
    for (const [k, v] of [['uMotto', 0], ['uTitle', 1], ['uBack', 2], ['uShade', 3], ['uHigh', 4]]) gl.uniform1i(U[k], v);
    gl.enable(gl.DEPTH_TEST);

    const still = new Float32Array(16 * PARTS); for (let p = 0; p < PARTS; p++) for (const i of [0, 5, 10, 15]) still[p * 16 + i] = 1;
    /* the heights, once: they tell the shader where metal sits in a hollow */
    (() => {
      const S = 512, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 8, gl.R8, S, S);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      gl.viewport(0, 0, S, S); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // Its own texture must not be bound for reading while it is drawn.
      gl.bindTexture(gl.TEXTURE_2D, null); gl.uniform1i(U.uPass, 2); gl.uniformMatrix4fv(U.uParts, false, still); gl.uniform1fv(U.uShow, new Float32Array(PARTS).fill(1)); gl.uniform1fv(U.uFly, new Float32Array(PARTS));
      triangles();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(d); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D);
    })();
    gl.clearColor(0, 0, 0, 0);

    /* One picture. s: { x, y, size: the medal's middle and height as parts of the canvas (0..1), yaw, pitch, roll, light: [x, y] from -1 to 1,
       color: the star, glow, cavity; floor: how high a polished floor lies under it, in units; and for each part move: [x, y, z, roll], fly: how far its pieces stand apart, show and heat: 0..1 } */
    let sunlit = null;                                                                  // what the light's view was last drawn for
    const FAR = 21, f = 1 / Math.tan(.15), GROW = FAR * 2 / HIGH / f;       // GROW: a size of 1 fills the height of the canvas
    function draw(s) {
      const W = canvas.width, H = canvas.height, turn = turn3(s.yaw, s.pitch, s.roll || 0), key = unit([-.42 + s.light[0] * .75, .62 + s.light[1] * .55, .72]);
      const parts = new Float32Array(still); for (let p = 0; p < PARTS; p++) { const m = s.move[p]; parts[p * 16 + 12] = m[0]; parts[p * 16 + 13] = m[1]; parts[p * 16 + 14] = m[2]; if (m[3]) { const c = cos(m[3]), n = sin(m[3]); parts[p * 16] = c; parts[p * 16 + 1] = n; parts[p * 16 + 4] = -n; parts[p * 16 + 5] = c; } }
      const reach = s.reach || 7.2, sunView = look(key.map(v => v * 30), abs(key[1]) > .95 ? [1, 0, 0] : [0, 1, 0]), sunBoxM = new Float32Array([1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -1 / 24, 0, 0, 0, -30 / 24, 1]), sun = mul(sunBoxM, sunView);
      gl.uniformMatrix4fv(U.uParts, false, parts); gl.uniformMatrix3fv(U.uTurn, false, turn); gl.uniform1fv(U.uFly, s.fly); gl.uniform1fv(U.uShow, s.show); gl.uniform1fv(U.uHeat, s.heat);
      // The light's view is drawn again once the medal, one of its parts or the light has moved by a hair. It keeps the turn it was drawn with, so a shadow never leaves its place on the metal.
      const lit = [...turn, ...key, ...parts, ...s.fly, ...s.show, reach]; gl.activeTexture(gl.TEXTURE3);
      if (sunSize() || !sunlit || lit.some((v, i) => abs(v - sunlit[i]) > .002)) {
        sunlit = lit; gl.uniformMatrix4fv(U.uSun, false, sun); gl.uniformMatrix3fv(U.uSunTurn, false, turn); gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sunBox); gl.viewport(0, 0, detail, detail); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1i(U.uPass, 1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); triangles(); gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.bindTexture(gl.TEXTURE_2D, sunMap);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const near = 4, far = 60, asp = W / H, view = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]);
      view[12] = 0; const cam = mul(view, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -FAR, 1]));
      gl.uniformMatrix4fv(U.uView, false, cam); gl.uniform3f(U.uPlace, s.x * 2 - 1, 1 - s.y * 2, s.size * GROW);
      gl.uniform3fv(U.uKey, key); gl.uniform3fv(U.uTier, s.color); gl.uniform1f(U.uCavity, s.cavity ?? 1); gl.uniform1f(U.uGlow, s.glow || 0);
      const paint = (pass, eye) => { gl.uniform1i(U.uPass, pass); gl.uniform3f(U.uEye, 0, eye, FAR); triangles(); };
      // The floor shows the medal as it looks to an eye that far below the floor.
      if (s.floor !== undefined) { gl.uniform1f(U.uFloor, s.floor); gl.frontFace(gl.CW); paint(3, 2 * s.floor); gl.frontFace(gl.CCW); gl.clear(gl.DEPTH_BUFFER_BIT); }
      paint(0, 0);
    }
    // Where a point of a part lands on the page, in parts of the canvas: for the lines that lead to a name.
    function where(s, part, p) {
      const R = turn3(s.yaw, s.pitch, s.roll || 0), m = s.move[part], x = p[0] + m[0], y = p[1] + m[1], z = p[2] + m[2], k = f / (FAR - (R[2] * x + R[5] * y + R[8] * z)) * s.size * GROW / 2;
      return [s.x + (R[0] * x + R[3] * y + R[6] * z) * k * canvas.height / canvas.width, s.y - (R[1] * x + R[4] * y + R[7] * z) * k];
    }
    return { draw, where, engrave: lines => letters(2, reverse(lines)), gl };
  }
  root.LvlMedal = { create, pacer, linear, HIGH, PARTS, part: { PLATE, ARMS, RING, LEAVES, STAR, STONE, BANNER } };
})(globalThis);
