/* A player's public account, as the server hands it over (/api/player/…): who was asked for, what of the answer is kept,
   and what this week's matches gave. Nothing here changes the XP model: every figure goes through calculator.js. */
(function (root) {
  'use strict';
  const C = typeof module === 'object' && module.exports ? require('./calculator') : root.MedalCalc;
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const text = (v, most) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, most) : '';
  const picture = v => typeof v === 'string' && /^\/api\/[\w/-]+(?:\.\w+)?$/.test(v) ? v : null;      // pictures come from this site only
  const PLAYED = ['premier', 'competitive'];

  // A SteamID64, a profile link or the name at the end of one. Returns the path the server is asked with, or null.
  function who(typed) {
    const s = String(typed || '').trim().replace(/^https?:\/\//i, '').replace(/^(?:www\.)?steamcommunity\.com\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    const id = s.match(/^(?:profiles\/)?(7656119\d{10})$/), name = s.match(/^(?:id\/)?([\w-]{2,32})$/);
    return id ? 'id/' + id[1] : name ? 'name/' + name[1] : null;
  }

  // Every value is checked on the way in. An answer without a level cannot be planned with, so it counts as none.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || !/^7656119\d{10}$/.test(raw.id) || !whole(raw.level, 1, 40) || !whole(raw.xp, 0, C.LEVEL - 1)) return null;
    const tiers = {}, list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
    for (const [year, tier] of Object.entries(raw.tiers || {})) if (/^20\d\d$/.test(year) && whole(tier, 1, 6)) tiers[year] = tier;
    const matches = list(raw.matches).filter(m => whole(m.at, 1, 1e14) && PLAYED.includes(m.mode) && whole(m.won, 0, 60) && whole(m.lost, 0, 60))
      .map(m => ({ at: m.at, mode: m.mode, map: text(m.map, 24), won: m.won, lost: m.lost })).sort((a, b) => b.at - a.at).slice(0, 100);
    return {
      id: raw.id, name: text(raw.name, 32) || raw.id, avatar: picture(raw.avatar), since: whole(raw.since, 2003, 2100) ? raw.since : null,
      updated: whole(raw.updated, 1, 1e14) ? raw.updated : null, level: raw.level, xp: raw.level === 40 ? 0 : raw.xp, tiers, matches,
      shelf: list(raw.shelf).map(x => ({ name: text(x.name, 60), image: picture(x.image) })).filter(x => x.name && x.image).slice(0, 12)
    };
  }

  // Average rounds won, the share of matches won, and this week's matches with the XP each one gave at its place in the week.
  function sum(matches, from, now) {
    const won = matches.filter(m => m.won > m.lost).length, rounds = matches.reduce((s, m) => s + m.won, 0), week = [];
    let xp = 0;
    for (const m of matches.filter(m => m.at >= from && m.at <= now).reverse()) {
      const rate = C.weeklyProgress(xp).rate, gain = C.nextXP({ ...C.MODES.find(x => x.key === m.mode), value: m.won }, xp);
      week.unshift({ ...m, gain, rate }); xp += gain;
    }
    return { count: matches.length, average: matches.length ? rounds / matches.length : 0, share: matches.length ? won / matches.length : 0, week, xp };
  }
  // Matches of an average until the weekly threshold.
  const toCap = (xp, base) => xp >= C.WEEK_CAP || !(base > 0) ? 0 : Math.ceil((C.toBase(C.WEEK_CAP) - C.toBase(xp)) / base - 1e-9);

  const api = { who, clean, sum, toCap };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MedalPlayer = api;
})(globalThis);
