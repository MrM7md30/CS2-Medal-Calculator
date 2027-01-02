'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calendar, estimate, fromBase, toBase, milestones, MODES, MISSION_HISTORY, AVERAGE, baseXP, weekCount } = require('../engine/calculator');
const initial = {
  level: 1, xp: 0, start: '2026-01-01', end: '2026-12-31', current: 0, target: 1,
  weekXP: 0, missions: false, reward: 0
};
const plan = data => calendar({ ...initial, ...data });
const dm = MODES.find(m => m.key === 'deathmatch');
const premier = MODES[0];
test('all eight match rates plus an hourly input', () => {
  assert.deepEqual(MODES.map(baseXP), [300,300,105,90,140,75,70,48,720]);
  assert.equal(baseXP({ ...premier, value: 13 }), 390);
  assert.equal(baseXP({ ...MODES[3], value: 8 }), 120);
});
test('an average keeps its fraction in a plan, a single match gives whole XP', () => {
  const C = require('../engine/calculator'), T = require('../engine/typical'), of = key => T.matchOf(key);
  assert.deepEqual(['premier', 'competitive', 'wingman', 'rush', 'retakes', 'casual', 'deathmatch', 'arms'].map(k => Math.round(C.averageXP(of(k)) * 10) / 10), [240, 240, 80, 62.9, 61, 121.9, 57.1, 30.5]);
  assert.equal(C.averageXP({ ...of('casual'), value: 200 }), 350); assert.equal(C.nextXP(of('rush'), 0), 62 * 4);
  // Two matches a day for ten days, all at 4×: 20 matches of 62.857 XP.
  assert.equal(estimate(plan({ start: '2026-01-07', end: '2026-01-13' }), of('rush'), 16).earned, Math.floor(14 * 55 * 8 / 7 * 4));
  // One match fewer is not enough, whatever the fraction.
  const cal = plan({ missions: true, reward: 876, level: 14, xp: 1800 }), r = estimate(cal, of('rush'));
  assert.ok(r.earned >= cal.missing); assert.ok(C.fromBase(0) === 0 && r.count < estimate(cal, { ...of('rush'), value: 62 / 15 }).count, 'the plan is shorter than with a whole number');
});
test('Deathmatch truncates points and caps at score 375', () => {
  for (const [value, xp] of [[356,71],[374,74],[375,75],[376,75],[798,75]]) {
    assert.equal(baseXP({ ...dm, value }), xp);
  }
});
test('Casual and Arms Race use separate caps', () => {
  const arms=MODES.find(m=>m.key==='arms');
  const casual=MODES.find(m=>m.key==='casual');
  assert.deepEqual([3,12,13,16].map(value=>baseXP({...arms,value})),[12,48,50,50]);
  assert.deepEqual([34,87,88,100].map(value=>baseXP({...casual,value})),[136,348,350,350]);
});
test('next match reflects the current bonus and an in-match threshold crossing', () => {
  const {nextXP} = require('../engine/calculator');
  assert.deepEqual([0,4496,4500,7500,11166].map(x=>nextXP(dm,x)), [300,152,150,75,13]);
});
test('weekly XP thresholds and inverse', () => {
  for (const [x,y] of [[0,0],[1125,4500],[1126,4502],[2625,7500],[2626,7501],[6291,11166],[6691,11236]]) {
    assert.equal(fromBase(x), y);
    assert.equal(toBase(y), x);
  }
  for (let i=0; i<=30000; i+=11) assert.ok(Math.abs(fromBase(toBase(i))-i)<1e-6);
});
test('Wednesday resets consumed bonus without counting old XP', () => {
  const cal = plan({ weekXP:11166, start:'2026-01-06', end:'2026-01-07' });
  assert.equal(cal.days, 2);
  assert.equal(cal.weeks.length, 2);
  assert.equal(estimate(cal, dm, 10).earned, 313);
  assert.equal(estimate(cal, dm, 0).earned, 0);
  assert.equal(estimate(plan({weekXP:4496, end:'2026-01-01'}), dm, 10).earned, 152);
});
test('one average mission per Wednesday, including start day, independent of multipliers', () => {
  assert.equal(MISSION_HISTORY.length,49);
  assert.equal(MISSION_HISTORY.reduce((a,b)=>a+b,0),42900);
  assert.equal(AVERAGE,876);
  const cal=plan({ start:'2026-01-07', end:'2026-01-14', reward:876, missions:true });
  assert.equal(cal.missions,1752);
  assert.equal(cal.needed,195000-1752);
  assert.equal(estimate(cal,dm,0).earned,0);
  assert.equal(estimate(cal,dm,10).missions,1752);
  assert.equal(plan({missions:true, reward:600}).missions,52*600);
  assert.equal(plan({missions:false, reward:600}).missions,0);
  assert.equal(plan({missions:true, reward:876,start:'2026-12-15'}).missions,2628);
  assert.equal(plan({missions:true, reward:876,start:'2026-12-17',end:'2026-12-22'}).missions,0);
});
test('four hours of Deathmatch a day, week starting Wednesday', () => {
  const week=plan({start:'2026-12-09', end:'2026-12-15'});
  const r=estimate(week,dm,240);
  assert.equal(r.count,168);
  assert.equal(r.minutes,1680);
  assert.ok(Math.abs(r.reduced-841.2)<1e-6);
  assert.equal(r.earned,12270);
  assert.ok(Math.abs(r.reducedXP-1104.075)<1e-6);
  assert.equal(r.schedule.length,1);
  assert.deepEqual(r.bands.map(b=>Math.round(b.minutes)), [150,200,489,841]);
});
test('hours and XP sum correctly for every band across partial and complete weeks',()=>{
  const cal=plan({weekXP:10877,start:'2026-03-22',missions:true,reward:876});
  for(const mode of MODES) for(const time of [0,10,60,240,600,null]){
    const r=estimate(cal,mode,time);
    assert.ok(Math.abs(r.bands.reduce((s,b)=>s+b.minutes,0)-r.minutes)<1e-6);
    assert.equal(r.schedule.reduce((s,w)=>s+w.minutes,0),r.minutes);
    assert.equal(Math.floor(r.bands.reduce((s,b)=>s+b.xp,0)+r.missions+1e-7),r.earned);
    assert.equal(r.schedule.reduce((s,w)=>s+w.count,0),r.count);
  }
});
test('level and medal deltas, including a medal ready to claim', () => {
  assert.equal(plan().needed,195000);
  assert.equal(plan({target:6}).needed,1170000);
  assert.equal(plan({current:2, target:4, level:2, xp:1250}).needed,383750);
  const ready = plan({level:40,current:3,target:4});
  assert.equal(estimate(ready, premier).count,0);
  assert.deepEqual(milestones(ready,estimate(ready,premier)),[{tier:4,date:initial.start}]);
  assert.equal(plan({level:40,target:2}).needed,195000);
  const last = plan({level:39,xp:4999,start:initial.end});
  assert.equal(estimate(last,dm).count,1);
  assert.equal(milestones(last,estimate(last,dm))[0].date,initial.end);
});
test('calendar includes both dates and rejects inverted or out-of-season ranges', () => {
  assert.equal(plan().days,365);
  assert.equal(plan({end:initial.start}).days,1);
  assert.throws(()=>plan({start:'2026-02-04',end:'2026-01-15'}));
  assert.throws(()=>plan({end:'2027-01-01'}));
  assert.equal(estimate(plan({end:initial.start}), premier).impossible,true);
});
test('matches are integral, monotone in every week and preserved by distribution', () => {
  for (const start of ['2026-01-01','2026-12-14','2026-12-28']) {
    const cal=plan({start});
    for(let n=1;n<=2*cal.days;n++){
      let sum=0;
      for(const week of cal.weeks){
        const count=weekCount(week,n,cal.days);
        assert.ok(count>=weekCount(week,n-1,cal.days));
        sum+=count;
      }
      assert.equal(sum,n);
    }
  }
});
test('default Deathmatch and Premier plans and inverse estimates', () => {
  assert.equal(estimate(plan(),dm).count,650);
  assert.equal(estimate(plan(),premier).count,164);
  for(let target=1; target<=6; target++){
    const cal=plan({target});
    for(const mode of MODES) {
      const result=estimate(cal,mode);
      if(result.impossible) {
        assert.ok(estimate(cal,mode,1440).earned<cal.needed);
        continue;
      }
      assert.ok(result.earned>=cal.missing);
      assert.ok(result.minutes<=1440*cal.days);
      assert.equal(milestones(cal,result).at(-1).tier,target);
      const unit=mode.type==='hourly'?1:mode.minutes;
      assert.ok(estimate(cal,mode,(result.minutes-unit+0.01)/cal.days).earned<cal.missing);
    }
  }
});
test('a mission never unlocks a medal before playing in that week',()=>{
  const cal=plan({current:1,target:2,level:39,xp:4500,missions:true,reward:600});
  const result=estimate(cal,dm);
  assert.equal(result.count,1);
  assert.equal(result.missions,600);
  assert.equal(result.matchXP,300);
  assert.deepEqual(milestones(cal,result),[{tier:2,date:'2026-01-13'}]);
});

