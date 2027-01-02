/* The Premier season that runs now, its medal, and how far the player is: a colour for the highest CS Rating of the season and a bar for
   every 25 wins, five at most (Valve, and the game's own pictures of the medal). When Valve starts a new season, SEASON changes, and
   with it the outlines in medals/coin.js and the pictures in assets/premier. Nothing here touches the XP model. */
(function (root) {
  'use strict';
  const DAY = 864e5;
  const SEASON = Object.freeze({ number: 5, name: 'Season Five', from: Date.UTC(2026, 6, 8), end: '2027-01-11', news: 'https://store.steampowered.com/news/app/730/view/687524885344290674' });
  const STEP = 5000, BAR = 25, BARS = 5, COLORS = Object.freeze(['#a2adbb', '#6fa4da', '#5262db', '#a04dda', '#cc29da', '#c73635', '#d0aa48']), MOST = { rating: 60000, wins: 2000 };
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const last = Date.parse(SEASON.end + 'T00:00:00Z');

  // { season, rating, wins, at, said }: `at` is the moment up to which the wins are counted, 0 while nobody has said or counted any, and `said` the one the
  // player wrote them down at.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || raw.season !== SEASON.number || !whole(raw.wins, 0, MOST.wins) || !whole(raw.at, 0, 1e14)) return null;
    return { season: SEASON.number, rating: whole(raw.rating, 1, MOST.rating) ? raw.rating : null, wins: raw.wins, at: raw.at, ...(whole(raw.said, 0, raw.at) ? { said: raw.said } : {}) };
  }
  const blank = () => ({ season: SEASON.number, rating: null, wins: 0, at: 0 });
  // What the player types is right up to now. A rating alone says nothing about the wins.
  const tell = (told, what, v, now) => ({ ...(told || blank()), ...(what === 'wins' ? { wins: Math.min(MOST.wins, Math.max(0, v)), at: now, said: now } : { rating: v > 0 ? Math.min(MOST.rating, v) : null }) });
  // The account's matches after that moment are added, and one that came in after a later match: `seen` are the matches the page knows already.
  // The rating is the highest one seen, and it is only read from an account that has played this season.
  function follow(told, player, now, seen = []) {
    const list = (player?.matches || []).filter(m => m.mode === 'premier' && m.at >= SEASON.from && m.at <= now && m.at < last + 2 * DAY); if (!list.length) return told || null;
    const had = told || blank(), said = had.said ?? had.at, late = m => m.at > Math.max(said, Math.min(...seen)) && !seen.includes(m.at), rating = Math.max(had.rating || 0, player.rating || 0, ...list.map(m => m.rating || 0));
    return { ...had, rating: rating || null, wins: Math.min(MOST.wins, had.wins + list.filter(m => (m.at > had.at || late(m)) && m.won > m.lost).length), at: Math.max(had.at, ...list.map(m => m.at)), said };
  }
  // `today` is the player's own date, as 2027-01-04.
  function standing(told, today) {
    const { rating, wins } = told || blank(), bars = Math.min(BARS, Math.floor(wins / BAR)), tier = rating ? Math.min(COLORS.length - 1, Math.floor(rating / STEP)) : null, days = Math.round((last - Date.parse(today + 'T00:00:00Z')) / DAY);
    return { rating, wins, bars, left: bars < BARS ? BAR - wins % BAR : 0, tier, more: tier !== null && tier < COLORS.length - 1 ? (tier + 1) * STEP - rating : 0, days, over: days < 0 };
  }

  const api = Object.freeze({ SEASON, COLORS, STEP, BAR, BARS, MOST, clean, tell, follow, standing });
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MedalPremier = api;
})(globalThis);
