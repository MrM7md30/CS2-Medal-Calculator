/* A player's public account, as the server hands it over (/api/player/…): who was asked for, what of the answer is kept,
   what this week's matches gave, and the level that follows. Nothing here changes the XP model: every figure goes through calculator.js. */
(function (root) {
  'use strict';
  const C = typeof module === 'object' && module.exports ? require('./calculator') : root.MedalCalc;
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const text = (v, most) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, most) : '';
  const picture = v => typeof v === 'string' && /^\/api\/[\w/-]+(?:\.\w+)?$/.test(v) ? v : null;      // pictures come from this site only
  const PLAYED = ['premier', 'competitive', 'wingman'], DAY = 864e5, WEEK = 7 * DAY;

  // A SteamID64 or a profile link. Returns the path the server is asked with, or null.
  function who(typed) {
    const s = String(typed || '').trim().replace(/^https?:\/\//i, '').replace(/^(?:www\.)?steamcommunity\.com\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    const id = s.match(/^(?:profiles\/)?(7656119\d{10})$/), name = s.match(/^id\/([\w-]{2,32})$/);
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
  // read now. A level is there only if the server has one: today it has not, and place() counts on from what the player wrote.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || !/^7656119\d{10}$/.test(raw.id)) return null;
    const medals = raw.medals && typeof raw.medals === 'object' ? {} : null, list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
    for (const [year, m] of Object.entries(raw.medals || {})) if (/^20\d\d$/.test(year) && whole(m?.tier, 1, 6)) medals[year] = { tier: m.tier, at: whole(m.at, 1, 1e14) ? m.at : null };
    const level = whole(raw.level, 1, 40) && whole(raw.xp, 0, C.LEVEL - 1) ? raw.level : null;
    const matches = !Array.isArray(raw.matches) ? null : list(raw.matches).filter(m => whole(m.at, 1, 1e14) && PLAYED.includes(m.mode) && whole(m.won, 0, 60) && whole(m.lost, 0, 60))
      .map(m => ({ at: m.at, mode: m.mode, map: text(m.map, 24), won: m.won, lost: m.lost })).sort((a, b) => b.at - a.at).slice(0, 200);
    return {
      id: raw.id, name: text(raw.name, 32) || raw.id, avatar: picture(raw.avatar), since: whole(raw.since, 2003, 2100) ? raw.since : null,
      updated: whole(raw.updated, 1, 1e14) ? raw.updated : null, level, xp: level === null ? null : level === 40 ? 0 : raw.xp, medals, matches,
      vac: typeof raw.vac === 'boolean' ? raw.vac : null, streak: whole(raw.streak, 1, 999) ? raw.streak : 0, closed: raw.closed === true,
      shelf: list(raw.shelf).map(x => ({ name: text(x.name, 80), image: picture(x.image) })).filter(x => x.name && x.image).slice(0, 600)
    };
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
  // The XP of all matches after a moment. `from` is the start of any week: the multiplier starts again with each.
  function gained(matches, since, from, now) {
    const weeks = new Map();
    for (const m of matches) if (m.at <= now) { const k = Math.floor((m.at - from) / WEEK); weeks.set(k, [...weeks.get(k) || [], m]); }
    let xp = 0;
    for (const list of weeks.values()) if (list[0].at > since) for (const m of oneWeek(list).week) if (m.at > since) xp += m.gain;
    return xp;
  }

  // What the player wrote down: { id, level, xp, at, year, tier }.
  function own(raw, id) {
    return raw && typeof raw === 'object' && raw.id === id && whole(raw.level, 1, 40) && whole(raw.xp, 0, C.LEVEL - 1) && whole(raw.at, 1, 1e14) && whole(raw.year, 2000, 2100) && whole(raw.tier, 0, 6)
      ? { id, level: raw.level, xp: raw.level === 40 ? 0 : raw.xp, at: raw.at, year: raw.year, tier: raw.tier } : null;
  }
  // Level and XP now: from the server if it knows them, else what the player wrote down and the matches after it. Null: the player has
  // to say it once. Matches alone are never enough: missions and the other modes are not among them, and a player who was asked had
  // twice the XP they gave. What was written before a newer service medal is over, because taking one starts again at level 1.
  function place(player, told, from, now) {
    if (player.level) return { level: player.level, xp: player.xp, by: 'server', since: null };
    const issued = Math.max(0, ...Object.values(player.medals || {}).map(m => m.at || 0));                      // Steam gives the day only
    if (!told || issued && told.at < issued + DAY && !(told.at >= issued && told.level < 40)) return null;
    const all = Math.min(C.MEDAL, Math.round((told.level - 1) * C.LEVEL + told.xp + (player.matches ? gained(player.matches, told.at, from, now) : 0)));
    return { level: Math.floor(all / C.LEVEL) + 1, xp: all % C.LEVEL, by: 'told', since: told.at };
  }
  const tier = (player, told, year) => player.medals ? player.medals[year]?.tier || 0 : told?.year === year ? told.tier : 0;
  // Matches of an average until the weekly threshold.
  const toCap = (xp, base) => xp >= C.WEEK_CAP || !(base > 0) ? 0 : Math.ceil((C.toBase(C.WEEK_CAP) - C.toBase(xp)) / base - 1e-9);

  const api = { who, name, found, clean, kinds, sum, gained, own, place, tier, toCap };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MedalPlayer = api;
})(globalThis);
