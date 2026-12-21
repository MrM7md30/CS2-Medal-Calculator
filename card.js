/* The service record: a flat tag with the player's plan, painted on a 2D canvas so the preview and the saved PNG are one drawing.
   Two shapes, one system: matte ground, square corners, hairlines that part the facts, figures in the numeral face.
   The only colours are the site's: gold for the medal, sky for progress, and the medal's own colour as one solid edge,
   the way an item shows its rarity. No light, shadow or gradient is drawn. Units are card units; `scale` is pixels per unit. */
(function (root) {
  'use strict';
  const SIZES = { banner: [1200, 520], badge: [720, 1280] }, SCALE = 2;
  const GROUND = '#07090D', FACE = '#0E121A', RULE = '#2A3240', SKY = '#8AD9FA', WHITE = '#F5F3ED', GOLD = '#E8C079', MUTED = '#A9B5C7', TEXT = '#D6DDE8', BAD = '#FF9B85';
  const STEPS = [SKY, '#62B5DB', '#3F86AC', BAD];
  // box: the tag inside the picture · art: medal centre and height · six: centre and line of the six places · tear: the line that
  // parts the medal from the record · col: where the record starts and ends · then the top of each row, and the bottom of the last.
  const PLANS = {
    banner: { box: [0, 0, 1200, 520], art: [205, 226, 316], six: [205, 440], tear: 'x', at: 402, col: [434, 1168], head: [0, 66, 402], rows: [66, 186, 314, 408, 520] },
    badge: { box: [40, 88, 640, 1104], art: [360, 378, 412], six: [360, 604], tear: 'y', at: 648, col: [72, 648], head: [88, 156, 40], rows: [648, 780, 924, 1046, 1192] }
  };
  const LOGO = [
    [SKY, 'M0 0H10V29H24V38H0ZM17 0H28L35 26 42 0H53L41 38H29Z', 8, -.21], [WHITE, 'M56 0H66V29H84V38H56Z', 8, -.21],
    [WHITE, 'M8 0H38L36 9H17L13 29H32L30 38H0Z', 96, 0], [WHITE, 'M41 0H71L69 9H49L48 14H68L63 38H33L35 29H54L55 23H36Z', 96, 0], [GOLD, 'M74 0H105L100 22H80L79 29H99L97 38H66L71 14H91L92 9H72Z', 96, 0]
  ];
  const LOGO_W = 201;

  async function draw(canvas, d) {
    await Promise.all(['40px LVL', '40px "LVL Text"', '900 40px Kufi', '600 40px Kufi'].map(f => document.fonts.load(f, 'ب A1'))).catch(() => {});
    const [W, H] = SIZES[d.format], L = PLANS[d.format], S = d.scale || 1, g = canvas.getContext('2d'), wide = d.format === 'banner';
    canvas.width = Math.round(W * S); canvas.height = Math.round(H * S); canvas.lang = d.lang;
    g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.textBaseline = 'alphabetic';
    // Everything is placed as if it read from the left; right-to-left mirrors the place and never the art or a figure.
    const rtl = d.rtl, dir = rtl ? -1 : 1, X = v => rtl ? W - v : v;
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(rtl ? W - x - w : x, y, w, h); };
    const across = (y, x0, x1) => rect(x0, y - .5, x1 - x0, 1, RULE), down = (x, y0, y1) => rect(x - .5, y0, 1, y1 - y0, RULE);
    const words = (weight, px) => weight + ' ' + px + 'px ' + d.head, figure = px => px + 'px LVL', number = px => px + 'px "LVL Text", ' + d.head;
    const own = s => /[\u0590-\u08FF]/.test(s) ? 'rtl' : 'ltr';       // each piece keeps the direction of its own letters
    const width = (s, font) => { g.font = font; return g.measureText(s).width; };
    // A line made of pieces [text, font, colour, space after]. It is set smaller as a whole when it would not fit, never cut.
    const line = (pieces, x, y, max, side = 'start') => {
      const list = pieces.filter(q => q[0] !== ''), widths = list.map(q => width(q[0], q[1])), full = widths.reduce((a, w, i) => a + w + (i < list.length - 1 ? q3(list[i]) : 0), 0);
      const k = Math.min(1, max / full), begin = side === 'center' ? -full / 2 : side === 'end' ? -full : 0;
      g.save(); g.translate(X(x), y); g.scale(k, k); g.textAlign = 'left';
      let at = begin;
      list.forEach((q, i) => { g.font = q[1]; g.fillStyle = q[2]; g.direction = own(q[0]); g.fillText(q[0], rtl ? -at - widths[i] : at, 0); at += widths[i] + q3(q); });
      g.restore(); return full * k;
    };
    const q3 = q => q[3] || 0;
    const [c0, c1] = L.col, room = c1 - c0, [bx, by, bw, bh] = L.box, [r0, r1, r2, r3, r4] = L.rows;

    /* the tag */
    g.fillStyle = wide ? FACE : GROUND; g.fillRect(0, 0, W, H);
    rect(bx, by, bw, bh, FACE);
    if (wide) rect(0, 0, 10, H, d.tier); else rect(bx, by, bw, 10, d.tier);

    /* the medal, and its place among the season's six */
    const [mx, my, mh] = L.art, mw = mh * 4 / 3;
    if (d.hero) g.drawImage(d.hero, X(mx) - mw / 2, my - mh / 2, mw, mh);
    const [sx, sy] = L.six, sw = wide ? 34 : 44, gap = 6, across6 = sw * 6 + gap * 5, tail = wide ? 74 : 84, s0 = sx - (across6 + tail) / 2;
    for (let i = 1; i <= 6; i++) {
      const x = s0 + (i - 1) * (sw + gap);
      if (i <= d.target) rect(x, sy - 5, sw, 10, i <= d.current ? MUTED : i === d.target ? GOLD : '#6F6046');
      else { rect(x, sy - 5, sw, 10, RULE); rect(x + 1, sy - 4, sw - 2, 8, FACE); }
    }
    // A count reads left to right in every language.
    g.font = number(wide ? 24 : 28); g.fillStyle = WHITE; g.direction = 'ltr'; g.textAlign = rtl ? 'left' : 'right'; g.fillText(d.target + ' / 6', X(s0 + across6 + tail), sy + (wide ? 8 : 10));

    /* tear line between the medal and the record, hairlines between the rows */
    for (let p = 0; p < (wide ? H : bw); p += 14) wide ? rect(L.at - .5, p, 1, 8, '#4A5568') : rect(bx + p, L.at - .5, Math.min(8, bw - p), 1, '#4A5568');
    const e0 = wide ? L.at : bx, e1 = bx + bw;
    for (const y of [r1, r2, r3, L.head[1]]) across(y, e0, e1);

    /* maker's line */
    const ls = wide ? .68 : .76, [h0, h1] = L.head, ly = (h0 + h1 + (wide ? 0 : 10)) / 2 - 19 * ls, lx = rtl ? W - c0 - LOGO_W * ls : c0;
    for (const [c, path, ox, shear] of LOGO) { g.save(); g.translate(lx, ly); g.scale(ls, ls); g.transform(1, 0, shear, 1, ox, 0); g.fillStyle = c; g.fill(new Path2D(path)); g.restore(); }
    line([['lvlcs2.com', words(600, 20), MUTED]], c1, ly + 19 * ls + 7, 200, 'end');

    /* who, and which medal */
    const big = wide ? 46 : 50, caps = rtl ? d.medal : d.medal.toLocaleUpperCase(d.lang), medal = px => [[caps, words(900, px), GOLD, px * .34], [String(d.season), figure(px * 1.04), GOLD]];
    if (d.name) { line([[d.name, words(900, big), WHITE]], c0, r0 + (wide ? 56 : 62), room); line(medal(big * .62), c0, r0 + (wide ? 100 : 110), room); }
    else line(medal(big), c0, (r0 + r1) / 2 + big * .36, room);

    /* level → date */
    const small = words(600, 20), label = r1 + (wide ? 34 : 38), value = r2 - (wide ? 28 : 32), fig = wide ? 58 : 64, [lw, lv] = d.level, [dw, parts, none] = d.date;
    const lead = Math.max(width(lw, small), width(String(lv), figure(fig))), x1 = c0 + lead + 26, x2 = x1 + (wide ? 96 : 62), dx = x2 + 28;
    line([[lw, small, MUTED]], c0, label, lead + 20); line([[String(lv), figure(fig), WHITE]], c0, value, lead + 4);
    line([[dw, small, MUTED]], dx, label, c1 - dx);
    if (parts) line([[parts.day, figure(fig), WHITE, 14], [parts.month, words(800, fig * .58), WHITE, 14], [parts.year, figure(fig * .62), MUTED]], dx, value, c1 - dx);
    else line([[none, words(800, 30), BAD]], dx, value - 6, c1 - dx);
    const ay = value - fig * .36; rect(x1, ay - 1, x2 - x1 - 8, 2, GOLD);
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(X(x2), ay); g.lineTo(X(x2 - 14), ay - 8); g.lineTo(X(x2 - 14), ay + 8); g.closePath(); g.fill();

    /* the daily part, the mode, and the start if the player set one */
    const n = d.cells.length, need = d.cells.map(([a, v]) => Math.max(width(a, small), v.reduce((s, [f, u]) => s + (f ? width(f, number(34)) + 8 : 0) + (u ? width(u, words(700, f ? 24 : 28)) + 12 : 0), 0)) + 40);
    const total = need.reduce((a, b) => a + b, 0), spare = (room + 40 - total) / n; let cx = c0;
    d.cells.forEach(([a, v], i) => {
      const w = total > room + 40 ? need[i] / total * (room + 40) : need[i] + spare;
      if (i) down(cx - 20, r2, r3);
      line([[a, small, MUTED]], cx, r2 + (wide ? 35 : 44), w - 40);
      line(v.flatMap(([f, u]) => [[f, number(34), WHITE, 8], [u, words(700, f ? 24 : 28), f ? TEXT : WHITE, 12]]), cx, r3 - (wide ? 20 : 28), w - 40);
      cx += w;
    });

    /* the week, drawn to scale: how much of it is earned at each multiplier */
    const [ww, week] = d.week, ty = r3 + (wide ? 34 : 44), b0 = r3 + (wide ? 52 : 66), bt = 16, sum = d.ladder.reduce((a, z) => a + z.g, 0), free = room - 3 * 5;
    line([[ww, small, MUTED]], c0, ty, room * .6);
    line(week ? [[d.count(Math.round(week.xp)), number(28), WHITE, 7], ['XP', words(700, 20), TEXT]] : [['–', number(28), WHITE]], c1, ty + 2, room * .4, 'end');
    let x = c0;
    d.ladder.forEach((z, i) => {
      const w = free * z.g / sum;
      rect(x, b0, w, bt, RULE);
      if (i === 3) stripes(x, w, z.f > 0 ? 1 : .55);
      else if (z.f > 0) rect(x, b0, w * z.f, bt, STEPS[i]);
      line([[z.r, number(20), z.f > 0 ? i === 3 ? BAD : WHITE : MUTED]], x, b0 + bt + 24, w + 5);
      x += w + 5;
    });
    // The reduced part is striped, as on the site: time spent there is mostly wasted.
    function stripes(at, w, alpha) {
      const left = rtl ? W - at - w : at;
      g.save(); g.globalAlpha = alpha; g.beginPath(); g.rect(left, b0, w, bt); g.clip(); g.strokeStyle = BAD; g.lineWidth = 2.5;
      for (let p = -bt; p < w + bt; p += 8) { g.beginPath(); g.moveTo(left + p, b0 + bt); g.lineTo(left + p + bt, b0); g.stroke(); }
      g.restore();
    }

    g.strokeStyle = '#3A4456'; g.lineWidth = 1; g.strokeRect(bx + .5, by + .5, bw - 1, bh - 1);
  }
  root.LvlCard = { draw, SIZES, SCALE };
})(globalThis);
