'use strict';
// The code players carry their plan with. It has to stay readable for good.
const test = require('node:test');
const assert = require('node:assert/strict');
const Code = require('../engine/code');
const { MODES } = require('../engine/typical');

// Codes that players hold. Never edit or remove a line here: if one fails, the change broke their codes. Add lines for a new version.
const KEPT = [
  ['LV01-1EN8-7T38-D0CM-9FA3-W7CS', 2027, { lead: 'goal', quad: false, mission: true, mode: 'competitive', rounds: 8, start: null, current: 0, target: 3, level: 14, xp: 1800, end: '2027-12-31', tune: { competitive: {} } }],
  ['LV01-1BTA-VCWW-WJA2-NAA3-V0CS', 2026, { lead: 'time', quad: true, mission: true, mode: 'deathmatch', rounds: 16, start: '2026-12-31', current: 5, target: 6, level: 40, xp: 4999, minutes: 1080, tune: { deathmatch: { value: 9999, minutes: 120 } } }],
  ['LV01-1EWT-P50B-FA5C-GN4S-62CS', 2027, { lead: 'goal', quad: false, mission: false, mode: 'wingman', rounds: 9.5, start: '2027-03-05', current: 0, target: 3, level: 22, xp: 700, end: '2027-09-30', tune: { wingman: { value: 6.5, minutes: 17 } } }]
];

test('codes players already hold still give their plan, and are still written the same', () => {
  for (const [code, year, plan] of KEPT) {
    assert.deepEqual(Code.read(code), { year, plan }, code);
    assert.equal(Code.write(plan, year), code);
  }
});

test('a code is read however it is typed, and a wrong one is refused', () => {
  const [code, year] = KEPT[0], signs = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  for (const typed of [code.toLowerCase(), ' ' + code.replace(/-/g, ' ') + '\n', code.replace(/-/g, ''), code.replace(/0/g, 'O').replace(/1/g, 'I')]) assert.equal(Code.read(typed).year, year, typed);
  for (let i = 5; i < code.length - 2; i++) if (code[i] !== '-') {
    for (const c of signs) if (c !== code[i]) assert.equal(Code.read(code.slice(0, i) + c + code.slice(i + 1)).error, 'bad', 'sign ' + i + ' as ' + c);
    for (let j = i + 1; j < code.length - 2; j++) if (code[j] !== '-' && code[i] !== code[j]) { const s = [...code]; [s[i], s[j]] = [s[j], s[i]]; assert.equal(Code.read(s.join('')).error, 'bad', 'signs ' + i + ' and ' + j); }
  }
  for (const wrong of ['', 'LV', 'LV01-CS', code.slice(0, -4), code.replace('CS', 'CZ'), code + code, code.replace('LV01', 'LV00'), '<img src=x>', null, undefined]) assert.equal(Code.read(wrong).error, 'bad', String(wrong));
  assert.equal(Code.read(code.replace('LV01', 'LV02')).error, 'new');
});

test('every mode, medal, level and day of both seasons fits into a code', () => {
  const plan = { ...KEPT[0][2] };
  const back = (p, year) => { const code = Code.write(p, year); assert.match(code, /^LV01(-[0-9A-Z]{4}){4}-[0-9A-Z]{2}CS$/); assert.deepEqual(Code.read(code), { year, plan: p }); };
  for (const m of MODES) for (const value of [1, m.max]) back({ ...plan, mode: m.key, tune: { [m.key]: { value, minutes: 1 } } }, 2027);
  for (let level = 1; level <= 40; level++) for (const xp of [0, 1, 4999]) back({ ...plan, level, xp }, 2027);
  for (let current = 0; current < 6; current++) for (let target = current + 1; target < 7; target++) back({ ...plan, current, target }, 2027);
  for (let rounds = 1; rounds <= 16; rounds += .5) back({ ...plan, rounds }, 2027);
  for (const year of [2026, 2027]) for (let d = Date.UTC(year, 0, 1); d < Date.UTC(year + 1, 0, 1); d += 864e5) { const day = new Date(d).toISOString().slice(0, 10); back({ ...plan, end: day, start: day }, year); }
});
