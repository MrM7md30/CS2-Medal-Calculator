'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const calc = require('../calculator');
const {compute, period} = require('../panorama-model');
const {outcome} = require('../insights');

const competitive = calc.MODES.find(m => m.key === 'competitive');
const deathmatch = calc.MODES.find(m => m.key === 'deathmatch');
const custom = calc.MODES.find(m => m.type === 'hourly');
const example = Object.freeze({
  current:3, target:4, level:36, xp:1250, start:'2026-12-16', end:'2026-12-31',
  weekXP:5800, missions:true, reward:876, kind:'goal', dailyMinutes:120
});
const bonus = Object.freeze({
  current:0, target:1, level:39, xp:0, start:'2027-01-05', end:'2027-01-06',
  weekXP:4500, missions:false, kind:'goal', bonusOnly:true
});
const project = (overrides, mode = competitive) => compute({...bonus, ...overrides}, [mode]).plans[0];

test('goal and time estimates retain all original calculations across the two seasons', () => {
  for (const kind of ['goal','time']) {
    for (const state of [example, {...example, current:0, target:6, start:'2027-01-01', end:'2027-12-31'}]) {
      const {cal, plans, leaders} = compute({...state, kind});
      const expected = calc.MODES.map(m => calc.estimate(cal, m, kind === 'goal' ? null : state.dailyMinutes));
      assert.deepEqual(leaders, calc.leadingModes(expected, kind === 'time'));
      plans.forEach(({stops, date, deficit, capped, ...plan}, i) => {
        assert.deepEqual(plan, expected[i]);
        assert.equal(capped, false);
        assert.deepEqual(stops, calc.milestones(cal, expected[i]));
        const original = outcome(cal, expected[i], state.target);
        assert.deepEqual([date, deficit], [original.date, original.deficit]);
      });
    }
  }
});

test('daily and seven-day averages match the original comparison without rounding matches', () => {
  const {cal, plans:[plan]} = compute(example, [competitive]);
  assert.deepEqual([cal.days, cal.weeks.length, plan.count, plan.minutes, plan.needed], [16, 3, 26, 832, 16122]);
  for (const [scope, factor] of [[undefined,1], ['day',1/16], ['week',7/16]]) {
    const values = period(plan, cal, scope);
    for (const key of ['count','minutes','earned','reduced']) assert.equal(values[key], plan[key] * factor);
  }
});

test('a short plan spanning Wednesday never counts extra days in the weekly average', () => {
  const {cal, plans:[plan]} = compute({...bonus,bonusOnly:false},[competitive]);
  assert.equal(cal.days,2);
  assert.equal(cal.weeks.length,2);
  assert.deepEqual(period(plan,cal,'week'), period(plan,cal,'total'));
});

test('claimable medals and impossible regular estimates have distinct results', () => {
  const ready = project({level:40});
  assert.deepEqual([ready.count, ready.date, ready.deficit, ready.capped], [0, 'ready', 0, false]);
  const impossible = project({level:1, target:6, bonusOnly:false});
  assert.deepEqual([impossible.impossible, impossible.date, impossible.deficit], [true, null, null]);
});

test('missing time budgets cannot silently become goal estimates', () => {
  assert.throws(() => project({kind:'time'}), RangeError);
  assert.throws(() => project({kind:'time', dailyMinutes:1441}), RangeError);
  assert.equal(project({kind:'time', dailyMinutes:0}).count, 0);
});

test('4× schedules wait for Wednesday and exclude matches crossing into 2×', () => {
  const plan = project({});
  assert.deepEqual(plan.schedule.map(w => w.count), [0, 3]);
  assert.deepEqual([plan.earned, plan.minutes, plan.capped, plan.deficit, plan.date], [3600, 96, true, 1400, null]);
  assert.equal(project({weekXP:3300}).schedule[0].count, 1);
  assert.equal(project({weekXP:3301}).schedule[0].count, 0);
  const exact = project({weekXP:25000, xp:3800});
  assert.deepEqual([exact.count, exact.earned, exact.date], [1, 1200, '2027-01-06']);
  assert.deepEqual(exact.stops, [{tier:1, date:exact.date}]);
});

test('4× only credits missions in active weeks and distinguishes time shortages from bonus limits', () => {
  const fixed = {missions:true, reward:876, kind:'time', xp:1000};
  const noMatch = project({...fixed, dailyMinutes:15});
  assert.deepEqual([noMatch.count, noMatch.missions, noMatch.capped, noMatch.deficit], [0, 0, false, 4000]);
  const one = project({...fixed, dailyMinutes:16});
  assert.deepEqual([one.count, one.missions, one.matchXP, one.deficit, one.capped], [1, 876, 1200, 1924, false]);
  const enough = project({...fixed, dailyMinutes:90});
  assert.deepEqual([enough.count, enough.missions, enough.earned, enough.date], [3, 876, 4476, '2027-01-06']);
  const exhausted = project({...fixed, start:'2027-01-06', dailyMinutes:1440});
  assert.deepEqual([exhausted.earned, exhausted.missions, exhausted.capped], [0, 0, true]);
});

test('4× leaders represent attainable goals or the best time forecast', () => {
  const modes = [competitive, deathmatch, custom];
  const goal = compute({...bonus, xp:500}, modes);
  assert.deepEqual([...goal.leaders], ['deathmatch']);
  assert.equal(goal.plans[1].earned, 4500);
  assert.deepEqual([...compute(bonus, modes).leaders], []);
  const forecast = compute({...bonus, kind:'time', dailyMinutes:1440}, modes);
  assert.deepEqual([...forecast.leaders], ['deathmatch']);
});

test('4× totals, daily capacity, rankings and milestones agree for all modes and custom rates', () => {
  const modes = [...calc.MODES, {...custom, value:1}, {...custom, value:143}];
  for (const kind of ['time', 'goal']) {
    const state = {...bonus, kind, end:'2027-12-31', missions:true, reward:876, target:3, dailyMinutes:1440};
    const {cal, plans} = compute(state, modes);
    for (const p of plans) {
      assert.equal(p.reduced, 0);
      assert.equal(p.schedule.reduce((sum, w) => sum + w.count, 0), p.count);
      assert.equal(p.schedule.reduce((sum, w) => sum + w.minutes, 0), p.minutes);
      assert.equal(Math.floor(p.schedule.reduce((sum, w) => sum + w.xp, 0) + 1e-7), p.matchXP);
      assert.equal(p.bands[0].minutes, p.minutes);
      assert.equal(p.earned, p.matchXP + p.missions);
      assert.equal(p.deficit, cal.missing - p.earned);
      assert.equal(p.capped, true);
      p.schedule.forEach((w, i) => {
        assert.ok(w.xp <= Math.max(0, 4500 - cal.weeks[i].used) + 1e-7);
        assert.ok(w.minutes <= cal.weeks[i].days * 1440);
        assert.equal(w.mission, w.count ? cal.weeks[i].bonus : 0);
      });
      const rank = calc.forecastRank(cal.ownedXP + p.earned);
      assert.deepEqual([p.medals,p.level,p.levelXP], [rank.medals,rank.level,rank.levelXP]);
      assert.equal(p.stops.length, p.medals - state.current);
      assert.ok(p.stops.every(s => s.date >= state.start && s.date <= state.end));
    }
  }
});
