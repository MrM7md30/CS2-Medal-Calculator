/* One list for the selector, calendars, artwork and isolated saves. */
(function(root) {
  'use strict';
  const years = Object.freeze([2026, 2027]);      // all that saved plans, logs, codes and missions may speak of
  const open = Object.freeze([2027]);             // those the calculator plans. One that is over leaves this list, never the one above
  const defaultYear = 2027;
  function select(requested, currentYear) {
    const year = years.find(y => String(y) === requested) ??
      years.filter(y => y <= currentYear).at(-1) ?? years[0];
    return Object.freeze({
      year, first:year+'-01-01', last:year+'-12-31', key:'cs2.plan.'+year
    });
  }
  function validDate(value, year) {
    if (typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const y=Number(value.slice(0,4));
    if (!years.includes(y) || (year!==undefined && y!==year)) return false;
    const t=Date.parse(value+'T00:00:00Z');
    return Number.isFinite(t) && new Date(t).toISOString().slice(0,10)===value;
  }
  function clamp(today,year) {
    const {first,last}=select(String(year),year);
    return today<first ? first : today>last ? last : today;
  }
  const api={years,open,select,validDate,clamp};
  if (typeof module==='object' && module.exports) module.exports=api;
  else {
    const active=select(new URLSearchParams(location.search).get('season'),Math.max(defaultYear,new Date().getFullYear()));
    root.MedalSeason=Object.freeze({...api,active});
  }
})(globalThis);
