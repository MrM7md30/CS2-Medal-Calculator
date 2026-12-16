/* Portable data has its own version. It contains no HTML, artwork or app version. */
(function (root, calc) {
  'use strict';
  const FORMAT = 'cs2-medal-calculator', VERSION = 1, SEASON = 2026;
  const MAX_BYTES = 5 * 1024 * 1024;
  // Before file export existed, local profiles stored a position-based array.
  // Keep this list fixed when adding or reordering the modes in calculator.js.
  const OLD_ORDER = ['premier','competitive','wingman','rush','casual','deathmatch','retakes','arms','custom'];
  const object = value => !!value && typeof value==='object' && !Array.isArray(value);
  const integer = (value,low,high) => Number.isSafeInteger(value) && value>=low && value<=high;
  function assert(valid, reason='backupInvalid') {
    if (!valid) throw new Error(reason);
  }
  function date(value) {
    if (typeof value!=='string' || !/^2026-\d{2}-\d{2}$/.test(value)) return false;
    const t = Date.parse(value+'T00:00:00Z');
    return Number.isFinite(t) && new Date(t).toISOString().slice(0,10)===value;
  }
  function week(value) {
    if (typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d=new Date(value+'T00:00:00Z');
    return d.getUTCDay()===3 && d.toISOString().slice(0,10)===value;
  }
  function modeSettings(modes) {
    return Object.fromEntries(modes.map(m=>[m.key,{value:m.value,minutes:m.minutes}]));
  }
  function restoreModes(saved, strict=false) {
    if (strict) assert(saved===undefined || object(saved));
    return calc.MODES.map(mode=>{
      let item;
      if (Array.isArray(saved)) {
        const pair=saved[OLD_ORDER.indexOf(mode.key)];
        if (Array.isArray(pair)) item={value:pair[0],minutes:pair[1]};
      } else if (object(saved) && Object.hasOwn(saved,mode.key)) item=saved[mode.key];
      if (item===undefined) return {...mode};
      if (object(item) && integer(item.value,mode.key==='deathmatch'?5:1,mode.max) &&
          integer(item.minutes,1,180) && (mode.type!=='hourly' || item.minutes===60)) {
        return {...mode,value:item.value,minutes:item.minutes};
      }
      if (strict) assert(false);
      return {...mode};
    });
  }
  function cleanEntry(entry) {
    assert(object(entry) && Number.isSafeInteger(entry.time) && Number.isFinite(new Date(entry.time).getTime()));
    assert(calc.MODES.some(m=>m.key===entry.mode && m.type!=='hourly'));
    assert(integer(entry.current,0,5) && typeof entry.estimated==='boolean');
    const id=entry.week ?? calc.matchWeek(entry.time).id;
    assert(week(id) && object(entry.before) && object(entry.after));
    const {level,xp,weekXP}=entry.before;
    const before={level,xp,weekXP};
    const after=calc.recordMatch(before,entry.amount);
    const recorded=entry.after.weekXP;
    // Older releases stopped the counter at overload or recorded the full total.
    assert(after.level===entry.after.level && after.xp===entry.after.xp &&
      (after.weekXP===recorded || (after.weekXP>calc.WEEK_CAP && recorded===calc.WEEK_CAP) ||
      (after.weekXP===calc.MAX_WEEK_XP && recorded===weekXP+entry.amount)));
    before.weekXP=calc.weekBalance(weekXP);
    after.weekXP=calc.weekBalance(recorded);
    return {time:entry.time,week:id,mode:entry.mode,current:entry.current,estimated:entry.estimated,
      amount:entry.amount,before,after};
  }
  function cleanProfile(s) {
    assert(object(s) && integer(s.current,0,5) && integer(s.target,s.current+1,6));
    assert(integer(s.level,1,40) && integer(s.xp,0,4999) && (s.level!==40 || s.xp===0));
    assert(date(s.start) && date(s.end) && s.start<=s.end && week(s.week));
    assert(integer(s.minutes,0,1440) && s.minutes%5===0 && integer(s.reward,0,5000));
    assert(integer(s.weekXP,0,calc.MAX_WEEK_XP) && Array.isArray(s.log));
    for (const flag of ['missions','custom','isXP','autoDate']) assert(typeof s[flag]==='boolean');
    assert(['total','week','day'].includes(s.period));
    assert(calc.MODES.some(m=>m.key===s.mode && (s.custom || m.type!=='hourly')));
    const modes=modeSettings(restoreModes(s.modes,true));
    return {current:s.current,target:s.target,level:s.level,xp:s.xp,week:s.week,weekXP:s.weekXP,
      start:s.start,end:s.end,autoDate:s.autoDate,minutes:s.minutes,missions:s.missions,reward:s.reward,
      mode:s.mode,modes,custom:s.custom,isXP:s.isXP,period:s.period,log:s.log.map(cleanEntry)};
  }
  function cleanPreferences(p) {
    assert(object(p) && ['ar','en','tr'].includes(p.lang) && ['light','dark'].includes(p.theme) && typeof p.sound==='boolean');
    return {lang:p.lang,theme:p.theme,sound:p.sound};
  }
  function create(profile,preferences,now=Date.now()) {
    return {format:FORMAT,version:VERSION,season:SEASON,exportedAt:new Date(now).toISOString(),
      profile:cleanProfile(profile),preferences:cleanPreferences(preferences)};
  }
  // The name is for the player only. Restore reads the versioned payload.
  function filename(exportedAt) {
    const d=new Date(exportedAt);
    if (!Number.isFinite(d.getTime())) throw new RangeError('Invalid export date');
    const short=n=>String(n).padStart(2,'0');
    return 'LVL CS2 - '+d.getFullYear()+'-'+short(d.getMonth()+1)+'-'+short(d.getDate())+
      ' '+short(d.getHours())+'-'+short(d.getMinutes())+'.json';
  }
  function parse(text) {
    assert(typeof text==='string' && text.length<=MAX_BYTES,'backupLarge');
    const doc=JSON.parse(text.replace(/^\uFEFF/,''));
    assert(object(doc) && doc.format===FORMAT && Number.isInteger(doc.version) && doc.version>=1);
    assert(doc.version<=VERSION,'backupNewer');
    assert(doc.season===SEASON,'backupSeason');
    assert(typeof doc.exportedAt==='string' && Number.isFinite(Date.parse(doc.exportedAt)));
    // Future releases should migrate their supported versions here before cleaning.
    return create(doc.profile,doc.preferences,Date.parse(doc.exportedAt));
  }
  function forToday(profile,today,weekId) {
    const start=profile.autoDate ? today : profile.start;
    const end=profile.end<start ? '2026-12-31' : profile.end;
    return {...profile,start,end,week:weekId,weekXP:profile.week===weekId ? profile.weekXP : 0};
  }
  // The full profile is written last. If saving it fails, undo any settings
  // writes already made, and never apply a partial restore to the open page.
  function commit(store,key,profile,preferences) {
    const items=[['medal.2026.lang',preferences.lang],['medal.2026.theme',preferences.theme],
      ['cs2.sound',preferences.sound?'on':'off'],[key,JSON.stringify(profile)]];
    const undo=[];
    try {
      for(const [name,value] of items) {
        const old=store.getItem(name);
        if (old===value) continue;
        store.setItem(name,value);
        undo.push([name,old]);
      }
    } catch (error) {
      for(const [name,old] of undo.reverse()){
        if(old===null) store.removeItem(name);
        else store.setItem(name,old);
      }
      throw error;
    }
  }
  const api={MAX_BYTES,create,filename,parse,commit,forToday,modeSettings,restoreModes,cleanEntry};
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.MedalBackup=api;
})(globalThis,typeof module==='object' && module.exports ? require('./calculator') : globalThis.MedalCalc);
