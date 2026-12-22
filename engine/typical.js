/* The match every visitor starts from: 8 rounds won and 30 minutes in Premier and Competitive. Both pages and the tests read it here.
   Only the match itself counts. Time spent waiting for one is the player's own and is never added.
   XP rules (calculator.js): Premier and Competitive 30 XP a round won; Wingman and Rush 15; Casual 4× score up to 350;
   Retakes 2× score; Deathmatch 0.2× score up to 75; Arms Race 4 a level up to 50. */
(function (root) {
  'use strict';
  const node = typeof module === 'object' && module.exports, C = node ? require('./calculator') : root.MedalCalc;

  // win: the rounds that win a match · even: what an even match gives (half won, or an average player's score), from the CS2 Central
  // calculator · minutes: the length of a match. Valve publishes no lengths: these are estimates, explained in docs/CALCULATIONS.md.
  const TYPICAL = {
    premier: { win: 13, even: 10.5, minutes: 30 }, competitive: { win: 13, even: 10.5, minutes: 30 }, wingman: { win: 9, even: 7, minutes: 18 }, rush: { win: 7, even: 5.5, minutes: 8 },
    casual: { even: 40, minutes: 20 }, deathmatch: { even: 375, minutes: 10 }, retakes: { even: 40, minutes: 9 }, arms: { even: 10, minutes: 8 }
  };
  const MODES = Object.freeze(C.MODES.filter(m => TYPICAL[m.key]).map(m => Object.freeze({ ...m, ...TYPICAL[m.key] })));

  // One level of play for every mode: rounds won per match in Premier and Competitive. 8 is the player's basis at 50% wins.
  // The other modes move in exact proportion (8 of 10.5), so a better or weaker player never makes the comparison unfair.
  const ROUNDS = 8, EVEN = 10.5;
  const full = m => m.win === 13;                     // Premier and Competitive: the two modes the rounds are entered for
  const usual = (m, rounds) => Math.min(m.max, full(m) ? rounds : Math.max(m.win ? .5 : Math.ceil(1 / m.factor), m.even * rounds / EVEN));
  // One match of a mode in a plan: the player's own average and minutes where they entered them, the usual ones otherwise.
  function matchOf(key, { rounds = ROUNDS, tune = {} } = {}) {
    const m = MODES.find(x => x.key === key) || MODES[1];
    return { ...m, value: usual(m, rounds), ...tune[m.key] };
  }

  const api = Object.freeze({ ROUNDS, MODES, full, matchOf });
  if (node) module.exports = api; else root.MedalTypical = api;
})(globalThis);
