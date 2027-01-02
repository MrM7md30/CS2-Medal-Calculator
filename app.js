/* LVL CS2 · controller. Every figure comes from engine/calculator.js, copied unchanged from the live site. */
(() => {
  'use strict';
  const C = globalThis.MedalCalc, Seasons = globalThis.MedalSeason, I18N = globalThis.LVL_I18N;
  const $ = id => document.getElementById(id);
  const $$ = (q, root = document) => [...root.querySelectorAll(q)];
  const DAY = 864e5, LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'];
  // What one match gives until the player enters their own average, the same on both pages.
  const { ROUNDS, MODES, full, matchOf } = globalThis.MedalTypical, Code = globalThis.MedalCode, Player = globalThis.MedalPlayer, Premier = globalThis.MedalPremier;
  const query = new URLSearchParams(location.search);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // Star colours sampled from each season's medal art (the 2027 "blue" star is teal).
  const TIERS = {
    2026: [, '#CFD8E6', '#43C93A', '#3B7BFF', '#8B45F0', '#E844D8', '#F0433D'],
    2027: [, '#CFD8E6', '#2FD62B', '#16CFCC', '#7A4BFF', '#E83FD8', '#F0433D']
  };
  // This week's mission, and the one after it under `next`: the engine hides a mission outside its own week, so the page
  // changes over at the reset by itself. Under `past` stand the ones before, for players who come back after a week or more.
  // The copy here shows at once; mission.json, next to the page, replaces it.
  let MISSION = {
    week: '2026-12-30', mode: 'Deathmatch', objective: 'dmPoints', goals: [20, 30, 40], payouts: [250, 150, 150],
    next: { week: '2027-01-06', mode: 'Competitive', map: 'Anubis', objective: 'roundWins', goals: [5, 11, 18], payouts: [300, 350, 400] },
    past: [
      { week: '2026-12-23', mode: 'Competitive', map: 'Office', objective: 'roundWins', goals: [5, 11, 18], payouts: [300, 350, 400] },
      { week: '2026-12-16', mode: 'Competitive', map: 'Cache', objective: 'roundWins', goals: [5, 11, 18], payouts: [300, 350, 400] }
    ]
  };
  // Where the figures come from; each page was read again on 20 December 2026.
  const SOURCES = {
    valve: ['Valve', 'https://store.steampowered.com/news/posts/?appids=730&enddate=1707445453&feed=steam_community_announcements'],
    csxp: ['csxp.gg', 'https://csxp.gg/guides/cs2-xp'],
    central: ['CS2 Central', 'https://cs2central.gg/blog/cs2-xp-system-guide/']
  };
  // Minutes a day: from the first the page notes that the plan is demanding, from the second it adds the weekly total.
  // It never refuses a plan: the exact hours are shown, and the player decides.
  const STRAIN = 180, HEAVY = 360;

  // The mission only shows when its mode is one the page knows: a mistyped name in mission.json counts as no mission.
  const missionOf = id => [MISSION, MISSION.next, ...Array.isArray(MISSION.past) ? MISSION.past : []].map(m => C.missionForWeek(id, m)).find(m => m && MODES.some(x => x.name === m.mode)) || null;
  // What the mission asks for: its sentence, and the word that counts its goals.
  const OBJECTIVES = { roundWins: ['missionRounds', 'goalRounds'], matchWins: ['missionWins', 'matches'], dmPoints: ['missionKills', 'goalKills'] };

  /* ---------- time (?now=2027-03-01T20:00 previews another moment, but not on the live site, where a link could show a visitor a wrong day) ---------- */
  const shift = location.hostname === 'lvlcs2.com' ? 0 : Date.parse(query.get('now') || '') - Date.now() || 0;
  const now = () => Date.now() + shift;
  const num = iso => Date.parse(iso + 'T00:00:00Z') / DAY;
  const iso = d => new Date(d * DAY).toISOString().slice(0, 10);
  const today = () => { const d = new Date(now()); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };

  /* ---------- state ---------- */
  // Everything the page remembers is one record with a version. Each value is checked on the way in, whether it comes from this
  // browser or from a file, and anything missing or wrong falls back to its default.
  const SCHEMA = 3, APP = 'lvl-cs2';
  // Two tabs of this page share the store, and each holds all of it. Only the one in use writes what the visitor has (`OWN`); the other reads it again
  // when it is looked at. Otherwise it would put back what it knew before, and a match logged in the meantime would be lost.
  const OWN = ['state', 'standing', 'me', 'saved', 'welcome', 'theme'], there = k => { try { return localStorage.getItem('lvl.panorama.' + k); } catch { return null; } };
  const knew = Object.fromEntries(OWN.map(k => [k, there(k)])), passed = () => OWN.some(k => there(k) !== knew[k]);      // as this tab last read or wrote it
  let leaving = false;
  const waiting = new Map();                          // what came in while the tab was out of sight: written once it is looked at again, if no other tab has written by then
  const store = {
    get(k) { try { return JSON.parse(there(k)); } catch { return null; } },
    set(k, v) {
      const own = OWN.includes(k); waiting.delete(k);
      if ((own || k === 'weekly') && (leaving || document.hidden || !document.hasFocus() && passed())) return void waiting.set(k, v);
      try { localStorage.setItem('lvl.panorama.' + k, JSON.stringify(v)); } catch { /* private mode: the page still works */ }
      if (own) knew[k] = there(k);
    }
  };
  function catchUp() {
    if (leaving || document.hidden) return;
    if (!passed()) { for (const [k, v] of [...waiting]) store.set(k, v); return; }
    leaving = true; if (visiting()) location.replace(planLink()); else location.reload();
  }
  addEventListener('focus', catchUp); document.addEventListener('visibilitychange', catchUp);
  const BASE = { lead: 'goal', quad: false, mode: 'competitive', mission: true, rounds: ROUNDS, tune: {}, start: null, quest: null };
  const DEFAULTS = {
    2026: { ...BASE, current: 2, target: 3, level: 34, xp: 2600, end: '2026-12-31', minutes: 120 },
    2027: { ...BASE, current: 0, target: 3, level: 14, xp: 1800, end: '2027-12-31', minutes: 90 }
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const whole = (v, lo, hi, or) => Number.isInteger(v) && v >= lo && v <= hi ? v : or;
  const halves = (v, lo, hi, or) => typeof v === 'number' && Number.isInteger(v * 2) && v >= lo && v <= hi ? v : or;
  const flag = (v, or) => typeof v === 'boolean' ? v : or;
  function cleanTune(raw) {
    const out = {};
    for (const m of MODES) {
      const x = isObject(raw) ? raw[m.key] : null, own = {};
      if (!isObject(x)) continue;
      const value = full(m) ? undefined : m.win ? halves(x.value, .5, m.max) : whole(x.value, Math.ceil(1 / m.factor), m.max), minutes = whole(x.minutes, 1, 120);
      if (value !== undefined) own.value = value;
      if (minutes !== undefined) own.minutes = minutes;
      if (Object.keys(own).length) out[m.key] = own;
    }
    return out;
  }
  function cleanPlan(raw, y) {
    const d = clone(DEFAULTS[y]), r = isObject(raw) ? raw : {}, day = v => Seasons.validDate(v, y) ? v : null;
    const p = {
      lead: ['goal', 'time'].includes(r.lead) ? r.lead : d.lead, quad: flag(r.quad, d.quad), mission: flag(r.mission, d.mission),
      mode: MODES.some(m => m.key === r.mode) ? r.mode : d.mode, rounds: halves(r.rounds, 1, 16, d.rounds), tune: cleanTune(r.tune),
      start: day(r.start), end: day(r.end) || d.end, current: whole(r.current, 0, 5, d.current), target: whole(r.target, 1, 6, d.target),
      level: whole(r.level, 1, 40, d.level), xp: whole(r.xp, 0, C.LEVEL - 1, d.xp), minutes: whole(r.minutes, 10, 1080, d.minutes), told: whole(r.told, 1, 4e12, 0),      // told: when the level was written down
      quest: isObject(r.quest) && Seasons.validDate(r.quest.week) ? { week: r.quest.week, done: whole(r.quest.done, 0, 6, 0), up: r.quest.up === true, auto: whole(r.quest.auto, 0, 6, 0), at: (Array.isArray(r.quest.at) ? r.quest.at : []).slice(0, 6).map(t => whole(t, 1, 4e12, 0)) } : null
    };
    if (p.target <= p.current) p.target = Math.min(6, p.current + 1);
    return p;
  }
  function cleanLog(raw) {
    if (!Array.isArray(raw)) return null;              // null means a first visit: sample matches are shown
    const seen = new Set(), out = [];
    for (const e of raw.slice(-5000)) {
      if (!isObject(e) || whole(e.t, 1, 4e12) === undefined || seen.has(e.t) || !MODES.some(m => m.key === e.key) || whole(e.xp, 1, C.WEEK_CAP) === undefined || !C.RATES.includes(e.rate)) continue;
      const b = e.before, x = { t: e.t, key: e.key, value: typeof e.value === 'number' && e.value > 0 && e.value <= 9999 ? e.value : null, xp: e.xp, rate: e.rate };
      if (isObject(b) && whole(b.level, 1, 39) && whole(b.xp, 0, C.LEVEL - 1) !== undefined && Seasons.years.includes(b.season)) x.before = { level: b.level, xp: b.xp, season: b.season };
      if (whole(e.m, 1, 4e12) !== undefined) x.m = e.m;                          // the time of a match of the visitor's own account
      if (typeof e.map === 'string' && /^[\w .'-]{1,24}$/.test(e.map)) x.map = e.map;
      if (e.demo === true) x.demo = true;
      if (e.read === true) x.read = true;                                        // logged by hand after csxp.gg had read its XP
      seen.add(e.t); out.push(x);
    }
    return out;
  }
  // Addresses write Brazilian Portuguese as pt-BR, as the search engines know it.
  const langOf = v => v === 'pt-BR' || v === 'pt-br' ? 'pt' : v;
  function cleanPrefs(raw) {
    const r = isObject(raw) ? raw : {};
    return { lang: LANGS.find(k => k === r.lang) || globalThis.LVL_LANG, season: Seasons.open.find(y => y === r.season) || Seasons.open[0], nick: typeof r.nick === 'string' ? r.nick.trim().slice(0, 16) : '', format: ['badge', 'square', 'story'].includes(r.format) ? 'badge' : 'banner', more: flag(r.more, false), sound: flag(r.sound, true) };
  }
  const cleanState = raw => ({ prefs: cleanPrefs(raw.prefs), plans: Object.fromEntries(Seasons.years.map(y => [y, cleanPlan(isObject(raw.plans) ? raw.plans[y] : null, y)])), log: cleanLog(raw.log), trail: Object.fromEntries(Seasons.years.map(y => [y, globalThis.MedalPlayer.cleanTrail(isObject(raw.trail) ? raw.trail[y] : null)])), premier: Premier.clean(raw.premier) });
  // Before version 3 the page kept separate keys. They are read once and left as they are: the older pages still use them.
  // Rounds typed for Premier or Competitive become the shared level.
  function legacy() {
    const plans = {};
    for (const y of Seasons.years) {
      const s = store.get('plan.' + y);
      if (!isObject(s)) continue;
      const old = s.v !== 2, tune = !old && isObject(s.tune) ? s.tune : {}, typed = [s.mode, 'competitive', 'premier'].map(k => ['competitive', 'premier'].includes(k) && isObject(tune[k]) ? tune[k].value : undefined).find(v => v !== undefined);
      plans[y] = { ...s, tune, rounds: typed };
    }
    return { prefs: store.get('prefs'), plans, log: store.get('log') };
  }
  const saved = store.get('state'), before = isObject(saved) && saved.schemaVersion ? saved : legacy();
  let { prefs, plans, log, trail, premier } = cleanState({ ...before, premier: isObject(saved) ? saved.premier : null });       // premier: the season medal, kept from the first figure on
  while (today() > prefs.season + '-12-31' && Seasons.open.includes(prefs.season + 1)) prefs.season++;      // a season that is over is not opened again by itself
  const known = Object.keys(before.plans || {}).length > 0 || Array.isArray(before.log), lastSeason = prefs.season;         // known: the visitor has a plan here already
  // The address may only pick from the known languages and seasons, so what is kept is always one of ours.
  const askedLang = LANGS.find(k => k === langOf(document.documentElement.dataset.lang || query.get('lang'))), askedYear = Seasons.open.find(y => y === +query.get('season'));
  if (askedLang) prefs.lang = askedLang;
  if (askedYear) prefs.season = askedYear;
  const gone = askedYear ? null : Seasons.years.find(y => y === +query.get('season'));       // a link from a season that is over: its plan is left out, and the page says why
  // A shared link carries one plan in its address. It is read once, then taken out of the address.
  // For someone who has a plan here it is a visit: their own plan stays saved, and is back with a reload, another tab or one press,
  // until they change something in the shared one. The Service Medal page leaves a note when the plan it sends along is the visitor's own.
  // Links made before version 3.2 may still carry btw, the minutes between matches. It is taken out unread.
  const LINK = ['lead', 'have', 'want', 'lvl', 'xp', 'end', 'daily', 'mode', 'avg', 'len', 'q', 'mis', 'btw', 'from', 'rounds'];
  const shared = query.has('want') && !gone;
  let guest = null;
  const inputs = p => JSON.stringify([p.lead, p.quad, p.mode, p.mission, p.rounds, p.tune, p.start, p.end, p.current, p.target, p.level, p.xp, p.minutes]);
  const visiting = () => !!guest && inputs(plans[guest.year]) === guest.inputs;
  function goHome() { plans[guest.year] = guest.mine; prefs.season = lastSeason; guest = null; }
  (function fromLink() {
    if (gone) { for (const k of ['season', ...LINK]) query.delete(k); return history.replaceState(null, '', location.pathname + (query.toString() ? '?' + query : '') + location.hash); }
    if (!query.has('want')) return;
    const p = plans[prefs.season], mine = known && store.get('own') !== location.search && clone(p), given = (k, lo, hi) => { const v = Number(query.get(k)); return query.get(k) !== null && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined; };
    const set = (k, v) => { if (v !== undefined) p[k] = v; }, on = k => query.has(k) ? query.get(k) === '1' : undefined;
    set('lead', ['goal', 'time'].find(v => v === query.get('lead'))); set('current', given('have', 0, 5)); set('target', given('want', 1, 6));
    set('level', given('lvl', 1, 40)); set('xp', given('xp', 0, 4999)); set('minutes', given('daily', 10, 1080));
    set('quad', on('q')); set('mission', on('mis')); set('rounds', halves(Number(query.get('rounds')), 1, 16));
    if (Seasons.validDate(query.get('end'), prefs.season)) p.end = query.get('end');
    p.start = Seasons.validDate(query.get('from'), prefs.season) ? query.get('from') : null;
    const m = MODES.find(x => x.key === query.get('mode'));
    if (m) {
      const avg = Number(query.get('avg')), len = given('len', 1, 120), own = {};
      if (query.get('avg') !== null && avg >= (m.win ? .5 : Math.ceil(1 / m.factor)) && avg <= m.max && Number.isInteger(avg * (m.win ? 2 : 1))) { if (full(m)) p.rounds = halves(avg, 1, 16, p.rounds); else own.value = avg; }
      if (len) own.minutes = len;
      p.mode = m.key; p.tune = { ...p.tune }; if (Object.keys(own).length) p.tune[m.key] = own; else delete p.tune[m.key];
    }
    if (p.target <= p.current) p.target = Math.min(6, p.current + 1);
    if (mine && inputs(mine) !== inputs(p)) guest = { year: prefs.season, mine, theirs: clone(p), inputs: inputs(p) };
    store.set('own', 0);
    for (const k of LINK) query.delete(k);
    history.replaceState(null, '', location.pathname + (query.toString() ? '?' + query : '') + location.hash);
  })();
  // A single match has no half rounds. A new draft starts from the player's average.
  const oneMatch = key => ({ key, value: Math.max(1, Math.round(modeOf(key).value)), xp: null });
  let draft = { key: 'competitive', value: ROUNDS, xp: null };
  const named = () => ({ '#stats': 'stats', '#tracker': 'week', '#profile': 'card' })[location.hash] || (atProfile() ? 'stats' : 'calc');
  // The address of the page: that of its language and section, or the short link of the profile that is open in My Stats.
  const atProfile = () => location.pathname.startsWith('/p/'), usual = () => path + (query.toString() ? '?' + query : '');
  let path = location.pathname, visited = false;      // the page without a profile, and whether the visit has been counted
  let tab = named();
  let solved = [];
  let touring = -1;                                   // the stop the first-visit tour is at, -1 when it is closed
  const P = () => plans[prefs.season];
  const record = () => ({ schemaVersion: SCHEMA, prefs, plans: visiting() ? { ...plans, [guest.year]: guest.mine } : plans, log, trail, premier });
  // Until the first questions are answered or skipped the page shows an example, and an example is not kept as the visitor's plan.
  // The name on the card and the medal: the one typed in, else that of the visitor's own Steam profile.
  const nick = () => prefs.nick || [...globalThis.LVL_ME.get()?.name || ''].slice(0, 16).join('').trim();
  const save = () => store.set('state', known || shared || store.get('welcome') ? record() : { schemaVersion: SCHEMA, prefs, ...(premier ? { premier } : {}) });

  /* ---------- one level for every section ---------- */
  // Once a visitor names their own account, the calculator, the tracker and the profile share one level: whatever changes it in one place
  // changes it in all of them, for both seasons. A level typed in counts from that moment on. XP added to it (`counted`) does not
  // move that moment, so a match that arrives late is still counted.
  // Without an account the plan itself remembers that moment (`told`). `drew` is the level as it was drawn last, and of which season.
  let counted = false, drew = null;
  function oneLevel() {
    takeOver(); if (visiting()) return;
    const p = P(), own = stats.own(), at = (p.level - 1) * C.LEVEL + (p.level === 40 ? 0 : p.xp), typed = !counted;
    if (!own?.seen && typed && drew?.season === prefs.season && at !== drew.at) p.told = now();
    drew = { season: prefs.season, at }; counted = false;
    if (!own?.seen) return;                                                                // written before there was one level: followAccount() settles it
    if (p.level !== own.level || (p.level === 40 ? 0 : p.xp) !== own.xp) stats.tell({ level: p.level, xp: p.level === 40 ? 0 : p.xp }, typed);
    for (const y of Seasons.years) if (plans[y] !== p) Object.assign(plans[y], { level: p.level, xp: p.xp, quest: p.quest && { ...p.quest } });
    stats.again();
  }
  // What happened by then is in the level already, because the level was read or written down later.
  const inLevel = at => at <= ((stats.own()?.seen ? stats.own().at : P().told) || 0);
  // A plan from a link becomes the visitor's own once they change it. It keeps its goal. What it says of its owner gives way to what is known of the
  // visitor's account, unless that is what was changed.
  function takeOver() {
    if (!guest) return;
    if (visiting()) { guest.kept = false; return; }
    if (guest.kept) return; guest.kept = true;
    const own = stats.own(), { mine, theirs } = guest, p = plans[guest.year];
    if (!own?.seen) { p.told = now(); return; }
    for (const [k, v] of Object.entries({ level: own.level, xp: own.xp, current: mine.current, rounds: mine.rounds })) if (p[k] === theirs[k]) p[k] = v;
  }
  // Everything as it is now, to go back to, with the level of the account and the moment that counts from.
  function undoAll() { const was = copyOf({ prefs, plans, log, trail, premier }), back = stats.mark(); return () => { back(); drew = null; ({ plans, log, trail, premier } = copyOf(was)); render(); }; }
  // Each week keeps the level it ended with. The example of a first visit and the plan of a link are nobody's level.
  function keepWeek() {
    const own = !!stats.own()?.seen; if (visiting() || !own && store.get('welcome') !== 1) return;
    for (const y of Seasons.years) {
      const p = plans[y], d = DEFAULTS[y];
      if (own ? num(y + '-12-31') < num(today()) : p !== P() || season().over || p.level === d.level && p.xp === d.xp) continue;
      const last = trail[y].at(-1), next = { w: week().id, tier: p.current, level: p.level, xp: p.level === 40 ? 0 : p.xp };
      if (!last || last.w <= next.w && ['w', 'tier', 'level', 'xp'].some(k => last[k] !== next[k])) trail[y] = globalThis.MedalPlayer.mark(trail[y], next);
    }
  }
  function setLevel(level, xp) { for (const y of Seasons.years) Object.assign(plans[y], { level, xp: level === 40 ? 0 : xp }); }
  // The latest answer about the visitor's own account goes into the week, the level, the mission and the plan's average.
  // Returns what was written down, brought up to date, or null while the plan of a link is open.
  function followAccount(account, own) {
    if (visiting()) return null;
    premier = Premier.follow(premier, account, now(), own?.seen);
    const p = P(), w = week(), { from } = w, matches = account.matches || [], all = q => (q.level - 1) * C.LEVEL + (q.level === 40 ? 0 : q.xp), first = !own?.seen;
    const typed = (known || store.get('welcome') === 1) && (p.level !== DEFAULTS[prefs.season].level || p.xp !== DEFAULTS[prefs.season].xp);           // the example is nobody's level
    // What csxp.gg read in the game is the truth of that moment, missions and all modes in it. What was logged or reached after it is put on top.
    const read = !first || Player.place(account, null, from, now()) ? Player.reading(account, own) : null, stood = all(p);
    // The log as it is with this answer in it: a match logged by hand stands there with the time of the account's match that it was.
    const mission = missionOf(w.id), times = Player.goals(mission, matches, from, now()), goals = reached(p.quest, matches);
    const join = since => Player.follow({ log: log || [], matches, since, seen: own?.seen || [], from, now: now(), week: own?.week, paid: own?.week ? paid(matches, own.week) : 0 });
    const ahead = join(Infinity), came = new Set(ahead.added.map(x => x.entry)), held = ahead.log.filter(e => !came.has(e));
    // That time also tells whether the level has it: one that was taken for read can have been played after the reading, and the other way round.
    for (const h of held) {
      const e = (log || []).find(x => x.t === (ahead.moved.get(h.t) ?? h.t)); if (!h.m || !e || e.m) continue;
      const on = !e.read && e.t > own?.at, after = h.m > own?.at;
      if (!read && !first && on !== after) addXP(after ? e.xp : -e.xp);
      delete e.read; delete h.read; if (own && !after) delete e.before;
    }
    if (read && first && typed && stood > all(read) && stood - all(read) < C.LEVEL) own = { year: prefs.season, tier: p.current, level: p.level, xp: p.xp, at: now(), read: read.read };      // XP only goes up, so a level typed in that is a little higher is the later one
    else if (read) {
      setLevel(read.level, read.xp);
      for (const e of held) if (!e.read && (e.m || e.t) > read.at) addXP(e.xp);
      goals.forEach((at, i) => { if (at > read.at) addXP(mission.payouts[i]); });
      own = { ...(own || { year: prefs.season, tier: p.current }), ...read };
    }
    // What was put in by hand while a new reading was on its way can be in it already, as far as that brought as much XP. Then it comes off the level again.
    const had = stats.own()?.week;
    if (own?.week && own.week.read !== had?.read) {
      const spare = Math.min(Player.unlisted(own.week, w.id, ahead.log, paid(matches, own.week)), own.week.gain - (had?.w === w.id ? had.gain : 0));
      const hand = [...held.filter(e => !e.m && !e.read).map(e => ({ t: e.t, xp: e.xp, e })), ...goals.map((t, i) => ({ t, xp: mission.payouts[i], i })).slice(times.length)];
      for (const x of Player.caught(spare, own.week.read, hand)) {
        if (x.t > own.at) addXP(-x.xp);
        if (x.e) { x.e.read = true; delete x.e.before; } else p.quest = { ...p.quest, at: goals.map((t, i) => i === x.i ? 0 : p.quest.at?.[i] || 0) };
      }
    }
    // A new service medal starts again at level 1, here as in the game.
    const again = first ? null : Player.restart(account, own, from, now());
    if (again) { setLevel(again.level, again.xp); own = { ...own, ...again, at: now() }; }
    const at = Player.place(account, own, from, now()); let since = at ? own.at : Infinity, missionSince = since;
    if (first) {
      since = Infinity;                                                          // what is known at the start has these matches in it
      // Before there was one level, the profile and the plan each had their own. Of two that lie close the higher is the later one here too.
      if (at && !(typed && all(p) > all(at) && all(p) - all(at) < C.LEVEL)) setLevel(at.level, at.xp);
      else if (at || typed && !own) missionSince = Infinity;
    }
    const sure = !!at || first && typed && !own;
    const got = join(since);
    log = got.log; let gain = 0;
    for (const { entry } of got.added) { const m = matches.find(x => x.at === entry.m); if (m?.map) entry.map = m.map; }
    for (const { entry, counts } of got.added) if (counts) { if (p.level < 40) entry.before = { level: p.level, xp: p.xp, season: prefs.season }; addXP(entry.xp); gain += entry.xp; entry.fresh = true; }
    // Missions of weeks nobody looked in are made up for first.
    let quests = own?.quests || {};
    if (!first) { const late = Player.missed({ missionOf, matches, seen: own.seen, done: quests, quest: p.quest, since, from }); quests = late.done; for (const { xp } of late.paid) { addXP(xp); gain += xp; } }
    // The mission counts up by the same matches. A goal the player takes back stays taken back.
    const quest = p.quest && p.quest.week === w.id ? p.quest : { week: w.id, done: 0, up: false, auto: 0 };
    if (times.length > (quest.auto || 0)) {
      for (let i = quest.auto || 0; i < times.length; i++) if (i >= quest.done) {
        const level = p.level; if (times[i] > missionSince) { addXP(mission.payouts[i]); gain += mission.payouts[i]; }
        quest.done = i + 1; if (p.level > level) quest.up = true;
      }
      p.quest = { ...quest, auto: times.length };
    }
    quests = { ...quests, [w.id]: Math.max(quest.done, quest.auto || 0, times.length) };
    const s = Player.sum(matches, from, now()), rounds = s.count ? Math.min(16, Math.max(1, Math.round(s.average * 2) / 2)) : null;
    for (const y of Seasons.years) {
      const q = plans[y], tier = account.medals ? Math.min(5, account.medals[y]?.tier || 0) : account.service?.year === y ? Math.min(5, account.service.tier) : null;
      if (rounds && (sure && !own?.rounds || q.rounds === (own?.rounds ?? ROUNDS))) q.rounds = rounds;                                       // an average typed in by hand stays
      if (tier !== null && (first || tier > q.current)) q.current = tier;
      if (q.target <= q.current) q.target = Math.min(6, q.current + 1);
    }
    if (first) draft = oneMatch(draft.key);
    counted = false;
    if (sure) { store.set('welcome', 1); setLevel(p.level, p.xp); }                                                      // the account has answered the first questions
    return { own: sure ? { ...(own || { at: now() }), year: prefs.season, tier: p.current, level: p.level, xp: p.level === 40 ? 0 : p.xp, seen: got.seen, quests, ...(account.medals ? { medal: Math.max(own?.medal || 0, Player.newest(account)) } : {}), ...(rounds ? { rounds } : {}) } : own && { ...own, seen: got.seen },
      matches: got.added.filter(x => x.counts).length, xp: gain, again: !!again, read: !!read && !first && Math.abs(all(p) - stood) >= 1 };
  }

  /* ---------- season window ---------- */
  function season() {
    const first = num(prefs.season + '-01-01'), last = num(prefs.season + '-12-31'), d = num(today());
    // A start date is the player's own only while it still lies ahead. Once it has come, the plan runs from today.
    const open = Math.min(last, Math.max(first, d)), own = P().start && num(P().start) > open ? num(P().start) : null;
    return { first, last, open, start: own ?? open, own: own !== null, soon: d < first, over: d > last };
  }
  const planEnd = () => { const { start, last } = season(); return Math.min(last, Math.max(start, num(P().end) || last)); };

  /* ---------- language ---------- */
  let T, NF, DF = {}, PR;
  function setLanguage() {
    T = I18N[prefs.lang];
    for (const el of [...rolls.keys()]) halt(el);
    NF = new Intl.NumberFormat(T.locale, { useGrouping: 'always', maximumFractionDigits: 1 });
    PR = new Intl.PluralRules(T.locale);
    const f = o => new Intl.DateTimeFormat(T.locale, { timeZone: 'UTC', ...o });
    DF = { full: f({ day: 'numeric', month: 'long', year: 'numeric' }), short: f({ day: 'numeric', month: 'short' }), month: f({ month: 'long' }), mon: f({ month: 'short' }), wide: f({ weekday: 'long' }), wd: f({ weekday: 'short' }), parts: f({ day: 'numeric', month: 'long' }) };
  }
  const t = (key, vars = {}) => String(T[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const n = v => NF.format(v);
  const count = (key, v, wrap = x => x) => (T[key][PR.select(v)] || T[key].other).replace('{n}', wrap(n(v)));
  const fig = v => '<span class="num">' + v + '</span>';
  const rate = r => (T.locale.startsWith('en') || T.dir === 'rtl' ? String(r) : String(r).replace('.', ',')) + '×';
  const date = (d, f = 'full') => DF[f].format(d * DAY);
  const medalName = tier => t('medal', { c: T.medals[tier] });
  const modeName = m => T.modes[m.key] || m.name;
  const unit = (k, v, long) => long && T.long ? T.long[k][PR.select(v)] || T.long[k].other : T[k];
  const pieces = (min, long) => { const x = min && Math.max(1, Math.round(min)), h = Math.floor(x / 60), m = x % 60; return [h && [n(h), unit('h', h, long), 'h'], (h < 100 && m || !h) && [n(m), unit('m', m, long), 'm']].filter(Boolean); };
  // "{n} matches" → the figure and its word. Arabic writes one and two without a figure.
  const tally = (key, v) => { const form = T[key][PR.select(v)] || T[key].other; return form.includes('{n}') ? [n(v), form.replace('{n}', '').trim(), key] : ['', form, key]; };
  const span = (min, long) => pieces(min, long).map(([v, u]) => v + '\u00a0' + u).join(' ');
  const small = min => '<span class="fig-s">' + pieces(min).map(([v, u]) => v + '<i>' + u + '</i>').join('') + '</span>';
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
  // Digits inside a translated sentence get the numeral face. The 2 of CS2 stays with its letters, or an Arabic sentence would turn it round.
  const digits = s => s.replace(/(&#\d+;|[A-Za-z]+\d+)|[+−]?(?:\d[\d.,:\u00a0\u202f]*\d|\d)[×%]?/g, (x, name) => name ? x : '<span class="num">' + x + '</span>');
  const paint = (el, html) => { if (el.painted !== html) { el.painted = html; el.innerHTML = html; } return el; };

  /* ---------- assets ---------- */
  // The single-file build carries the art as data URIs. Canvas reads those directly; <img> tags get short blob URLs.
  const ASSETS = globalThis.LVL_ASSETS || {}, urls = {};
  const raw = p => ASSETS[p] || '/' + p;
  const asset = p => !ASSETS[p] ? '/' + p : urls[p] ||= URL.createObjectURL(new Blob([Uint8Array.from(atob(ASSETS[p].split(',')[1]), c => c.charCodeAt(0))], { type: 'image/webp' }));
  const medalPath = (tier, y, big) => 'assets/medal-' + y + '-' + tier + (big ? '-hd' : '') + '.webp';
  // Every picture has a lighter copy in AVIF (tools/pack-art.cjs). A browser that knows the format takes that one, the others the WebP.
  const lighter = p => '/' + p.replace('.webp', '.avif');
  const pic = (p, src = asset(p), more = '') => '<picture>' + (ASSETS[p] ? '' : '<source type="image/avif" srcset="' + lighter(p) + '">') + '<img src="' + src + '" alt=""' + more + '></picture>';
  const medalPic = (tier, more) => { const p = medalPath(tier, prefs.season); return pic(p, asset(p), more); };
  const pictures = new Map();
  function picture(tier, y = prefs.season, big = false) {
    const key = medalPath(tier, y, big);
    if (!pictures.has(key)) pictures.set(key, new Promise((ok, no) => { const box = document.createElement('div'); box.innerHTML = pic(key, raw(key)); const i = box.querySelector('img'); i.onload = () => ok(i); i.onerror = no; }));
    return pictures.get(key);
  }
  // Large screens show the medal at more than twice the size of the game's art, so the stage takes the redrawn sets there.
  const wide = matchMedia('(min-width: 941px)');
  const stageArt = tier => wide.matches ? picture(tier, prefs.season, true).catch(() => picture(tier)) : picture(tier);

  /* ---------- this week ---------- */
  const week = () => C.matchWeek(now());
  const weekLog = () => { const { from, next } = week(); return (log || []).filter(e => e.t >= from && e.t < next); };
  // When each goal of this week's mission was reached: by the matches of the account, or when it was marked by hand. 0: csxp.gg had read its XP by then.
  function reached(q, matches = stats.matches()) {
    const w = week(), m = missionOf(w.id), times = globalThis.MedalPlayer.goals(m, matches, w.from, now());
    return m && q?.week === w.id ? m.payouts.slice(0, q.done).map((_, i) => times[i] ?? q.at?.[i] ?? 0) : [];
  }
  const goalXP = q => reached(q).reduce((s, _, i) => s + missionOf(week().id).payouts[i], 0);
  // What csxp.gg read this week beyond the matches in the log. The mission is taken off, as far as its goals were reached between the first reading of the
  // week (`w`) and the last. What it gave before the first one (`early`) is part of the XP nobody can tell the week of.
  function paid(matches = stats.matches(), w = stats.own()?.week, early = false) {
    const { payouts } = missionOf(week().id) || {};
    return w ? reached((visiting() ? guest.mine : P()).quest, matches).reduce((s, at, i) => s + (at <= w.read && (at > 0 && at < w.since) === early ? payouts[i] : 0), 0) : 0;
  }
  const gap = () => globalThis.MedalPlayer.gap(stats.own()?.week, week().id, log || [], paid()), rest = () => Math.max(0, gap());
  const unsure = () => globalThis.MedalPlayer.unsure(stats.own()?.week, week().id, log || [], paid(undefined, undefined, true));
  const weekXP = (list = weekLog()) => C.weekBalance(Math.max(0, list.reduce((s, e) => s + e.xp, gap())));      // as far as the readings go they rule, whatever the matches in the log were estimated at
  const ownXP = () => weekXP(weekLog().filter(e => !e.demo));                         // a plan never counts the sample matches
  function sampleLog() {
    const { from } = week(), list = [];
    let sum = 0;
    for (const [hours, key, value] of [[14, 'premier', 11], [15, 'deathmatch', 420], [39, 'competitive', 13], [40, 'wingman', 9], [63, 'competitive', 8], [86, 'rush', 8], [87, 'premier', 10]]) {
      const at = from + hours * 36e5;
      if (at > now() - 6e5) break;
      const xp = C.nextXP({ ...MODES.find(m => m.key === key), value }, sum);
      list.push({ t: at, key, value, xp, rate: C.weeklyProgress(sum).rate, demo: true });
      sum += xp;
    }
    return list;
  }

  /* ---------- model ---------- */
  const modeOf = key => matchOf(key, P());
  const average = m => m.type === 'score' ? Math.round(m.value) : Math.round(m.value * 10) / 10;       // as the field shows it
  function calendar(end, target = P().target) {
    const p = P(), from = iso(season().start);
    return C.calendar({
      start: from, end: iso(end), current: p.current, target, level: p.level, xp: p.level === 40 ? 0 : p.xp,
      missions: p.mission, reward: C.AVERAGE, weekXP: season().soon ? 0 : C.planWeekXP(from, ownXP(), week().id, today())
    });
  }
  // A date is given: how long is each day?
  function byDate(mode, end = planEnd(), target = P().target) {
    const cal = calendar(end, target), r = C.estimate(cal, mode), minutes = cal.missing ? r.minutes : 0;      // the engine never answers less than a minute
    const stones = C.milestones(cal, { ...r, impossible: false }), own = stones.find(s => s.tier === target);
    return { mode, cal, r: { ...r, minutes }, daily: minutes / cal.days, ok: true, stones, arrive: own ? num(own.date) : end };
  }
  // Hours are given: the first day the target is reached.
  function byTime(mode, minutes = P().minutes, target = P().target) {
    const { start, last } = season();
    const run = end => { const cal = calendar(end, target); return { cal, r: C.estimate(cal, mode, minutes) }; };
    const done = x => x.r.earned >= x.cal.missing;
    let best = run(last), lo = start, hi = last;
    const ok = done(best);
    if (ok) while (lo < hi) { const mid = (lo + hi) >> 1, x = run(mid); if (done(x)) { hi = mid; best = x; } else lo = mid + 1; }
    const stones = C.milestones(best.cal, best.r);
    if (ok && !stones.some(s => s.tier === target)) stones.push({ tier: target, date: iso(hi) });
    return { mode, ...best, daily: minutes, ok, stones: stones.filter(s => s.tier <= target), arrive: ok ? hi : null };
  }
  // Only the 4× part of every week: play the first 4,500 XP after a reset, then rest until the next one.
  // The pace is fixed by the game, so neither a date nor a daily time is asked; the plan answers with weeks.
  function byBonus(mode, target = P().target) {
    const { start, last } = season(), cal = calendar(last, target), unit = C.averageXP(mode), full = C.STAGES[0], aim = target * C.MEDAL, stones = [];
    let xp = cal.ownedXP, matches = 0, tier = cal.current + 1, arrive = null;
    for (const w of cal.weeks) {
      const room = Math.max(0, full - w.used), bonus = room ? w.bonus : 0;
      let d = 0;
      while (d < w.days && arrive === null) {
        d++;
        while (tier <= target && xp + bonus + room * d / w.days + 1e-7 >= tier * C.MEDAL) stones.push({ tier: tier++, date: iso(w.day + d - 1) });
        if (tier > target) arrive = w.day + d - 1;
      }
      matches += Math.ceil(room * d / w.days / 4 / unit - 1e-9);
      if (arrive !== null) break;
      xp += bonus + room;
    }
    const ok = arrive !== null, days = (arrive ?? last) - start + 1, perWeek = Math.ceil(full / 4 / unit - 1e-9);
    const weeks = Math.ceil(days / 7) + (ok ? 0 : Math.ceil((aim - xp) / (full + (P().mission ? C.AVERAGE : 0))));
    return { quad: true, mode, cal, ok, stones, arrive, weeks, perWeek, weekly: perWeek * mode.minutes, daily: matches * mode.minutes / days,
      r: { count: matches, minutes: matches * mode.minutes, ...C.forecastRank(Math.floor(xp)) } };
  }
  const quad = () => P().quad;
  const goal = () => !quad() && P().lead === 'goal';
  const tooMuch = daily => daily > 1440;               // more hours than a day has
  const cost = x => x.quad ? x.weekly : goal() ? x.daily : x.ok ? x.arrive + x.r.minutes / 1e7 : 1e7 - x.r.earned;
  function compare() {
    const rows = MODES.map(m => (quad() ? byBonus : goal() ? m => byDate(m) : m => byTime(m))(modeOf(m.key)));
    const speed = x => C.averageXP(x.mode) / x.mode.minutes, best = Math.min(...rows.map(cost));
    for (const x of rows) { x.rate = speed(x); x.ready = !x.cal.missing; x.best = !x.ready && (x.ok || x.quad) && cost(x) - best < 1e-6; }      // ready: level 40, nothing left to play
    return rows;
  }
  const chosen = () => solved.find(x => x.mode.key === P().mode) || solved[1];
  // One full reset week from the middle of the plan, split by multiplier.
  function typicalWeek(x) {
    if (x.quad) return { xp: C.STAGES[0], at: C.STAGES[0], minutes: x.weekly, times: [x.weekly, 0, 0, 0] };
    const length = w => num(w.end) - num(w.start) + 1, all = x.r.schedule.map((w, i) => ({ w, i })), full = all.filter(e => length(e.w) === 7);
    const { w, i } = full.length ? full[full.length >> 1] : all.reduce((a, b) => b.w.xp > a.w.xp ? b : a);
    const unit = C.averageXP(x.mode), from = x.cal.weeks[i].offset, to = from + unit * w.count, ends = [1125, 2625, 6291, Infinity];
    return { xp: w.xp, at: C.fromBase(to), minutes: w.minutes, times: ends.map((e, k) => Math.max(0, Math.min(to, e) - Math.max(from, ends[k - 1] || 0)) / unit * x.mode.minutes) };
  }

  /* ---------- static text ---------- */
  function applyLanguage() {
    setLanguage();
    const root = document.documentElement;
    root.lang = prefs.lang === 'pt' ? 'pt-BR' : prefs.lang; root.dir = 'ltr';
    document.title = T.title;
    for (const el of $$('[data-t]')) el.textContent = T[el.dataset.t];
    for (const el of $$('[data-d]')) el.innerHTML = digits(esc(T[el.dataset.d]));      // labels whose figures take the numeral face
    for (const el of $$('[data-l]')) { el.setAttribute('aria-label', T[el.dataset.l]); if (el.matches('.icon')) el.title = T[el.dataset.l]; }
    for (const el of $$('[data-tip]')) el.title = T[el.dataset.tip];
    $('langNow').textContent = T.code;
    $('langList').innerHTML = LANGS.map(k => '<li role="option" id="lang-' + k + '" data-lang="' + k + '" aria-selected="' + (k === prefs.lang) + '"><b dir="ltr">' + I18N[k].code + '</b><span lang="' + k + '" dir="' + I18N[k].dir + '">' + I18N[k].name + '</span></li>').join('');
    for (const b of $$('[data-min]')) b.innerHTML = digits(esc(span(+b.dataset.min, true)));
    if (location.protocol !== 'file:') for (const a of $$('[data-home]')) a.href = LVL_PAGE(prefs.lang);
    if (location.protocol !== 'file:') for (const a of $$('[data-legal]')) a.href = LVL_PAGE(prefs.lang, a.dataset.legal);
    if (calm.matches) $('turn').lastElementChild.textContent = T.turn;                  // without motion a throw only turns it
    $('levelOf').innerHTML = digits(esc(t('of', { n: 40 }))); $('xpOf').innerHTML = digits(esc(t('of', { n: n(C.LEVEL) })));
    $('source').innerHTML = digits(esc(T.source).replace('{w}', count('weeks', C.MISSION_HISTORY.length))).replace(/\{(\w+)\}/g, (_, k) => '<a href="' + esc(SOURCES[k][1]) + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + SOURCES[k][0] + '</a>');
    $('wLevelOf').innerHTML = $('levelOf').innerHTML; $('wXPOf').innerHTML = $('xpOf').innerHTML; nameTheme(); if (touring >= 0) fillTour();
    $('codeIn').placeholder = T.codePh; $('codeIn').setAttribute('aria-label', T.codePh);
    $('picks').innerHTML = MODES.map(m => '<button type="button" role="radio" data-pick="' + m.key + '">' + icon('m-' + m.key) + '<span>' + esc(modeName(m)) + '</span></button>').join('');
  }

  /* ---------- setup dock ---------- */
  const put = (el, v) => { if (document.activeElement !== el) el.value = v; };       // never rewrites a field while it is being typed in
  const track = el => el.style.setProperty('--p', (el.value - el.min) / (el.max - el.min) * 100 + '%');
  // The countdown runs from today, or from the player's own start date.
  let startOpen = false;
  const until = d => season().own ? count('fromStart', Math.max(0, d - season().start)) : count('inDays', Math.max(0, d - num(today())));
  function renderSetup() {
    const p = P(), x = chosen(), { start, last } = season(), end = p.quad ? x.arrive ?? last : planEnd();
    for (const b of $$('[data-lead]')) b.setAttribute('aria-checked', !p.quad && b.dataset.lead === p.lead);
    const y = prefs.season;
    paint($('slots'), [0, 1, 2, 3, 4, 5].map(i => '<button type="button" role="radio" data-current="' + i + '"' + (i ? ' style="--c:' + TIERS[y][i] + '"' : '') + ' aria-label="' + esc(i ? medalName(i) : T.medals[0]) + '" title="' + esc(i ? medalName(i) : T.medals[0]) + '">' + (i ? medalPic(i, ' width="44" height="40"') : '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3c1.600 0 3 .500 4.200 1.400l-9.800 9.800A7 7 0 0 1 12 5zm0 14c-1.600 0-3-.500-4.200-1.400l9.800-9.800A7 7 0 0 1 12 19z"/></svg>') + '</button>').join(''));
    for (const b of $('slots').children) { const i = +b.dataset.current; b.setAttribute('aria-checked', i === p.current); b.classList.toggle('have', i > 0 && i <= p.current); }
    paint($('rack'), [1, 2, 3, 4, 5, 6].map(i => '<button type="button" role="radio" data-target="' + i + '" style="--c:' + TIERS[y][i] + '" aria-label="' + esc(medalName(i)) + '" title="' + esc(medalName(i)) + '">' + medalPic(i) + icon('i-check') + '</button>').join(''));
    for (const b of $('rack').children) { const i = +b.dataset.target; b.setAttribute('aria-checked', i === p.target); b.disabled = i <= p.current; }
    nameMedals();
    put($('level'), p.level);
    const top = p.level === 40;
    put($('xp'), top ? 0 : p.xp);
    $('xp').disabled = top;
    // With the 4× switch on, these fields show what the plan arrives at instead of asking for it.
    $('goalField').hidden = p.lead !== 'goal'; $('timeField').hidden = p.lead === 'goal';
    for (const el of [$('endDay'), $('endMonth'), $('minutes')]) el.disabled = p.quad;
    for (const el of [$('goalField'), $('timeField')]) el.classList.toggle('given', p.quad);
    const d = new Date(end * DAY), from = new Date(start * DAY).getUTCMonth(), month = d.getUTCMonth(), size = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
    paint($('endMonth'), Array.from({ length: 12 - from }, (_, i) => '<option value="' + (i + from) + '">' + esc(DF.month.format(Date.UTC(y, i + from, 1))) + '</option>').join(''));
    paint($('endDay'), Array.from({ length: size }, (_, i) => i + 1).filter(x => num(y + '-01-01') && Date.UTC(y, month, x) / DAY >= start).map(x => '<option>' + x + '</option>').join(''));
    $('endMonth').value = month; $('endDay').value = d.getUTCDate(); $('endYear').textContent = y;
    paint($('daysAway'), digits(until(end)));
    const { own, open } = season(), begins = open === start && start === num(today()) ? T.today : date(start, 'short');
    for (const b of $$('[data-start=toggle]')) { paint(b, '<span>' + digits(esc(t('startAt', { d: begins }))) + '</span>' + icon('i-down')); b.setAttribute('aria-expanded', startOpen); b.classList.toggle('own', own); b.disabled = season().over; }
    $('startPick').hidden = !startOpen || season().over;
    $('startDay').min = iso(open); $('startDay').max = iso(last); put($('startDay'), iso(start)); $('startNow').hidden = !own;
    for (const b of $$('[data-jump]')) { const to = b.dataset.jump === 'end' ? last : start + +b.dataset.jump - 1; b.disabled = p.quad || to > last; b.setAttribute('aria-pressed', !p.quad && end === to); }
    const minutes = p.quad ? x.daily : p.minutes;
    put($('minutes'), minutes); track($('minutes'));
    paint($('minutesNow'), pieces(minutes, true).map(([v, u]) => v + '<i>' + u + '</i>').join(''));
    for (const b of $$('[data-min]')) { b.disabled = p.quad; b.setAttribute('aria-pressed', !p.quad && +b.dataset.min === p.minutes); }
    $('quad').checked = p.quad;
    paint($('quadSub'), p.quad ? '<em>' + digits(count('weeks', x.weeks)) + (x.ok ? T.comma + digits(date(x.arrive, 'short')) : '') + '</em>' : digits(t('quadSub', { x: n(C.STAGES[0]) })));
    // What the plan starts from this week, and for a visitor without an account the way that brings all three figures in.
    const runs = !season().soon && !season().over, me = !!globalThis.LVL_ME.get();
    $('weekIn').hidden = !runs && me; $('fromSteam').hidden = me; $('weekKnown').hidden = !runs;
    if (runs) paint($('weekKnown'), esc(T.weekNow) + ': <b>' + fig(n(ownXP())) + '</b>');
    $('mission').checked = p.mission;
    paint($('missionSub'), digits(t('missionSub', { x: n(C.AVERAGE) })));
    // Closed, the advanced line still names what in it changes the answer.
    if (!LVL_FOLD.busy($('more'))) $('more').open = prefs.more;
    paint($('moreNow'), [p.quad && '<em>' + digits(esc(T.quad)) + '</em>', !p.mission && esc(T.noMission)].filter(Boolean).join(' · '));
  }

  // The season's medals are earned in order, so the chosen one is named with its place.
  const placed = i => esc(T.medals[i]) + (i ? ' <small>' + digits(esc(n(i) + ' ' + t('of', { n: 6 }))) + '</small>' : '');
  function nameMedals() { paint($('nowCurrent'), placed(P().current)); paint($('nowTarget'), placed(P().target)); }

  /* ---------- result ---------- */
  // Rolling figures. Every digit is a reel of 0–9 that travels along the slant of the numerals: up when the
  // number grows, down when it shrinks. Each reel is a damped spring, so a dragged slider redirects it mid-turn.
  const SLANT = .21, PITCH = 1.1;                     // the font's shear; distance between two digits, in em
  const REEL = '<span class="strip">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => '<span>' + d + '</span>').join('') + '</span>';
  const pen = document.createElement('canvas').getContext('2d'), widths = {}, turning = new Set();
  let reelFrame = 0, reelTime = 0;
  function glyph(face, ch) {
    const table = widths[face] ||= {};
    if (!(ch in table)) { pen.font = '100px ' + face; table[ch] = pen.measureText(ch).width / 100; }
    return table[ch];
  }
  const place = c => { const p = (c.at % 10 + 10) % 10; c.strip.style.transform = 'translate(' + (p * PITCH * SLANT).toFixed(4) + 'em,' + (p * -PITCH).toFixed(4) + 'em)'; };
  function turn(ts) {
    const dt = Math.min(.05, Math.max(0, ts - reelTime) / 1000); reelTime = ts;
    for (const c of turning) {
      const gap = c.at - c.to, fade = Math.exp(-c.k * dt), j = (c.v + c.k * gap) * dt;
      c.at = c.to + (gap + j) * fade; c.v = (c.v - c.k * j) * fade;
      if (Math.abs(c.at - c.to) < .003 && Math.abs(c.v) < .03) { c.at = c.to; c.v = 0; turning.delete(c); }
      place(c);
    }
    reelFrame = turning.size ? requestAnimationFrame(turn) : 0;
  }
  function spin(host, text, up, still) {
    if (host.shown === text) return;
    const cells = host.cells ||= new Map(), face = host.face ||= getComputedStyle(host).fontFamily, keep = new Set();
    let ref = null, at = 0;
    // Read from the right: units stay units when the number gains a digit.
    for (const ch of [...text].reverse()) {
      const digit = ch >= '0' && ch <= '9', key = digit ? at++ : 'sign' + at;
      let c = cells.get(key);
      if (!c) {
        const el = document.createElement('span');
        el.className = digit ? 'reel' : 'sign'; if (digit) el.innerHTML = REEL;
        cells.set(key, c = { el, strip: el.firstChild, at: 0, v: 0, to: 0, show: digit ? 0 : '', k: 10.5 + Math.min(4, at) * 1.1 });
        host.insertBefore(el, ref);
        if (!still) { el.style.cssText = '--w:0;opacity:0'; void el.offsetWidth; }
      }
      c.el.style.cssText = '--w:' + glyph(face, ch);
      if (!digit) c.el.textContent = ch;
      else if (still) { c.at = c.to = c.show = +ch; c.v = 0; turning.delete(c); place(c); }
      else if (c.show !== +ch) {
        c.show = +ch;
        c.to = up ? c.at + ((+ch - c.at) % 10 + 10) % 10 : c.at - ((c.at - ch) % 10 + 10) % 10;
        turning.add(c);
        if (!reelFrame) { reelTime = performance.now(); reelFrame = requestAnimationFrame(turn); }
      }
      keep.add(key); ref = c.el;
    }
    for (const [key, c] of cells) if (!keep.has(key)) {
      cells.delete(key); turning.delete(c);
      if (still) c.el.remove(); else { c.el.style.cssText = '--w:0;opacity:0'; setTimeout(() => c.el.remove(), 420); }
    }
    host.shown = text;
  }
  // A headline made of figures and their words, e.g. 1 h 3 m. The plain text underneath is what gets measured and read aloud.
  const rolls = new Map();
  const halt = el => { if (rolls.delete(el)) el.replaceChildren(); };
  function roll(el, value, list) {
    let s = rolls.get(el);
    const first = !s, still = first || document.hidden || calm.matches;
    if (first) { const text = document.createElement('span'); text.className = 'plain'; el.replaceChildren(text); rolls.set(el, s = { value, text, parts: new Map() }); el.painted = null; }
    const up = value >= s.value; s.value = value; el.classList.toggle('turned', T.dir === 'rtl' && list.some(x => /[\u0600-\u06FF]/.test(x[1])));
    paint(s.text, list.map(([v, u]) => (v ? '<b dir="ltr">' + v + '</b> ' : '') + '<i>' + esc(u) + '</i>').join(' '));
    for (const [key, p] of s.parts) if (!list.some(x => x[2] === key && x[0])) { p.num.remove(); p.unit.remove(); s.parts.delete(key); }
    let ref = null;
    for (const [v, u, key] of [...list].reverse()) {
      let p = s.parts.get(key); const fresh = !p;
      if (fresh) {
        p = { num: document.createElement('b'), unit: document.createElement('i') }; s.parts.set(key, p);
        p.num.className = 'odo'; for (const x of [p.num, p.unit]) { x.setAttribute('aria-hidden', true); el.insertBefore(x, ref); }
      }
      p.num.hidden = !v; if (p.unit.textContent !== u) p.unit.textContent = u;
      spin(p.num, v, up, still || fresh); ref = p.num;
    }
    if (el.classList.contains('big')) fit(el);
  }
  // Tells the stylesheet how long the headline is, counted in its own letter size. The size itself is worked out there
  // from the column's width, so it holds whatever happens next: a resized window, or advice that comes and goes.
  // While digits come and go both the old and the new ones take room, so it starts from the longest of the two.
  function fit(el) {
    const s = rolls.get(el), wide = s ? s.text.offsetWidth : 0; if (!wide) return;
    const size = parseFloat(getComputedStyle(el).fontSize), ems = ((wide + 2) / size).toFixed(3), set = v => el.style.setProperty('--ems', v);
    if (s.ems === ems) return;
    el.style.transition = 'none'; set(s.ems ? Math.max(ems, (el.scrollWidth + 2) / size) : ems); void el.offsetWidth;
    el.style.transition = ''; set(s.ems = ems);
  }
  // What the answer rests on: a name, its value and at most one remark. Each line keeps its own elements, so the match
  // count can roll while its neighbours are rewritten.
  function facts(list) {
    const box = $('facts');
    while (box.children.length > list.length) { halt(box.lastChild.querySelector('dd').firstChild); box.lastChild.remove(); }
    list.forEach(([name, value, remark, gold], i) => {
      const line = box.children[i] || box.appendChild(document.createElement('div'));
      if (!line.firstChild) line.innerHTML = '<dt></dt><dd><span></span> <small></small></dd>';
      const [label, dd] = line.children, [main, rest] = dd.children, counts = typeof value === 'number';
      label.textContent = name; line.className = gold ? 'won' : ''; main.className = counts ? 'tally' : '';
      if (counts) roll(main, value, [[n(value), '', 'matches']]); else { halt(main); paint(main, value); }
      paint(rest, remark || ''); rest.hidden = !remark;
    });
  }

  const fives = min => Math.ceil(min / 5) * 5;              // play a day is set in steps of five minutes
  function rescue(x) {
    const p = P(), { start, last, over } = season(), out = [];
    if (over) return prefs.season < Seasons.open.at(-1) ? [[t('goNext', { y: prefs.season + 1 }), () => setSeason(prefs.season + 1)]] : [];
    if (quad()) {
      for (let k = p.target - 1; k > p.current; k--) if (byBonus(x.mode, k).ok) { out.push([t('pick', { m: medalName(k) }), () => { p.target = k; }]); break; }
      out.push([T.quadOff, () => { p.quad = false; }]);
      return out;
    }
    if (goal()) {
      for (let lo = planEnd() + 1, hi = last; planEnd() < last;) {
        if (!(byDate(x.mode, hi).daily <= HEAVY)) break;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (byDate(x.mode, mid).daily <= 240) hi = mid; else lo = mid + 1; }
        out.push([t('moveTo', { d: date(hi, 'short') }), () => { p.end = iso(hi); }]); break;
      }
      for (let k = p.target - 1; k > p.current; k--) { const y = byDate(x.mode, planEnd(), k); if (y.ok && y.daily <= HEAVY) { out.push([t('pick', { m: medalName(k) }), () => { p.target = k; }]); break; } }
    } else {
      const y = byDate(x.mode, last);
      if (y.ok && y.daily <= 480) out.push([t('makeIt', { t: span(fives(y.daily)) }), () => { p.minutes = fives(y.daily); }]);
      for (let k = p.target - 1; k > p.current; k--) if (byTime(x.mode, p.minutes, k).ok) { out.push([t('pick', { m: medalName(k) }), () => { p.target = k; }]); break; }
    }
    if (!out.length && prefs.season < Seasons.open.at(-1)) out.push([t('goNext', { y: prefs.season + 1 }), () => setSeason(prefs.season + 1)]);
    return out;
  }

  // A demanding plan, eased: the weekly 4× bonus alone (if it still arrives this season), or the nearest medal that fits in the time.
  function ease(x) {
    const p = P(), out = [];
    if (byBonus(x.mode).ok) out.push([T.quad, () => { p.quad = true; }]);
    for (let k = p.target - 1; k > p.current; k--) { const y = byDate(x.mode, planEnd(), k); if (y.ok && y.daily <= STRAIN) { out.push([t('pick', { m: medalName(k) }), () => { p.target = k; }]); break; } }
    return out;
  }

  // A forecast without any medal drops its place from the sentence, comma included.
  const NOTHING = /\u0001[,،]\s*/, medalNow = x => x.r.medals ? T.medals[x.r.medals] : '\u0001';
  function renderVerdict() {
    const p = P(), x = chosen(), { over, start } = season(), big = $('big');
    paint($('medalName'), esc(medalName(p.target)) + ' ' + fig(prefs.season));
    const weeks = Math.max(1, ((x.arrive ?? planEnd()) - start + 1) / 7);
    const heavy = goal() && x.daily > HEAVY, strain = goal() && !heavy && x.daily > STRAIN;
    big.className = 'big';
    let note = '';
    if (over) {
      halt(big); big.classList.add('word'); big.textContent = t('over', { y: prefs.season }); paint($('ask'), ''); facts([]);
    } else if (x.ready) {
      halt(big); big.classList.add('word', 'done'); big.textContent = T.ready; paint($('ask'), esc(T.readyAsk));
      if (season().soon) note = t('readyFrom', { d: date(season().first, 'parts'), y: prefs.season - 1 });
    } else if (x.quad) {
      paint($('ask'), digits(esc(T.quadAsk))); big.classList.add('weeks'); roll(big, x.weeks, [tally('weeks', x.weeks)]); big.classList.toggle('hot', !x.ok);
      if (!x.ok) note = t('quadOver', { y: prefs.season, w: count('weeks', Math.ceil((season().last - start + 1) / 7)), m: medalNow(x), l: n(x.r.level) }).replace(NOTHING, '');
    } else if (goal()) {
      paint($('ask'), esc(T.needDaily)); roll(big, x.daily, pieces(x.daily, true)); big.classList.toggle('hot', heavy);
      if (heavy) note = tooMuch(x.daily) ? t('noDay', { d: date(planEnd(), 'short') }) : t('heavy', { t: span(Math.min(x.daily * 7, x.r.minutes), true) });
      else if (strain) note = '<b class="strain">' + esc(T.strainTag) + '</b> ' + esc(t('strain', { t: span(STRAIN, true) }));
    } else if (x.ok) {
      paint($('ask'), esc(T.arrival));
      const part = Object.fromEntries(DF.parts.formatToParts(x.arrive * DAY).map(q => [q.type, q.value]));
      roll(big, x.arrive, [[part.day, part.month, 'day']]);
    } else {
      halt(big); big.classList.add('word'); paint($('ask'), ''); big.textContent = T.noSeason;
      const most = byDate(x.mode, season().last).daily;
      note = t('endsAt', { m: medalNow(x), l: n(x.r.level) }).replace(NOTHING, '') + ' ' + (tooMuch(most) ? t('noDay', { d: date(season().last, 'short') }) : t('needs', { t: span(most <= 480 ? fives(most) : most, true) }));             // the number on the button under it
    }
    const time = min => digits(esc(span(min, true))), played = k => digits(t('perWeek', { n: n(k) }));
    if (!over) facts(x.ready ? [[T.sDate, digits(esc(date(x.arrive))), '', true]] : [
      (x.quad ? x.ok : goal()) && [T.sDate, digits(esc(date(x.arrive))), '', true],
      !x.quad && !goal() && x.ok && [T.sDaily, time(p.minutes), '', true],
      !x.quad && !goal() && x.ok && [T.away, digits(esc(date(x.arrive, 'wide') + T.comma + until(x.arrive))) ],
      !goal() && [T.sMode, esc(modeName(x.mode))],
      (x.quad || x.ok) && [T.colMatches, x.r.count, played(x.quad ? x.perWeek : Math.ceil(x.r.count / weeks))],
      x.quad ? [T.sDaily, time(x.daily)] : goal() && [T.sMode, esc(modeName(x.mode))],
      p.mission && [T.mission, digits(esc((T.dir === 'rtl' ? '\u200f' : '') + t('perWeek', { n: '+' + n(C.AVERAGE) + ' XP' })))]
    ].filter(Boolean));
    const ways = x.ready ? [] : strain ? ease(x) : note || over ? rescue(x) : [];
    if ((strain || heavy && !tooMuch(x.daily)) && !ways.length) note = '';     // nothing to offer, so no sentence that promises it
    $('help').hidden = !note && !ways.length; $('help').classList.toggle('calm', strain || x.ready);
    paint($('helpText'), digits(note)); $('helpText').hidden = !note;
    $('helpButtons').replaceChildren(...ways.map(([label, act], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = i ? 'btn sm' : 'btn sky sm'; b.innerHTML = '<span>' + esc(label) + '</span>'; b.onclick = () => { act(); render(); }; return b; }));
    clearTimeout(renderVerdict.say);
    renderVerdict.say = setTimeout(() => { $('live').textContent = medalName(p.target) + ': ' + (x.ready ? T.ready : x.quad ? count('weeks', x.weeks) + (x.ok ? T.comma + date(x.arrive) : '') : x.ok ? (goal() ? span(x.daily) + T.comma : '') + date(x.arrive) : big.textContent); }, 900);
  }

  /* ---------- multiplier stairs ---------- */
  const ZONES = [{ g: 4500, r: 4, from: 0, to: 4500 }, { g: 3000, r: 2, from: 4500, to: 7500 }, { g: 3666, r: 1, from: 7500, to: C.WEEK_CAP }, { g: 1500, r: .175, from: C.WEEK_CAP, to: C.MAX_WEEK_XP }];
  const share = (z, xp) => Math.min(1, Math.max(0, (xp - z.from) / (z.to - z.from)));
  function stairs(el, { xp, times, mark, stage }) {
    if (el.lang !== prefs.lang || !el.children.length) {
      el.lang = prefs.lang;
      // The tracker names the last zone the way the game does.
      const last = el.classList.contains('tall') ? 'Overload' : n(C.WEEK_CAP) + '+';
      el.innerHTML = ZONES.map((z, i) => '<div class="stair" style="--g:' + z.g + '"' + (i === 3 ? ' title="' + esc(T.reduced) + ' · ' + esc(T.overload) + '"' : '') + '><p><b>' + rate(z.r) + '</b>' + icon('i-check') + '<span></span></p><i class="tread"><u></u></i><em>' + (i < 3 ? n(z.from) + '–' + n(z.to) + (i ? '' : ' XP') : last) + '</em></div>').join('') + '<div class="mark" hidden><span></span></div>';
    }
    ZONES.forEach((z, i) => {
      const s = el.children[i], f = share(z, xp);
      s.querySelector('u').style.setProperty('--f', f * 100 + '%');
      s.classList.toggle('idle', f === 0); s.classList.toggle('past', i < stage); s.classList.toggle('here', i === stage);
      const note = times && times[i] >= 1 && i < 3 ? span(times[i]) : '';
      paint(s.querySelector('span'), digits(note));
    });
    const m = el.querySelector('.mark');
    m.hidden = mark === undefined;
    if (mark !== undefined) {
      const sum = ZONES.reduce((a, z) => a + z.g, 0);
      const at = ZONES.reduce((a, z) => a + z.g * share(z, mark), 0) / sum * 100;
      m.style.insetInlineStart = at + '%'; m.classList.toggle('early', at < 14); m.classList.toggle('late', at > 55); m.classList.toggle('last', mark > C.WEEK_CAP);
      paint(m.firstChild, digits(t('planMark', { x: n(Math.round(mark)) })));
      // Its words never stand on a multiplier: they go to the other side of the line, or above it.
      const words = m.firstChild, meets = () => { const a = words.getBoundingClientRect(); return !!a.width && $$('.stair p b', el).some(b => { const r = b.getBoundingClientRect(); return a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top; }); };
      if (meets()) { m.classList.toggle('late'); if (meets()) { m.classList.toggle('late'); m.classList.add('early'); } }
    }
  }

  /* ---------- season line ---------- */
  function renderLine() {
    const p = P(), x = chosen(), y = prefs.season, { start, last } = season(), bar = $('endBar');
    const m0 = new Date(start * DAY).getUTCMonth(), d0 = Date.UTC(y, m0, 1) / DAY, at = d => (d - d0) / (last - d0) * 100;
    paint($('yearTitle'), digits(t('seasonLine', { y })));
    paint($('yearHint'), digits(esc(quad() ? T.quadLine : goal() ? T.dragDate : T.byTime)));
    paint($('months'), m0 === 11
      ? [1, 6, 11, 16, 21, 26, 31].map(k => '<span style="inset-inline-start:' + at(d0 + k - 1) + '%">' + fig(k) + '</span>').join('')
      : Array.from({ length: 12 - m0 }, (_, i) => { const a = Date.UTC(y, m0 + i, 1) / DAY, b = Date.UTC(y, m0 + i + 1, 0) / DAY; return '<span style="inset-inline-start:' + at((a + b) / 2) + '%">' + esc(DF.mon.format(a * DAY).replace('.', '')) + '</span>'; }).join(''));
    $('months').classList.toggle('full', m0 < 4);
    const aim = goal() ? planEnd() : x.arrive ?? last;
    $('run').style.insetInlineStart = at(start) + '%'; $('run').style.width = at(aim) - at(start) + '%';
    const stones = x.stones.filter(s => s.tier < p.target);
    const pins = $('pins'), want = [...stones.map(s => ({ tier: s.tier, d: num(s.date) })), { tier: p.target, d: aim, aim: true }];
    paint(pins, want.map(w => '<span class="pin' + (w.aim ? ' aim' : '') + '">' + medalPic(w.tier, ' width="50" height="50"') + '</span>').join(''));
    want.forEach((w, i) => { pins.children[i].style.insetInlineStart = at(w.d) + '%'; pins.children[i].title = medalName(w.tier) + ' · ' + date(w.d); });
    bar.min = d0; bar.max = last; bar.value = aim; bar.disabled = !goal();
    bar.setAttribute('aria-valuetext', date(aim));
  }

  /* ---------- mode table ---------- */
  // One figure per mode, the answer to the question being asked, and the rows ranked by it. The chosen mode opens
  // in place: what one match pays, its minutes and rate, and the player's own averages to edit.
  const rowOf = new Map();
  const tuneRow = document.createElement('tr');
  let ranked = false;                                 // rows slide only between rankings the visitor has seen
  function buildRows() {
    $('rows').replaceChildren(...MODES.map(m => {
      const tr = document.createElement('tr');
      tr.dataset.mode = m.key;
      tr.innerHTML = '<td><button type="button" class="who">' + icon('m-' + m.key) + '<span><b></b><small></small></span></button></td><td></td><td></td>';
      rowOf.set(m.key, tr);
      return tr;
    }));
    tuneRow.className = 'tune-row'; tuneRow.innerHTML = '<td colspan="3"></td>'; tuneRow.firstChild.append($('tune'));
  }
  const two = v => new Intl.NumberFormat(T.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
  function renderModes() {
    const p = P();
    paint($('modesSub'), digits(quad() ? T.quadTable : goal() ? t('compareGoal', { m: medalName(p.target) }) : t('compareTime', { t: span(p.minutes, true) })));
    paint($('cols'), '<th scope="col">' + esc(T.colMode) + '</th><th scope="col">' + esc(T.colMatches) + '</th><th scope="col">' + esc(quad() ? T.colWeekly : goal() ? T.colDaily : T.colDate) + '</th>');
    const order = [...solved].sort((a, b) => cost(a) - cost(b)), { over } = season();
    const body = $('rows'), before = new Map([...body.children].map(tr => [tr, tr.offsetTop]));
    for (const x of order) {
      const tr = rowOf.get(x.mode.key), on = x.mode.key === p.mode;
      tr.className = (on ? 'on ' : '') + (x.best ? 'best ' : '') + (order.indexOf(x) > 3 && !on ? 'rest' : '');
      tr.querySelector('button').setAttribute('aria-pressed', on);
      tr.querySelector('button').setAttribute('aria-expanded', on);
      paint(tr.querySelector('b'), esc(modeName(x.mode)));
      paint(tr.querySelector('small'), x.best && !over ? '<span class="tag">' + esc(T.fastest) + '</span>' : '');
      paint(tr.children[1], !over && (x.quad || x.ok) ? fig(n(x.quad ? x.perWeek : x.r.count)) : '–');
      paint(tr.lastChild, over ? '–' : x.quad ? small(x.weekly) : goal() ? small(x.daily)
        : x.ok ? '<span class="fig-s">' + DF.short.formatToParts(x.arrive * DAY).map(q => q.type === 'day' ? q.value : q.type === 'month' ? '<i>' + esc(q.value.replace('.', '')) + '</i>' : '').join('') + '</span>' : '<span class="out">' + T.late + '</span>');
    }
    const rows = order.flatMap(x => x.mode.key === p.mode ? [rowOf.get(x.mode.key), tuneRow] : [rowOf.get(x.mode.key)]);
    if (rows.some((tr, i) => body.children[i] !== tr)) {
      // The row with the fields stays where it is and the others move around it: taking it out would end the typing. A button in a row that moved gets the keyboard back.
      const at = rows.indexOf(tuneRow), on = document.activeElement; if (tuneRow.parentNode !== body) body.append(...rows); else { tuneRow.before(...rows.slice(0, at)); tuneRow.after(...rows.slice(at + 1)); }
      if (body.contains(on) && document.activeElement !== on) on.focus({ preventScroll: true });
      if (ranked && !calm.matches && !document.hidden) for (const [tr, top] of before) {
        const move = top - tr.offsetTop;
        if (move && tr !== tuneRow) tr.animate([{ transform: 'translateY(' + move + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    }
    ranked = true;
    const m = modeOf(p.mode), box = $('tune'), key = m.key + prefs.lang;
    if (box.key !== key) {
      box.key = key;
      const field = (id, label, max, by = 1, min = 1) => '<div><label for="' + id + '">' + esc(label) + '</label><span class="step"><button type="button" data-step="' + id + ',-' + by + '" aria-label="' + esc(T.less) + '">' + icon('i-minus') + '</button><input type="number" id="' + id + '" min="' + min + '" max="' + max + '" step="' + by + '" inputmode="' + (by < 1 ? 'decimal' : 'numeric') + '"><button type="button" data-step="' + id + ',' + by + '" aria-label="' + esc(T.more) + '">' + icon('i-plus') + '</button></span></div>';
      box.innerHTML = '<p class="sub" id="sub"></p><div class="tune-head"><h3>' + esc(t('average', { m: modeName(m) })) + '</h3><span id="basis"></span></div><div class="fields">' + field('avg', T[m.type === 'rounds' ? 'rounds' : m.type === 'score' ? 'score' : 'arms'], m.max, m.win ? .5 : 1) + field('len', T.minutes, 120) + '</div>';
    }
    // The quiet line under the chosen mode: whose choice it is, what a match pays, and what it takes.
    paint($('sub'), '<b>' + icon('i-check') + esc(T.picked) + '</b><span>' + digits(esc(t('perMatch', { x: n(Math.round(C.averageXP(m))) }))) + '</span><span>' + digits(esc(t('lenNow', { m: n(m.minutes) }))) + '</span>');
    const own = Object.keys(p.tune[m.key] || {}).length || full(m) && p.rounds !== ROUNDS;
    paint($('basis'), own ? '<button type="button" data-fair>' + esc(T.fair) + '</button>' : digits(esc(full(m) ? T.half : t('matched', { r: count('wonRounds', p.rounds) }))));
    paint($('baseNote'), digits(esc(t('levelNote', { r: count('wonRounds', p.rounds), p: modeName(MODES[0]), c: modeName(MODES[1]) }))));
    paint($('lengthNote'), digits(esc(t('lengthNote', { l: MODES.map(x => (T.dir === 'rtl' ? '\u2067' : '\u2066') + modeName(x) + ' ' + n(x.minutes) + '\u2069').join(T.comma) }))));
    put($('avg'), average(m)); put($('len'), m.minutes);
  }

  /* ---------- 3D stage ---------- */
  let stage = null, stageKey = '', reveal;
  const seen = new Promise(r => { reveal = r; });     // building the medal is heavy, so it starts after the page is on screen
  function flatMedal(why) {
    if (stage === false) return;
    console.info('3D stage off, showing the flat medal:', why);
    stage?.run(false); stage = false; $('medalGL').hidden = true; $('medalGL').replaceChildren(); $('medal').classList.remove('live');
  }
  const onStage = () => tab === 'calc' || tab === 'stats';                             // the views the medal stands in
  async function setStage(tier = P().target) {
    const year = prefs.season, lines = [nick() || 'LVL CS2', n(C.MEDAL) + ' XP'], key = [year, tier, ...lines].join('|'), host = $('medalGL');
    $('medalImg').alt = medalName(tier) + ' ' + year;
    host.setAttribute('aria-label', medalName(tier) + ' ' + year);
    if (key === stageKey) return;
    stageKey = key;
    const path = medalPath(tier, year), img = $('medalImg'); if (img.getAttribute('src') !== asset(path)) { if (img.previousElementSibling) img.previousElementSibling.srcset = lighter(path); img.src = asset(path); }
    if (stage === false) return;
    const solid = year === 2027, art = () => stageArt(tier);              // the 2027 medal is a model; its picture is only fetched if that cannot run
    if (!solid) art().catch(() => {});
    try {
      await Promise.all([...['40px LVL', '800 40px Kufi', '40px "LVL Text"'].map(f => document.fonts.load(f, lines.join(' '))), seen]);
      if (stageKey !== key || stage === false) return;
      if (!stage) {
        host.hidden = false;
        stage = globalThis.LvlStage.create(host, { still: calm.matches, sharp: wide.matches, lost: () => flatMedal('it cannot keep up, or the graphics driver stopped') });
        new IntersectionObserver(([e]) => { if (stage) stage.run(e.isIntersecting && onStage()); }).observe(host);
      }
      await stage.show({ key: year + '-' + tier, tier, year, color: TIERS[year][tier], solid, lines }, art);
      if (stage) $('medal').classList.add('live');
    } catch (e) { flatMedal(e.message); }
  }

  /* ---------- tracker ---------- */
  const unitLabel = m => T[m.type === 'rounds' ? 'rounds' : m.type === 'score' ? 'score' : 'arms'];
  // Logging a match replaces the sample, so what it adds is worked out from the player's own week.
  const estimate = () => C.nextXP({ ...modeOf(draft.key), value: draft.value }, ownXP());
  function addXP(amount, p = P()) {
    counted = true;
    const total = Math.max(0, Math.min(C.MEDAL, (p.level - 1) * C.LEVEL + (p.level === 40 ? 0 : p.xp) + amount));
    p.level = Math.min(40, 1 + Math.floor(total / C.LEVEL)); p.xp = total >= C.MEDAL ? 0 : total % C.LEVEL;
  }
  const dayStart = at => { const d = new Date(at); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const zone = at => new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(at).find(q => q.type === 'timeZoneName').value;
  // CS2 hands out one Care Package a week, at the first level gained after the reset.
  const leveled = () => stats.own()?.week?.w === week().id && stats.own().week.gain > stats.own().week.xp || weekLog().some(e => !e.demo && e.before && e.before.xp + e.xp >= C.LEVEL) || !!(P().quest && P().quest.week === week().id && P().quest.up);
  // The level week by week, each column in the colour of the medal it was earned for. The bar over the columns picks the week that is read out.
  let looking = null;
  function renderTrail() {
    const y = prefs.season, list = globalThis.MedalPlayer.weeks(trail[y], week().id, 26), box = $('trail'); box.hidden = !list.length; if (!list.length) return;
    const bar = $('trailBar'), places = Math.max(12, list.length), at = looking !== null && looking < list.length ? looking : list.length - 1, x = list[at], tint = z => TIERS[y][Math.min(6, z.tier + 1)];
    box.style.setProperty('--n', places); bar.max = Math.max(1, list.length - 1); bar.disabled = list.length < 2; bar.value = at; box.style.setProperty('--k', list.length);
    paint($('trailWeeks'), Array.from({ length: places }, (_, i) => list[i] ? '<i class="' + (i === at ? 'at' : '') + (list[i].seen ? '' : ' gap') + '" style="--c:' + tint(list[i]) + ';--v:' + Math.max(.04, list[i].way).toFixed(3) + '"><b>' + list[i].level + '</b></i>' : '<i class="none"></i>').join(''));
    const day = t('trailWeek', { d: date(num(x.w), 'short') }), said = T.level + ' ' + x.level + (x.level < 40 ? ' · ' + n(x.xp) + ' XP' : '');
    paint($('trailSays'), '<span>' + digits(esc(day)) + '</span><b>' + digits(esc(said)) + '</b>' + (x.gain ? '<em dir="ltr">+' + n(x.gain) + ' XP</em>' : ''));
    bar.setAttribute('aria-valuetext', [day, said, x.gain ? '+' + n(x.gain) + ' XP' : ''].filter(Boolean).join(T.comma));
    $('trailFirst').hidden = list.length > 1;
  }
  const open = { table: false, picks: false };        // the lists of modes start short
  const lists = { table: ['rowsFold', 'rows'], picks: ['picks', 'picks'] }, more = { table: () => $$('#rows .rest'), picks: () => $$('#picks button:nth-child(n + 5):not([aria-checked=true])') };
  function renderOpen() {
    for (const b of $$('[data-modes]')) { const on = open[b.dataset.modes]; b.setAttribute('aria-expanded', on); paint(b, '<span>' + esc(on ? T.fewModes : T.allModes) + '</span>' + (on ? '' : '<small>' + digits('+' + more[b.dataset.modes]().length) + '</small>') + icon('i-down')); }
    for (const [k, [box, list]] of Object.entries(lists)) if (!LVL_FOLD.busy($(box))) $(list).classList.toggle('all', open[k]);
  }
  function renderTracker() {
    const p = P(), w = week(), xp = weekXP(), g = C.weeklyProgress(xp), { soon, first } = season(), m = modeOf(draft.key), top40 = p.level === 40, { from } = w;
    const local = o => new Intl.DateTimeFormat(T.locale, o);
    paint($('resetAt'), digits(esc(local({ weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(w.next))) + ' <small>' + esc(T.yourTime) + ' ' + fig(esc(zone(w.next))) + '</small>');
    $('preSeason').hidden = !soon;
    if (soon) paint($('preSeason'), digits(t('preSeason', { y: prefs.season, d: date(first) })));
    roll($('weekXP'), xp, [[n(xp), 'XP', 'xp']]);
    paint($('weekLeft'), '<span>' + digits(g.stage < 3 ? t('left', { x: n(g.left), r: '\u0001' }) : t('past', { x: n(C.WEEK_CAP) })).replace('\u0001', '<span class="num">' + rate(g.rate) + '</span>') + '</span>');
    const boost = $('boost'); boost.classList.toggle('low', g.stage === 3);
    paint(boost, '<b>' + rate(g.rate) + '</b><span>' + T.boost + '</span>');
    const plan = chosen(), typical = plan.ok && !soon && !season().over ? typicalWeek(plan) : null;
    stairs($('weekStairs'), { xp, stage: g.stage, mark: typical && typical.xp >= 1 ? typical.at : undefined });
    // The plan from the calculator, and how much of this week's share of it is played.
    // Before the season starts it still shows: XP earned now raises the level the season starts from.
    const line = $('planLine'), planned = plan.ok && !season().over && !weekLog().some(e => e.demo);      // sample matches say nothing about the plan
    line.hidden = !planned;
    if (planned) {
      // It is measured in XP: a match counts for what it gave. What this week gave goes back into the share, so the aim holds still.
      const own = ownXP(), weeks = ((plan.arrive ?? planEnd()) - season().start + 1) / 7, { aim, more } = C.weekShare(own, plan.r.count, weeks, C.averageXP(plan.mode), plan.quad ? C.STAGES[0] : undefined);
      paint(line, '<p><b>' + esc(T.planNow) + ': ' + esc(medalName(p.target)) + '</b><span><b class="num">' + n(own) + ' / ' + n(aim) + '</b> XP</span></p>' +
        '<i style="--p:' + Math.min(100, own / aim * 100).toFixed(1) + '%"></i>' +
        '<p class="more-to-go">' + digits(esc(more ? t('planMore', { m: count('matches', more), mode: modeName(plan.mode), r: plan.mode.type === 'rounds' ? count('wonRounds', average(plan.mode)) : n(average(plan.mode)) + ' ' + unitLabel(plan.mode) }) : T.planDone)) + '</p>');
    }

    for (const b of $('picks').children) b.setAttribute('aria-checked', b.dataset.pick === draft.key);
    $('resultCap').textContent = unitLabel(m);
    for (const el of [$('result'), $('resultBar')]) { el.max = m.type === 'score' ? (m.key === 'deathmatch' ? 800 : 160) : m.max; el.min = 1; put(el, draft.value); }
    track($('resultBar'));
    // The two results asked for most: a win, and the player's own average.
    const usual = m.type === 'rounds' ? [[t('winChip', { n: m.win }), m.win], [t('avgChip', { n: n(Math.round(m.value)) }), Math.round(m.value)]] : [];
    paint($('resultChips'), usual.map(([name, v]) => '<button type="button" data-result="' + v + '">' + digits(esc(name)) + '</button>').join(''));
    for (const b of $('resultChips').children) b.setAttribute('aria-pressed', +b.dataset.result === draft.value);
    put($('gain'), draft.xp ?? estimate());
    $('gainRate').textContent = rate(C.weeklyProgress(ownXP()).rate);
    $('logBtn').hidden = top40; $('logBtn').disabled = top40 || (draft.xp ?? estimate()) < 1; $('maxed').hidden = !top40;
    paint($('maxedText'), digits(esc(soon ? t('readyFrom', { d: date(first, 'parts'), y: prefs.season - 1 }) : T.maxed)));
    paint($('rank'), '<div><span>' + T.level + ' <span class="num">' + p.level + '</span></span><small>' + fig(n(top40 ? 0 : p.xp) + ' / ' + n(C.LEVEL) + ' XP') + '</small></div><i style="--p:' + (top40 ? 100 : p.xp / 50) + '%"></i>');

    $('care').hidden = !leveled();
    renderTrail();

    // csxp.gg brings level and week of the visitor's own account, Leetify the matches. Either can be there without the other.
    const reads = stats.read(), linked = stats.linked(), last = linked && stats.newest();
    $('autoLog').hidden = !reads && !linked; $('autoLog').textContent = reads ? T.stAutoXP : T.stAutoHere;
    $('autoLast').hidden = !last; if (last) paint($('autoLast'), digits(esc(last)) + (reads ? '' : ' ' + esc(T.stLate)));
    const mission = missionOf(w.id), done = p.quest && p.quest.week === w.id ? p.quest.done : 0;
    const missionMode = mission && MODES.find(x => x.name === mission.mode), [task, goalWord] = mission ? OBJECTIVES[mission.objective] : [];
    const byHand = mission?.goals.length && (linked ? !['premier', 'competitive', 'wingman'].includes(missionMode.key) : reads);      // the account does not show these modes
    const asked = mission && t(task, { mode: modeName(missionMode) });
    paint($('quest'), '<div class="name">' + icon(missionMode ? 'm-' + missionMode.key : 'i-goal') + '<div><h2>' + T.missionWeek + '</h2><p>' + (mission ? esc(mission.map ? t('missionMap', { text: asked, map: mission.map }) : asked) : digits(t('missionNone', { x: n(C.AVERAGE) }))) + '</p></div></div>' +
      (mission ? '<div class="steps">' + mission.goals.map((v, i) => '<button type="button" data-quest="' + i + '"><b>+' + n(mission.payouts[i]) + '</b><span>' + digits(count(goalWord, v)) + '</span></button>').join('') + '</div>' : '') + (byHand ? '<p class="hint">' + esc(T.missionHand) + '</p>' : ''));
    $$('[data-quest]').forEach((b, i) => b.setAttribute('aria-pressed', i < done));

    const list = weekLog().sort((a, b) => b.t - a.t);
    for (const el of $$('[data-demo]')) el.hidden = !list.some(e => e.demo); $('feedEmpty').hidden = !!list.length || rest() > 0 || unsure() > 0; $('undoLog').disabled = !list.length;
    const more = gap(), open = unsure(), less = more <= -50; $('feedRest').hidden = more < 1 && open < 1 && !less;
    paint($('feedRest'), digits(esc([more >= 1 && t('stRest', { x: n(more) }), less && t('stLessXP', { x: n(-more) }), more >= 1 && mission && done < mission.goals.length && T.stRestGoal, open >= 1 && t('stWeekPart', { x: n(open) })].filter(Boolean).join(' '))));
    // The timeline: newest day first, each with its own total.
    const clock = local({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), dayName = local({ weekday: 'long', day: 'numeric', month: 'long' }), near = new Intl.RelativeTimeFormat(T.locale, { numeric: 'auto' });
    const groups = []; for (const e of list) { const d = dayStart(e.t); if (groups.at(-1)?.d !== d) groups.push({ d, list: [] }); groups.at(-1).list.push(e); }
    const match = e => { const x = MODES.find(q => q.key === e.key); return '<li class="match' + (e.fresh ? ' new' : '') + '"><time>' + clock.format(e.t) + '</time><span class="node">' + icon('m-' + e.key) + '</span><span class="what"><b>' + esc(modeName(x)) + '</b>' + (e.value ? '<small>' + esc(unitLabel(x)) + ' ' + fig(n(e.value)) + '</small>' : '') + '</span><span class="got num">+' + n(e.xp) + '<em class="r' + ZONES.findIndex(z => z.r === e.rate) + '">' + rate(e.rate) + '</em></span><button type="button" class="icon" data-drop="' + e.t + '" aria-label="' + esc(T.drop) + '" title="' + esc(T.drop) + '">' + icon('i-close') + '</button></li>'; };
    paint($('feed'), groups.map(({ d, list }) => {
      const ago = d - dayStart(now()), name = ago > -2 ? near.format(ago, 'day') : dayName.format(list[0].t);
      return '<li class="day"><div class="day-head"><h3>' + digits(esc(name.charAt(0).toLocaleUpperCase(T.locale) + name.slice(1))) + '</h3><span class="num">+' + n(list.reduce((s, e) => s + e.xp, 0)) + ' XP</span></div><ol>' + list.map(match).join('') + '</ol></li>';
    }).join(''));
    for (const e of list) delete e.fresh;
  }
  // The day or the week turned while the page was open: what counts days starts from the new one, and the bonus is back.
  let shownDay = '';
  const tick = () => { const day = week().id + today(); if (document.hidden || day === shownDay) return; if (shownDay) render(); shownDay = day; };

  // The time until the weekly reset, to the minute: in the header, and in the tracker beside its date.
  function chip() {
    $('resetTop').hidden = tab === 'week';
    const w = week(), left = Math.max(0, w.next - now()), d = Math.floor(left / DAY), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60;
    const when = (d ? n(d) + '\u00a0' + T.dd + ' ' : '') + n(h) + '\u00a0' + T.h + ' ' + String(m).padStart(2, '0') + '\u00a0' + T.m;
    const at = new Intl.DateTimeFormat(T.locale, { weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(w.next);
    for (const el of [$('resetChip'), $('resetTop')]) { paint(el.lastChild, digits(esc(t('resetIn', { t: when })))); if (el.title !== at) el.title = at; }
  }

  /* ---------- card ---------- */
  let drawn = Promise.resolve(), painted = null;      // saving and copying wait for the latest drawing
  let wanted = 0;                                     // a drawing that is already out of date when its turn comes is skipped
  const renderCard = () => { const id = ++wanted; return drawn = drawn.catch(() => {}).then(() => id === wanted ? drawCard() : undefined); };
  const dayParts = d => Object.fromEntries(DF.full.formatToParts(d * DAY).map(q => [q.type, q.value]));
  async function drawCard() {
    const p = P(), x = chosen();
    // The medal comes from the redrawn art, three times the game's size, so it is never enlarged.
    const hero = await picture(p.target, prefs.season, true).catch(() => picture(p.target).catch(() => null));
    for (const b of $$('[data-format]')) b.setAttribute('aria-checked', b.dataset.format === prefs.format);
    put($('nick'), prefs.nick); $('nick').placeholder = nick() || T.nickPh;
    painted = {
      format: prefs.format, lang: document.documentElement.lang, name: nick(), hero, tier: TIERS[prefs.season][p.target], medal: medalName(p.target), season: prefs.season,
      level: [T.level, p.level], date: [T.sDate, x.ok ? dayParts(x.arrive) : null, T.noSeason], ready: x.ready && T.ready, daily: [T.sDaily + ' · ' + modeName(x.mode), pieces(x.daily, true).map(q => q.slice(0, 2))],
      head: getComputedStyle(document.documentElement).getPropertyValue('--head').trim()   // the page's own stack, down to the generic family
    };
    // The preview takes as many pixels as the screen shows; the saved file always takes the full size.
    const { SIZES, SCALE } = globalThis.LvlCard, [W, H] = SIZES[prefs.format], view = $('card');
    view.className = prefs.format; view.style.aspectRatio = W + ' / ' + H;
    await globalThis.LvlCard.draw(view, { ...painted, scale: Math.min(SCALE, Math.max(1, view.getBoundingClientRect().width * devicePixelRatio / W)) });
    $('card').setAttribute('aria-label', T.cardAlt + ': ' + cardText().replace(/\n/g, T.comma));
  }
  // The same facts as the picture, as plain lines that read the same in Discord, X or a message.
  function cardText() {
    const p = P(), x = chosen(), { start, own } = season(), w = x.ok && !x.ready ? typicalWeek(x) : null, to = T.dir === 'rtl' ? ' ← ' : ' → ';
    return [
      (nick() ? nick() + ' · ' : '') + medalName(p.target) + ' ' + prefs.season,
      T.level + ' ' + p.level + to + (x.ok ? date(x.arrive) : T.noSeason),
      own && T.startDate + ': ' + date(start),
      x.ready ? T.ready : (x.ok || !goal()) && T.sDaily + ': ' + span(x.daily, true),
      !x.ready && (x.best ? T.bestMode : T.sMode) + ': ' + modeName(x.mode),
      w && T.sWeek + ': ' + n(Math.round(w.xp)) + ' XP',
      w && goal() && tooMuch(x.daily) && t('noDay', { d: date(planEnd(), 'short') }),
      'lvlcs2.com'
    ].filter(Boolean).join('\n');
  }
  const cardBlob = () => drawn.then(async () => {
    const c = document.createElement('canvas');
    await globalThis.LvlCard.draw(c, { ...painted, scale: globalThis.LvlCard.SCALE });
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/png'));
  });

  /* ---------- small screens: the answer follows the settings ---------- */
  let away = false;
  function renderMini() {
    const el = $('mini'), x = chosen();
    el.hidden = !(away && tab === 'calc');
    if (!el.hidden) paint(el, medalPic(P().target) + (x.ready ? '<b>' + esc(T.ready) + '</b><em>' + esc(date(x.arrive, 'short')) + '</em>' : x.quad ? '<b>' + digits(count('weeks', x.weeks)) + '</b><em>' + (x.ok ? digits(date(x.arrive, 'short')) : T.noSeason) + '</em>' : x.ok ? small(x.daily) + '<span>' + esc(T.colDaily) + '</span><em>' + esc(date(x.arrive, 'short')) + '</em>' : '<b>' + T.noSeason + '</b>'));
  }

  /* ---------- render ---------- */
  // What the player entered is kept even if a part of the page fails to draw.
  function render() { oneLevel(); keepWeek(); try { drawPage(); } finally { save(); keepWeekly(); } }
  // The page about the XP of the modes (xp/xp.js) shows where the visitor's own week stands. It is told only what the readings or the log know.
  function keepWeekly() {
    const known = stats.own()?.week?.w === week().id || weekLog().some(e => !e.demo);
    if (known || store.get('weekly')) store.set('weekly', known ? { w: week().id, xp: ownXP() } : null);
  }
  function drawPage() {
    const p = P();
    if (p.target <= p.current) p.target = Math.min(6, p.current + 1);
    solved = compare();
    document.documentElement.style.setProperty('--tier', TIERS[prefs.season][tab === 'stats' ? stats.tier() : p.target]);   // the whole page takes the medal's light
    if (tab === 'calc') {
      $('planCode').textContent = Code.write(p, prefs.season) || '';
      renderSetup(); renderVerdict(); renderLine(); renderModes(); season5.render(); setStage(); renderMini(); chip();
      const x = chosen(), w = season().over || x.ready ? null : x.quad || x.ok || !goal() ? typicalWeek(x) : { at: 0 };
      $('planMore').hidden = !w;
      if (w) { stairs($('planStairs'), { xp: w.at, times: w.times }); paint($('planXP'), w.xp === undefined ? '' : esc(T.total) + ' ' + digits(esc(span(x.r.minutes, true)))); }
      // What the cap is worth: hours saved a week if this plan runs past it, or the price of going past it.
      // A plan that gets much of its week there cannot do without it, so nothing is said.
      const waste = w && w.times ? w.times[3] : 0, pay = C.averageXP(x.mode) / x.mode.minutes * C.RATES[3], says = w && w.times && waste * pay <= w.xp / 4;
      $('capLine').hidden = !says; $('capLine').classList.toggle('over', waste >= 1);
      if (says) paint($('capLine'), digits(esc(waste >= 1 ? t('capSave', { c: n(C.WEEK_CAP), t: span(waste, true), x: n(Math.round(waste * pay)) }) : t('capSafe', { c: n(C.WEEK_CAP), x: n(1000), t: span(Math.round(1000 / pay / 60) * 60, true) }))));
    }
    if (tab === 'stats') { stats.render(); setStage(stats.tier()); renderMini(); }
    if (tab === 'week') { renderTracker(); chip(); }
    renderOpen();
    if (tab === 'card') renderCard();
    // One stop per group for the Tab key; arrows move inside it.
    for (const g of $$('[role=radiogroup]')) { const list = $$('[role=radio]', g), stop = list.find(r => r.getAttribute('aria-checked') === 'true') || list[0]; for (const r of list) r.tabIndex = r === stop ? 0 : -1; }
  }
  // A dragged slider fires faster than the screen draws: keep only the last position of each frame.
  let queued = 0;
  function soon() {
    if (document.hidden) return render();
    queued ||= requestAnimationFrame(() => { queued = 0; render(); });
  }
  // Where the keyboard goes on when what it stood on is gone: the tab of the section that is open.
  const onward = () => $('tab-' + tab).focus({ preventScroll: true });
  function show(next) {
    if (next !== 'calc' && visiting()) goHome();                                       // the week and the card are the visitor's own
    const from = document.activeElement?.closest('.view'); tab = next; ranked = false;
    for (const k of ['calc', 'stats', 'week', 'card']) { $('view-' + k).hidden = k !== tab; const b = $('tab-' + k); b.setAttribute('aria-selected', k === tab); b.tabIndex = k === tab ? 0 : -1; }
    if (onStage()) { const scene = tab === 'stats' ? $('sScene') : $('arena').querySelector('.scene'), medal = $('medal'); if (medal.parentElement !== scene) scene.querySelector('.beams').after(medal); }
    if (stage) stage.run(onStage());
    address(); render();
    if (from?.hidden) onward();
    if (tab === 'stats') stats.open();
  }
  // Whose profile is open is nobody's business but the visitor's. Cloudflare's counter reads the address when the visit begins, with every change
  // of it, with every figure of speed and when the page is left, and its requests carry the address as the page they come from. So the short link
  // waits until the visit is counted, and then that counter and Google's are over for this page.
  function address() {
    const id = tab === 'stats' && visited ? stats.shown() : null;
    if (!id) return history.replaceState(null, '', usual() + { calc: '#calculator', stats: '#stats', week: '#tracker', card: '#profile' }[tab]);
    if (globalThis.__cfBeacon !== null) globalThis.__cfBeacon = globalThis.__cfBeacon?.token ? null : { load: 'single' };   // without its settings it sends nothing; not started yet, it does not start
    globalThis.LVL_ANALYTICS?.('over');
    if (!document.querySelector('meta[name=referrer]')) document.head.append(Object.assign(document.createElement('meta'), { name: 'referrer', content: 'strict-origin' }));
    history.replaceState({ profile: stats.guest() ? 'guest' : 'own' }, '', '/p/' + id);
  }
  if (/^https?:$/.test(location.protocol)) {
    const counted = () => setTimeout(() => { visited = true; if (tab === 'stats') address(); }, 500);
    if (document.readyState === 'complete') counted(); else addEventListener('load', counted);
  }
  // A language or season named in the address follows the player's choice, or a reload would bring the old one back.
  const follow = (k, v) => { if (query.has(k)) { query.set(k, v); if (!atProfile()) history.replaceState(null, '', usual() + location.hash); } };
  function setSeason(y) { prefs.season = y; follow('season', y); render(); }

  /* ---------- feedback ---------- */
  let toastTimer;
  function toast(text, label, act, time = label ? 6000 : 2600) {
    const el = $('toast'), b = el.querySelector('button');
    clearTimeout(toastTimer);
    el.hidden = true; void el.offsetWidth; el.hidden = false;
    el.firstChild.textContent = text; b.hidden = !label; b.textContent = label || '';
    b.onclick = () => { el.hidden = true; act(); };
    toastTimer = setTimeout(() => { el.hidden = true; }, time);
  }

  /* ---------- events ---------- */
  const limits = { level: [1, 40], xp: [0, 4999], avg: [() => full(modeOf(P().mode)) ? 1 : modeOf(P().mode).win ? .5 : Math.ceil(1 / modeOf(P().mode).factor), () => modeOf(P().mode).max], len: [1, 120], result: [1, () => +$('result').max], prRating: [0, Premier.MOST.rating], prWins: [0, Premier.MOST.wins] };
  function write(id, v) {
    const [lo, hi] = limits[id].map(x => typeof x === 'function' ? x() : x), by = id === 'avg' && modeOf(P().mode).win ? 2 : 1, x = Math.min(hi, Math.max(lo, Math.trunc(v * by) / by)), p = P();     // average rounds go in halves
    if (!Number.isFinite(x)) return;
    if (id === 'prRating' || id === 'prWins') premier = Premier.tell(premier, id === 'prWins' ? 'wins' : 'rating', x, now());
    else if (id === 'avg' && full(modeOf(p.mode))) p.rounds = x;
    else if (id === 'avg' || id === 'len') p.tune[p.mode] = { ...p.tune[p.mode], [id === 'avg' ? 'value' : 'minutes']: x };
    else if (id === 'result') { draft.value = x; draft.xp = null; } else { p[id] = x; takeOver(); if (!visiting()) { p.told = now(); stats.tell({ level: p.level, xp: p.level === 40 ? 0 : p.xp }, true); } }
    const el = $(id); if (document.activeElement === el && v > hi) el.value = x;
    render();
  }
  const read = id => id === 'avg' ? average(modeOf(P().mode)) : id === 'len' ? modeOf(P().mode).minutes : id === 'result' ? draft.value : id === 'prRating' ? premier?.rating ?? null : id === 'prWins' ? premier?.wins ?? null : P()[id];

  document.addEventListener('input', e => {
    const el = e.target, p = P();
    if (limits[el.id]) { if (el.value !== '') write(el.id, el.valueAsNumber); return; }
    if (el.id === 'minutes') { p.minutes = +el.value; return soon(); }
    if (el.id === 'endBar') { p.end = iso(Math.max(season().start, +el.value)); return soon(); }
    if (el.id === 'resultBar') { draft.value = +el.value; draft.xp = null; return soon(); }
    if (el.id === 'gain') { draft.xp = el.value === '' ? null : Math.min(C.WEEK_CAP, Math.max(1, Math.trunc(el.valueAsNumber) || 1)); return; }
    if (el.id === 'nick') { prefs.nick = el.value.trim().slice(0, 16); return render(); }
  });
  // Pressing a button right after typing leaves the field first. Drawing the page anew at that moment could take the button away
  // from under the finger, and the press was lost: it waits until the button is let go.
  let held = false, due = false;
  addEventListener('pointerdown', () => { held = true; }, true);
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => setTimeout(() => { held = false; if (due) { due = false; render(); } }), true);
  const redraw = () => { if (held) due = true; else render(); };
  document.addEventListener('change', e => {
    const el = e.target, p = P();
    if (limits[el.id]) { el.value = read(el.id); return redraw(); }
    if (el.id === 'gain') return redraw();
    if (el.id === 'mission') { p.mission = el.checked; return render(); }
    if (el.id === 'quad') { p.quad = el.checked; return render(); }
    if (el.id === 'endMonth' || el.id === 'endDay') {
      const y = prefs.season, m = +$('endMonth').value, size = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      p.end = iso(Math.max(season().start, Date.UTC(y, m, Math.min(size, +$('endDay').value || size)) / DAY));
      return render();
    }
    if (el.id === 'startDay') {
      const { open, last } = season(), d = Seasons.validDate(el.value, prefs.season) ? Math.min(last, Math.max(open, num(el.value))) : open;
      p.start = d > open ? iso(d) : null; return render();
    }
  });
  // Empty fields return to the stored value.
  document.addEventListener('focusout', e => { if (e.target.id in limits) e.target.value = read(e.target.id); });

  const actions = {
    tab: v => { show(v); scrollTo({ top: 0 }); },
    lead: v => { P().lead = v; P().quad = false; },
    current: v => { P().current = +v; }, target: v => { P().target = +v; },
    jump: v => { const { start, last } = season(); P().end = iso(v === 'end' ? last : Math.min(last, start + +v - 1)); },
    min: v => { P().minutes = +v; },
    pick: v => { draft = oneMatch(v); },
    fair: () => { if (full(modeOf(P().mode))) P().rounds = ROUNDS; delete P().tune[P().mode]; render(); $('avg').focus(); },
    start: v => { if (v === 'today') P().start = null; startOpen = v === 'toggle' && !startOpen; render(); (startOpen ? $('startDay') : $$('[data-start=toggle]').find(b => b.offsetParent))?.focus(); },
    format: v => { prefs.format = v; },
    modes: v => { const on = open[v] = !open[v], [box, list] = lists[v]; LVL_FOLD($(box), on, x => $(list).classList.toggle('all', x), more[v]()); },
    result: v => { draft.value = +v; draft.xp = null; },
    drop: v => {
      const list = $$('[data-drop]'), at = list.findIndex(b => b.dataset.drop === v);
      toast(T.dropped, T.undo, remove(log.find(e => e.t === +v)));
      const next = $$('[data-drop]'); (next[Math.min(at, next.length - 1)] || $('logBtn')).focus();
    },
    quest: v => {
      const p = P(), w = week().id, { payouts } = missionOf(w), q = p.quest && p.quest.week === w ? p.quest : { done: 0 }, i = +v, next = i < q.done ? i : i + 1, level = p.level, was = reached(q), at = was.slice(0, next);
      // A goal whose XP csxp.gg has read already is in the level: marking it only takes it out of the week, and back in. Any other goes on top.
      const read = !visiting() && stats.own()?.week?.w === w && stats.own().week.read, inIt = []; let had = read ? rest() : 0;
      for (let k = q.done; k < next; k++) if (had >= payouts[k]) { at[k] = 0; had -= payouts[k]; inIt.push(k); } else { at[k] = now(); addXP(payouts[k]); }
      for (let k = next; k < q.done; k++) if (was[k] ? !inLevel(was[k]) : !read) addXP(-payouts[k]);
      p.quest = { week: w, done: next, up: p.level > level || !!q.up && p.level === level, auto: q.auto || 0, at };
      if (inIt.length) toast(T.goalRead, T.goalAfter, () => { p.quest = { ...p.quest, at: at.map((t, k) => inIt.includes(k) ? now() : t) }; for (const k of inIt) addXP(payouts[k]); render(); });
    }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button, tr[data-mode], li[data-lang]');
    if (!e.target.closest('.lang')) openLang(false);
    if (!e.target.closest('#info')) $('info').open = false;
    if (!b || b.disabled) return;
    if (b.dataset.consent) return consent(b.dataset.consent);
    if (b.dataset.step) { if (!e.detail) step(b); return; }
    if (b.dataset.lang) return pickLang(b.dataset.lang);
    for (const k of Object.keys(actions)) if (b.dataset[k] !== undefined) { actions[k](b.dataset[k]); if (k !== 'tab') render(); return; }
    const row = e.target.closest('tr[data-mode]');
    if (row) { P().mode = row.dataset.mode; return render(); }
  });

  // Steppers repeat while held.
  let hold;
  function step(b) {
    const [id, by] = b.dataset.step.split(','), own = stats.own();
    // On a plan from a link the first press brings the level of the visitor's account: nobody counts on from another's.
    if ((id === 'level' || id === 'xp') && visiting() && own?.seen && (P().level !== own.level || P().xp !== own.xp)) { Object.assign(P(), { level: own.level, xp: own.xp }); return render(); }
    write(id, read(id) + +by);
  }
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-step]');
    if (!b || e.button) return;
    step(b);
    hold = setTimeout(function again() { step(b); hold = setTimeout(again, 70); }, 420);
  });
  for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => clearTimeout(hold));

  // Arrow keys inside every radio group and the tab list.
  document.addEventListener('keydown', e => {
    const g = e.target.closest?.('[role=radiogroup], [role=tablist]'), move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!g || !move || !e.target.matches('[role=radio], [role=tab]')) return;
    e.preventDefault();
    const list = $$('[role=radio]:not(:disabled), [role=tab]', g);
    const next = list[(list.indexOf(e.target) + move + list.length) % list.length], key = Object.entries(next.dataset)[0];
    next.click();
    (key && g.querySelector('[data-' + key[0] + '="' + key[1] + '"]') || next).focus();
  });

  $('reset').onclick = () => {
    const y = prefs.season, undo = undoAll(), own = stats.own(), { quest, current } = visiting() ? guest.mine : plans[y]; if (guest) guest.kept = true;
    // What the account tells stays: the level, the medal, the mission and the average.
    plans[y] = { ...clone(DEFAULTS[y]), ...(own?.seen ? { level: own.level, xp: own.xp, quest, current, rounds: own.rounds ?? ROUNDS } : {}) }; render();
    toast(T.resetDone, T.undo, undo);
  };
  $('toCard').onclick = () => { show('card'); scrollTo({ top: 0 }); };
  $('more').addEventListener('toggle', () => { if (prefs.more !== $('more').open) { prefs.more = $('more').open; save(); } });
  $('info').addEventListener('keydown', e => { if (e.key === 'Escape' && $('info').open) { $('info').open = false; $('info').querySelector('summary').focus(); } });
  $('turn').onclick = () => { if (stage) stage.turn(); };
  $('mini').onclick = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  // Files opened from disk may have no clipboard API, so the old command stands by.
  async function copyText(text, host = document.body) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
    const box = document.createElement('textarea'), back = document.activeElement;
    box.value = text; box.className = 'sr'; host.append(box); box.select();
    let done = false; try { done = document.execCommand('copy'); } catch { /* reported below */ }
    box.remove(); back?.focus(); return done;
  }
  $('copyPlan').onclick = async () => {
    const p = P(), x = chosen(), lines = ['LVL CS2 · ' + medalName(p.target) + ' ' + prefs.season];
    if (x.quad) lines.push(T.quadAsk + ': ' + count('weeks', x.weeks), x.ok ? T.arrival + ': ' + date(x.arrive) : T.noSeason, modeName(x.mode) + ': ' + t('perWeek', { n: count('matches', x.perWeek) }) + T.comma + t('perWeek', { n: span(x.weekly) }));
    else if (x.ok) lines.push(T.needDaily + ': ' + span(x.daily), goal() && tooMuch(x.daily) ? t('noDay', { d: date(planEnd(), 'short') }) : T.arrival + ': ' + date(x.arrive), modeName(x.mode) + ': ' + count('matches', x.r.count) + T.comma + t('perWeek', { n: n(Math.ceil(x.r.count / Math.max(1, (x.arrive - season().start + 1) / 7))) }));
    else lines.push(T.noSeason);
    lines.push(planLink());
    toast(await copyText(lines.join('\n')) ? T.copiedLink : T.copyFail);
  };
  // The address of this page with the plan written into it (read back by fromLink at the top).
  function planLink() {
    const p = P(), own = p.tune[p.mode] || {}, q = new URLSearchParams({ season: prefs.season, lang: prefs.lang, lead: p.lead, have: p.current, want: p.target, lvl: p.level, xp: p.level === 40 ? 0 : p.xp });
    if (season().own) q.set('from', p.start); q.set('rounds', p.rounds);
    if (p.lead === 'goal') q.set('end', iso(planEnd())); else q.set('daily', p.minutes);
    q.set('mode', p.mode); if (own.value !== undefined) q.set('avg', own.value); if (own.minutes !== undefined) q.set('len', own.minutes);
    q.set('q', +p.quad); q.set('mis', +p.mission);
    return (location.protocol === 'file:' ? location.href.split(/[?#]/)[0] : location.origin + path) + '?' + q + '#calculator';
  }
  // Starting the plan opens the tracker on the plan's mode. Sample matches give way to the player's own.
  $('startPlan').onclick = () => {
    draft = oneMatch(P().mode); log = (log || []).filter(e => !e.demo);
    show('week'); scrollTo({ top: 0 }); toast(t('started', { m: modeName(modeOf(P().mode)) }));
  };

  function logMatch(key, value, xp) {
    counted = true;
    log = log.filter(e => !e.demo);
    const p = P(), g = C.weeklyProgress(weekXP()), before = { level: p.level, xp: p.xp, season: prefs.season };
    // XP that csxp.gg has read already is in the level: the match only gets its line. The estimate may be a little off the game's figure.
    // Without a list of matches everything played is XP without a line, so there it takes a reading of the last half hour.
    const read = rest() >= xp * .9 && (stats.linked() || now() - stats.own().week.read <= 18e5);
    if (!read) { const next = C.recordMatch({ level: p.level, xp: p.xp, weekXP: weekXP() }, xp); p.level = next.level; p.xp = next.xp; }
    let at = now(); while (log.some(e => e.t === at)) at++;          // the time is also the entry's name
    const entry = { t: at, key, value, xp, rate: g.rate, ...(read ? { read } : { before }), fresh: true };
    log = [...log, entry]; render(); $('feed').scrollTop = 0;
    toast(t('logged', { x: n(xp) }), T.undo, () => remove(entry));
  }
  // If the profile still stands where this match left it, it returns to the exact spot before it. Otherwise only the XP is taken back,
  // and nothing at all when the level has been read in the game or written down since. There is one level for all seasons, so the season it was logged in does not matter.
  function remove(entry) {
    counted = true;
    const b = entry.before, plan = b && !inLevel(entry.m || entry.t) && P(), at = () => plan.level + ' ' + plan.xp, was = plan && { level: plan.level, xp: plan.xp }; let then;
    log = log.filter(e => e !== entry);
    if (plan) {
      const left = C.recordMatch({ level: b.level, xp: b.xp, weekXP: 0 }, entry.xp);
      if (left.level === plan.level && left.xp === plan.xp) Object.assign(plan, { level: b.level, xp: b.xp }); else addXP(-entry.xp, plan);
      then = at();
    }
    render();
    return () => { log = [...log, entry].sort((a, b) => a.t - b.t); if (plan) { if (at() === then) Object.assign(plan, was); else addXP(entry.xp, plan); } counted = true; render(); };
  }
  $('logBtn').onclick = () => { const xp = draft.xp ?? estimate(), value = draft.xp === null ? draft.value : null; draft.xp = null;
    const { key } = draft, there = stats.linked() && value !== null && weekLog().some(e => e.m && e.key === key && e.value === value && now() - e.m < 12 * 36e5);
    if (there) { render(); toast(T.twice, T.logAnyway, () => logMatch(key, value, xp)); } else logMatch(key, value, xp); };
  $('trailBar').oninput = e => { looking = +e.target.value === +e.target.max ? null : +e.target.value; renderTrail(); };
  $('undoLog').onclick = () => { const last = weekLog().sort((a, b) => b.t - a.t)[0]; if (last) toast(T.dropped, T.undo, remove(last)); };
  for (const b of $$('[data-clear]')) b.onclick = () => { log = log.filter(e => !e.demo); render(); $('logBtn').focus(); };
  $('claim').onclick = () => {
    const p = P(), undo = undoAll();
    if (!season().soon && p.current < 6) p.current = Math.min(5, p.current + 1); p.level = 1; p.xp = 0; render(); onward();
    toast(T.claimed, T.undo, undo);
  };

  const thank = () => { $('thanks').hidden = false; };                                   // a quiet line under the buttons, once the card is theirs
  $('saveCard').onclick = async () => {
    const a = document.createElement('a');
    try { a.href = URL.createObjectURL(await cardBlob()); } catch { return toast(T.copyFail); }
    a.download = 'lvl-cs2-' + prefs.season + '-' + prefs.format + '.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(T.saved); thank();
  };
  $('copyCard').onclick = async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': cardBlob() })]); toast(T.imageCopied); thank(); } catch { toast(T.copyFail, T.download, () => $('saveCard').click()); }
  };
  $('copyText').onclick = async () => toast(await copyText(cardText()) ? T.textCopied : T.copyFail);

  /* the plan as a code (engine/code.js) */
  $('copyCode').onclick = async () => toast(await copyText($('planCode').textContent) ? T.codeCopied : T.copyFail);
  $('codeForm').onsubmit = e => {
    e.preventDefault();
    const { error, year, plan } = Code.read($('codeIn').value);
    if (error) { $('codeIn').focus(); return toast(error === 'new' ? T.codeNew : T.codeBad); }
    if (!Seasons.open.includes(year) || !MODES.some(m => m.key === plan.mode)) return toast(Seasons.years.includes(year) && !Seasons.open.includes(year) ? t('over', { y: year }) : T.codeNew);
    const next = copyOf(record()), had = next.plans[year], tune = { ...had.tune, [plan.mode]: plan.tune[plan.mode] };
    // Only this season's plan changes. Its logged matches and what the code does not carry stay, and so do a level and a medal that were read in the game.
    next.plans[year] = cleanPlan({ ...had, ...plan, tune, ...(stats.read() ? { level: had.level, xp: had.xp, current: had.current } : { told: now() }) }, year); next.prefs.season = year;
    $('codeIn').value = ''; replaceAll(next, T.codeLoaded);
  };

  /* the player's own account (stats.js) */
  const stats = globalThis.LvlStats.create({ C, store, $, ui: {
    T: () => T, year: () => prefs.season, now, today: () => num(today()), week, season, iso, n, t, esc, fig, icon, paint, digits, count, date, rate, roll, halt, stairs, medalName, medalPic, toast, render, show, address: () => { if (tab === 'stats') address(); },
    mode: key => MODES.find(m => m.key === key), modeName: key => modeName(modeOf(key)), copy: text => copyText(text),
    current: () => P().current, follow: followAccount, setLevel, weekXP: ownXP, goalXP: () => goalXP(P().quest), unsure, logged: () => new Map((log || []).filter(e => e.m).map(e => [e.m, e])),
    setTier(tier) { P().current = Math.min(5, tier); if (P().target <= P().current) P().target = P().current + 1; },
    // Everything as it is now, to go back to. Another account starts without the matches and the level of the one before it.
    mark() { const old = copyOf(record()); return () => { ({ prefs, plans, log, trail, premier } = copyOf(old)); }; },
    leave() { premier = null; log = (log || []).filter(e => !e.m); for (const y of Seasons.years) trail[y] = []; for (const y of Seasons.years) Object.assign(plans[y], { level: DEFAULTS[y].level, xp: DEFAULTS[y].xp, quest: null }); }
  } });

  /* the medal of the Premier season (premier.js) */
  const season5 = globalThis.LvlPremier.create({ $, told: () => premier, linked: () => stats.linked(), sound: v => { if (v !== undefined) { prefs.sound = v; save(); } return prefs.sound; }, ui: { T: () => T, t, n, esc, digits, paint, count, date, iso, put, asset, nick, today: () => num(today()), ready: seen } });

  /* a copy of everything saved, as a file */
  $('exportData').onclick = () => {
    const a = document.createElement('a'), text = JSON.stringify({ app: APP, exportedAt: new Date(now()).toISOString(), ...record() }, null, 2);
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = 'lvl-cs2-' + today() + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(T.exported);
  };
  let incoming = null;
  const asking = on => { $('importAsk').hidden = !on; $('dataButtons').hidden = on; if (!on) incoming = null; };
  $('importData').onclick = () => $('importFile').click();
  $('importFile').onchange = async () => {
    const file = $('importFile').files[0];
    $('importFile').value = '';                       // the same file can be picked again
    if (!file) return;
    let data = null;
    try { if (file.size <= 5e6) data = JSON.parse(await file.text()); } catch { /* reported below */ }
    if (!isObject(data) || data.app !== APP || !Number.isInteger(data.schemaVersion) || data.schemaVersion < 1 || !isObject(data.plans) || !Seasons.years.some(y => isObject(data.plans[y]))) return toast(T.importBad);
    if (data.schemaVersion > SCHEMA) return toast(T.importNew);
    asking(true); incoming = cleanState(data); $('importYes').focus();
  };
  $('importNo').onclick = () => { asking(false); $('importData').focus(); };
  const copyOf = s => ({ prefs: { ...s.prefs }, plans: clone(s.plans), log: clone(s.log), trail: clone(s.trail), premier: s.premier && { ...s.premier } });   // each part on its own, so nothing typed in one part can reach another
  function replaceAll(next, said) {
    const old = copyOf(record()), back = stats.mark(), use = s => { guest = drew = null; ({ prefs, plans, log, trail, premier } = copyOf(s)); if (!log) log = sampleLog(); draft = oneMatch(P().mode); follow('season', prefs.season); applyLanguage(); refreshStairs(); render(); };
    next.prefs.more = true; use(next); toast(said, T.undo, () => { back(); use(old); });
  }
  $('importYes').onclick = () => {
    const next = incoming, own = stats.read() && stats.own(); asking(false); if (!next) return;
    if (own) for (const y of Seasons.years) Object.assign(next.plans[y], { level: own.level, xp: own.xp });        // a level read in the game is not replaced by that of a file
    replaceAll(next, T.imported);
  };

  /* language list */
  let at = 0;
  function openLang(on) {
    const list = $('langList'), b = $('langBtn');
    if (list.hidden === !on) return;
    list.hidden = !on; b.setAttribute('aria-expanded', on);
    if (on) { at = LANGS.indexOf(prefs.lang); mark(); list.focus(); }
  }
  function mark() { [...$('langList').children].forEach((li, i) => li.classList.toggle('at', i === at)); $('langList').setAttribute('aria-activedescendant', 'lang-' + LANGS[at]); }
  const refreshStairs = () => { for (const id of ['planStairs', 'weekStairs']) $(id).replaceChildren(); };
  function pickLang(k) {
    prefs.lang = k; openLang(false);
    // The address follows, or a reload would bring the old language back. The single-file copy has no pages to go to.
    if (location.protocol !== 'file:') { query.delete('lang'); path = LVL_PAGE(k, 'calculator/'); history.replaceState(null, '', usual() + (atProfile() ? '#stats' : location.hash)); }
    applyLanguage(); refreshStairs(); render(); $('langBtn').focus();
  }
  $('langBtn').onclick = () => openLang($('langList').hidden);
  $('langList').onkeydown = e => {
    const by = { ArrowDown: 2, ArrowUp: -2, ArrowRight: 1, ArrowLeft: -1, Home: -at, End: LANGS.length - 1 - at }[e.key];
    if (by !== undefined) { e.preventDefault(); at = (at + by + LANGS.length) % LANGS.length; mark(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickLang(LANGS[at]); }
    if (e.key === 'Escape') { openLang(false); $('langBtn').focus(); }
    if (e.key === 'Tab') openLang(false);
  };

  /* cookies */
  function consent(v) { store.set('consent', v); globalThis.LVL_ANALYTICS?.(v); const c = $('cookie'); c.classList.add('bye'); setTimeout(() => { c.hidden = true; c.classList.remove('bye'); }, 300); }
  $('cookieAgain').onclick = () => { $('cookie').hidden = false; $('cookie').querySelector('button').focus(); };

  /* ---------- theme ---------- */
  // The new theme opens from the button as a growing circle. Browsers without view transitions fade the colours instead.
  const isLight = () => document.documentElement.dataset.theme === 'light';
  function nameTheme() { const b = $('theme'), name = isLight() ? T.toDark : T.toLight; b.setAttribute('aria-label', name); b.title = name; }
  function setTheme(light) {
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    document.querySelector('meta[name="theme-color"]').content = light ? '#F9F6EF' : '#0B0E14';
    nameTheme();
  }
  let shifting = false;
  $('theme').onclick = e => {
    if (shifting) return;
    const root = document.documentElement, light = !isLight(), r = $('theme').getBoundingClientRect();
    store.set('theme', light ? 'light' : 'dark');
    if (calm.matches) return setTheme(light);
    if (!document.startViewTransition) {
      root.classList.add('fading'); void root.offsetWidth; setTheme(light);
      return void setTimeout(() => root.classList.remove('fading'), 500);
    }
    // A keyboard press has no pointer position, so the circle starts at the button itself.
    const x = e.detail ? e.clientX : r.left + r.width / 2, y = e.detail ? e.clientY : r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    shifting = true; root.classList.add('shifting');
    const move = document.startViewTransition(() => setTheme(light));
    move.ready.then(() => root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] },
      { duration: 650, easing: 'cubic-bezier(.5, 0, .15, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    move.finished.catch(() => {}).then(() => { shifting = false; root.classList.remove('shifting'); });
  };

  /* ---------- support ---------- */
  const SITE = 'https://lvlcs2.com', said = text => { $('supportSaid').textContent = text; };
  const siteLink = () => SITE + LVL_PAGE(prefs.lang);
  const openSupport = () => { said(''); $('support').showModal(); };
  $('cup').onclick = $('cupTop').onclick = $('supportAgain').onclick = openSupport;
  $('supportClose').onclick = () => $('support').close();
  $('support').onclick = e => { if (e.target === $('support')) $('support').close(); };     // a press on the dimmed page
  // An open dialog makes the rest of the page inert, so the old copy command has to work inside it.
  const copySite = async () => said(await copyText(siteLink(), $('support')) ? T.linkCopied : T.copyFail);
  $('copySite').onclick = copySite;
  $('shareSite').onclick = async () => {
    if (navigator.share) try { return await navigator.share({ title: 'LVL CS2', text: T.shareText, url: siteLink() }); } catch (e) { if (e.name === 'AbortError') return; }
    return copySite();
  };

  /* ---------- first visit ---------- */
  // Everything under the header waits while the questions are open; the header's own tools keep working.
  const behind = on => { for (const el of [document.querySelector('main'), document.querySelector('.tabs'), document.querySelector('.legal'), document.querySelector('.logo')]) el.inert = on; document.documentElement.classList.toggle('asking', on); };
  const ask = { level: 1, xp: 0 };
  function showAsk() {
    put($('wLevel'), ask.level); $('wLevelBar').value = ask.level; track($('wLevelBar'));
    const top = ask.level === 40; for (const el of [$('wXP'), $('wXPBar')]) el.disabled = top;
    put($('wXP'), top ? 0 : ask.xp); $('wXPBar').value = top ? 0 : ask.xp; track($('wXPBar'));
  }
  function openWelcome() {
    if (known) Object.assign(ask, { level: P().level, xp: P().xp });                      // someone who was here before confirms their own numbers
    $('welcome').hidden = false; behind(true); showAsk();
    // On a phone the keyboard would cover the questions. Nothing can take the focus before the page is shown.
    if (matchMedia('(pointer: fine)').matches) seen.then(() => { if (!$('welcome').hidden && document.activeElement === document.body) $('wLevel').focus({ preventScroll: true }); });
  }
  function closeWelcome() { store.set('welcome', 1); $('welcome').hidden = true; behind(false); save(); }
  for (const [id, key, lo, hi] of [['wLevel', 'level', 1, 40], ['wXP', 'xp', 0, C.LEVEL - 1]]) {
    const set = el => { const v = Math.trunc(el.valueAsNumber); if (Number.isFinite(v)) { ask[key] = Math.min(hi, Math.max(lo, v)); if (v > hi) el.value = hi; showAsk(); } };
    $(id).oninput = e => set(e.target); $(id + 'Bar').oninput = e => set(e.target);
    $(id).onfocus = e => e.target.select();
    $(id).onblur = () => { $(id).value = ask[key]; };
  }
  // The level belongs to the player, not to a season, so both plans start from it.
  function begin({ level, xp }) {
    for (const y of Seasons.years) Object.assign(plans[y], { level, xp: level === 40 ? 0 : xp });
    stats.tell({ level, xp: level === 40 ? 0 : xp }, true); closeWelcome(); render(); startTour();
  }
  $('welcomeForm').onsubmit = e => { e.preventDefault(); begin(ask); };
  $('welcomeSkip').onclick = () => { closeWelcome(); onward(); settle(); };

  /* the tour: three stops, once */
  const phone = matchMedia('(max-width: 900px)');
  const STOPS = [() => phone.matches ? $('rack').closest('.group') : document.querySelector('.setup'), () => document.querySelector('.verdict'), () => document.querySelector('.tabs')];
  function startTour() {
    if (tab !== 'calc') show('calc');
    touring = 0; $('tour').hidden = false; stop();
  }
  function fillTour() {
    const i = touring + 1;
    $('tourAt').innerHTML = digits(esc(t('tourStep', { n: i }))); $('tourTitle').textContent = T['tour' + i]; $('tourText').textContent = T['tour' + i + 'Text'];
    $('tourNext').firstChild.textContent = i === STOPS.length ? T.finish : T.next; $('tourSkip').hidden = i === STOPS.length;
    $$('.dots i', $('tourTip')).forEach((d, k) => d.classList.toggle('on', k === touring));
  }
  function stop() {
    fillTour();
    const el = STOPS[touring](), tip = $('tourTip');
    if (touring < 2) el.scrollIntoView({ block: phone.matches ? 'center' : 'nearest', behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' });
    aim(); tip.style.animation = 'none'; void tip.offsetWidth; tip.style.animation = '';
    $('tourTitle').focus({ preventScroll: true });
  }
  // The window sits under its part of the page, else over it, else beside it. Everything is measured against the tour's own
  // full-screen box, so the interface scale on large monitors cancels out.
  function aim() {
    if (touring < 0) return;
    const box = $('tour'), o = box.getBoundingClientRect(), k = o.width / box.offsetWidth, W = box.offsetWidth, H = box.offsetHeight, r = STOPS[touring]().getBoundingClientRect(), tip = $('tourTip'), pad = 8, edge = 12, gap = 14;
    const left = Math.max(2, (r.left - o.left) / k - pad), top = Math.max(2, (r.top - o.top) / k - pad), right = Math.min(W - 2, (r.right - o.left) / k + pad), bottom = Math.min(H - 2, (r.bottom - o.top) / k + pad), w = tip.offsetWidth, h = tip.offsetHeight;
    Object.assign($('tourSpot').style, { left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px' });
    const mid = (left + right - w) / 2, high = Math.max(top, edge) + 24;
    const [x, y] = bottom + gap + h + edge <= H ? [mid, bottom + gap] : top - gap - h >= edge ? [mid, top - gap - h] : right + gap + w + edge <= W ? [right + gap, high] : left - gap - w >= edge ? [left - gap - w, high] : [mid, H - h - edge];
    Object.assign(tip.style, { left: Math.max(edge, Math.min(W - w - edge, x)) + 'px', top: Math.max(edge, Math.min(H - h - edge, y)) + 'px' });
  }
  function endTour() { if (touring < 0) return; touring = -1; $('tour').hidden = true; scrollTo({ top: 0, behavior: 'instant' }); onward(); settle(); }
  $('tourNext').onclick = () => { if (touring + 1 < STOPS.length) { touring++; stop(); } else endTour(); };
  $('tourSkip').onclick = endTour;
  $('tourAgain').onclick = startTour;
  $('tour').onkeydown = e => {
    if (e.key === 'Escape') return endTour();
    if (e.key !== 'Tab') return;
    const list = [$('tourNext'), $('tourSkip')].filter(b => !b.hidden), i = list.indexOf(document.activeElement);
    e.preventDefault(); list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
  };
  for (const k of ['scroll', 'resize']) addEventListener(k, aim, { passive: true });
  // The page is the player's now: the cookie card shows if it was never answered.
  function settle() {
    if (!store.get('consent')) setTimeout(() => { if (touring < 0) $('cookie').hidden = false; }, 1200);
  }

  /* light follows the pointer */
  $('arena').addEventListener('pointermove', e => {
    if (!stage || e.pointerType === 'touch') return;
    const r = $('medal').getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v));
    stage.light(k((e.clientX - r.left - r.width / 2) / r.width), k(-(e.clientY - r.top - r.height / 2) / r.height));
  });
  $('arena').addEventListener('pointerleave', () => { if (stage) stage.light(0, 0); });
  for (const [k, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) $('endBar').addEventListener(k, () => $('line').classList.toggle('dragging', on));

  /* ---------- start ---------- */
  // A faint grain keeps the long dark gradients from banding.
  (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; }
    g.putImageData(d, 0, 0); document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL() + ')');
  })();
  if (!Array.isArray(log)) log = sampleLog();
  buildRows(); applyLanguage(); show(tab);
  // The page was held back until now. It waits a moment more for its own fonts, so no line moves once it is seen.
  const letters = prefs.lang === 'ar' ? 'Aa0ب' : 'Aa0', faces = ['40px LVL', '16px "LVL Text"', ...(prefs.lang === 'ru' ? [] : ['400 14px Kufi'])];      // Russian is set in the fonts of the device
  Promise.race([Promise.all(faces.map(f => document.fonts.load(f, letters))), new Promise(r => setTimeout(r, 400))]).catch(() => {}).then(() => {
    document.documentElement.classList.remove('wait'); requestAnimationFrame(() => setTimeout(reveal));
  });
  addEventListener('hashchange', () => { if (named() !== tab) show(named()); });
  // Back from the Service Medal page, where the language, the theme or the plan may have changed.
  addEventListener('pageshow', e => { const kept = store.get('state'); if (e.persisted && (kept && JSON.stringify(kept) !== JSON.stringify(record()) || (store.get('theme') || 'dark') !== document.documentElement.dataset.theme)) location.reload(); });
  addEventListener('resize', () => { if (tab === 'card') renderCard(); else if (tab === 'week') renderTracker(); });
  // Digit widths measured before the numerals arrived belong to another font.
  document.fonts.ready.then(() => {
    for (const face in widths) delete widths[face];
    for (const el of $$('.odo')) { const text = el.shown; el.shown = null; spin(el, text, true, true); }
    fit($('big')); fit($('sBig')); fit($('weekXP'));
  });
  new IntersectionObserver(([e]) => { away = !e.isIntersecting; renderMini(); }, { rootMargin: '-58px 0px 0px 0px' }).observe(document.querySelector('.verdict'));
  (function beat() { tick(); chip(); setTimeout(beat, 1000 - now() % 1000 + 8); })();        // on the second, so none is skipped
  setInterval(() => { if (tab === 'week' && !document.hidden) renderTracker(); }, 30000);
  // The site's mission.json, read on load and again when the page comes back after a quarter of an hour.
  let missionAt = -Infinity;
  async function loadMission() {
    if (!/^https?:$/.test(location.protocol) || document.hidden || Date.now() - missionAt < 15 * 6e4) return;
    missionAt = Date.now();
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch('/mission.json', { cache: 'no-store', mode: 'same-origin', credentials: 'omit', signal: stop.signal });
      const data = r.ok ? await r.json() : null;
      if (isObject(data) && JSON.stringify(data) !== JSON.stringify(MISSION)) { MISSION = data; render(); }
    } catch { /* The built-in copy stays: the plan, the timer and saved progress do not need it. */ } finally { clearTimeout(timer); }
  }
  loadMission();
  if (gone) toast(t('over', { y: gone }));
  document.addEventListener('visibilitychange', loadMission);
  // The own account is read when the page opens, when it comes back into view, and every ten minutes while it is looked at.
  stats.sync(); document.addEventListener('visibilitychange', () => stats.sync()); setInterval(() => stats.sync(), 10 * 6e4);
  // A choice made on the earlier site counts here, so nobody is asked twice.
  try {
    const was = localStorage.getItem('lvlcs2.analytics.' + document.querySelector('meta[name="google-analytics-id"]')?.content);
    if (!store.get('consent') && (was === 'allow' || was === 'decline')) store.set('consent', was === 'allow' ? 'all' : 'min');
  } catch { /* storage blocked: the banner asks */ }
  // The two questions come first, then the short tour, and the cookie card only once both are out of the way.
  // Someone who answered at the end of the Service Medal page (it leaves a 2 here) goes straight to the tour.
  if (shared && store.get('welcome') === 2) begin(P()); else if (store.get('welcome') !== 1 && !shared && tab !== 'stats' && !stats.own()) openWelcome(); else settle();
  if (guest) toast(T.guestPlan, T.guestBack, () => { if (guest) goHome(); applyLanguage(); render(); }, 15000);
  document.fonts.ready.then(() => { aim(); if (tab === 'card') renderCard(); });
})();
