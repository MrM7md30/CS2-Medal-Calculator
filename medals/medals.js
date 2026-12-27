/* LVL CS2 · the Service Medal page, the home of the site. One 3D medal goes through the whole page: every .slot is a place with a pose,
   and scrolling carries the medal from one to the next. Every figure comes from the calculator's engine and its usual match, or from the
   visitor's own plan. Without WebGL2 each slot shows its ordinary picture. */
(() => {
  'use strict';
  const C = globalThis.MedalCalc, { ROUNDS, matchOf } = globalThis.MedalTypical, I18N = globalThis.LVL_I18N, WORDS = globalThis.LVL_MEDALS, Metal = globalThis.LvlMedal;
  const $ = id => document.getElementById(id);
  const $$ = (q, from = document) => [...from.querySelectorAll(q)];
  const DAY = 864e5, TAU = Math.PI * 2, YEAR = 2027, LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'];
  const root = document.documentElement, query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const TIERS = ['', '#CFD8E6', '#2FD62B', '#16CFCC', '#7A4BFF', '#E83FD8', '#F0433D'];
  const RANKS = [[1, 'Recruit'], [2, 'Private'], [5, 'Corporal'], [9, 'Sergeant'], [13, 'Master Sergeant'], [17, 'Sergeant Major'], [21, 'Lieutenant'], [25, 'Captain'], [29, 'Major'], [33, 'Colonel'], [36, 'Brigadier General'], [37, 'Major General'], [38, 'Lieutenant General'], [39, 'General'], [40, 'Global General']];
  const VALVE = 'https://steamcommunity.com/app/730/discussions/0/530646080862247442/';
  const SOURCES = {
    valve: ['Valve', 'https://store.steampowered.com/news/posts/?appids=730&enddate=1707445453&feed=steam_community_announcements'],
    csxp: ['csxp.gg', 'https://csxp.gg/guides/cs2-xp'], central: ['CS2 Central', 'https://cs2central.gg/blog/cs2-xp-system-guide/']
  };

  /* ---------- time (?now=2027-03-01T20:00 previews another moment, but not on the live site) ---------- */
  const shift = location.hostname === 'lvlcs2.com' ? 0 : Date.parse(query.get('now') || '') - Date.now() || 0;
  const now = () => Date.now() + shift;
  const num = iso => Date.parse(iso + 'T00:00:00Z') / DAY, iso = d => new Date(d * DAY).toISOString().slice(0, 10);
  const today = () => { const d = new Date(now()); return num([d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-')); };
  const FIRST = num(YEAR + '-01-01'), LAST = num(YEAR + '-12-31');

  /* ---------- what the calculator remembers: its language, name, theme and plan ---------- */
  const read = k => { try { return JSON.parse(localStorage.getItem('lvl.panorama.' + k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem('lvl.panorama.' + k, JSON.stringify(v)); } catch { /* storage blocked: it lasts for this visit */ } };
  const saved = read('state');
  let lang = globalThis.LVL_LANG;                                                      // boot.js found it before the page was drawn
  let nick = typeof saved?.prefs?.nick === 'string' ? saved.prefs.nick.trim().slice(0, 16) : '';
  // The visitor's plan for the year, or the start everyone has: level 1, the usual match and the first colour.
  const kept = saved?.plans?.[YEAR] || {}, between = (v, lo, hi, or, parts = 1) => Number.isInteger(v * parts) && v >= lo && v <= hi ? v : or;
  const mine = {
    level: between(kept.level, 1, 40, 1), xp: between(kept.xp, 0, C.LEVEL - 1, 0), rounds: between(kept.rounds, 1, 16, ROUNDS, 2), have: between(kept.current, 0, 5, 0),
    mode: kept.mode, tune: kept.tune || {}, mission: kept.mission !== false, from: num(kept.start), to: kept.lead === 'goal' ? num(kept.end) : NaN
  };
  let want = Math.max(mine.have + 1, between(kept.target, 1, 6, 1));

  /* ---------- text ---------- */
  let T, NF, PR, DF;
  const code = () => lang === 'pt' ? 'pt-BR' : lang;
  const t = (key, vars = {}) => String(T[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const n = v => NF.format(v);
  const count = (key, v) => (T[key][PR.select(v)] || T[key].other).replace('{n}', n(v));
  const date = (d, f = 'full') => DF[f].format(d * DAY);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  // Figures inside a sentence take the numeral face and keep their XP beside them. A figure that belongs to a name (CS2, 3D, Counter-Strike 2) stays with it.
  const digits = s => esc(s).replace(/(&#\d+;|[A-Za-z]+\d+|\d[A-Z]\b|Strike 2)|[+−×]?(?:\d[\d.,:\u00a0\u202f]*\d|\d)[×%]?/g, (x, name) => name ? x : '<span class="num">' + x + '</span>').replace(/<\/span> (?=XP)/g, '</span>\u00a0');
  const paint = (el, html) => { if (el.painted !== html) { el.painted = html; el.innerHTML = html; } };
  const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const times = r => (T.locale.startsWith('en') || T.dir === 'rtl' ? String(r) : String(r).replace('.', ',')) + '×';
  const medalName = tier => t('medal', { c: T.medals[tier] });
  const pieces = min => { const x = Math.max(1, Math.round(min)), h = Math.floor(x / 60), m = x % 60; return [h && [n(h), T.h], (h < 100 && m || !h) && [n(m), T.m]].filter(Boolean); };
  const span = min => pieces(min).map(p => p.join('\u00a0')).join(' ');
  const figure = min => pieces(min).map(([v, u]) => '<span><b>' + v + '</b><i>' + esc(u) + '</i></span>').join('');
  const words = (v, unit) => new Intl.NumberFormat(T.locale, { style: 'unit', unit, unitDisplay: 'long' }).format(v);      // "25 hours", in the language's own plural
  const link = ([name, url]) => '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + name + '</a>';

  /* ---------- figures ---------- */
  // A plan in the calculator's own terms: what is missing, and the minutes a day it takes.
  function daily({ target, current = 0, level = 1, xp = 0, from = FIRST, to = LAST, missions = true, weekXP = 0 }, match = MATCH) {
    const cal = C.calendar({ start: iso(from), end: iso(to), current, target, level, xp, missions, reward: C.AVERAGE, weekXP });
    return { missing: cal.missing, minutes: C.estimate(cal, match).minutes / cal.days };
  }
  // The page counts in Competitive matches, with the visitor's own rounds and minutes where the calculator has them.
  // COST: minutes a day for each colour, over the whole year. LIGHT: the matches that use up the 4× of a week.
  let MATCH, COST, LIGHT, matches;
  function basis() {
    MATCH = matchOf('competitive', mine); COST = TIERS.map((_, tier) => tier && daily({ target: tier }).minutes);
    const base = C.baseXP(MATCH), before = LIGHT; LIGHT = clamp(Math.ceil(C.toBase(C.STAGES[0]) / base - 1e-9), 3, 30);
    if (matches === before) matches = LIGHT;                                           // the slider starts there, and stays until it is moved
    C.STAGES.forEach((xp, i) => root.style.setProperty('--rate-' + (i + 1), C.toBase(xp) / base));      // the match at which a column changes colour
  }
  const season = () => { const d = today(); return { d, start: Math.max(FIRST, d), over: d > LAST }; };
  function pace(matches) {
    const xp = Math.floor(C.fromBase(matches * C.baseXP(MATCH)) + 1e-7) + C.AVERAGE, weeks = Math.ceil(C.MEDAL / xp), { start } = season();
    return { matches, weeks, week: matches * MATCH.minutes, total: weeks * matches * MATCH.minutes, date: start + weeks * 7 - 1, late: start + weeks * 7 - 1 > LAST, column: Math.floor((start - FIRST) / 7) };
  }
  const left = y => { const { d } = season(), first = num(y + '-01-01'), last = num(y + '-12-31'); return d > last ? T.closed : d < first ? t('opens', { d: date(first, 'day') }) : count('daysLeft', Math.max(1, last - d)); };

  /* ---------- the parts of the page that are drawn from data ---------- */
  const star = '<svg aria-hidden="true"><use href="#i-gem"/></svg>';
  const gems = (el, one, all) => { el.innerHTML = TIERS.slice(1).map((c, i) => '<button type="button" ' + one + ' data-tier="' + (i + 1) + '" style="--c:' + c + '">' + star + (el.id === 'gems' ? '<i>×' + (i + 1) + '</i>' : '') + '</button>').join(''); el.onclick = e => { const b = e.target.closest('[data-tier]'); if (b) all(+b.dataset.tier); }; };
  $('climbSteps').innerHTML = '<i></i>'.repeat(40);
  $('weeks').innerHTML = Array.from({ length: 52 }, (_, i) => '<i style="--i:' + i + '"></i>').join('');
  (() => {
    const other = w => '<div class="player"><i></i><i></i><i style="width:' + w + '%"></i>' + '<i></i>'.repeat(4) + '</div>';
    const me = '<div class="player me"><i class="face" data-face></i><div class="slot" data-pose="board" data-flat><picture><source type="image/avif" srcset="/assets/medal-2027-3.avif"><img src="/assets/medal-2027-3.webp" alt="" width="512" height="384" loading="lazy"></picture></div><b data-name></b>' + '<i></i>'.repeat(4) + '</div>';
    const team = (side, score, rows) => '<div class="team" style="--side-c:var(' + side + ')"><b>' + score + '</b>' + rows + '</div>';
    $('board').innerHTML = team('--ct', 8, other(58) + me + [44, 71, 52].map(other).join('')) + team('--tt', 4, [63, 39, 76, 48, 55].map(other).join(''));
  })();

  /* ---------- the places of the medal ---------- */
  // size: its height in parts of its slot. turns: full turns on the way there. apart: 1 pulls the parts out of one another.
  const POSES = {
    whole: { size: .98, yaw: -.46, pitch: .13, tier: 3 },
    apart: { size: .66, small: .84, yaw: -.95, pitch: .18, tier: 3, apart: 1, turns: 1 },
    build: { size: .98, yaw: -.5, pitch: .1, tier: 1, turns: 1 },
    trade: { size: .98, yaw: .38, pitch: .1, tier: 1 },
    hue: { size: 1, small: .93, yaw: 0, pitch: .06, tier: 1, turns: 1 },
    year: { size: .96, yaw: 0, pitch: .02, tier: 3, turns: 1 },
    board: { size: 1, yaw: 0, pitch: 0, tier: 3, turns: 2 },
    card: { size: 1, yaw: -.22, pitch: .04, tier: 3, turns: 1 },
    hand: { size: .94, yaw: -.62, pitch: .2, tier: 3, turns: 1 },
    back: { size: .96, yaw: 2.78, pitch: .1, tier: 3 },
    flag: { size: 1, yaw: 0, pitch: .04, tier: 1, turns: 1 },
    yours: { size: .98, yaw: -.4, pitch: .12, tier: 1, turns: 1 }
  };
  const mirrored = () => T.dir === 'rtl' ? -1 : 1;
  let turns = 0;
  const stops = $$('.slot[data-pose]').map(el => { const def = POSES[el.dataset.pose]; turns += def.turns || 0; return { el, name: el.dataset.pose, def, hold: el.closest('.hold')?.parentNode.id, turns: turns * TAU, tier: def.tier, flat: 'flat' in el.dataset, k: 0, goal: 0 }; });
  const stop = Object.fromEntries(stops.map(s => [s.name, s]));
  stop.whole.k = stop.whole.goal = 1;

  /* ---------- the medal ---------- */
  const canvas = $('forge'), P = Metal.PARTS, { PLATE, ARMS, RING, LEAVES, STAR, STONE, BANNER } = Metal.part;
  let medal = null, live = 'WebGL2RenderingContext' in globalThis;
  root.classList.toggle('live', live);
  const wide = matchMedia('(min-width: 941px) and (hover: hover)');
  let flying = false, berth = null, nearest = null;                                   // flying: one drawing over the whole window; otherwise it lies inside the slot in view
  const DEPTH = new Float32Array(P); for (const [p, z] of [[PLATE, -3.6], [ARMS, -1.6], [RING, 0], [LEAVES, 1.5], [STAR, 3], [STONE, 4.4], [BANNER, 2.4]]) DEPTH[p] = z;
  // The levels at which each part comes in, on the way from 1 to 40.
  const ARRIVE = []; for (const [p, a, b] of [[PLATE, 1, 9], [ARMS, 9.5, 16], [RING, 16.5, 24], [LEAVES, 24.5, 32], [STAR, 32.5, 36.5], [BANNER, 36.5, 38.8], [STONE, 38.8, 40]]) ARRIVE[p] = [a, b];
  // Where the parts wait before the first look at the medal: [x, y, z, turn, how far its pieces stand apart, when it leaves]
  const FAR = []; for (const [p, ...from] of [[PLATE, 0, 0, -26, -1.2, 0, 0], [ARMS, 0, 0, -3, 0, 7, .1], [RING, 0, 0, 13, 2.6, 0, .2], [LEAVES, 0, 0, 14, -2.2, 0, .32], [STAR, 0, 0, 15, 1.6, 0, .42], [BANNER, 0, -9, 4, .5, 0, .5], [STONE, 0, 0, 16, -3, 0, .6]]) FAR[p] = from;

  let level = 1, trades = 0, hue = 1, glow = 0, swap = null, intro = 0, greeted = true;
  let free = 0, tip = 0, spin = 0, rest = 0, drag = null, aim = [0, 0], look = [0, 0], life = 1, clock = 0, shaft = .7;
  const hot = new Float32Array(P), hotGoal = new Float32Array(P);

  /* ---------- where everything stands ---------- */
  // Read once, and again when the page's own measures change. While it scrolls only Y moves: asking for places in every picture would make
  // the browser lay the page out in every picture. All of it in pixels of the window, so the page's own zoom does not matter.
  let W = 1, H = 1, Y = 0, ratio = 1, quality = 1;
  const map = {}, header = $$('.top')[0], PINS = ['climb', 'colours'], pinned = id => $(id).querySelector('.hold:last-child');
  const box = el => { const r = el.getBoundingClientRect(); return { left: r.left * ratio, right: r.right * ratio, top: r.top * ratio + Y, w: r.width * ratio, h: r.height * ratio }; };
  const passed = pin => clamp(Y - pin.from, 0, pin.way);                               // how far a pinned scene has moved along inside its section
  const through = id => map[id] ? passed(map[id]) / map[id].way : 0;
  const stand = s => { s.box = box(s.el); if (s.hold) s.box.top -= passed(map[s.hold]); };
  const place = s => ({ x: (s.box.left + s.box.w / 2) / W, y: (s.box.top + s.box.h / 2 + (s.hold ? passed(map[s.hold]) : 0) - Y) / H, h: s.box.h / H });
  function survey() {
    W = root.clientWidth; H = innerHeight; Y = scrollY; ratio = W / document.body.getBoundingClientRect().width;
    const head = header.getBoundingClientRect().height * ratio;
    for (const id of PINS) { const a = box($(id)); map[id] = { from: a.top - head, way: a.h - box(pinned(id)).h || 1 }; }
    stops.forEach(stand); for (const x of names) x.box = box(x.el);
    map.z = parseFloat(getComputedStyle(root).getPropertyValue('--z')) || 1; map.end = Math.max(1, root.scrollHeight - H);
    map.chapters = chapters.map(el => box(el).top); map.plan = box($('plan')).top; map.copy = box($$('.hero .copy')[0]); map.here = box($('playHere'));
    // The sheet the medal is drawn on: the window, or one that is large enough for each of the places it lies in.
    map.sheet = flying ? { w: W, h: H } : { w: Math.min(W, 1.4 * Math.max(...docks.map(s => s.box.w))), h: 1.28 * Math.max(...docks.map(s => s.box.h)) };
  }

  function pose(s) {
    const d = s.def, at = flying ? place(s) : { x: .5, y: .5, h: Math.min(s.box.w, s.box.h) / map.sheet.h }, color = LINEAR[s.tier];
    const p = { x: at.x, y: at.y, h: at.h * (d.small && W <= 940 ? d.small : d.size), yaw: d.yaw * mirrored() + s.turns, pitch: d.pitch, roll: 0, apart: d.apart || 0, cavity: 1 - .6 * (d.apart || 0), color: [...color], show: new Float32Array(P).fill(1), heat: new Float32Array(P), fly: new Float32Array(P), move: new Float32Array(P * 4) };
    if (s === stop.build) {
      p.yaw += (level - 1) / 39 * .88 * mirrored(); p.cavity = lerp(.12, 1, clamp((level - 15) / 21));      // a plate without its ring has no hollow
      for (let i = 0; i < P; i++) { const [a, b] = ARRIVE[i], v = clamp((level - a) / (b - a)); p.show[i] = v; p.heat[i] = i === STONE ? 0 : v < 1 ? 1 : ease(clamp(1 - (level - b) / 4)); p.move[i * 4 + 2] = (1 - v) * 1.4; }
    }
    if (d.apart) for (let i = 0; i < P; i++) { p.move[i * 4 + 2] = DEPTH[i] * d.apart; p.fly[i] = .5 * d.apart; }
    if (d.apart) p.move[BANNER * 4 + 1] = -.2;
    return p;
  }
  function mix(a, b, k) {
    for (const key of ['x', 'y', 'h', 'yaw', 'pitch', 'roll', 'apart', 'cavity']) a[key] = lerp(a[key], b[key], k);
    for (const key of ['color', 'show', 'heat', 'fly', 'move']) for (let i = 0; i < a[key].length; i++) a[key][i] = lerp(a[key][i], b[key][i], k);
    return a;
  }
  const LINEAR = TIERS.map(c => c && Metal.linear(c));

  const state = p => ({ x: p.x, y: p.y, size: p.h, yaw: p.yaw, pitch: p.pitch, roll: p.roll, light: look, reach: 7.2 + 6 * p.apart, move: Array.from({ length: P }, (_, i) => p.move.subarray(i * 4, i * 4 + 4)), fly: p.fly, show: p.show, heat: p.heat, color: p.color, glow, cavity: p.cavity });

  function fit() {
    const { w, h } = map.sheet, scale = Math.min(clamp(devicePixelRatio || 1, 1.5, 2), Math.sqrt(4.8e6 / (w * h || 1))) * quality;
    const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  }
  const keepUp = Metal.pacer(q => { quality = q; fit(); }, () => flat());
  // On phones, and without motion, the drawing lies in the place in view and scrolls with it like any picture. The places before and after it
  // hold a still of the medal in their own pose, so none is empty when it comes into view.
  const docks = stops.filter(s => !s.flat), spare = []; let stocked = true, behind = null;
  function lay(c, s) {
    const { w, h } = map.sheet, at = v => (Math.round(v) / map.z).toFixed(2) + 'px';
    Object.assign(c.style, { width: at(w), height: at(h), left: at((s.box.w - w) / 2), top: at((s.box.h - h) / 2) }); if (c.parentNode !== s.el) s.el.append(c);
  }
  function drop(s) { if (s.still) { s.still.remove(); spare.push(s.still); s.still = null; } }
  const restock = () => { for (const s of docks) s.dated = true; stocked = false; };
  function stock() {                                                                   // one still a picture, first the one of the place just left
    const i = docks.indexOf(berth), near = [docks[i - 1], docks[i + 1]].filter(Boolean).sort((a, b) => (b === behind) - (a === behind));
    for (const s of docks) if (!near.includes(s)) drop(s);
    const s = near.find(s => !s.still) || near.find(s => s.dated); if (!s) return void (stocked = true);
    const c = s.still ||= spare.pop() || Object.assign(document.createElement('canvas'), { className: 'still' });
    medal.draw({ ...state(pose(s)), glow: 0 }); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); lay(c, s); s.dated = false;
  }
  function hop(s) {
    if (swap) { swap.stop.tier = swap.to; swap = null; }
    greeted = !berth || calm.matches || s === stop.build; behind = berth; berth = s; lay(canvas, s); drop(s); stocked = false; free = tip = spin = rest = 0;
  }
  function choose() {
    if (berth && drag) return;
    let best = null, far = Infinity, any = Infinity;
    for (const s of stops) {
      const c = place(s), d = Math.abs(c.y - .5) - c.h * .2;
      if (d < any) { any = d; nearest = s; }
      if (!s.flat && c.y + c.h / 2 > .02 && c.y - c.h / 2 < .98 && d - (s === berth ? .06 : 0) < far) { far = d - (s === berth ? .06 : 0); best = s; }
    }
    if (best && best !== berth) hop(best);
  }

  const here = s => flying ? s.k === 1 && !(stops[stops.indexOf(s) + 1]?.k > 0) : s === berth;
  // A new colour: the medal turns once, and the star changes while it looks away.
  function recolour(s, to) {
    if (s.tier === to && swap?.stop !== s) return;
    if (!medal || calm.matches || drag || !here(s)) { s.tier = to; if (swap?.stop === s) swap = null; s.dated = true; stocked = false; return wake(); }
    rest = (Math.round(free / TAU) + 1) * TAU; spin = Math.max(spin, 8); swap = { stop: s, to, at: rest - Math.PI }; wake();
  }

  let last = 0, running = false, touched = 0, lively = true, before = false, moving = 0, tint = 0;
  function wake() { touched = performance.now(); lively = true; if (!running && medal && !document.hidden) { running = true; before = false; last = touched; requestAnimationFrame(frame); } }

  function frame(time) {
    // At rest it sways so slowly that thirty pictures a second show all of it, and the device stays cool.
    if (!lively && time - last < 28) return void requestAnimationFrame(frame);
    const gap = (time - last) / 1000, dt = clamp(gap, 0, .05); last = time;
    if (lively && before) keepUp(gap); before = lively; if (!medal) return void (running = false);
    if (time < moving) stand(stop.flag);                                               // the pace of the year was changed: its flag is on its way
    if (flying) {
      for (const s of stops.slice(1)) { s.goal = clamp((1.08 - place(s).y) / .47); const k = lerp(s.k, s.goal, 1 - Math.exp(-dt * 11)); s.k = Math.abs(k - s.goal) < .001 ? s.goal : k; }
    } else {
      choose(); if (berth && !stocked) stock();
      if (berth && !greeted && !drag && intro === 1 && Math.abs(place(berth).y - .5) < .27) { greeted = true; spin = 11; }      // it turns once for whoever comes to see it
    }
    /* its own movement */
    clock += dt; intro = Math.min(1, calm.matches ? 1 : intro + dt / 2.1);
    life = lerp(life, time - touched < 5200 && !calm.matches ? 1 : 0, 1 - Math.exp(-dt * 1.6));
    if (!drag) {
      if (Math.abs(spin) > 6) { spin *= Math.exp(-dt * 1.15); free += spin * dt; if (!swap) rest = Math.round((free + spin * .16) / TAU) * TAU; }
      else { spin += ((rest - free) * 30 - spin * 9) * dt; free += spin * dt; }
      tip *= Math.exp(-dt * 5);
    }
    if (swap && free >= swap.at) { swap.stop.tier = swap.to; swap = null; glow = Math.max(glow, .55); }
    glow *= Math.exp(-dt * 2.3); if (glow < .004) glow = 0;
    for (let i = 0; i < 2; i++) look[i] = lerp(look[i], aim[i], 1 - Math.exp(-dt * 6));
    for (let i = 0; i < P; i++) hot[i] = lerp(hot[i], hotGoal[i], 1 - Math.exp(-dt * 9));

    /* where it is */
    let p, focus;
    if (flying) {
      let i = stops.length - 1; while (i && stops[i].k < 1) i--;
      p = pose(stops[i]); focus = stops[i];
      for (let j = i + 1; j < stops.length; j++) {
        const s = stops[j]; if (!s.k) continue;
        const k = ease(s.k), up = Math.sin(Math.PI * k), q = pose(s), way = Math.sign(q.x - p.x) || 1;
        mix(p, q, k); p.h *= 1 + up * .07; p.roll += up * .2 * way; if (k > .5) focus = s;
      }
    } else if (berth) { p = pose(berth); focus = nearest; }
    if (p) {
      if (intro < 1) for (let i = 0; i < P; i++) {
        const [x, y, z, turn, fly, wait] = FAR[i], k = clamp((intro - wait * .62) / .5), far = (1 - k) ** 3;
        p.move[i * 4] += x * far; p.move[i * 4 + 1] += y * far; p.move[i * 4 + 2] += z * far; p.move[i * 4 + 3] += turn * far; p.fly[i] += fly * far; p.show[i] *= clamp(k * 6);
      }
      if (intro < 1) p.yaw -= (1 - ease(intro)) * 1.1;
      for (let i = 0; i < P; i++) p.heat[i] = Math.max(p.heat[i], hot[i]);
      p.yaw += free + Math.sin(clock * .8) * .07 * life + look[0] * .16; p.pitch += tip + Math.sin(clock * .57) * .03 * life - look[1] * .1;
      if (p.y + p.h > -.1 && p.y - p.h < 1.1) medal.draw(state(p)); else { medal.gl.clear(medal.gl.COLOR_BUFFER_BIT); }
      leads(p);
      if (focus && tint !== focus.tier) { tint = focus.tier; for (const el of LIGHTS) el.style.setProperty('--tier', TIERS[tint]); }
    }
    /* the light behind it, a little late */
    const target = flying && p ? clamp(p.x, -.2, 1.2) : .5; shaft = calm.matches ? target : lerp(shaft, target, 1 - Math.exp(-dt * 4)); beams();
    lively = !!(drag || swap || intro < 1 || glow || Math.abs(spin) > .02 || Math.abs(tip) > .002 || Math.abs(shaft - target) > .002 || look.some((v, i) => Math.abs(v - aim[i]) > .004) || hot.some((v, i) => Math.abs(v - hotGoal[i]) > .01) || time < moving || (flying ? stops.some(s => s.k !== s.goal) : !stocked));
    if ((lively || time - touched < 8200) && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  const shafts = $$('#shafts i'), LIGHTS = [$$('.lights')[0], $('shafts')];              // what takes the colour of the star: only these, so the rest of the page is not styled again
  function beams() {
    const vw = W / 100 / ratio;
    [[-8.5, 1], [11, .92], [17.4, .86]].forEach(([off, lag], i) => { const at = 'translateX(' + ((lerp(.5, shaft, lag) * 100 + off - look[0] * (i + 1) * .5) * vw).toFixed(1) + 'px) skewX(-12deg)'; if (shafts[i].at !== at) shafts[i].style.transform = shafts[i].at = at; });
  }

  /* names of the parts, and the lines that lead to them */
  const NAMES = { stone: [STONE, [-.6, -1.2, 1]], motto: [RING, [-1.6, 3, .6]], laurel: [LEAVES, [1.3, -1.9, .5]], arms: [ARMS, [4.5, 2.6, .2]] };
  const names = $$('#names li').map(el => ({ el, part: NAMES[el.dataset.at][0], at: NAMES[el.dataset.at][1] }));
  function leads(p) {
    const s = stop.apart, next = stops[stops.indexOf(s) + 1], k = flying ? clamp((s.k - .72) * 3.6) * (1 - clamp(next.k * 7)) : berth === s && W > 940 ? 1 : 0, svg = $('leads');
    if (!k) { if (svg.firstChild) svg.replaceChildren(); return; }
    const { w, h } = map.sheet, x0 = flying ? 0 : s.box.left + (s.box.w - w) / 2, y0 = flying ? 0 : s.box.top - Y + (s.box.h - h) / 2, now = state(p);
    svg.innerHTML = names.map(({ box: r, part, at }) => {
      const q = medal.where(now, part, [at[0] * mirrored(), at[1], at[2]]), x = (x0 + q[0] * w) / W, y = (y0 + q[1] * h) / H, px = v => v / W * 1000, py = v => v / H * 1000;
      const side = (r.left + r.w / 2) / W < x ? 1 : -1, ax = px(side > 0 ? r.right : r.left), ay = py(r.top - Y + r.h / 2), bx = ax + side * 14, dx = x * 1000 - bx, dy = y * 1000 - ay;
      return '<path d="M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'H' + bx.toFixed(1) + 'l' + (dx * k).toFixed(1) + ' ' + (dy * k).toFixed(1) + '"/>' + (k > .95 ? '<path class="dot" d="M' + (x * 1000).toFixed(1) + ' ' + (y * 1000).toFixed(1) + 'h.01"/>' : '');
    }).join('');
  }
  const point = i => { names.forEach(({ el, part }, j) => { el.classList.toggle('lit', i === j); hotGoal[part] = i === j ? 1.55 : 0; }); wake(); };
  for (const { el, part } of names) { el.addEventListener('pointerenter', () => { hotGoal[part] = 1.55; wake(); }); el.addEventListener('pointerleave', () => { hotGoal[part] = 0; wake(); }); }

  /* a hand on the medal: it turns with the drag, and a hard pull throws it */
  for (const s of stops) {
    if (s === stop.flag) continue;
    s.el.addEventListener('pointerdown', e => {
      if (!medal || (s.flat && !flying) || (e.pointerType === 'mouse' && e.button) || e.target.closest('a, button, input')) return;
      if (!flying && s !== berth) hop(s);
      s.el.setPointerCapture(e.pointerId); s.el.classList.add('held'); if (swap) { swap.stop.tier = swap.to; swap = null; }
      drag = { x: e.clientX, y: e.clientY, free, tip, trail: [[e.timeStamp, free]] }; spin = 0; wake();
    });
    s.el.addEventListener('pointermove', e => {
      if (!drag) return;
      const reach = Math.max(150, Math.min(W, H) * .42); free = drag.free + (e.clientX - drag.x) / reach * 1.7; tip = clamp(drag.tip + (e.clientY - drag.y) / reach * .9, -.8, .8);
      drag.trail.push([e.timeStamp, free]); while (drag.trail.length > 2 && e.timeStamp - drag.trail[0][0] > 90) drag.trail.shift(); wake();
    });
    const release = e => {
      if (!drag) return;
      const [t0, a0] = drag.trail[0], [t1, a1] = drag.trail.at(-1);
      spin = e.type === 'pointerup' && e.timeStamp - t1 < 110 && t1 > t0 ? clamp((a1 - a0) / Math.max(.012, (t1 - t0) / 1000), -38, 38) : 0;
      if (calm.matches) spin = 0;
      rest = Math.round((free + spin * .16) / TAU) * TAU; drag = null; s.el.classList.remove('held'); wake();
    };
    s.el.addEventListener('pointerup', release); s.el.addEventListener('pointercancel', release);
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'touch' || calm.matches) return; aim = [clamp(e.clientX / W * 2 - 1, -1, 1), clamp(1 - e.clientY / H * 2, -1, 1)]; wake(); }, { passive: true });

  /* ---------- what scrolling changes ---------- */
  const steps = $$('#climbSteps i'), chapters = $$('[data-chapter]'), marks = $$('#rail a');
  function climb() {
    const q = clamp((through('climb') - .03) / .87), at = Math.min(40, 1 + Math.floor(q * 39 + 1e-6)), before = level;
    level = 1 + q * 39;
    if (climb.at === at && climb.lang === lang) return;
    if (before < 40 && level >= 40 && climb.at) glow = 1;
    climb.at = at; climb.lang = lang; say($('climbLevel'), String(at)); say($('climbRank'), RANKS.findLast(([from]) => at >= from)[1]);
    paint($('climbXP'), digits(t('climbXP', { x: n((at - 1) * C.LEVEL), y: n(C.MEDAL) })));
    steps.forEach((el, i) => { const as = i < at - 1 ? 'on' : i === at - 1 ? 'at' : ''; if (el.as !== as) el.className = el.as = as; });
  }
  function hues() {
    const at = 1 + Math.min(5, Math.floor(through('colours') * 6)); if (hue === at && hues.lang === lang) return;
    hue = at; hues.lang = lang; recolour(stop.hue, at);
    const min = COST[at], over = min > 1440;
    say($('hueTimes'), '×' + at); say($('hueName'), medalName(at)); paint($('hueXP'), digits(n(at * C.MEDAL) + ' XP')); paint($('hueTime'), figure(min)); say($('hueUnit'), over ? T.huesOver : T.huesDay);
    $('hueTime').closest('.cost').classList.toggle('over', over);
    $('colours').style.setProperty('--tier', TIERS[at]);
    $('clock').style.setProperty('--day', Math.min(1, min / 1440)); $('clock').style.setProperty('--late', over ? clamp((min / 1440 - 1) / .06) : 0);
    for (const b of $('gems').children) b.setAttribute('aria-pressed', +b.dataset.tier === at);
    if (!live) $('hueFlat').src = art(at);
  }
  const art = tier => '/assets/medal-2027-' + tier + '.webp';
  const drawnWay = !CSS.supports('animation-timeline: scroll()');                       // elsewhere the style sheet ties the line to the scroll by itself
  function progress() {
    const at = Math.max(0, map.chapters.findLastIndex(top => top - Y < H * .45));
    if (progress.at !== at) { progress.at = at; marks.forEach((a, i) => i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
    if (drawnWay) $('way').style.transform = 'scaleX(' + (Y / map.end).toFixed(4) + ')';
  }
  const scrolled = () => { Y = scrollY; climb(); hues(); progress(); dial(); card(); wake(); };
  gems($('gems'), 'aria-pressed="false"', tier => {
    const s = $('colours'), pin = s.querySelector('.hold:last-child'), top = s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(pin).top);
    scrollTo({ top: top + (s.offsetHeight - pin.offsetHeight) * (tier - .5) / 6 * (s.getBoundingClientRect().height / s.offsetHeight), behavior: calm.matches ? 'auto' : 'smooth' });
  });

  /* ---------- the trade at level 40 ---------- */
  let trading = false;
  function run(from, to, time, show) {
    if (calm.matches) { show(to); return Promise.resolve(); }
    return new Promise(done => { const t0 = performance.now(); (function step(now) { const k = clamp((now - t0) / time); show(Math.round(lerp(from, to, ease(k)))); if (k < 1) requestAnimationFrame(step); else done(); })(t0); });
  }
  function deal() {
    say($('claimBtn').firstElementChild, trades === 6 ? T.claimAgain : trades ? T.claimUp : T.claimGet); $('claimBtn').disabled = trading;
    paint($('claimSaid'), digits(!trades || trading ? '' : trades === 1 ? T.claimDid : trades === 6 ? T.claimAll : t('claimDidUp', { x: n(C.MEDAL) })));
    if (!live) $('claimFlat').src = art(Math.max(1, trades));
  }
  const showLevel = v => say($('claimLevel'), String(v));
  $('claimBtn').onclick = async () => {
    if (trading) return;
    if (trades === 6) { trades = 0; recolour(stop.trade, 1); showLevel(40); return deal(); }
    trading = true; deal(); wake();
    if (trades) await run(1, 40, 900, v => { showLevel(v); wake(); });
    trades++; glow = 1.3; if (trades > 1) recolour(stop.trade, trades); else if (medal && !calm.matches) { rest = (Math.round(free / TAU) + 1) * TAU; spin = 11; wake(); }
    await run(40, 1, 700, showLevel);
    trading = false; deal(); if (!show.on) $('claimBtn').focus({ preventScroll: true });
  };

  /* ---------- the easiest way ---------- */
  function way() {
    const x = pace(matches), light = pace(LIGHT), columns = $('weeks').children, end = Math.min(52, x.column + x.weeks), slack = x.total - light.total;
    for (let i = 0; i < 52; i++) { const v = i >= x.column && i < end ? matches : 0; if (columns[i].n !== v) { columns[i].n = v; columns[i].style.setProperty('--n', v); } }
    const flag = [(end - .5) / 52, matches].join(); if (way.flag !== flag) { way.flag = flag; $('year52').style.setProperty('--flag-x', (end - .5) / 52); $('year52').style.setProperty('--flag-y', matches); moving = performance.now() + 700; }
    $('pace').value = matches; $('pace').style.setProperty('--p', (matches - 3) / 27 * 100 + '%'); $('pace').setAttribute('aria-valuetext', count('matches', matches)); say($('paceNow'), n(matches));
    paint($('total'), figure(x.total)); paint($('sums'), '<div><dt>' + esc(T.easyWeek) + '</dt><dd class="fig">' + figure(x.week) + '</dd></div><div><dt>' + esc(T.easyWhen) + '</dt><dd>' + (x.late ? esc(t('easyLate', { y: YEAR })) : digits(t('easyIn', { w: count('weeks', x.weeks), d: date(x.date) }))) + '</dd></div>'
      + '<div class="more-than' + (slack > 1200 ? ' bad' : '') + '"><dd>' + digits(slack > 300 ? t('easyMore', { t: words(Math.round(slack / 60), 'hour'), n: count('matches', LIGHT) }) : T.easyLight) + '</dd></div>');
  }
  const setPace = v => { const next = clamp(Math.round(v), 3, 30); if (next !== matches) { matches = next; way(); wake(); } };
  $('pace').oninput = e => setPace(+e.target.value);
  // The medal stands on the last week. Pulled along the year, it asks for the pace that brings it there.
  (() => {
    const grip = stop.flag.el; let held = false;
    const pull = e => {
      const r = $('weeks').getBoundingClientRect(), column = (e.clientX - r.left * ratio) / (r.width * ratio) * 52, flip = T.dir === 'rtl' ? 52 - column : column;
      let best = matches, far = Infinity;
      for (let v = 3; v <= 30; v++) { const x = pace(v), d = Math.abs(x.column + x.weeks - .5 - flip) + v * .001; if (d < far) { far = d; best = v; } }
      setPace(best);
    };
    grip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; held = true; grip.setPointerCapture(e.pointerId); });
    grip.addEventListener('pointermove', e => { if (held) pull(e); });
    for (const k of ['pointerup', 'pointercancel']) grip.addEventListener(k, () => { held = false; });
  })();

  /* ---------- into the calculator ---------- */
  // Level, XP and rounds, each as a number and a slider. The answer under them is the one the calculator opens with, so it is worked out
  // the way the calculator does it: with the visitor's own mode, minutes, dates and the XP already logged this week.
  const FIELDS = [['myLevel', 'level', 1, 40, 1], ['myXP', 'xp', 0, C.LEVEL - 1, 1], ['myRounds', 'rounds', 1, 13, 2]];
  let typed = false;
  function thisWeek() {
    const { id, next } = C.matchWeek(now()), list = (Array.isArray(saved?.log) ? saved.log : []).filter(e => !e.demo && e.t >= next - 7 * DAY && e.t < next);
    return { id, xp: C.weekBalance(list.reduce((sum, e) => sum + e.xp, 0)) };
  }
  function yours() {
    const { d, over } = season(), open = clamp(d, FIRST, LAST), from = mine.from > open && mine.from <= LAST ? mine.from : open, to = clamp(mine.to || LAST, from, LAST), top = mine.level === 40, xp = top ? 0 : mine.xp;
    for (const [id, key, lo, hi] of FIELDS) {
      const v = key === 'xp' ? xp : mine[key], bar = $(id + 'Bar');
      if (document.activeElement !== $(id)) $(id).value = v;                           // never rewritten while it is being typed in
      bar.value = v; bar.style.setProperty('--p', (v - lo) / (hi - lo) * 100 + '%'); $(id).disabled = bar.disabled = key === 'xp' && top;
    }
    say($('wantNow'), medalName(want));
    for (const b of $('want').children) { const tier = +b.dataset.tier, on = tier === want; b.disabled = tier <= mine.have; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
    if (over) paint($('planOut'), esc(T.closed));
    else {
      const week = thisWeek(), x = daily({ target: want, current: mine.have, level: mine.level, xp, from, to, missions: mine.mission, weekXP: d < FIRST ? 0 : C.planWeekXP(iso(from), week.xp, week.id, iso(d)) }, matchOf(mine.mode, mine));
      paint($('planOut'), digits(x.missing ? t('planOut', { x: n(x.missing), d: date(to), t: span(x.minutes) }) : T.readyAsk + '. ' + (d < FIRST ? t('readyFrom', { d: date(FIRST, 'day'), y: YEAR - 1 }) : T.ready + '.')));
    }
    const link = new URLSearchParams({ season: YEAR, lang: code(), lead: 'goal', have: mine.have, want, lvl: mine.level, xp, rounds: mine.rounds, end: iso(to), q: 0 });
    if (from > open) link.set('from', iso(from));
    $('planGo').href = LVL_PAGE(lang, 'calculator/') + '?' + link + '#calculator';
    // A first visitor's numbers go along by every other way into the calculator too, so nobody is asked twice.
    for (const a of $$('[data-calc]')) a.href = LVL_PAGE(lang, 'calculator/') + (typed && !saved?.plans ? '?' + link : '') + '#' + a.dataset.calc;
    for (const a of $$('[data-legal]')) a.href = LVL_PAGE(lang, a.dataset.legal);
    if (!live) $('planFlat').src = art(want);
  }
  // The calculator is told that this plan is the visitor's own (app.js, fromLink), and opens it with its short tour the first time.
  document.addEventListener('click', e => { const a = e.target.closest('a[href*="want="]'); if (!a) return; write('own', a.search); if (read('welcome') !== 1) write('welcome', 2); });
  const setWant = tier => { want = tier; typed = true; recolour(stop.yours, tier); yours(); };
  gems($('want'), 'role="radio"', setWant);
  $('want').onkeydown = e => {
    const flip = T.dir === 'rtl' ? -1 : 1, by = { ArrowRight: flip, ArrowLeft: -flip, ArrowUp: 1, ArrowDown: -1 }[e.key], free = 6 - mine.have;
    if (by) { e.preventDefault(); setWant(mine.have + (want - mine.have - 1 + by + free) % free + 1); $('want').children[want - 1].focus(); }
  };
  for (const [id, key, lo, hi, parts] of FIELDS) {
    const field = $(id), set = el => {
      const v = Math.trunc(el.valueAsNumber * parts) / parts; if (!Number.isFinite(v)) return;
      mine[key] = clamp(v, lo, hi); typed = true; if (v > hi) el.value = hi;
      if (key === 'rounds') { basis(); figures(); } yours();
    };
    field.oninput = $(id + 'Bar').oninput = e => set(e.target);
    field.onfocus = () => field.select(); field.onblur = () => yours();
    field.onkeydown = e => { if (e.key === 'Enter') $('planGo').click(); };
  }

  /* ---------- the page plays itself ---------- */
  // Scene by scene down the page: it stays as long as a scene takes to read, and shows what can be done there. A hand on the wheel, the
  // screen or a key takes the page back at once, and the button then goes on from wherever the visitor is.
  const show = { on: false, begun: false, total: 0 }, play = $('play'), foot = () => W <= 940 ? $$('.tabs')[0].getBoundingClientRect().height : 0;
  const glide = (k, s) => { const v = 1 / (1 - s); return k < s ? v * k * k / (2 * s) : k > 1 - s ? 1 - v * (1 - k) ** 2 / (2 * s) : v * (k - s / 2); };      // starts and stops softly for the share s of the way
  // What happens in a scene: called with the seconds spent in it, and once more, over, when it ends or is broken off.
  const ACTS = {
    toss: () => { let thrown = calm.matches; return s => { if (thrown || s < .2 || !medal) return; thrown = true; spin = 20; wake(); }; },
    names: () => (s, over) => point(over ? -1 : Math.floor((s - .9) / .95)),
    trade: () => { let made = 0; return (s, over) => { if (over || trading || trades !== made || s < [.9, 3.9, 99][made]) return; made++; $('claimBtn').click(); }; },
    sweep: () => { let from; return (s, over) => { from ??= matches; setPace(over ? from : lerp(from, 30, ease(clamp((s - 2) / 2.3)) - ease(clamp((s - 5.4) / 1.4)))); }; }
  };
  function plot() {
    const head = header.getBoundingClientRect().height, stage = innerHeight - head - foot(), end = root.scrollHeight - innerHeight, air = stage * .03, list = [];
    const add = (y, hold, act, o) => {
      const from = list.at(-1)?.y ?? 0, to = clamp(y, from, Math.max(from, end));
      list.push({ y: to, move: to - from < 2 || calm.matches ? 0 : clamp(.9 + (to - from) / stage * .55, 1.1, 2.4), soft: .5, hold: calm.matches ? Math.max(2.4, hold) : hold, act, ...o });
    };
    const span = els => { const r = els.map(q => $$(q)[0]).map(el => el.getBoundingClientRect()); return [Math.min(...r.map(x => x.top)) + scrollY, Math.max(...r.map(x => x.bottom)) + scrollY]; };
    // A scene stands in the middle of the window. One that is taller is passed from its first line down to its last.
    const see = (els, act, time = 0) => {
      const [a, b] = span(els), tall = b - a - stage + 2 * air, read = clamp(1.2 + els.reduce((sum, q) => sum + $$(q)[0].textContent.trim().length, 0) / 62, 1.9, 6);
      if (tall <= 2 * air) return add((a + b) / 2 - head - stage / 2, Math.max(read, time), act);
      add(a - head - air, Math.min(1.5, read * .4)); add(b - head - stage + air, Math.max(read * .5, time), act, calm.matches ? {} : { move: Math.max(1, tall / 210), soft: .3 });
    };
    const through = (id, time, steps) => {
      const r = $(id).getBoundingClientRect(), y = r.top + scrollY - head, way = r.height - $(id).querySelector('.hold:last-child').getBoundingClientRect().height;
      if (calm.matches) for (let i = 0; i < steps; i++) add(y + way * (i + .5) / steps, time / steps);
      else { add(y + way * .01, .5); add(y + way * .985, .5, null, { move: time, soft: .04 }); }
    };
    add(0, 2.5, ACTS.toss); see(['.what .copy', '.parts'], ACTS.names, 5); through('climb', 6.6, 8); see(['.claim .copy', '.claim .slot'], ACTS.trade, trades ? 0 : 7);
    through('colours', 9.4, 6); see(['#years']); see(['#kinds']);
    see([...(W <= 940 ? ['.account .copy'] : []), '.places article:nth-child(1)']); see(['.places article:nth-child(2)']); see(['.hand > div', '.hand .slot'], ACTS.toss, 3);
    see(['.why .copy', '.why .slot']); see(['.easy header', '.answer'], ACTS.sweep, 7.8); see(['.rules-title', '.rules']);
    const [a, b] = span(['.plan .copy']); add(Math.min((a + b) / 2 - head - stage / 2, a - head - air), .3);
    let at = 0; for (const x of list) { x.at = at; at += x.move + x.hold; }
    show.total = at; return list;
  }
  function start() {
    const list = show.list = plot(), y = scrollY, i = y < 12 ? 0 : list.findIndex(x => x.y > y + 12); if (i < 0) return;
    const x = list[i], from = list[i - 1]?.y ?? 0;
    Object.assign(show, { on: true, begun: true, i, t: 0, y, from: y, move: x.move && Math.max(.6, x.move * Math.min(1, (x.y - y) / (x.y - from))), act: x.act?.(), last: performance.now() });
    dial(); card(); requestAnimationFrame(step);
  }
  function halt() { if (show.on) { show.on = false; show.act?.(0, true); dial(); card(); } }
  function step(time) {
    if (!show.on) return;
    if (Math.abs(scrollY - show.y) > 4) return halt();                                 // the scroll bar, a search in the page: someone else moved it
    const x = show.list[show.i]; show.t += clamp((time - show.last) / 1000, 0, .05); show.last = time;
    const k = show.move ? Math.min(1, show.t / show.move) : 1, s = show.t - show.move;
    scrollTo({ top: lerp(show.from, x.y, glide(k, x.soft)), behavior: 'instant' }); Y = show.y = scrollY;
    if (s >= 0) show.act?.(s);
    play.style.setProperty('--played', ((x.at + x.move - show.move * (1 - k) + clamp(s, 0, x.hold)) / show.total).toFixed(4));
    if (s >= x.hold) {
      show.act?.(s, true); const next = show.list[++show.i];
      if (!next) { show.on = show.begun = false; dial(); card(); if (wide.matches) $('myLevel').focus({ preventScroll: true }); return; }      // the last scene asks a question
      Object.assign(show, { t: 0, from: x.y, move: next.move, act: next.act?.() });
    }
    requestAnimationFrame(step);
  }
  const near = () => map.plan - Y < H * .8;       // the questions are in view: nothing may lie over them
  // Where the button stands, and what it says.
  function dial() {
    if (root.classList.contains('wait')) return;
    const icon = play.firstElementChild, sign = show.on ? '#i-pause' : '#i-play', broad = W > 940 && !show.on && Y < 24 && map.copy.top + map.copy.h - Y < H - 100 && ($('cookie').hidden || W > 1100);
    play.classList.toggle('gone', near() || W <= 940 && !show.on && map.here.top + map.here.h - Y > 60);
    if (icon.sign !== sign) icon.firstElementChild.setAttribute('href', icon.sign = sign); say($('playSays'), show.on ? T.pause : show.begun ? T.resume : T.play);
    if (broad && !show.total) plot();
    if (broad) { const s = Math.round(show.total); say($('playTime'), Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); play.style.setProperty('--played', 0); }
    if (play.classList.contains('wide') === broad) return;
    const a = icon.getBoundingClientRect(); play.classList.toggle('wide', broad); const b = icon.getBoundingClientRect(), z = ratio / (parseFloat(getComputedStyle(root).getPropertyValue('--z')) || 1);
    if (!calm.matches && show.shown) play.animate([{ transform: 'translate(' + (a.left - b.left) * z + 'px, ' + (a.top - b.top) * z + 'px)' }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.4, 0, .1, 1)' });
    show.shown = true;
  }
  play.onclick = () => show.on ? halt() : start();
  $('playHere').onclick = start;
  for (const type of ['wheel', 'touchstart', 'pointerdown']) addEventListener(type, e => { if (!play.contains(e.target)) halt(); }, { passive: true, capture: true });
  addEventListener('keydown', e => {
    if (!show.on || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key) || (e.target === play && [' ', 'Enter'].includes(e.key))) return;
    if (e.key === ' ' && e.target === document.body) e.preventDefault();
    halt();
  }, true);

  /* ---------- the visitor's name ---------- */
  let engraved = 0;
  function named() {
    const name = nick || T.you;
    for (const el of $$('[data-name]')) say(el, name);
    for (const el of $$('[data-face]')) say(el, [...name][0]);
    clearTimeout(engraved); engraved = setTimeout(async () => {
      if (!medal) return;
      const lines = [name, n(C.MEDAL) + ' XP'], turn = named.turn = (named.turn || 0) + 1; await document.fonts.load('800 40px Kufi', lines.join(' ')).catch(() => {});      // the letters of the name, which the page may not have used yet
      if (medal && turn === named.turn) { medal.engrave(lines); restock(); wake(); }
    }, 90);
  }
  $('name').value = nick;
  $('name').oninput = e => { nick = e.target.value.trim().slice(0, 16); named(); };

  /* ---------- the week in the game ---------- */
  let MISSION = null;
  function week() {
    const { id, next } = C.matchWeek(now()), rest = Math.max(0, next - now()), d = Math.floor(rest / DAY), h = Math.floor(rest / 36e5) % 24, m = Math.floor(rest / 6e4) % 60;
    paint($('rule1Text'), digits(t('rule1Text', { n: count('matches', LIGHT), t: d ? n(d) + '\u00a0' + T.dd + ' ' + n(h) + '\u00a0' + T.h : n(h) + '\u00a0' + T.h + ' ' + n(m) + '\u00a0' + T.m })));
    const x = [MISSION, MISSION?.next].map(q => C.missionForWeek(id, q)).find(Boolean), task = x && { roundWins: 'missionRounds', matchWins: 'missionWins', dmPoints: 'missionKills' }[x.objective];
    if (!x) return void ($('mission').hidden = true);
    const mode = C.MODES.find(q => q.name === x.mode), asked = t(task, { mode: mode && T.modes[mode.key] || x.mode });
    $('mission').hidden = false; paint($('mission'), digits(t('rule2Now', { m: x.map ? t('missionMap', { text: asked, map: x.map }) : asked, x: n(x.total) })));
  }
  fetch('/mission.json', { cache: 'no-store', credentials: 'omit' }).then(r => r.ok ? r.json() : null).then(data => { MISSION = data; week(); }).catch(() => { /* the rule stands without this week's example */ });
  setInterval(() => { if (!document.hidden) week(); }, 30000);

  /* ---------- language ---------- */
  // Every sentence with a figure in it, and what is drawn from the same match.
  function figures() {
    const l = n(C.LEVEL), r = count('wonRounds', MATCH.value), m = words(MATCH.minutes, 'minute');
    const VARS = { whatText: { l }, climbText: { l }, huesTitle: { a: words(Math.round(COST[1]), 'minute'), b: words(Math.round(COST[6] / 60), 'hour') }, huesText: { c: n(C.WEEK_CAP) }, huesNote: { r, m }, easyText: { a: n(C.STAGES[0]) }, easyKey: { r, m }, why2Text: { y: YEAR, d: date(LAST, 'day') }, planHint: { n: n(ROUNDS) } };
    for (const el of $$('[data-n]')) el.innerHTML = digits(t(el.dataset.n, VARS[el.dataset.n]));
    way(); week(); hues.lang = ''; hues();
  }
  function applyLanguage() {
    T = { ...I18N[lang], ...WORDS.en, ...WORDS[lang] };
    NF = new Intl.NumberFormat(T.locale, { useGrouping: 'always', maximumFractionDigits: 1 }); PR = new Intl.PluralRules(T.locale);
    const f = o => new Intl.DateTimeFormat(T.locale, { timeZone: 'UTC', ...o });
    DF = { full: f({ day: 'numeric', month: 'long', year: 'numeric' }), day: f({ day: 'numeric', month: 'long' }), mon: f({ month: 'short' }) };
    root.lang = code(); root.dir = T.dir; document.title = T.title;
    for (const el of $$('[data-t]')) el.innerHTML = digits(T[el.dataset.t]);
    for (const el of $$('[data-l]')) el.setAttribute('aria-label', T[el.dataset.l]);
    $('heroSum').textContent = n(C.MEDAL); $('name').placeholder = T.you;
    $('myLevelOf').innerHTML = digits(t('of', { n: 40 })); $('myXPOf').innerHTML = digits(t('of', { n: n(C.LEVEL) }));
    for (const id of ['gems', 'want']) for (const b of $(id).children) { b.setAttribute('aria-label', medalName(+b.dataset.tier)); b.title = medalName(+b.dataset.tier); }
    $('months').innerHTML = Array.from({ length: 12 }, (_, i) => '<span>' + esc(DF.mon.format(Date.UTC(YEAR, i, 15))) + '</span>').join('');
    $('keys').innerHTML = '<li class="says">' + esc(T.pays) + '</li>' + C.RATES.map((rate, i) => '<li style="--c:var(' + ['--sky', '--s2', '--s3', '--bad-2'][i] + ')"><span class="num">' + times(rate) + '</span></li>').join('');
    $('src2').innerHTML = digits(T.src2).replace('{valve}', link(['Valve', VALVE]));
    $('src3').innerHTML = digits(T.source.replace('{w}', count('weeks', C.MISSION_HISTORY.length))).replace(/\{(\w+)\}/g, (_, k) => link(SOURCES[k]));
    $('langNow').textContent = T.code;
    $('langList').innerHTML = LANGS.map(k => '<li role="option" id="lang-' + k + '" data-lang="' + k + '" aria-selected="' + (k === lang) + '"><b dir="ltr">' + I18N[k].code + '</b><span lang="' + k + '" dir="' + I18N[k].dir + '">' + I18N[k].name + '</span></li>').join('');
    for (const [id, y] of [['left2026', 2026], ['left2027', YEAR], ['whyLeft', YEAR]]) paint($(id), digits(left(y)));
    nameTheme(); named(); deal(); figures(); yours(); show.total = 0; if (map.sheet) remeasure();
  }
  let at = 0;
  function openLang(on) {
    const list = $('langList'); if (list.hidden === !on) return;
    list.hidden = !on; $('langBtn').setAttribute('aria-expanded', on);
    if (on) { at = LANGS.indexOf(lang); mark(); list.focus(); }
  }
  function mark() { [...$('langList').children].forEach((li, i) => li.classList.toggle('at', i === at)); $('langList').setAttribute('aria-activedescendant', 'lang-' + LANGS[at]); }
  function pickLang(k) {
    lang = k; openLang(false);
    query.delete('lang'); history.replaceState(null, '', LVL_PAGE(k) + (query.toString() ? '?' + query : '') + location.hash);      // or a reload would bring the old one back
    // The calculator keeps the language with its plans. Before there are any, the key of the first site carries it over.
    if (saved?.prefs) { saved.prefs.lang = k; write('state', { ...(read('state') || saved), prefs: { ...(read('state') || saved).prefs, lang: k } }); }
    else try { localStorage.setItem('medal.2026.lang', k); } catch { /* storage blocked: the links carry it */ }
    applyLanguage(); $('langBtn').focus({ preventScroll: true });
  }
  $('langBtn').onclick = () => openLang($('langList').hidden);
  $('langList').onclick = e => { const li = e.target.closest('[data-lang]'); if (li) pickLang(li.dataset.lang); };
  $('langList').onkeydown = e => {
    const flip = T.dir === 'rtl' ? -1 : 1, by = { ArrowDown: 2, ArrowUp: -2, ArrowRight: flip, ArrowLeft: -flip, Home: -at, End: LANGS.length - 1 - at }[e.key];
    if (by !== undefined) { e.preventDefault(); at = (at + by + LANGS.length) % LANGS.length; mark(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickLang(LANGS[at]); }
    if (e.key === 'Escape') { openLang(false); $('langBtn').focus(); }
    if (e.key === 'Tab') openLang(false);
  };
  addEventListener('pointerdown', e => { if (!e.target.closest('#lang')) openLang(false); });

  /* ---------- theme and cookies, as on the calculator ---------- */
  const isLight = () => root.dataset.theme === 'light';
  function nameTheme() { const name = isLight() ? T.toDark : T.toLight; $('theme').setAttribute('aria-label', name); $('theme').title = name; }
  function setTheme(light) { root.dataset.theme = light ? 'light' : 'dark'; document.querySelector('meta[name="theme-color"]').content = light ? '#F9F6EF' : '#0B0E14'; nameTheme(); }
  let shifting = false;
  $('theme').onclick = e => {
    if (shifting) return;
    const light = !isLight(), r = $('theme').getBoundingClientRect(); write('theme', light ? 'light' : 'dark');
    if (calm.matches || !document.startViewTransition) return setTheme(light);
    const x = e.detail ? e.clientX : r.left + r.width / 2, y = e.detail ? e.clientY : r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    shifting = true; root.classList.add('shifting');
    const move = document.startViewTransition(() => setTheme(light));
    move.ready.then(() => root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 650, easing: 'cubic-bezier(.5, 0, .15, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    move.finished.catch(() => {}).then(() => { shifting = false; root.classList.remove('shifting'); });
  };
  // The card waits until the first screen has been seen, and never lies over the show or the questions at the end. Until it is answered, nothing is measured.
  let answered = !!read('consent'), asked = false, due = false, soon = 0;
  function card() {
    if (answered && !asked) return;
    if (!due && !soon && !show.on && Y > H * .6) soon = setTimeout(() => { due = true; card(); }, 1200);
    const c = $('cookie'), open = asked || due && !show.on && !near(); if (c.hidden !== open) return;
    c.hidden = !open; root.style.setProperty('--card', open ? c.offsetHeight + 18 + 'px' : '0px');
  }
  function consent(v) {
    write('consent', v); globalThis.LVL_ANALYTICS?.(v); answered = true; asked = due = false; root.style.setProperty('--card', '0px');
    const c = $('cookie'); c.classList.add('bye'); setTimeout(() => { c.hidden = true; c.classList.remove('bye'); }, 300);
  }
  for (const b of $$('[data-consent]')) b.onclick = () => consent(b.dataset.consent);
  $('cookieAgain').onclick = () => { asked = true; card(); $('cookie').querySelector('button').focus(); };

  /* ---------- start ---------- */
  let across = 0;
  function settle() {
    across = innerWidth; flying = live && wide.matches && !calm.matches; root.classList.toggle('docked', !flying); berth = null; docks.forEach(drop);
    if (flying && canvas.parentNode !== document.body) { canvas.style.cssText = ''; document.body.prepend(canvas); }
    survey(); if (medal) { fit(); if (!flying) choose(); }
    if (flying) for (const s of stops.slice(1)) s.k = s.goal = clamp((1.08 - place(s).y) / .47);
    beams(); wake();
  }
  // The page grew or shrank, by another language or an opened line: everything may stand somewhere else.
  function remeasure() {
    survey();
    if (!flying && berth) { fit(); lay(canvas, berth); for (const s of docks) if (s.still) lay(s.still, s); restock(); }
    scrolled();
  }
  (() => {                                                            // a faint grain keeps the long dark gradients from banding
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; }
    g.putImageData(d, 0, 0); root.style.setProperty('--grain', 'url(' + c.toDataURL() + ')');
  })();
  stop.yours.tier = want;
  basis(); applyLanguage(); settle(); scrolled();
  function flat() { medal = berth = null; live = flying = false; root.classList.remove('live'); canvas.remove(); docks.forEach(drop); $('leads').replaceChildren(); hue = 0; applyLanguage(); }
  const fonts = Promise.all([lang === 'ru' ? '40px LVL' : '400 14px Kufi', '40px LVL', '16px "LVL Text"'].map(f => document.fonts.load(f, lang === 'ar' ? 'Aa0ب' : 'Aa0')));
  Promise.race([fonts, new Promise(r => setTimeout(r, 500))]).catch(() => {}).then(() => {
    root.classList.remove('wait'); dial(); fonts.catch(() => {}).then(() => { show.total = 0; dial(); }); if (!live) return flat();
    // The page is painted first; the medal is built in the frame after it.
    requestAnimationFrame(() => setTimeout(async () => {
      await fonts.catch(() => {});                                    // its motto, year and back are lettered in the site's own faces
      try { medal = await Metal.create(canvas); } catch (e) { console.error(e); medal = null; }
      if (!medal) return flat();
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); flat(); });
      if (scrollY > innerHeight * .5) intro = 1;
      settle(); named(); fit(); wake();
    }));
  });
  addEventListener('scroll', scrolled, { passive: true });
  // The address bar of a phone comes and goes with the scroll. Only a new width, or a window with the flying medal, needs a new place.
  addEventListener('resize', () => { if (flying || innerWidth !== across) settle(); else survey(); if (show.on) show.list = plot(); show.total = 0; scrolled(); });
  new ResizeObserver(() => { if (Math.abs(root.scrollHeight - H - map.end) > 1) { show.total = 0; remeasure(); } }).observe($$('main')[0]);
  for (const q of [wide, calm]) q.addEventListener('change', settle);
  document.addEventListener('visibilitychange', wake);
  // Back from the calculator, where the language, the theme or the plan may have changed.
  addEventListener('pageshow', e => { if (e.persisted && (JSON.stringify(read('state')) !== JSON.stringify(saved) || (read('theme') || 'dark') !== root.dataset.theme)) location.reload(); });
})();