const {recordMatch,weeklyProgress,WEEK_CAP,nextXP} = require('../engine/calculator');
test('the meter names each stage and clamps only its visual balance',()=>{
  for (const [amount,xp,rate,left] of [
    [-1,0,4,4500],[4499,4499,4,1],[4500,4500,2,3000],
    [7499,7499,2,1],[7500,7500,1,3666],[11165,11165,1,1],
    [11166,11166,.175,0],[99999,WEEK_CAP,.175,0]
  ]) {
    const p = weeklyProgress(amount);
    assert.deepEqual([p.fill,p.rate,p.left],[xp,rate,left]);
    assert.equal(p.xp,Math.max(0,amount));
  }
});
test('credit an actual payout only once even when crossing bonus and level thresholds',()=>{
  const before = {level:35,xp:4950,weekXP:4400};
  const after = recordMatch(before,200);
  assert.deepEqual(after,{level:36,xp:150,weekXP:4600});
  assert.deepEqual(before,{level:35,xp:4950,weekXP:4400});
  assert.equal(plan({...before}).missing-plan({...after}).missing,200);
  assert.equal(plan({...before,weekXP:0}).missing,plan({...before}).missing);
});
test('an estimate spanning a stage uses both multipliers and respects mode caps',()=>{
  assert.equal(nextXP(dm,4400),200);
  assert.equal(nextXP(dm,7450),100);
  assert.equal(nextXP(dm,11166),13);
  assert.equal(nextXP({...dm,value:1500},0),300);
});
test('XP after overload still increases profile and rank 40 needs a manual claim',()=>{
  const full = recordMatch({level:37,xp:350,weekXP:11160},40);
  assert.deepEqual(full,{level:37,xp:390,weekXP:11200});
  assert.deepEqual(recordMatch(full,13),{...full,xp:403,weekXP:11213});
  const ready=recordMatch({...full,level:39,xp:4999},13);
  assert.deepEqual(ready,{level:40,xp:0,weekXP:11213});
  assert.throws(()=>recordMatch(ready,50));
  for (const n of [0,-1,1.5,11167,NaN]) assert.throws(()=>recordMatch(full,n));
});
test('reduced hours are a subset of total hours including across multiple resets',()=>{
  for (const mode of MODES) {
    const result=estimate(plan({start:'2026-12-15',weekXP:11166}),mode,240);
    assert.ok(result.reduced>0 && result.reduced<=result.minutes);
    assert.ok(Math.abs(result.bands.reduce((a,b)=>a+b.minutes,0)-result.minutes)<1e-6);
    assert.equal(result.minutes,result.schedule.reduce((a,b)=>a+b.minutes,0));
    assert.ok(Math.abs(result.minutes/17-240)<=mode.minutes/17);
  }
});
test('live reset follows Pacific daylight time and leaves older matches in the previous week',()=>{
  const {matchWeek}=require('../engine/calculator');
  for(const stamp of ['2026-12-16T02:00:00Z','2026-07-15T01:00:00Z','2026-03-11T01:00:00Z','2026-11-04T02:00:00Z']){
    const when=Date.parse(stamp);
    assert.equal(matchWeek(when-1).next,when);
    assert.notEqual(matchWeek(when-1).id,matchWeek(when).id);
    assert.equal(matchWeek(when).id,stamp.slice(0,10));
    assert.equal(matchWeek(when).from,when);
  }
  // The clocks in the United States change on 14 March and 7 November 2027: these weeks are an hour shorter and longer.
  for(const [day,hours] of [['2027-03-10',167],['2027-03-17',168],['2027-11-03',169],['2027-11-10',168]]){
    const week=matchWeek(Date.parse(day+'T12:00:00Z'));
    assert.equal((week.next-week.from)/3600000,hours,day);
    assert.equal(matchWeek(week.from-1).next,week.from);
  }
});
test('the site caps recorded weekly XP separately from the overload rate',()=>{
  for (const amount of [11166,11167,12500,99999,100000,100000000,Number.MAX_SAFE_INTEGER-9999]) {
    for (const mode of MODES) {
      const start='2026-12-15', end='2026-12-22';
      const cap=plan({weekXP:WEEK_CAP,start,end}), over=plan({weekXP:amount,start,end});
      assert.equal(nextXP(mode,amount),nextXP(mode,WEEK_CAP));
      assert.deepEqual(estimate(over,mode,120),estimate(cap,mode,120));
      assert.equal(estimate(over,mode).count,estimate(cap,mode).count);
    }
    assert.deepEqual(recordMatch({level:21,xp:380,weekXP:amount},50),{level:21,xp:430,weekXP:Math.min(25000,amount+50)});
  }
});
test('two hours per day on average in Competitive for one full reset cycle',()=>{
  const week=plan({start:'2026-12-09',end:'2026-12-15',level:35,missions:true,reward:AVERAGE});
  const r=estimate(week,MODES[1],120);
  assert.deepEqual([r.count,r.minutes,r.matchXP,r.missions,r.earned,r.level],[26,832,11430,876,12306,37]);
  assert.equal(Math.round(r.reduced),161);
});
test('no XP at zero play, including when planning several Wednesday missions',()=>{
  const week=plan({missions:true,reward:AVERAGE});
  for (const mode of MODES) {
    const r=estimate(week,mode,0);
    assert.equal(r.earned,0);
    assert.equal(r.missions,0);
    assert.equal(r.matchXP,0);
    assert.ok(r.schedule.every(w=>!w.mission));
    assert.deepEqual(milestones(week,r),[]);
  }
});
test('invalid saved dates, performance and XP cannot produce invalid plans',()=>{
  for(const weekXP of [-5,0.35,Infinity,NaN,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>plan({weekXP}));
  assert.throws(()=>plan({start:'2026-02-29'}));
  assert.throws(()=>plan({end:'2026-04-31'}));
  assert.throws(()=>estimate(plan(),{...dm,value:4}));
  assert.throws(()=>estimate(plan(),{...dm,minutes:0}));
  assert.throws(()=>estimate(plan(),dm,-1));
  assert.throws(()=>estimate(plan(),dm,1450));
  assert.throws(()=>recordMatch({level:3,xp:1,weekXP:Number.MAX_SAFE_INTEGER},1));
});
test('planned missions reflect actual active weeks and keep inverse plans attainable',()=>{
  for(const level of [33,38,39])for(const weekXP of [0,4488,11166,20500]){
    const cal=plan({level,weekXP,missions:true,reward:AVERAGE,start:'2026-11-16',end:'2026-12-22'});
    for(const mode of MODES) {
      const r=estimate(cal,mode);
      assert.ok(r.earned>=cal.missing);
      assert.equal(r.earned,r.matchXP+r.missions);
      assert.ok(r.schedule.every(w=>!w.mission || w.count>0));
      if (!r.impossible) {
        const before=estimate(cal,mode,(r.minutes-.001)/cal.days);
        assert.ok(before.earned < cal.missing);
      }
    }
  }
});
test('the 25,000 counter limit never discards match XP from the player level',()=>{
  const {weekBalance,MAX_WEEK_XP}=require('../engine/calculator');
  assert.equal(MAX_WEEK_XP,25000);
  assert.equal(WEEK_CAP,11166);
  for(const amount of [24949,24950,24999,25000,900000]) {
    const after=recordMatch({level:14,xp:4990,weekXP:weekBalance(amount)},50);
    assert.deepEqual(after,{level:15,xp:40,weekXP:Math.min(amount+50,25000)});
    assert.equal(weeklyProgress(after.weekXP).rate,.175);
  }
  assert.equal(weeklyProgress(weekBalance(500000)).extra,13834);
});
test('saved weekly balances are normalized before use',()=>{
  const {weekBalance}=require('../engine/calculator');
  for(const value of [-1,0.5,'',NaN,Infinity,undefined,'a'])assert.equal(weekBalance(value),0);
  assert.equal(weekBalance('25001'),25000);
  assert.equal(weekBalance('11166'),11166);
  assert.equal(weekBalance(0),0);
});

test('only complete, ordered medal paths enter the search for a play plan',()=>{
  for (const change of [{target:NaN},{current:1.5},{current:-1},{target:7},{target:0},{current:3,target:3},{current:4,target:3}]) {
    assert.throws(()=>plan(change),RangeError);
  }
});

test('the 16-day comparison shows actual playtime, true XP leader and projected rank',()=>{
  const {leadingModes}=require('../engine/calculator');
  const cal=plan({start:'2026-12-16',missions:true,reward:876});
  const list=MODES.map(m=>estimate(cal,m,120));
  assert.deepEqual(list.slice(0,8).map(r=>r.earned),[31675,32538,28803,33640,29748,30813,31780,29412]);
  assert.deepEqual(list.slice(0,8).map(r=>r.minutes),[1890,1920,1920,1920,1920,1920,1920,1918]);
  assert.deepEqual([...leadingModes(list,true)],['rush']);
  assert.deepEqual([list[3].medals,list[3].level,list[3].levelXP],[0,7,3640]);
  const daily=MODES.map(m=>estimate(cal,m));
  assert.ok(daily.every(r=>r.impossible));
  assert.deepEqual([...leadingModes(daily,false)],['rush']);
  list[1]=estimate(cal,{...MODES[1],value:13},120);
  assert.equal(list[1].earned,34302);
  assert.deepEqual([...leadingModes(list,true)],['competitive']);
  assert.equal(leadingModes(MODES.map(m=>estimate(cal,m,0)),true).size,0);
  assert.equal(leadingModes([list[0],{...list[0],mode:MODES[1]}],true).size,2);
  assert.equal(leadingModes(MODES.map(m=>estimate(plan({level:40}),m)),false).size,0);
});
test('claiming each projected medal starts at level 1 with its surplus XP',()=>{
  const {forecastRank,MEDAL}=require('../engine/calculator');
  for(let i=1;i<=6;i++){
    assert.deepEqual(forecastRank(i*MEDAL-1),{medals:i-1,level:39,levelXP:4999});
    assert.deepEqual(forecastRank(i*MEDAL),{medals:i,level:1,levelXP:0});
    assert.deepEqual(forecastRank(i*MEDAL+200),{medals:i,level:1,levelXP:200});
    assert.deepEqual(forecastRank(i*MEDAL+5000),{medals:i,level:2,levelXP:0});
  }
  assert.deepEqual(forecastRank(8*MEDAL),{medals:6,level:40,levelXP:0});
  const result=estimate(plan({current:1,target:2,start:'2026-12-31',level:39,xp:4900,weekXP:7500}),MODES[1],32);
  assert.deepEqual([result.medals,result.level,result.levelXP],[2,1,200]);
});

test('a match counts in the weekly share for the XP it gave, not as one match', () => {
  const C = require('../engine/calculator'), share = C.weekShare, unit = 240, plan = 62 * 8;                              // 62 matches a week of 8 rounds won
  const fresh = share(0, plan, 8, unit); assert.equal(fresh.more, 62); assert.equal(fresh.aim, Math.round(C.fromBase(62 * unit)));
  const one = C.nextXP({ ...C.MODES[1], value: 1 }, 0), win = C.nextXP({ ...C.MODES[1], value: 13 }, 0);
  assert.equal(one, 120); assert.equal(win, 1560);
  assert.equal(share(one, plan, 8, unit, fresh.aim).more, 62, 'one round won is not a whole match of the plan');
  assert.equal(share(win * 2, plan, 8, unit, fresh.aim).more, 59, 'two wins are more than two average matches');
  assert.equal(share(fresh.aim, 1, 1, unit, fresh.aim).more, 0); assert.equal(share(0, 0, 0, unit).more, 1);
  assert.equal(share(4499, 1, 1, unit, 4500).more, 1);
});
