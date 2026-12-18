/* Independent CS2 profile XP model. The browser and the tests use the same code. */
(function (root) {
  'use strict';
  const seasons = typeof module==='object' && module.exports ? require('./season') : root.MedalSeason;

  const LEVEL = 5000;
  const MEDAL = 39 * LEVEL;
  const DAY = 86400000;
  const MODES = [
    { key: 'premier', name: 'Premier', icon: 'premier', type: 'rounds', factor: 30, value: 10, max: 16, minutes: 35 },
    { key: 'competitive', name: 'Competitive', icon: 'competitive', type: 'rounds', factor: 30, value: 10, max: 13, minutes: 32 },
    { key: 'wingman', name: 'Wingman', icon: 'wingman', type: 'rounds', factor: 15, value: 7, max: 9, minutes: 16 },
    { key: 'rush', name: 'Rush', icon: 'rush', type: 'rounds', factor: 15, value: 6, max: 8, minutes: 8 },
    { key: 'casual', name: 'Casual', icon: 'casual', type: 'score', factor: 4, value: 35, max: 500, minutes: 20, cap: 350 },
    { key: 'deathmatch', name: 'Deathmatch', icon: 'deathmatch', type: 'score', factor: 0.2, value: 375, max: 9999, minutes: 10, cap: 75 },
    { key: 'retakes', name: 'Retakes', icon: 'retakes', type: 'score', factor: 2, value: 35, max: 500, minutes: 8 },
    { key: 'arms', name: 'Arms Race', icon: 'arms', type: 'armsLevel', factor: 4, value: 12, max: 16, minutes: 7, cap: 50 },
    { key: 'custom', name: 'Custom', icon: 'settings', type: 'hourly', factor: 1, value: 720, max: 9999, minutes: 60 }
  ];

  // An optional announcement is separate from the forecast and never gives XP.
  // Only the active Wednesday (UTC) may appear. Ignore incomplete or stale files.
  function missionForWeek(id, data) {
    if (!data || data.week !== id || !seasons.validDate(id)) return null;
    const date = Date.parse(id+'T00:00:00Z');
    if (new Date(date).getUTCDay() !== 3 || toISO(date/DAY)!==id) return null;
    const {mode,map='',objective='roundWins',goals=[],payouts=[]} = data;
    const label = s => typeof s==='string' && /^[a-zA-Z0-9 _.'-]{1,24}$/.test(s) && s.trim().length>0;
    if (!label(mode) || (map!=='' && !label(map)) ||
        !['roundWins','dmPoints','matchWins'].includes(objective) ||
        !Array.isArray(goals) || !Array.isArray(payouts) || goals.length!==payouts.length ||
        goals.length>6 || goals.some((n,i)=>!Number.isInteger(n) || n<=0 || n>99999 || (i>0 && n<=goals[i-1])) ||
        payouts.some(n=>!Number.isInteger(n) || n<=0 || n>5000)) return null;
    return {id,mode:mode.trim(),map:map.trim(),objective,goals,payouts,total:payouts.reduce((n,x)=>n+x,0)};
  }

  // Historical payouts, Jan 7 – Dec 9, 2026. No assumed future map rotation.
  const MISSION_HISTORY = [
    600,1050,1050,550,1050,1050,600,1050,600,1050,1050,550,1050,1050,600,1050,
    600,1050,1050,550,1050,1050,600,1050,600,1050,1050,550,1050,1050,600,1050,
    600,1050,1050,550,1050,1050,750,1050,600,1050,1050,550,1050,1050,750,1050,600
  ];
  const AVERAGE = Math.round(MISSION_HISTORY.reduce((a,b) => a+b, 0) / MISSION_HISTORY.length);
  const RATES = [4, 2, 1, 0.175];
  const WEEK_CAP = 11166; // XP Overload threshold, never a limit on earned XP
  const MAX_WEEK_XP = 25000; // Display & profile limit only, independent of the game multiplier.
  function weekBalance(value) {
    const amount = Number(value);
    return Number.isSafeInteger(amount) ? Math.min(MAX_WEEK_XP,Math.max(0,amount)) : 0;
  }
  const STAGES = [4500, 7500, WEEK_CAP];
  const LIMITS = [1125, 2625, 6291, Infinity]; // cumulative base XP
  // Approximate the live reset at Tuesday 18:00 Pacific (01:00 or 02:00 UTC).
  // Calendar projections use whole Wednesday-to-Tuesday days.
  const pacificHour = new Intl.DateTimeFormat('en-US',{
    timeZone:'America/Los_Angeles', hour:'2-digit',hourCycle:'h23'
  });
  function matchWeek(now = Date.now()) {
    let day = Math.floor(now / DAY) - ((new Date(now).getUTCDay()+4)%7);
    const instant = d => {
      const twoUTC = d*DAY + 7200000;
      return twoUTC - (Number(pacificHour.formatToParts(twoUTC).find(p=>p.type==='hour').value)-18)*3600000;
    };
    if (now < instant(day)) day -= 7;
    return { id: toISO(day), next: instant(day+7) };
  }
  function weekOf(date) {
    if (!seasons.validDate(date)) return null;
    const first = isoDay(date);
    return toISO(first - (new Date(first * DAY).getUTCDay() + 4) % 7);
  }
  // Date-only plans use a Wednesday boundary. For today, respect the live
  // reset instant even when the local date and the weekly date differ.
  function planWeekXP(start, amount, balanceWeek, liveDate) {
    const week = weekOf(start);
    return week && (start === liveDate || week === balanceWeek) ? weekBalance(amount) : 0;
  }
  function weeklyProgress(amount) {
    const xp = Number.isSafeInteger(Math.floor(Number(amount))) ? Math.max(0, Math.floor(Number(amount))) : 0;
    const stage = STAGES.filter(end => xp >= end).length;
    return { xp, extra: Math.max(0,xp-WEEK_CAP), fill: Math.min(xp, WEEK_CAP), stage, rate: RATES[stage], left: Math.max(0,(STAGES[stage] ?? WEEK_CAP) - xp) };
  }

  // A recorded payout already includes the in-game multiplier. Cap only
  // the weekly counter. The full amount still goes to the level and history. Rank 40 requires a manual medal claim before starting a new rank.
  function recordMatch({level, xp, weekXP}, amount) {
    if (![level,xp,weekXP,amount].every(Number.isSafeInteger) || level < 1 || level >= 40 ||
        xp < 0 || xp >= LEVEL || weekXP < 0 || !Number.isSafeInteger(weekXP + amount) || amount < 1 || amount > WEEK_CAP) {
      throw new RangeError('Invalid match or profile');
    }
    const total = (level - 1) * LEVEL + xp + amount;
    return {
      level: Math.min(40, 1 + Math.floor(total / LEVEL)),
      xp: total >= MEDAL ? 0 : total % LEVEL,
      weekXP: weekBalance(weekXP + amount)
    };
  }

  function baseXP(mode) {
    return Math.floor(Math.min(mode.value * mode.factor, mode.cap ?? Infinity));
  }

  // Work in base XP to integrate matches that cross a bonus boundary.
  function toBase(earned) {
    if (earned <= 4500) return earned / 4;
    if (earned <= 7500) return 1125 + (earned - 4500) / 2;
    if (earned <= 11166) return 2625 + earned - 7500;
    return 6291 + (earned - 11166) / 0.175;
  }

  function fromBase(base) {
    if (base <= 1125) return base * 4;
    if (base <= 2625) return 4500 + (base - 1125) * 2;
    if (base <= 6291) return 7500 + base - 2625;
    return 11166 + (base - 6291) * 0.175;
  }

  // Project one match at the current week's rate, without crediting missions.
  function nextXP(mode, weekXP) {
    // Past the threshold, additional weekly XP cannot change the rate.
    const used = weeklyProgress(weekXP).fill;
    return Math.floor(fromBase(toBase(used) + baseXP(mode)) - used + 1e-7);
  }

  // A weekly time estimate is never credited to the player's profile. A match
  // payout already includes the bonus and replaces the estimate, even at zero.
  function overloadGoal(mode, played, balance, now = Date.now()) {
    const unit = baseXP(mode);
    if (!Number.isSafeInteger(played) || played < 0 || played > 169*60 ||
        !Number.isInteger(unit) || unit < 1 || !Number.isInteger(mode.minutes) || mode.minutes < 1 ||
        (balance != null && (!Number.isInteger(balance) || balance < 0 || balance > MAX_WEEK_XP))) {
      throw new RangeError('Invalid weekly playtime or match XP');
    }
    const {id, next} = matchWeek(now);
    const hourly = mode.type === 'hourly';
    const base = hourly ? played * unit / 60 : Math.floor(played / mode.minutes) * unit;
    const earned = balance ?? Math.floor(fromBase(base) + 1e-7);
    const remaining = Math.max(0, toBase(WEEK_CAP) - (balance == null ? base : toBase(balance)));
    const matches = hourly ? null : Math.ceil(remaining / unit);
    const minutes = hourly ? Math.ceil(remaining * 60 / unit - 1e-9) || 0 : matches * mode.minutes;
    const available = Math.floor((next - now) / 60000);
    const days = Math.min(7, Math.ceil((next - now) / DAY));
    // The last block may have only a few minutes left before reset. Spread
    // whole games it cannot accommodate across the other days.
    const tail = available - (days - 1) * 1440;
    const capacity = hourly ? tail : Math.floor(tail / mode.minutes) * mode.minutes;
    const average = Math.ceil(minutes / days);
    const daily = days > 1 && capacity < average
      ? Math.ceil((minutes - capacity) / (days - 1)) : average;
    return {id,next,days,minutes,daily,matches,available,estimated:balance == null && played>0,
      left:Math.max(0,WEEK_CAP-earned),percent:Math.min(100,Math.floor(earned*100/WEEK_CAP)),
      impossible:minutes > available};
  }

  const isoDay = date => Date.parse(date + 'T00:00:00Z') / DAY;
  const toISO = day => new Date(day * DAY).toISOString().slice(0, 10);

  function calendar(state) {
    const first = isoDay(state.start);
    const last = isoDay(state.end);
    const days = last - first + 1;
    if (!Number.isInteger(days) || state.start !== toISO(first) || state.end !== toISO(last) || days < 1 || !seasons.validDate(state.start) || !seasons.validDate(state.end,Number(state.start.slice(0,4)))) {
      throw new RangeError('Invalid medal calendar');
    }
    if (!Number.isInteger(state.current) || !Number.isInteger(state.target) ||
        state.current<0 || state.target>6 || state.current>=state.target ||
        !Number.isSafeInteger(state.weekXP ?? 0) || state.weekXP < 0 ||
        !Number.isInteger(state.level) || state.level < 1 || state.level > 40 ||
        !Number.isInteger(state.xp) || state.xp < 0 || state.xp >= LEVEL ||
        (state.missions && (!Number.isInteger(state.reward ?? AVERAGE) || state.reward < 0 || state.reward > 5000))) {
      throw new RangeError('Invalid profile or mission XP');
    }
    const weeks = [];
    let missions = 0;
    for (let day = first; day <= last; day++) {
      const reset = new Date(day * DAY).getUTCDay() === 3;
      if (day === first || reset) {
        const bonus = reset && state.missions ? (state.reward ?? AVERAGE) : 0;
        missions += bonus;
        const used = day === first ? weeklyProgress(state.weekXP ?? 0).fill : 0;
        weeks.push({ day, days: 0, bonus, used, offset: toBase(used), seats: [] });
      }
      weeks[weeks.length - 1].days++;
    }

    // For N complete matches allocate floor(N/days) per day. Spread the remainder
    // proportionally over weeks. Each extra match adds one slot, so XP never drops
    // as N rises, including across a partial week or an XP Overload boundary.
    const order = [];
    for (const week of weeks) {
      for (let i = 0; i < week.days; i++) order.push({ week, priority: (i + 0.5) / week.days });
    }
    order.sort((a, b) => a.priority - b.priority);
    order.forEach(({ week }, i) => week.seats.push(i));
    const ownedXP = state.current * MEDAL + (state.level - 1) * LEVEL + (state.level === 40 ? 0 : state.xp);
    const missing = Math.max(0, state.target * MEDAL - ownedXP);
    return { days, weeks, missions, ownedXP, current: state.current, missing, needed: Math.max(0, missing - missions) };
  }

  function weekCount(week, total, days) {
    return Math.floor(total / days) * week.days + week.seats.filter(i => i < total % days).length;
  }

  function breakdown(cal, mode, count) {
    const custom = mode.type === 'hourly';
    const minutes = custom ? 1 : mode.minutes;
    const unit = baseXP(mode) / (custom ? 60 : 1);
    const bands = RATES.map(rate => ({rate, minutes: 0, xp: 0}));
    const schedule = cal.weeks.map(w => {
      const matches = weekCount(w, count, cal.days);
      const end = w.offset + unit * matches;
      const parts = RATES.map((rate, i) => {
        const raw = Math.max(0, Math.min(end, LIMITS[i]) - Math.max(w.offset, LIMITS[i-1] ?? 0));
        const time = raw / unit * minutes;
        bands[i].minutes += time;
        bands[i].xp += raw * rate;
        return time;
      });
      return {start:toISO(w.day), end:toISO(w.day+w.days-1), count:matches, minutes:matches*minutes,
        reduced:parts[3], xp:fromBase(end)-w.used, mission:matches > 0 ? w.bonus : 0};
    });
    return {bands, schedule, reduced:bands[3].minutes, reducedXP:bands[3].xp};
  }

  // Only a projection assumes immediate claims. The user's actual profile still
  // waits for the player to claim a medal in-game. No seventh medal is invented.
  function forecastRank(overall) {
    if (!Number.isSafeInteger(overall) || overall<0) throw new RangeError('Invalid total XP');
    const medals = Math.min(6, Math.floor(overall / MEDAL));
    const progress = Math.min(MEDAL,overall - medals*MEDAL);
    return {medals,level:1+Math.floor(progress/LEVEL),levelXP:progress%LEVEL};
  }

  // Compare real modes only. Equal results share the highlight. A late plan
  // still has a fastest route, but its daily time remains flagged as infeasible.
  function leadingModes(results, isXP) {
    const rows = results.filter(r=>r.mode.type!=='hourly');
    if (!rows.length) return new Set();
    const value = r => isXP ? r.earned : r.minutes;
    const best = (isXP ? Math.max : Math.min)(...rows.map(value));
    return new Set(rows.filter(r=>best>0 && value(r)===best).map(r=>r.mode.key));
  }

  function estimate(cal, mode, dailyMinutes = null) {
    // Custom hourly rate is calculated in one-minute increments.
    const custom = mode.type === 'hourly';
    const duration = custom ? 1 : mode.minutes;
    const unit = baseXP(mode) / (custom ? 60 : 1);
    if (!(unit > 0) || !Number.isFinite(unit) || !Number.isInteger(duration) || duration < 1 ||
        (dailyMinutes !== null && (!Number.isFinite(dailyMinutes) || dailyMinutes < 0 || dailyMinutes > 1440))) {
      throw new RangeError('Invalid XP rate or duration');
    }
    const max = Math.floor(1440 / duration) * cal.days;
    // A potential Wednesday reward contributes only in weeks with scheduled play.
    // Missions are kept separate from the XP Overload calculation.
    function projectedXP(n) {
      return cal.weeks.reduce((sum, w) => {
        const count = weekCount(w, n, cal.days);
        return count ? sum + fromBase(w.offset + count * unit) - w.used + w.bonus : sum;
      }, 0);
    }
    let count;
    if (dailyMinutes !== null) {
      count = Math.min(max, Math.floor(dailyMinutes * cal.days / duration));
    } else {
      // Keep the theoretical hours visible even when a deadline cannot be met.
      let lo = 0, hi = Math.max(1, Math.ceil(cal.missing / (unit * RATES[3])));
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (projectedXP(mid) + 1e-7 >= cal.missing) hi = mid;
        else lo = mid + 1;
      }
      count = lo;
    }
    const detail = breakdown(cal, mode, count);
    const missions = detail.schedule.reduce((sum,w) => sum+w.mission,0);
    const matchXP = Math.floor(detail.schedule.reduce((sum,w) => sum+w.xp,0) + 1e-7);
    const earned = matchXP + missions;
    const needed = Math.max(0, cal.missing - missions);
    const overall = cal.ownedXP + earned;
    const rank=forecastRank(overall);
    const levelUps = rank.medals*39 + rank.level - 1 - Math.floor(cal.ownedXP / LEVEL);
    return { mode, count, minutes: count * duration, earned, levelUps, ...rank,
      impossible: count > max, missions, matchXP, needed, ...detail };
  }

  function milestones(cal, result) {
    if (result.impossible) return [];
    const unit = baseXP(result.mode) / (result.mode.type === 'hourly' ? 60 : 1);
    const dates = [];
    let tier = cal.current + 1;
    let previous = cal.ownedXP;
    for (const week of cal.weeks) {
      const count = weekCount(week, result.count, cal.days);
      for (let d = 1; d <= week.days; d++) {
        const played = Math.floor(d * count / week.days);
        const xp = previous + (played ? week.bonus : 0) + fromBase(week.offset + played * unit) - week.used;
        while (tier <= 6 && xp + 1e-7 >= tier * MEDAL) {
          dates.push({ tier: tier++, date: toISO(week.day + d - 1) });
        }
      }
      previous += (count ? week.bonus : 0) + fromBase(week.offset + count * unit) - week.used;
    }
    return dates;
  }

  const api = { LEVEL, MEDAL, MODES, MISSION_HISTORY, AVERAGE, RATES, WEEK_CAP, MAX_WEEK_XP, weekBalance, weekOf, planWeekXP, STAGES, matchWeek, missionForWeek, weeklyProgress, recordMatch, baseXP, nextXP, overloadGoal, fromBase, toBase, calendar, estimate, forecastRank, leadingModes, milestones, weekCount };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MedalCalc = api;
})(globalThis);
