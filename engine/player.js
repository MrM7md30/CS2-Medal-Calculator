/* A player's public account, as the server hands it over (/api/player/…): who was asked for, what of the answer is kept,
   what this week's matches gave, and the level that follows. Nothing here changes the XP model: every figure goes through calculator.js. */
(function (root) {
  'use strict';
  const C = typeof module === 'object' && module.exports ? require('./calculator') : root.MedalCalc;
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const text = (v, most) => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim()].slice(0, most).join('') : '';      // counted in letters, so none is cut in half
  const picture = v => typeof v === 'string' && /^\/api\/[\w/-]+(?:\.\w+)?$/.test(v) ? v : null;      // pictures come from this site only
  const PLAYED = ['premier', 'competitive', 'wingman'], rated = v => whole(v, 100, 60000), DAY = 864e5, WEEK = 7 * DAY;

  // A SteamID64, or a link that holds one: of any page of the profile on Steam, of this site, of csxp.gg or Leetify. Or a link with the name the player
  // chose for it on Steam. Returns the path the server is asked with, or null.
  function who(typed) {
    const s = String(typed || '').trim(), id = s.match(/^(?:[^\s?#]*\/)?(7656119\d{10})(?:[/?#]\S*)?$/), name = s.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/id\/([\w-]{2,32})(?:[/?#]\S*)?$/i) || s.match(/^id\/([\w-]{2,32})\/*$/);
    return id ? 'id/' + id[1] : name ? 'name/' + name[1] : null;
  }

  // Anything else is a name to look for, as long as it is no address. The players found are checked like every other answer.
  function name(typed) {
    const s = text(typed, 200).replace(/\p{C}/gu, ''), size = [...s].length;
    return size >= 2 && size <= 32 && /[\p{L}\p{N}]/u.test(s) && !/^https?:|steamcommunity\.com|^(?:id|profiles)\//i.test(s) ? 'find/' + encodeURIComponent(s) : null;
  }
  const found = raw => !raw || !Array.isArray(raw.found) ? null : { more: raw.more === true, list: raw.found.filter(x => x && /^7656119\d{10}$/.test(x.id)).slice(0, 8)
    .map(x => ({ id: x.id, name: text(x.name, 32) || x.id, custom: /^[\w-]{2,32}$/.test(x.custom) ? x.custom : null, avatar: picture(x.avatar) })) };

  // Every value is checked on the way in. No medals (null) means the inventory is closed, no matches (null) that they cannot be
  // read now. A level comes with the time csxp.gg read it in the game (`read`), and is nothing without it. `service` is the medal it saw then.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || !/^7656119\d{10}$/.test(raw.id)) return null;
    const medals = raw.medals && typeof raw.medals === 'object' ? {} : null, list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
    for (const [year, m] of Object.entries(raw.medals || {})) if (/^20\d\d$/.test(year) && whole(m?.tier, 1, 6)) medals[year] = { tier: m.tier, at: whole(m.at, 1, 1e14) ? m.at : null };
    const level = whole(raw.level, 1, 40) && whole(raw.xp, 0, C.LEVEL - 1) && whole(raw.read, 1, 1e14) ? raw.level : null, service = raw.service;
    const matches = !Array.isArray(raw.matches) ? null : list(raw.matches).filter(m => whole(m.at, 1, 1e14) && PLAYED.includes(m.mode) && whole(m.won, 0, 60) && whole(m.lost, 0, 60))
      .map(m => ({ at: m.at, mode: m.mode, map: text(m.map, 24), won: m.won, lost: m.lost, ...(m.mode === 'premier' && rated(m.rating) ? { rating: m.rating } : {}) })).sort((a, b) => b.at - a.at).slice(0, 200);
    return {
      id: raw.id, name: text(raw.name, 32) || raw.id, avatar: picture(raw.avatar), since: whole(raw.since, 2003, 2100) ? raw.since : null,
      updated: whole(raw.updated, 1, 1e14) ? raw.updated : null, level, xp: level === null ? null : level === 40 ? 0 : raw.xp, read: level === null ? null : raw.read, medals, matches,
      service: whole(service?.year, 2015, 2100) && whole(service.tier, 0, 6) ? { year: service.year, tier: service.tier } : null,
      vac: typeof raw.vac === 'boolean' ? raw.vac : null, gameBans: whole(raw.gameBans, 0, 999) ? raw.gameBans : null, banned: whole(raw.banned, 1, 1e14) ? raw.banned : null, streak: whole(raw.streak, 1, 999) ? raw.streak : 0, rating: rated(raw.rating) ? raw.rating : null, closed: raw.closed === true,
      shelf: list(raw.shelf).map(x => ({ name: text(x.name, 80), image: picture(x.image) })).filter(x => x.name && x.image).slice(0, 600)
    };
  }

  // A game ban on Steam can be from any game. One in CS keeps the account off Valve's servers for good, so whoever has played there or earned
  // service medals since the last ban has none in CS. One medal alone could have been taken with XP from before; for a second, all of it is new.
  function elsewhere(p) {
    if (!p.gameBans || !p.banned || p.vac !== false) return false;
    const year = new Date(p.banned).getUTCFullYear(), since = Object.entries(p.medals || {}).reduce((sum, [y, m]) => sum + (+y > year ? m.tier : 0), 0);
    return since > 1 || (p.matches || []).some(m => m.at > p.banned + 864e5);
  }

  // The game names its medals, coins and pins in English, and the name says what each is. In the order they are shown.
  const KINDS = [['service', /Service Medal$/], ['premier', /^Premier Season/], ['genuine', /^Genuine .*Pin$/], ['pin', /Pin$/], ['operation', /Operation|Challenge Coin/], ['trophy', /champion|finalist/i],
    ['badge', /Veteran|Birthday|Badge$/], ['map', /\bMap\b/], ['major', /\b20\d\d\b/], ['badge', /./]];
  const SHOWN = ['service', 'premier', 'major', 'operation', 'trophy', 'pin', 'genuine', 'map', 'badge'];
  function kinds(shelf) {
    const by = new Map(SHOWN.map(k => [k, []]));
    for (const x of shelf) by.get(KINDS.find(k => k[1].test(x.name))[0]).push(x);
    const year = x => +(x.name.match(/\b20\d\d\b/) || [0])[0];
    return SHOWN.map(kind => ({ kind, items: by.get(kind).sort((a, b) => year(b) - year(a)) })).filter(g => g.items.length);
  }

  // What there is to collect, by the names the game gives. A new season, Major or operation is added here; until then it still counts for whoever holds it.
  const HALF_LIFE = ['City 17', 'Combine Helmet', 'Black Mesa', 'CMB', 'Copper Lambda', 'Lambda', 'Health', 'Headcrab Glyph', 'Vortigaunt', 'Sustenance!', 'Civil Protection'];
  const GENUINE = ['Alyx', 'Brigadier General', 'Howl', 'Hydra', 'Aces High', 'Easy Peasy', 'Wildfire', 'Inferno 2', 'Death Sentence', 'Welcome to the Clutch', 'Canals', 'Guardian 3', 'Chroma', 'Valeria Phoenix', 'Cache', 'Bloodhound', 'Overpass',
    'Cobblestone', 'Office', 'Phoenix', 'Baggage', 'Bravo', 'Guardian 2', 'Tactics', 'Guardian', 'Train', 'Nuke', 'Militia', 'Victory', 'Italy', 'Inferno', 'Mirage', 'Guardian Elite', 'Dust II'];
  const LISTS = {
    premier: ['Season Four', 'Season Three', 'Season Two', 'Season One'],
    major: ['Singapore 2026', 'Cologne 2026', 'Budapest 2025', 'Austin 2025', 'Shanghai 2024', 'Copenhagen 2024', 'Paris 2023', 'Rio 2022', 'Antwerp 2022', 'Stockholm 2021', 'Berlin 2019', 'Katowice 2019', 'London 2018', 'Boston 2018', 'Krakow 2017', 'Atlanta 2017',
      'Cologne 2016', 'Cologne 2016 Fantasy', 'Columbus 2016', 'Columbus 2016 Fantasy', 'Cluj-Napoca 2015', 'Cluj-Napoca 2015 Fantasy', 'Cologne 2015', 'Katowice 2015', 'DreamHack 2014', 'Cologne 2014'],
    operation: ['Riptide', 'Broken Fang', 'Shattered Web', 'Hydra', 'Wildfire', 'Bloodhound', 'Vanguard', 'Breakout', 'Phoenix', 'Bravo', 'Payback'],
    pin: [...GENUINE, ...HALF_LIFE], genuine: GENUINE,
    badge: ['Global Offensive Badge', '10 Year Birthday Coin', 'Loyalty Badge', '10 Year Veteran Coin', '5 Year Veteran Coin']
  };
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const SAYS = {
    service: (name, x) => name.startsWith(x + ' '), premier: (name, x) => name.includes(x + ' '), operation: (name, x) => name.includes('Operation ' + x + ' '), badge: (name, x) => name === x,
    major: (name, x) => name.includes(x.replace(' Fantasy', '')) && /Fantasy/.test(name) === x.endsWith('Fantasy'), pin: (name, x) => name === x + ' Pin', genuine: (name, x) => name === 'Genuine ' + x + ' Pin'
  };
  // The picture of a badge to collect, in assets/badges: kind and name. A genuine pin looks like the plain one.
  const art = (kind, x) => (kind === 'genuine' ? 'pin' : kind) + '-' + x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.webp';
  // Of every group with a known end: how many are held, of how many, and which are not. `year` is the year now, whose service medal can still be earned,
  // and `season` the Premier season that has ended since the list was written: its medal is out.
  function tally(shelf, year, season) {
    const held = new Map(kinds(shelf).map(g => [g.kind, [...new Set(g.items.map(x => plain(x.name)))]])), out = { have: 0, total: 0, by: {} };
    for (const kind of SHOWN) {
      const list = kind === 'service' ? Array.from({ length: Math.max(0, year - 2015) }, (_, i) => String(year - 1 - i)) : kind === 'premier' && season ? [...new Set([season, ...LISTS.premier])] : LISTS[kind]; if (!list) continue;
      const names = held.get(kind) || [], missing = list.filter(x => !names.some(name => SAYS[kind](name, x))), more = names.filter(name => !list.some(x => SAYS[kind](name, x))).length;
      const g = out.by[kind] = { have: list.length - missing.length + more, total: list.length + more, missing };
      out.have += g.have; out.total += g.total;
    }
    return out;
  }

  // Two players side by side. No streak can also mean that csxp.gg has not seen one. A figure that is not known on one side gives nobody a point, and one that neither has is left out.
  // `weeks` is the XP of the week of both, counted the same way, or null where nobody knows it.
  function versus(a, b, weeks) {
    const read = (p, week) => {
      const s = sum(p.matches || [], 0, 0), open = p.medals !== null, played = s.count > 0;
      return { rounds: played ? Math.round(s.average * 100) / 100 : null, share: played ? Math.round(s.share * 100) : null, week: week === null ? null : Math.round(week), streak: p.streak || null,
        service: open ? kinds(p.shelf).find(g => g.kind === 'service')?.items.length || 0 : null, all: open ? p.shelf.length : null };
    };
    const x = read(a, weeks[0]), y = read(b, weeks[1]), rows = ['rounds', 'share', 'week', 'streak', 'service', 'all'].map(key => ({ key, a: x[key], b: y[key] })).filter(r => r.a !== null || r.b !== null);
    const known = rows.filter(r => r.a !== null && r.b !== null);
    return { rows, a: known.filter(r => r.a > r.b).length, b: known.filter(r => r.b > r.a).length };
  }

  // What the matches of one week gave, each at its place in the week. Newest first, as they came in.
  function oneWeek(matches) {
    const out = []; let xp = 0;
    for (const m of [...matches].reverse()) {
      const rate = C.weeklyProgress(xp).rate, gain = C.nextXP({ ...C.MODES.find(x => x.key === m.mode), value: m.won }, xp);
      out.unshift({ ...m, gain, rate }); xp += gain;
    }
    return { week: out, xp };
  }
  // Average rounds won and the share of matches won, both without Wingman, whose matches are shorter, and this week with its XP.
  function sum(matches, from, now) {
    const long = matches.filter(m => m.mode !== 'wingman'), won = long.filter(m => m.won > m.lost).length, rounds = long.reduce((s, m) => s + m.won, 0);
    return { count: long.length, average: long.length ? rounds / long.length : 0, share: long.length ? won / long.length : 0, ...oneWeek(matches.filter(m => m.at >= from && m.at <= now)) };
  }
  // The XP of all matches after a moment. `from` is the start of the week that runs: the multiplier starts again with each.
  function gained(matches, since, from, now) {
    const weeks = new Map();
    for (const m of matches) if (m.at <= now) { const k = m.at >= from ? from : C.matchWeek(m.at).from; weeks.set(k, [...weeks.get(k) || [], m]); }
    let xp = 0;
    for (const list of weeks.values()) if (list[0].at > since) for (const m of oneWeek(list).week) if (m.at > since) xp += m.gain;
    return xp;
  }

  // The matches of the visitor's own account, put into the week they log by hand. `log` holds { t, key, value, xp, rate } and, for a match
  // of the account, its time as `m`. A match logged by hand is known again by its mode, its rounds and its time, and is not counted twice.
  // Only what was played after `since` still raises the level: what the player wrote down then had the rest in it. `seen` keeps out what was removed.
  // A match often gets written down hours later, and by then the week may have turned. Once the account shows a later match, its list is complete up to
  // there: an entry of this week with no match of its own is the nearest one before it with the same mode and rounds, and goes to when that was played.
  function settle(log, matches, from, moved) {
    const taken = new Set(log.map(e => e.m).filter(Boolean)), last = Math.max(0, ...matches.map(m => m.at));
    return log.map(e => {
      if (e.m || e.t < from || e.t >= last || e.value === null) return e;
      const m = matches.filter(m => m.mode === e.key && m.won === e.value && !taken.has(m.at) && m.at < e.t + 6e5 && m.at > e.t - 48 * 36e5).sort((a, b) => b.at - a.at)[0]; if (!m) return e;
      taken.add(m.at); return pair(e, m, from, log, moved);
    });
  }
  // What was logged by hand keeps its time, unless the match was played in an earlier week: then it goes to when that was. `moved` holds the time it had.
  function pair(e, m, from, log, moved) {
    if (e.t < from || m.at >= from) return { ...e, m: m.at };
    let t = m.at; while (moved.has(t) || log.some(x => x.t === t)) t++;
    moved.set(t, e.t); return { ...e, t, m: m.at };
  }
  // csxp.gg reads level and XP in the game far sooner than a match gets into the list, so the week is measured by its readings. What is kept of them:
  // { w: the week of the last one, level, xp, read, since: from when on they cover the week, gain: the XP between then and the last one }.
  // Only what is sure to be of this week is in it: when nobody read around the reset, it begins with the first reading after it, and `more` is what came
  // between the two readings next to the reset, of which nobody can tell the week.
  const height = x => (x.level - 1) * C.LEVEL + (x.level === 40 ? 0 : x.xp);
  // Up from one reading to the next. Lower than before means a service medal was taken in between, at the top.
  const climb = (a, b) => { const up = height(b) - height(a); return up >= 0 ? up : C.MEDAL + up <= C.MAX_WEEK_XP ? C.MEDAL + up : 0; };
  // Returns what is known after this answer, or undefined when the readings since the reset are needed for it (`rows`, from /api/week/…).
  function measure(last, player, at, rows) {
    if (!player.level || last && player.read <= last.read) return last || null;
    const week = C.matchWeek(player.read), { from } = week, now = { w: week.id, level: player.level, xp: player.xp, read: player.read };
    if (last?.w === now.w) return { ...now, since: last.since, gain: last.gain + climb(last, now), ...(last.more ? { more: last.more } : {}) };
    if (last && height(last) === height(now)) return { ...now, since: from, gain: 0 };
    if (at >= week.next) return { ...now, since: now.read, gain: 0 };                    // read in a week that is over: only its height is of use
    if (!rows) return undefined;
    const list = rows.filter(x => x.from < now.read), before = list.filter(x => x.from < from).at(-1), after = [...list.filter(x => x.from >= from), { ...now, from: now.read }];
    const sure = before && (before.until >= from || height(before) === height(after[0])); let had = sure ? before : after[0], gain = 0;
    for (const x of after) { gain += climb(had, x); had = x; }
    const more = before && !sure && before.until > from - WEEK ? Math.min(C.MAX_WEEK_XP, climb(before, after[0])) : 0;
    return { ...now, since: sure ? from : after[0].from, gain, ...(more ? { more } : {}) };
  }
  const rows = raw => !Array.isArray(raw?.rows) ? null : raw.rows.filter(x => Array.isArray(x) && whole(x[0], 1, 1e14) && whole(x[1], x[0], 1e14) && whole(x[2], 1, 40) && whole(x[3], 0, C.LEVEL - 1))
    .map(([from, until, level, xp]) => ({ from, until, level, xp })).sort((a, b) => a.from - b.from);
  // The week of a player who is looked at, for whom nothing is kept. `by` says what stands behind it: 'read' when csxp.gg read the level this week, then every
  // mode and the mission are in it, with the matches no reading covers on top; 'play' when only the matches tell it; 'wait' while the readings since the
  // reset are asked for (`rows` is undefined), and 'fail' when they did not come (null). `xp` is null when nobody knows it. Up to `more` XP can be of this week too, and with `from` nothing is known of what lies before it.
  function theirs(player, at, rows) {
    const week = C.matchWeek(at), start = week.from, s = sum(player.matches || [], start, at), w = measure(null, player, at, rows), told = player.matches?.length ? s.xp : null;
    if (w === undefined) return rows === null ? { ...s, by: 'fail', xp: told } : { ...s, by: 'wait', xp: null };
    if (w?.w !== week.id) return { ...s, by: told === null ? null : 'play', xp: told };
    const of = test => s.week.reduce((xp, m) => xp + (test(m.at) ? m.gain : 0), 0), early = of(t => t < w.since);
    return { ...s, by: 'read', xp: w.gain + early + of(t => t > w.read), more: Math.max(0, (w.more || 0) - early), ...(w.since > start && !w.more ? { from: w.since } : {}) };
  }
  // The XP of the week that was read but is in no match of the log yet. `paid` is what the mission gave: it does not count towards XP Overload.
  // An entry marked `read` was logged by hand when the reading already had it.
  // Below 0 the log, which holds estimates, has more than was read.
  function gap(week, id, log, paid = 0) {
    if (week?.w !== id) return 0;
    const { from, next } = C.matchWeek(week.read), listed = log.reduce((s, e) => { const at = e.m || e.t; return s + (!e.demo && e.t >= from && e.t < next && (e.read || at >= week.since && at <= week.read) ? e.xp : 0); }, 0);
    return week.gain - paid - listed;
  }
  const unlisted = (...known) => Math.max(0, gap(...known));
  // The same for what nobody can tell the week of: what the log has from before the first reading of the week is part of it, and so is what the mission gave by then (`early`).
  const unsure = (week, id, log, early = 0) => week?.w !== id || !week.more ? 0 : Math.max(0, week.more - early - log.reduce((s, e) => s + (!e.demo && e.t >= C.matchWeek(week.read).from && (e.m || e.t) < week.since ? e.xp : 0), 0));
  // What was put in by hand, as { t, xp }, while a reading was on its way: as far as that reading holds more XP than the log explains, it has it already. One reaches the page within two hours.
  const caught = (spare, read, list) => list.filter(x => x.t > read && x.t <= read + 72e5).sort((a, b) => a.t - b.t).filter(x => spare >= x.xp * .9 && ((spare -= x.xp), true));
  const cleanWeek = x => x && typeof x === 'object' && dayOf(x.w) > 0 && whole(x.level, 1, 40) && whole(x.xp, 0, C.LEVEL - 1) && whole(x.read, 1, 1e14) && whole(x.since, 1, x.read) && whole(x.gain, 0, 1e6)
    ? { w: x.w, level: x.level, xp: x.xp, read: x.read, since: x.since, gain: x.gain, ...(whole(x.more, 1, C.MAX_WEEK_XP) ? { more: x.more } : {}) } : null;

  function follow({ log, matches, since, seen, from, now, week, paid }) {
    const moved = new Map(), out = settle(log.filter(e => !e.demo), matches, from, moved), done = new Set([...seen, ...out.map(e => e.m).filter(Boolean)]), added = [];
    const start = t => t >= from ? from : C.matchWeek(t).from;
    for (const m of [...matches].sort((a, b) => a.at - b.at)) {
      if (done.has(m.at) || m.at > now) continue;
      done.add(m.at);
      if (m.at <= since && m.at < from) continue;
      const twins = out.filter(e => !e.m && e.key === m.mode && (e.value === null || e.value === m.won) && e.t > m.at - 6e5 && e.t < m.at + 12 * 36e5).sort((a, b) => a.t - b.t);
      if (twins.length) { out[out.indexOf(twins[0])] = pair(twins[0], m, from, out, moved); continue; }
      const monday = start(m.at), more = week && m.at > week.read && monday === from ? unlisted(week, C.matchWeek(now).id, out, paid) : 0, had = C.weekBalance(out.filter(e => e.t >= monday && e.t < m.at).reduce((s, e) => s + e.xp, more));
      const xp = C.nextXP({ ...C.MODES.find(x => x.key === m.mode), value: m.won }, had); if (xp < 1) continue;
      let t = m.at; while (out.some(e => e.t === t)) t++;
      const e = { t, key: m.mode, value: m.won, xp, rate: C.weeklyProgress(had).rate, m: m.at };
      out.push(e); added.push({ entry: e, counts: m.at > since });
    }
    const oldest = matches.length ? Math.min(...matches.map(m => m.at)) : 0;                // an answer without matches says nothing about what was removed
    return { log: out.sort((a, b) => a.t - b.t), added, moved, seen: [...done].filter(at => at >= oldest).sort((a, b) => a - b) };
  }
  // When each goal of a week's mission was reached, as far as the account's matches show it. Deathmatch is not among them.
  const spot = s => s.toLowerCase().replace(/\bii\b/, '2').replace(/[^a-z0-9]/g, '');
  function goals(mission, matches, from, now) {
    const count = { roundWins: m => m.won, matchWins: m => +(m.won > m.lost) }[mission?.objective], out = []; let sum = 0;
    if (!count) return out;
    for (const m of [...matches].sort((a, b) => a.at - b.at)) {
      if (m.at < from || m.at > now || C.MODES.find(x => x.key === m.mode).name !== mission.mode || mission.map && spot(mission.map) !== spot(m.map)) continue;
      sum += count(m); while (out.length < mission.goals.length && sum >= mission.goals[out.length]) out.push(m.at);
    }
    return out;
  }

  // The missions of the last eight weeks that the visitor did not look in for. `done` holds how many goals of a week are counted already, by its
  // first day; `quest` is the mission the visitor saw last. A week without an entry counts as far as the matches in `seen` go, because those were
  // counted when they came in. A mission nobody has written down yet is counted once it is known. Goals reached before the level was given are in it.
  function missed({ missionOf, matches, seen, done = {}, quest, since, from }) {
    const out = {}, paid = [], known = new Set(seen);
    for (let k = 8; k > 0; k--) {
      const day = from - k * WEEK + DAY, w = C.matchWeek(day), start = C.matchWeek(day - WEEK).next; if (w.next <= since) continue;
      const mission = missionOf(w.id), upTo = list => goals(mission, list, start, w.next - 1);
      const had = Math.max(done[w.id] ?? upTo(matches.filter(m => known.has(m.at))).length, quest?.week === w.id ? Math.max(quest.done, quest.auto || 0) : 0), times = upTo(matches);
      for (let i = had; i < times.length; i++) if (times[i] > since) paid.push({ week: w.id, at: times[i], xp: mission.payouts[i] });
      out[w.id] = Math.max(had, times.length);
    }
    return { done: out, paid };
  }

  // What the player wrote down: { id, level, xp, at, year, tier }. With `seen`, the matches already counted, the level is kept up to date by
  // follow(). `rounds` is the average the plan last took from the account, `quests` the mission goals counted in the last weeks, `medal` the day
  // of the newest service medal the level already stands after, `read` the reading of csxp.gg it was last taken from, `week` what the readings say of the week.
  function own(raw, id) {
    const more = raw && Array.isArray(raw.seen) ? { seen: raw.seen.filter(x => whole(x, 1, 1e14)).slice(-400) } : {};
    if (raw && typeof raw.rounds === 'number' && raw.rounds >= 1 && raw.rounds <= 16) more.rounds = raw.rounds;
    if (raw && whole(raw.medal, 0, 1e14)) more.medal = raw.medal;
    if (raw && whole(raw.read, 1, 1e14)) more.read = raw.read;
    const week = raw && cleanWeek(raw.week); if (week) more.week = week;
    if (raw && raw.quests && typeof raw.quests === 'object') more.quests = Object.fromEntries(Object.entries(raw.quests).filter(([w, n]) => /^20\d\d-\d\d-\d\d$/.test(w) && whole(n, 0, 6)).sort().slice(-9));
    return raw && typeof raw === 'object' && raw.id === id && whole(raw.level, 1, 40) && whole(raw.xp, 0, C.LEVEL - 1) && whole(raw.at, 1, 1e14) && whole(raw.year, 2000, 2100) && whole(raw.tier, 0, 6)
      ? { id, level: raw.level, xp: raw.level === 40 ? 0 : raw.xp, at: raw.at, year: raw.year, tier: raw.tier, ...more } : null;
  }
  // The level csxp.gg read in the game counts as if the player had written it down at that moment. Null when there is none, or when what is
  // known is as new: each reading is taken once.
  const reading = (player, told) => player.level && !(told && player.read <= Math.max(told.at, told.read || 0)) ? { level: player.level, xp: player.xp, at: player.read, read: player.read } : null;
  // Level and XP now: what was read or written down last and the matches after it. Null: the player has
  // to say it once. Matches alone are never enough: missions and the other modes are not among them, and a player who was asked had
  // twice the XP they gave. What was written before a newer service medal is over, because taking one starts again at level 1.
  const newest = player => Math.max(0, ...Object.values(player.medals || {}).map(m => m.at || 0));               // Steam gives the day only
  function place(player, told, from, now) {
    const issued = newest(player); told = reading(player, told) || told;
    if (!told || issued && told.medal !== issued && told.at < issued + DAY && !(told.at >= issued && told.level < 40)) return null;
    const all = Math.min(C.MEDAL, Math.round((told.level - 1) * C.LEVEL + told.xp + (player.matches && !told.seen ? gained(player.matches, told.at, from, now) : 0)));
    return { level: Math.floor(all / C.LEVEL) + 1, xp: all % C.LEVEL, by: told.read === told.at ? 'read' : 'told', since: told.at };
  }
  // A service medal taken after the level was written down: the game starts again at level 1, so the level does too, with the matches of the
  // days after it. Null when there is none, or when the player has written the level down since. On the day of the medal itself the level
  // tells: nobody climbs twenty levels in what is left of it.
  function restart(player, told, from, now) {
    const issued = newest(player);
    if (!issued || !told?.seen || told.medal >= issued || told.at >= issued + DAY || told.at >= issued && !(told.medal !== undefined && told.level >= 20)) return null;
    const all = Math.min(C.MEDAL, Math.round(gained(player.matches || [], issued + DAY - 1, from, now)));
    return { level: Math.floor(all / C.LEVEL) + 1, xp: all % C.LEVEL, medal: issued };
  }
  // Where the player stood at the end of each week: { w: its first day, tier, level, xp }, oldest first. The week that runs is written again
  // with every change, so it ends as it was seen last. Nothing is made up: a week nobody looked in stands as the one before it.
  const dayOf = w => /^20\d\d-\d\d-\d\d$/.test(w) ? Date.parse(w + 'T00:00:00Z') : NaN;
  const cleanTrail = raw => [...new Map((Array.isArray(raw) ? raw : []).filter(x => x && dayOf(x.w) > 0 && whole(x.tier, 0, 6) && whole(x.level, 1, 40) && whole(x.xp, 0, C.LEVEL - 1))
    .map(x => [x.w, { w: x.w, tier: x.tier, level: x.level, xp: x.level === 40 ? 0 : x.xp }])).values()].sort((a, b) => dayOf(a.w) - dayOf(b.w)).slice(-120);
  const mark = (trail, point) => cleanTrail([...trail.filter(x => x.w !== point.w), point]);
  const stood = x => x.tier * C.MEDAL + (x.level - 1) * C.LEVEL + x.xp;
  function weeks(trail, now, most) {
    const out = [];
    for (let i = 0, at = dayOf(trail[0]?.w), last = null; at <= dayOf(now) && out.length < 600; at += WEEK) {
      while (trail[i] && dayOf(trail[i].w) <= at) last = trail[i++];
      const w = new Date(at).toISOString().slice(0, 10), before = out.at(-1);
      out.push({ ...last, w, seen: last.w === w, way: (stood(last) - last.tier * C.MEDAL) / C.MEDAL, gain: before ? Math.max(0, stood(last) - stood(before)) : null });
    }
    return out.slice(-most);
  }
  const tier = (player, told, year) => player.medals ? player.medals[year]?.tier || 0 : Math.max(player.service?.year === year ? player.service.tier : 0, told?.year === year ? told.tier : 0);
  // Matches of an average until the weekly threshold.
  const toCap = (xp, base) => xp >= C.WEEK_CAP || !(base > 0) ? 0 : Math.ceil((C.toBase(C.WEEK_CAP) - C.toBase(xp)) / base - 1e-9);

  const api = { who, name, found, clean, elsewhere, measure, rows, theirs, gap, unlisted, unsure, caught, kinds, tally, art, versus, sum, gained, follow, goals, missed, own, reading, place, newest, restart, tier, toCap, cleanTrail, mark, weeks };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MedalPlayer = api;
})(globalThis);
