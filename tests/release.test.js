'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {matchWeek,missionForWeek,MODES,calendar,estimate,AVERAGE} = require('../calculator');
const {countdown,splitTime} = require('../format');

test('sample every day of 2026 on both sides of both possible UTC reset times', () => {
  const weeks=new Set();
  for(let day=Date.UTC(2026,0,1);day<Date.UTC(2027,0,1);day+=86400000) {
    for(const offset of [0,3599999,3600000,7199999,7200000,86399999]) {
      const time=day+offset;
      const {id,next}=matchWeek(time);
      const m=missionForWeek(id);
      assert.equal(m.id,id);
      weeks.add(id);
      assert.ok(next>time && next-time<=169*3600000);
      assert.equal(matchWeek(next-1).id,id);
      assert.notEqual(matchWeek(next).id,id);
      assert.deepEqual(countdown(next,next-1),['00','00','00','01']);
      assert.equal(m.goals.length,m.payouts.length);
      assert.equal(m.total,m.payouts.reduce((s,v)=>s+v));
    }
  }
  assert.equal(weeks.size,53);
});
test('current and projected missions follow the live weekly clock',()=>{
  const at = stamp=>missionForWeek(matchWeek(Date.parse(stamp)).id);
  const old=at('2026-12-16T01:59:59Z');
  assert.deepEqual([old.mode,old.total],['Deathmatch',600]);
  const m=at('2026-12-16T02:00:00Z');
  assert.deepEqual([m.map,m.goals,m.payouts,m.total,m.projected],['Cache',[5,11,18],[300,350,400],1050,false]);
  const office=at('2026-12-23T02:00:00Z');
  assert.deepEqual([office.map,office.projected],['Office',true]);
  assert.equal(at('2026-12-30T02:00:00Z').total,550);
  for(const id of ['2027-02-03','2026-12-14','2026-02-31','bad',''])assert.equal(missionForWeek(id),null);
});
test('all 21 medal paths and 9 rates agree on XP, time, minimum matches and overload',()=>{
  const windows=[['2026-01-01','2026-12-31'],['2026-03-08','2026-03-16'],
    ['2026-11-01','2026-11-08'],['2026-12-16','2026-12-31'],['2026-12-31','2026-12-31']];
  const balances=[0,4499,4500,7499,7500,11165,11166,22222];
  let cases=0;
  for(let current=0; current<6; current++) for(let target=current+1;target<=6;target++)
    for(const [start,end] of windows) for(const weekXP of balances) for(const level of [1,18,39,40]) {
      const xp=level===40?0:level===39?4999:1234;
      const cal=calendar({current,target,start,end,level,xp,weekXP,missions:weekXP%2===0,reward:AVERAGE});
      for (const mode of MODES) {
        const p=estimate(cal,mode);
        const {before,after,total}=splitTime(p.minutes,p.reduced);
        assert.ok(before>=0 && after>=0 && before+after===total);
        assert.equal(p.earned,p.matchXP+p.missions);
        assert.ok(p.earned>=cal.missing);
        assert.equal(p.schedule.reduce((n,w)=>n+w.minutes,0),total);
        assert.ok(p.schedule.every(w=>w.count||!w.mission));
        assert.equal(p.impossible,p.count>Math.floor(1440/(mode.type==='hourly' ? 1 : mode.minutes))*cal.days);
        assert.ok(Math.abs(p.bands.reduce((n,b)=>n+b.minutes,0)-total)<1e-5);
        if (p.count>0 && !p.impossible) {
          const fewer=estimate(cal,mode,(p.minutes-.01)/cal.days);
          assert.equal(fewer.count,p.count-1);
          assert.ok(fewer.earned<cal.missing);
        }
        if (p.count && weekXP>=11166 && cal.weeks.length===1) assert.ok(Math.abs(p.reduced-p.minutes)<1e-5);
        cases++;
      }
    }
  assert.equal(cases,30240);
});
test('daily play budgets stay monotonic with editable mission amounts',()=>{
  for(const reward of [0,550,876,1050,5000])for(const mode of MODES){
    const cal=calendar({current:0,target:1,start:'2026-10-28',end:'2026-11-25',level:12,xp:4389,weekXP:11165,missions:true,reward});
    let prev=-1;
    for(const daily of [0,1,5,8,10,30,60,90,120,240,600,780,1440]){
      const r=estimate(cal,mode,daily);
      assert.ok(r.earned>=prev);
      assert.ok(r.minutes<=daily*cal.days);
      assert.equal(r.impossible,false);
      prev=r.earned;
    }
  }
});
