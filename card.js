/* The profile card, painted on a 2D canvas so the preview and the saved PNG are one drawing.
   People see it a few hundred pixels wide in a chat, so it holds four facts, and the smallest letter is still readable at that size.
   It looks like a place in the medal picker: the medal stands on its leaning strip, in the medal's own colour.
   Units are card units; `scale` is pixels per unit. */
(function (root) {
  'use strict';
  const SIZES = { banner: [1200, 480], badge: [720, 1280] }, SCALE = 2;
  const FACE = '#0E121A', RULE = '#2A3240', SKY = '#8AD9FA', WHITE = '#F5F3ED', GOLD = '#E8C079', MUTED = '#A9B5C7', TEXT = '#D6DDE8', BAD = '#FF9B85';
  const LEAN = Math.tan(Math.PI / 15);                                                    // 12 degrees, as everywhere on the site
  // strip: middle and width of the leaning strips · art: medal centre and height · col: where the text starts and ends · then the baselines.
  const PLANS = {
    banner: { strips: [[246, 300, .2], [246, 210, .16], [436, 14, .34]], art: [246, 240, 436], col: [506, 1152], maker: 62, name: [150, 62], medal: [206, 38], label: 282, value: 342, bar: [380, 22] },
    badge: { strips: [[390, 420, .2], [390, 292, .16], [646, 20, .34]], art: [360, 432, 560], col: [64, 656], maker: 132, name: [806, 78], medal: [872, 46], rows: [946, 1022, 1098], bar: [1140, 26] }
  };
  const LOGO = [
    [SKY, 'M0 0H10V29H24V38H0ZM17 0H28L35 26 42 0H53L41 38H29Z', 8, -.21], [WHITE, 'M56 0H66V29H84V38H56Z', 8, -.21],
    [WHITE, 'M8 0H38L36 9H17L13 29H32L30 38H0Z', 96, 0], [WHITE, 'M41 0H71L69 9H49L48 14H68L63 38H33L35 29H54L55 23H36Z', 96, 0], [GOLD, 'M74 0H105L100 22H80L79 29H99L97 38H66L71 14H91L92 9H72Z', 96, 0]
  ];
  const LOGO_W = 201;

  async function draw(canvas, d) {
    const says = 'lvlcs2.com / 40 ' + JSON.stringify([d.name, d.medal, d.medal.toLocaleUpperCase(d.lang), d.level, d.date, d.ready, d.daily]);        // only the letters it needs
    await Promise.all(['40px LVL', '40px "LVL Text"', ...(d.head.includes('Kufi') ? ['900 40px Kufi', '600 40px Kufi'] : [])].map(f => document.fonts.load(f, says))).catch(() => {});
    const [W, H] = SIZES[d.format], L = PLANS[d.format], S = d.scale || 1, g = canvas.getContext('2d'), wide = d.format === 'banner';
    canvas.width = Math.round(W * S); canvas.height = Math.round(H * S); canvas.lang = d.lang;
    g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.textBaseline = 'alphabetic';
    // Everything is placed as if it read from the left; right-to-left mirrors the place and never the art, a figure or the lean.
    const rtl = d.rtl, X = v => rtl ? W - v : v;
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(rtl ? W - x - w : x, y, w, h); };
    const words = (weight, px) => weight + ' ' + px + 'px ' + d.head, figure = px => px + 'px LVL', number = px => px + 'px "LVL Text", ' + d.head;
    const own = s => /[\u0590-\u08FF]/.test(s) ? 'rtl' : 'ltr';       // each piece keeps the direction of its own letters
    const width = (s, font) => { g.font = font; return g.measureText(s).width; }, after = q => q[3] || 0;
    const long = list => list.reduce((a, q, i) => a + width(q[0], q[1]) + (i < list.length - 1 ? after(q) : 0), 0);
    // A line made of pieces [text, font, colour, space after]. It is set smaller as a whole when it would not fit, never cut.
    const line = (pieces, x, y, max, side = 'start') => {
      const list = pieces.filter(q => q[0] !== ''), widths = list.map(q => width(q[0], q[1])), full = long(list), k = Math.min(1, max / full);
      g.save(); g.translate(X(x), y); g.scale(k, k); g.textAlign = 'left';
      let at = side === 'end' ? -full : 0;
      list.forEach((q, i) => { g.font = q[1]; g.fillStyle = q[2]; g.direction = own(q[0]); g.fillText(q[0], rtl ? -at - widths[i] : at, 0); at += widths[i] + after(q); });
      g.restore(); return full * k;
    };
    const [c0, c1] = L.col, room = c1 - c0;

    /* the strips and the medal */
    g.fillStyle = FACE; g.fillRect(0, 0, W, H);
    g.fillStyle = d.tier;
    for (const [mid, w, alpha] of L.strips) {
      const x = X(mid), top = L.art[1] * LEAN, low = (H - L.art[1]) * LEAN;
      g.globalAlpha = alpha; g.beginPath(); g.moveTo(x - w / 2 + top, 0); g.lineTo(x + w / 2 + top, 0); g.lineTo(x + w / 2 - low, H); g.lineTo(x - w / 2 - low, H); g.fill();
    }
    g.globalAlpha = 1;
    const [mx, my, mh] = L.art, mw = mh * 4 / 3;
    if (d.hero) g.drawImage(d.hero, X(mx) - mw / 2, my - mh / 2, mw, mh);

    /* maker's line */
    const ls = wide ? .64 : .8, lx = rtl ? W - c0 - LOGO_W * ls : c0;
    for (const [c, path, ox, shear] of LOGO) { g.save(); g.translate(lx, L.maker - 38 * ls); g.scale(ls, ls); g.transform(1, 0, shear, 1, ox, 0); g.fillStyle = c; g.fill(new Path2D(path)); g.restore(); }
    line([['lvlcs2.com', words(600, wide ? 24 : 28), MUTED]], c1, L.maker - 1, 240, 'end');

    /* who, and which medal */
    const caps = rtl ? d.medal : d.medal.toLocaleUpperCase(d.lang), medal = px => [[caps, words(900, px), GOLD, px * .34], [String(d.season), figure(px * 1.06), GOLD]];
    if (d.name) { line([[d.name, words(900, L.name[1]), WHITE]], c0, L.name[0], room); line(medal(L.medal[1]), c0, L.medal[0], room); }
    else line(medal(L.name[1] * .86), c0, (L.name[0] + L.medal[0]) / 2 + 8, room);

    /* level, date, and the time a day */
    const big = wide ? 50 : 54, soft = words(600, wide ? 25 : 28), small = words(700, big * .56);
    const facts = [
      [d.level[0], [[String(d.level[1]), figure(big), WHITE, 7], ['/ 40', number(big * .56), MUTED]]],
      [d.date[0], d.date[1] ? [[d.date[1].day, figure(big), WHITE, 11], [d.date[1].month, words(800, big * .62), WHITE, 11], [d.date[1].year, figure(big * .6), MUTED]] : [[d.date[2], words(800, big * .56), BAD]]],
      d.ready ? ['', [[d.ready, words(800, big * .56), GOLD]]] : [d.daily[0], d.daily[1].flatMap(([f, u]) => [[f, figure(big), WHITE, 9], [u, small, TEXT, 14]])]
    ];
    if (wide) {
      // Three columns take the room their own text needs, and share what is left.
      const need = facts.map(([a, v]) => Math.max(width(a, soft), long(v))), gap = 40, over = Math.min(1, (room - 2 * gap) / need.reduce((a, b) => a + b, 0)), spare = Math.max(0, room - 2 * gap - need.reduce((a, b) => a + b, 0)) / 2;
      let x = c0;
      facts.forEach(([a, v], i) => { const w = need[i] * over; line([[a, soft, MUTED]], x, L.label, w); line(v, x, L.value, w); x += w + gap + Math.min(spare, 46); });
    } else facts.forEach(([a, v], i) => {
      const y = L.rows[i], w = line(v, c1, y, room * .66, 'end');
      line([[a, soft, MUTED]], c0, y, room - w - 24); if (i) rect(c0, y - 56, room, 1, RULE);
    });

    /* the way to the medal: one mark a level, the last one is the medal */
    const [by, bh] = L.bar, step = room / 40;
    for (let i = 1; i <= 40; i++) rect(c0 + (i - 1) * step, by, step - 4, bh, i === 40 ? GOLD : i <= d.level[1] ? SKY : RULE);

    g.strokeStyle = '#3A4456'; g.lineWidth = 1; g.strokeRect(.5, .5, W - 1, H - 1);
  }

  // Two players head to head, square so that a chat and a feed both show all of it. Blue is the visitor, gold the other, as on the page.
  async function duel(canvas, d) {
    const W = 1080, H = 1080, S = 1.5, g = canvas.getContext('2d'), rtl = d.rtl, X = v => rtl ? W - v : v, says = 'lvlcs2.com :–%' + JSON.stringify([d.title, d.score, d.us.name, d.them.name, d.rows]);
    await Promise.all(['40px LVL', '40px "LVL Text"', '900 40px "LVL Text"', ...(d.head.includes('Kufi') ? ['900 40px Kufi', '600 40px Kufi'] : [])].map(f => document.fonts.load(f, says))).catch(() => {});
    canvas.width = W * S; canvas.height = H * S; canvas.lang = d.lang; g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingQuality = 'high'; g.textBaseline = 'alphabetic';
    const words = (weight, px) => weight + ' ' + px + 'px ' + d.head, own = s => /[\u0590-\u08FF]/.test(s) ? 'rtl' : 'ltr';
    // Set smaller when it would not fit, never cut. `side` is where the text stands at x: -1 starts there, 0 is centred, 1 ends there, seen from the left.
    const line = (s, font, c, x, y, max, side = 0) => { g.save(); g.font = font; g.fillStyle = c; g.direction = own(s); g.textAlign = side ? side < 0 ? 'left' : 'right' : 'center'; const k = Math.min(1, max / g.measureText(s).width); g.translate(x, y); g.scale(k, k); g.fillText(s, 0, 0); g.restore(); };
    const strip = (mid, w, c, alpha) => { const lean = H / 2 * LEAN; g.globalAlpha = alpha; g.fillStyle = c; g.beginPath(); g.moveTo(mid - w / 2 + lean, 0); g.lineTo(mid + w / 2 + lean, 0); g.lineTo(mid + w / 2 - lean, H); g.lineTo(mid - w / 2 - lean, H); g.fill(); g.globalAlpha = 1; };
    g.fillStyle = FACE; g.fillRect(0, 0, W, H);
    strip(X(250), 330, SKY, .09); strip(X(250), 220, SKY, .08); strip(X(830), 330, GOLD, .09); strip(X(830), 220, GOLD, .08);
    const lx = rtl ? W - 64 - LOGO_W : 64;
    for (const [c, path, ox, shear] of LOGO) { g.save(); g.translate(lx, 48); g.transform(1, 0, shear, 1, ox, 0); g.fillStyle = c; g.fill(new Path2D(path)); g.restore(); }
    line('lvlcs2.com', words(600, 30), MUTED, X(1016), 80, 300, rtl ? -1 : 1);
    for (const [p, mid, c] of [[d.us, X(230), SKY], [d.them, X(850), GOLD]]) {
      if (p.face) g.drawImage(p.face, mid - 95, 150, 190, 190); else { g.fillStyle = RULE; g.fillRect(mid - 95, 150, 190, 190); line([...p.name.trim() || '?'][0], words(900, 100), WHITE, mid, 282, 160); }
      g.strokeStyle = c; g.lineWidth = 5; g.strokeRect(mid - 97.5, 147.5, 195, 195); line(p.name, words(900, 40), WHITE, mid, 402, 400);
    }
    line(d.title, words(700, 30), MUTED, W / 2, 180, 300);
    const [a, b] = d.score; line(String(a), '170px LVL', a >= b ? SKY : MUTED, X(462), 326, 130); line(':', '90px LVL', MUTED, W / 2, 300, 40); line(String(b), '170px LVL', b >= a ? GOLD : MUTED, X(618), 326, 130);
    const step = Math.min(96, 560 / d.rows.length), top = 456;
    d.rows.forEach((r, i) => {
      const y = top + i * step, most = Math.max(r.a || 0, r.b || 0) || 1, wins = (x, z) => x !== null && z !== null && x > z;
      g.fillStyle = RULE; g.fillRect(64, y, W - 128, 1); line(r.name, words(600, 30), TEXT, W / 2, y + step / 2 + 10, 330);
      for (const [x, z, s, c, left] of [[r.a, r.b, r.says[0], SKY, !rtl], [r.b, r.a, r.says[1], GOLD, rtl]]) {
        line(s, '46px "LVL Text", ' + d.head, wins(x, z) ? WHITE : MUTED, left ? 64 : W - 64, y + step / 2 + 14, 280, left ? -1 : 1);
        const w = Math.max(0, x || 0) / most * 280; g.fillStyle = wins(x, z) ? c : '#3A4456'; g.fillRect(left ? 64 : W - 64 - w, y + step / 2 + 28, w, 7);
      }
    });
    g.strokeStyle = '#3A4456'; g.lineWidth = 1; g.strokeRect(.5, .5, W - 1, H - 1);
  }
  root.LvlCard = { draw, duel, SIZES, SCALE };
})(globalThis);
