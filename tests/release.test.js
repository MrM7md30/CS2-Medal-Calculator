'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {matchWeek,missionForWeek,MODES,calendar,estimate,AVERAGE} = require('../calculator');
const {countdown,splitTime,lastDay} = require('../format');

test('sample every day of 2026 on both sides of both possible UTC reset times', () => {
  const weeks=new Set();
  for(let day=Date.UTC(2026,0,1);day<Date.UTC(2027,0,1);day+=86400000) {
    for(const offset of [0,3599999,3600000,7199999,7200000,86399999]) {
      const time=day+offset;
      const {id,next}=matchWeek(time);
      assert.equal(missionForWeek(id),null);
      weeks.add(id);
      assert.ok(next>time && next-time<=169*3600000);
      assert.equal(matchWeek(next-1).id,id);
      assert.notEqual(matchWeek(next).id,id);
      assert.deepEqual(countdown(next,next-1),['00','00','00','01']);
      assert.equal(lastDay(next,next-86400001),false);
      assert.equal(lastDay(next,next-86400000),true);
      assert.equal(lastDay(next,next-1),true);
      assert.equal(lastDay(next,next),false);
      assert.equal(lastDay(matchWeek(next).next,next),false);
    }
  }
  assert.equal(weeks.size,53);
});
test('manual missions are only visible between the two exact reset instants',()=>{
  const data={week:'2026-12-16',mode:'Competitive',map:'Cache',objective:'roundWins',goals:[5,11,18],payouts:[300,350,400]};
  const at = stamp=>missionForWeek(matchWeek(Date.parse(stamp)).id,data);
  assert.equal(at('2026-12-16T01:59:59Z'),null);
  const m=at('2026-12-16T02:00:00Z');
  assert.deepEqual([m.map,m.goals,m.payouts,m.total],['Cache',[5,11,18],[300,350,400],1050]);
  assert.deepEqual(at('2026-12-23T01:59:59.999Z'),m);
  assert.equal(at('2026-12-23T02:00:00Z'),null);
  assert.equal(AVERAGE,876);
});
test('optional mission file accepts a short announcement and rejects inconsistent records',()=>{
  const week='2026-12-16';
  const short={week,mode:'Deathmatch'};
  assert.equal(missionForWeek(week,short).total,0);
  for (const id of ['2028-02-02','2026-12-14','2026-02-31','bad','']) {
    assert.equal(missionForWeek(id,{...short,week:id}),null);
  }
  for (const changed of [{mode:''},{map:1},{mode:'x'.repeat(25)},{mode:'A < B'},{objective:'other'},
      {goals:[1]},{goals:[1,1],payouts:[200,200]},{goals:[1],payouts:[-1]},{payouts:'200'},{goals:[0],payouts:[200]}]){
    assert.equal(missionForWeek(week,{...short,...changed}),null);
  }
  assert.equal(missionForWeek(week,{}),null);
});
test('the published mission file is either off or a valid dated announcement',()=>{
  const data=require('../mission.json');
  if(data.week) assert.ok(missionForWeek(data.week,data));
  else assert.equal(missionForWeek('2026-12-16',data),null);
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

test('both example mission files in the maintainer guide are valid',()=>{
  const guide=require('node:fs').readFileSync(require('node:path').join(__dirname,'../docs/MISSION.md'),'utf8');
  const examples=[...guide.matchAll(/```json\s+([^\x60]+)```/g)].map(m=>JSON.parse(m[1]));
  assert.deepEqual(examples.map(d=>missionForWeek(d.week,d).total),[0,1050]);
});

test('the English walkthrough matches both calculators, including the time after overload',()=>{
  const plan=calendar({current:3,target:4,level:36,xp:1250,weekXP:5800,
    start:'2026-12-16',end:'2026-12-31',missions:true,reward:876});
  const competitive=MODES.find(m=>m.key==='competitive');
  const goal=estimate(plan,competitive),rush=estimate(plan,MODES.find(m=>m.key==='rush'));
  assert.deepEqual([plan.days,plan.missing,goal.missions,goal.needed],[16,18750,2628,16122]);
  assert.deepEqual([goal.count,goal.minutes,goal.minutes/plan.days,rush.count,rush.minutes],[26,832,52,85,680]);
  const forecast=estimate(plan,competitive,120);
  assert.deepEqual([forecast.count,forecast.earned,forecast.medals,forecast.level,forecast.levelXP],[60,27048,4,2,3298]);
  const {before,after}=splitTime(forecast.minutes,forecast.reduced);
  assert.deepEqual([before,after],[1409,511]);
});
test('the public guide includes only existing local images, guides and license links',()=>{
  const fs=require('node:fs'), path=require('node:path'),root=path.resolve(__dirname,'..');
  const doc=fs.readFileSync(path.join(root,'README.md'),'utf8');
  const refs=Array.from(doc.matchAll(/\]\(([^)]+)\)/g),m=>m[1]).filter(v=>!v.startsWith('#')&&!v.startsWith('https://'));
  assert.equal(refs.filter(v=>v.endsWith('.jpg')).length,7);
  for(const file of refs) {
    const bytes=fs.readFileSync(path.join(root,file));
    if(file.endsWith('.jpg')){
      assert.equal(bytes.readUInt16BE(0),0xffd8);
      assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9);
    }
  }
});
