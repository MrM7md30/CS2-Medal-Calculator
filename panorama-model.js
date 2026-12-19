// Shared by the live calculator, its comparison table and the weekly plan.
(function (root) {
  'use strict';
  const commonJS = typeof module === 'object' && module.exports;
  const calc = commonJS ? require('./calculator') : root.MedalCalc;
  const EPS = 1e-7;

  // After a weekly cap, some matches move to another week. Use the original
  // daily milestone logic with each week's actual allocation and starting XP.
  function bonusMilestones(cal, mode, schedule) {
    const stops = [];
    let ownedXP = cal.ownedXP;
    for (const [i, row] of schedule.entries()) {
      const current = cal.current + stops.length;
      const nextXP = ownedXP + row.xp + row.mission;
      if (current < 6 && nextXP + EPS >= (current + 1) * calc.MEDAL) {
        const week = cal.weeks[i];
        const local = {...week, seats:week.seats.map((_, j) => j)};
        stops.push(...calc.milestones(
          {current, ownedXP, days:week.days, weeks:[local]}, {mode, count:row.count}
        ));
      }
      ownedXP = nextXP;
    }
    return stops;
  }

  // Keep only complete matches (or whole custom minutes) inside the 4× band.
  // Wednesday missions use no match XP allowance, but still need active play.
  function bonusPlan(cal, plan, fixed) {
    const {mode} = plan;
    const hourly = mode.type === 'hourly';
    const duration = hourly ? 1 : mode.minutes;
    const unit = calc.baseXP(mode) * calc.RATES[0] / (hourly ? 60 : 1);
    const limits = cal.weeks.map(w => Math.min(
      w.days * Math.floor(1440 / duration),
      Math.max(0, Math.floor((calc.STAGES[0] - w.used) / unit + EPS))
    ));
    const reachesGoal = counts => counts.reduce((sum, n, i) =>
      sum + (n ? n * unit + cal.weeks[i].bonus : 0), 0) + EPS >= cal.missing;
    const capped = !reachesGoal(limits);
    if (plan.schedule.every((row, i) => row.count <= limits[i])) {
      return {...plan, capped, stops:calc.milestones(cal, plan)};
    }

    // Increasing the number of slots follows the same proportional calendar
    // as estimate(). Full weeks stop accepting slots, leaving room elsewhere.
    const counts = slots => cal.weeks.map((w, i) => Math.min(limits[i], calc.weekCount(w, slots, cal.days)));
    const enough = slots => {
      const allocation = counts(slots);
      if (fixed) return allocation.reduce((sum, n) => sum + n, 0) >= plan.count;
      return reachesGoal(allocation);
    };
    let hi = cal.days * Math.max(...limits.map((n, i) => Math.ceil(n / cal.weeks[i].days)));
    let lo = capped && !fixed ? hi : 0;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (enough(mid)) hi = mid;
      else lo = mid + 1;
    }

    const allocation = counts(lo);
    const count = allocation.reduce((sum, n) => sum + n, 0);
    const minutes = count * duration;
    const schedule = plan.schedule.map(({start, end}, i) => {
      const n = allocation[i];
      return {start, end, count:n, minutes:n * duration, reduced:0,
        xp:n * unit, mission:n ? cal.weeks[i].bonus : 0};
    });
    const missions = schedule.reduce((sum, w) => sum + w.mission, 0);
    const matchXP = Math.floor(count * unit + EPS);
    const earned = matchXP + missions;
    const rank = calc.forecastRank(cal.ownedXP + earned);
    const levelUps = rank.medals * (calc.MEDAL / calc.LEVEL) + rank.level - 1 - Math.floor(cal.ownedXP / calc.LEVEL);
    const bands = calc.RATES.map((rate, i) => ({rate, minutes:i ? 0 : minutes, xp:i ? 0 : count * unit}));
    return {mode, count, minutes, earned, levelUps, ...rank, impossible:false, capped,
      missions, matchXP, needed:Math.max(0, cal.missing - missions), bands, schedule,
      reduced:0, reducedXP:0, stops:bonusMilestones(cal, mode, schedule)};
  }

  function compute(state, modes = calc.MODES) {
    const cal = calc.calendar(state);
    const fixed = state.kind === 'time';
    if (fixed && state.dailyMinutes == null) throw new RangeError('Missing daily time budget');
    const plans = modes.map(mode => {
      const base = calc.estimate(cal, mode, fixed ? state.dailyMinutes : null);
      const plan = state.bonusOnly ? bonusPlan(cal, base, fixed) :
        {...base, capped:false, stops:calc.milestones(cal, base)};
      const date = cal.missing === 0 ? 'ready' : plan.stops.find(s => s.tier === state.target)?.date ?? null;
      const deficit = plan.impossible ? null : Math.max(0, cal.missing - plan.earned);
      return {...plan, date, deficit};
    });
    const leaders = calc.leadingModes(fixed ? plans : plans.filter(p => !p.capped), fixed);
    return {cal, plans, leaders};
  }

  // Match the original comparison. A week is seven days or the full plan
  // if it is shorter, regardless of how many Wednesday resets it crosses.
  function period(plan, cal, scope = 'total') {
    const factor = scope === 'total' ? 1 : Math.min(1, (scope === 'week' ? 7 : 1) / cal.days);
    return {count:plan.count * factor, minutes:plan.minutes * factor,
      earned:plan.earned * factor, reduced:plan.reduced * factor};
  }

  const api = {compute, period};
  if (commonJS) module.exports = api;
  else root.PanoramaModel = api;
})(globalThis);
