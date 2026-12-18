/* Portable data has its own version. It contains no HTML, artwork or app version. */
(function (root, calc) {
  'use strict';
  const seasons = typeof module==='object' && module.exports ? require('./season') : root.MedalSeason;
  const FORMAT = 'cs2-medal-calculator', VERSION = 1;
  const MAX_BYTES = 5 * 1024 * 1024;
  // Before file export existed, local profiles stored a position-based array.
  // Keep this list fixed when adding or reordering the modes in calculator.js.
  const OLD_ORDER = ['premier','competitive','wingman','rush','casual','deathmatch','retakes','arms','custom'];
  const object = value => !!value && typeof value==='object' && !Array.isArray(value);
  const integer = (value,low,high) => Number.isSafeInteger(value) && value>=low && value<=high;
  function assert(valid, reason='backupInvalid') {
    if (!valid) throw new Error(reason);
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
  function cleanProfile(s,year) {
    assert(object(s) && integer(s.current,0,5) && integer(s.target,s.current+1,6));
    assert(integer(s.level,1,40) && integer(s.xp,0,4999) && (s.level!==40 || s.xp===0));
    assert(seasons.validDate(s.start,year) && seasons.validDate(s.end,year) && s.start<=s.end && week(s.week));
    assert(integer(s.minutes,0,1440) && s.minutes%5===0 && integer(s.reward,0,5000));
    assert(integer(s.weekXP,0,calc.MAX_WEEK_XP) && Array.isArray(s.log));
    for (const flag of ['missions','custom','isXP','autoDate']) assert(typeof s[flag]==='boolean');
    assert(['total','week','day'].includes(s.period));
    assert(calc.MODES.some(m=>m.key===s.mode && (s.custom || m.type!=='hourly')));
    const modes=modeSettings(restoreModes(s.modes,true));
    if (s.weekMinutes!==undefined) assert(integer(s.weekMinutes,0,169*60));
    return {current:s.current,target:s.target,level:s.level,xp:s.xp,week:s.week,weekXP:s.weekXP,
      ...(s.weekMinutes!==undefined ? {weekMinutes:s.weekMinutes} : {}),
      start:s.start,end:s.end,autoDate:s.autoDate,minutes:s.minutes,missions:s.missions,reward:s.reward,
      mode:s.mode,modes,custom:s.custom,isXP:s.isXP,period:s.period,log:s.log.map(cleanEntry)};
  }
  function cleanPreferences(p) {
    assert(object(p) && ['ar','en','tr','ru','es','pt-BR','pl','de'].includes(p.lang) && ['light','dark'].includes(p.theme) && typeof p.sound==='boolean');
    return {lang:p.lang,theme:p.theme,sound:p.sound};
  }
  function create(profile,preferences,now=Date.now()) {
    const season=Number(profile?.start?.slice?.(0,4));
    assert(seasons.years.includes(season));
    return {format:FORMAT,version:VERSION,season,exportedAt:new Date(now).toISOString(),
      profile:cleanProfile(profile,season),preferences:cleanPreferences(preferences)};
  }
  // The name is for the player only. Restore reads the versioned payload.
  function filename(exportedAt,season) {
    const d=new Date(exportedAt);
    if (!Number.isFinite(d.getTime())) throw new RangeError('Invalid export date');
    const short=n=>String(n).padStart(2,'0');
    const label=season && season!==d.getFullYear() ? 'S'+season+' - ' : '';
    return 'LVL CS2 - '+label+d.getFullYear()+'-'+short(d.getMonth()+1)+'-'+short(d.getDate())+
      ' '+short(d.getHours())+'-'+short(d.getMinutes())+'.json';
  }
  function parse(text,year=seasons.active?.year ?? seasons.years[0]) {
    assert(typeof text==='string' && text.length<=MAX_BYTES,'backupLarge');
    const doc=JSON.parse(text.replace(/^\uFEFF/,''));
    assert(object(doc) && doc.format===FORMAT && Number.isInteger(doc.version) && doc.version>=1);
    assert(doc.version<=VERSION,'backupNewer');
    assert(doc.season===year && seasons.years.includes(year),'backupSeason');
    assert(seasons.validDate(doc.profile?.start,year));
    assert(typeof doc.exportedAt==='string' && Number.isFinite(Date.parse(doc.exportedAt)));
    // Future releases should migrate their supported versions here before cleaning.
    return create(doc.profile,doc.preferences,Date.parse(doc.exportedAt));
  }
  function forToday(profile,today,weekId,local) {
    const start=profile.autoDate ? today : profile.start;
    const end=profile.end<start ? start.slice(0,4)+'-12-31' : profile.end;
    if (profile.week===weekId) return {...profile,start,end};
    // A snapshot from a different week has no authority over this week's counter.
    const live=local?.week===weekId;
    const weekXP=live && integer(local.weekXP,0,calc.MAX_WEEK_XP) ? local.weekXP : 0;
    const history=(profile.log || []).filter(e=>e.week!==weekId);
    const recent=live ? (local.log || []).filter(e=>e.week===weekId) : [];
    const result={...profile,start,end,week:weekId,weekXP,log:[...recent,...history]};
    delete result.weekMinutes;
    if(live && integer(local.weekMinutes,0,169*60)) result.weekMinutes=local.weekMinutes;
    return result;
  }
  // A second tab may have saved a match while this tab was editing its plan.
  // Apply only the edits made since the snapshot both tabs started from.
  function mergeChanges(base, edited, saved) {
    const result = {...saved};
    for (const field of ['target','current','minutes','missions','reward','period','isXP','mode','custom']) {
      if (edited[field] !== base[field]) result[field] = edited[field];
    }
    result.target = Math.max(result.current + 1, result.target);
    if (!result.custom && result.mode === 'custom') result.mode = 'competitive';
    if (edited.start !== base.start || edited.end !== base.end || edited.autoDate !== base.autoDate) {
      result.start = edited.start;
      result.end = edited.end;
      result.autoDate = edited.autoDate;
    }
    result.modes = {...saved.modes};
    for (const [key, mode] of Object.entries(edited.modes)) {
      const previous = base.modes[key];
      if (previous.minutes !== mode.minutes || previous.value !== mode.value) result.modes[key] = mode;
    }

    if (edited.week === saved.week && edited.weekMinutes !== base.weekMinutes && edited.weekMinutes!==undefined) result.weekMinutes=edited.weekMinutes;
    // Recompute simultaneous match additions against the latest XP and rank.
    // A stale undo or an old weekly balance must never replace a newer log.
    const progress = ['level','xp','week','weekXP'];
    const sameHistory = saved.log.length === base.log.length &&
      saved.log[0]?.time === base.log[0]?.time;
    if (sameHistory && progress.every(key => saved[key] === base[key])) {
      for (const key of progress) result[key] = edited[key];
      if (saved.week !== edited.week) result.weekMinutes=edited.weekMinutes ?? 0;
      result.log = edited.log;
    } else if (edited.log.length > base.log.length && saved.week === edited.week &&
               saved.current === edited.current && saved.log.length > base.log.length) {
      result.log = [...saved.log];
      const additions = edited.log.slice(0, edited.log.length - base.log.length);
      for (const entry of additions.reverse()) {
        if (result.level === 40) break;
        const before = {level:result.level, xp:result.xp, weekXP:result.weekXP};
        const after = calc.recordMatch(before, entry.amount);
        result.log.unshift({...entry, before, after});
        Object.assign(result, after);
      }
    }
    return result;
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
  const api={MAX_BYTES,create,filename,parse,commit,forToday,mergeChanges,modeSettings,restoreModes,cleanEntry};
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.MedalBackup=api;
})(globalThis,typeof module==='object' && module.exports ? require('./calculator') : globalThis.MedalCalc);
