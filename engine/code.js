/* The plan as a code to carry to another device: LV01-XXXX-XXXX-XXXX-XXXX-XXCS.
   Players keep these codes, so version 01 never changes: not a field, not a size, not the order of MODES below. A new game mode goes
   into a "later" place. Anything else that has to change becomes version 02, and 01 stays readable. A test holds codes that must keep working. */
(function (root) {
  'use strict';
  const SIGNS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';                 // no I, L, O or U: they are read as 1, 1 and 0
  const MODES = ['premier', 'competitive', 'wingman', 'rush', 'casual', 'deathmatch', 'retakes', 'arms', 'later8', 'later9', 'later10', 'later11', 'later12', 'later13', 'later14', 'later15'];
  const YEAR = 2026, LENGTH = 18, DAY = 864e5;
  // Each field with the number of values it has room for. The numbers are packed into one, and multiplied by a prime: any single wrong
  // sign, and any two that changed places, leave a remainder that is not REST.
  const FIELDS = [['year', 16], ['current', 6], ['target', 6], ['level', 40], ['xp', 5000], ['lead', 2], ['quad', 2], ['mission', 2], ['mode', 16], ['rounds', 31], ['time', 2048], ['start', 367], ['minutes', 121], ['value', 10000]];
  const PRIME = BigInt(2039), REST = BigInt(1207), BASE = BigInt(32);
  const dayOf = date => date ? (Date.parse(date + 'T00:00:00Z') - Date.UTC(+date.slice(0, 4), 0, 1)) / DAY + 1 : 0;
  const dateOf = (day, year) => day ? new Date(Date.UTC(year, 0, day)).toISOString().slice(0, 10) : null;

  // own: what the player typed for the plan's mode, value and minutes. Rounds and averages go in halves.
  function write(p, year) {
    const own = p.tune?.[p.mode] || {}, x = {
      year: year - YEAR, current: p.current, target: p.target - 1, level: p.level - 1, xp: p.xp, lead: +(p.lead === 'time'), quad: +p.quad, mission: +p.mission, mode: MODES.indexOf(p.mode),
      rounds: p.rounds * 2 - 2, time: p.lead === 'time' ? p.minutes : dayOf(p.end), start: dayOf(p.start), minutes: own.minutes || 0, value: own.value ? half(p.mode) ? own.value * 2 : own.value : 0
    };
    let sum = BigInt(0), text = '';
    for (const [name, size] of FIELDS) {
      if (!Number.isInteger(x[name]) || x[name] < 0 || x[name] >= size) return null;
      sum = sum * BigInt(size) + BigInt(x[name]);
    }
    sum = sum * PRIME + REST;
    for (let i = 0; i < LENGTH; i++) { text = SIGNS[Number(sum % BASE)] + text; sum /= BASE; }
    return ('LV01' + text + 'CS').match(/.{4}/g).join('-');
  }
  const half = mode => ['premier', 'competitive', 'wingman', 'rush'].includes(mode);

  const plain = s => s.replace(/O/g, '0').replace(/[IL]/g, '1');

  // Returns { year, plan }, or { error: 'bad' | 'new' }. Spaces, dashes and small letters do not matter. The page still checks every value.
  function read(text) {
    const m = String(text).slice(0, 200).toUpperCase().replace(/[^0-9A-Z]/g, '').match(/^LV([0-9OIL]{2})([0-9A-Z]+)CS$/), version = m && +plain(m[1]);
    if (!m || !version) return { error: 'bad' };
    if (version > 1) return { error: 'new' };
    const signs = [...plain(m[2])].map(c => SIGNS.indexOf(c)), x = {};
    if (signs.length !== LENGTH || signs.includes(-1)) return { error: 'bad' };
    let sum = signs.reduce((a, b) => a * BASE + BigInt(b), BigInt(0));
    if (sum % PRIME !== REST) return { error: 'bad' };
    sum /= PRIME;
    for (const [name, size] of [...FIELDS].reverse()) { x[name] = Number(sum % BigInt(size)); sum /= BigInt(size); }
    if (sum) return { error: 'bad' };
    const year = YEAR + x.year, mode = MODES[x.mode], own = {};
    if (x.value) own.value = half(mode) ? x.value / 2 : x.value;
    if (x.minutes) own.minutes = x.minutes;
    return { year, plan: {
      lead: x.lead ? 'time' : 'goal', quad: !!x.quad, mission: !!x.mission, mode, rounds: x.rounds / 2 + 1, start: dateOf(x.start, year), current: x.current, target: x.target + 1, level: x.level + 1, xp: x.xp,
      ...(x.lead ? { minutes: x.time } : { end: dateOf(x.time, year) }), tune: { [mode]: own }
    } };
  }

  const api = Object.freeze({ write, read });
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MedalCode = api;
})(globalThis);
