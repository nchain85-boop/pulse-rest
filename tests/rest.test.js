// Unit tests for the Rest engine (js/rest.js). Run with: npm test
const test=require('node:test'),assert=require('node:assert/strict');
const RL=require('../js/rest.js');
const T={bed:'23:00',wake:'07:00',window:30};
const on={bed:'23:00',up:'07:00'},off={bed:'01:30',up:'09:00'};
const D=s=>new Date(s);
const entry=(t,score,o={})=>({id:t,t,score,tags:[],note:'',src:'now',...o});

test('sleepMinutes crosses midnight',()=>{
  assert.equal(RL.sleepMinutes('23:30','07:00'),450);
  assert.equal(RL.sleepMinutes('00:30','08:00'),450);
  assert.equal(RL.sleepMinutes('22:00','22:00'),1440);
});

test('onTarget uses the window on both times',()=>{
  assert.equal(RL.onTarget({bed:'23:25',up:'06:40'},T),true);
  assert.equal(RL.onTarget({bed:'00:30',up:'08:00'},T),false);
  assert.equal(RL.onTarget({bed:'00:30',up:'08:00'},{...T,window:90}),true);
  assert.equal(RL.onTarget({bed:'22:45',up:'07:30'},T),true); // exactly 30 counts
  assert.equal(RL.onTarget({bed:'22:29',up:'07:00'},T),false);
});

test('dayKeyFor uses a 4am cut-off',()=>{
  assert.equal(RL.dayKeyFor(D('2026-12-20T01:15')),'2026-12-19');
  assert.equal(RL.dayKeyFor(D('2026-12-20T03:59')),'2026-12-19');
  assert.equal(RL.dayKeyFor(D('2026-12-20T04:00')),'2026-12-20');
});

const today=D('2026-12-18T10:00'); // a Friday; week runs Mon 14 to Sun 20
const nights=o=>Object.fromEntries(Object.entries(o).map(([d,v])=>['2026-12-'+d,v]));

test('streak counts on-target nights up to today',()=>{
  const r=RL.streak({sleep:nights({14:on,15:on,16:on,17:on,18:on}),target:T,today});
  assert.equal(r.cur,5);assert.equal(r.todayDone,true);assert.equal(r.freezeUsed,false);
});
test('streak starts from last night when today is not logged yet',()=>{
  const r=RL.streak({sleep:nights({14:on,15:on,16:on,17:on}),target:T,today});
  assert.equal(r.cur,4);assert.equal(r.todayDone,false);
});
test('streak freeze bridges one off-target night',()=>{
  const r=RL.streak({sleep:nights({14:on,15:on,16:off,17:on,18:on}),target:T,today});
  assert.equal(r.cur,4);assert.ok(r.frozen.has('2026-12-16'));assert.equal(r.freezeUsed,true);
});
test('two missing nights in a row break the streak',()=>{
  const r=RL.streak({sleep:nights({14:on,17:on,18:on}),target:T,today});
  assert.equal(r.cur,2);
});
test('only one freeze per week',()=>{
  const r=RL.streak({sleep:nights({14:on,15:off,16:on,17:off,18:on}),target:T,today});
  assert.equal(r.cur,2);
});

test('dailyMood averages the day, including entries after midnight',()=>{
  const e=[entry('2026-12-19T08:00:00',4),entry('2026-12-19T15:00:00',2),entry('2026-12-20T01:00:00',1)];
  assert.equal(RL.dailyMood(e,'2026-12-19'),7/3);
  assert.equal(RL.dailyMood(e,'2026-12-18'),null);
});

const low=(d,score=1,o)=>entry(`2026-12-${d}T09:00:00`,score,o);
test('supportNeeded after very low days on 3 of the last 5',()=>{
  const now=D('2026-12-19T12:00');
  assert.equal(RL.supportNeeded({entries:[low(15),low(17),low(19)],today:now,lastShown:null}),true);
  assert.equal(RL.supportNeeded({entries:[low(17),low(19),low(13)],today:now,lastShown:null}),false);
  assert.equal(RL.supportNeeded({entries:[low(19,1,{tags:['hopeless']})],today:now,lastShown:null}),true);
  assert.equal(RL.supportNeeded({entries:[low(19,2,{tags:['hopeless']})],today:now,lastShown:null}),false);
  assert.equal(RL.supportNeeded({entries:[low(15),low(17),low(19)],today:now,lastShown:'2026-12-17'}),false);
  assert.equal(RL.supportNeeded({entries:[low(15),low(17),low(19)],today:now,lastShown:'2026-12-16'}),true);
});

test('suggestTarget rounds to 15 minutes and flags short sleep',()=>{
  assert.deepEqual(RL.suggestTarget('23:07','06:52'),{bed:'23:00',wake:'06:45',window:30,short:false});
  assert.equal(RL.suggestTarget('01:00','06:30').short,true);
});

test('windDown opens an hour before bed and closes three hours after',()=>{
  assert.equal(RL.windDown(D('2026-12-19T21:45'),T,[]),null);
  assert.deepEqual(RL.windDown(D('2026-12-19T22:05'),T,[]),{mode:'soon',minsToBed:55});
  assert.equal(RL.windDown(D('2026-12-20T01:15'),T,[]).mode,'late');
  assert.equal(RL.windDown(D('2026-12-20T02:01'),T,[]),null);
  assert.equal(RL.windDown(D('2026-12-19T22:30'),T,[entry('2026-12-19T22:10:00',3)]),null);
  assert.equal(RL.windDown(D('2026-12-19T22:30'),T,[entry('2026-12-19T21:10:00',3)]).mode,'soon');
});

// 14 days: 9 good nights (8h) with high moods, 5 short nights (5.5h) with lower moods; afternoons dip.
function fixture(n){const sleep={},entries=[];
  for(let i=1;i<=n;i++){const k='2026-12-'+String(i).padStart(2,'0'),good=i<=9;
    sleep[k]=good?{bed:'23:00',up:'07:00'}:{bed:'01:00',up:'06:30'};
    const s=good?[5,3,5]:[4,2,3];
    ['08:00','14:00','20:00'].forEach((h,j)=>entries.push(entry(`${k}T${h}:00`,s[j])));}
  return {sleep,entries,today:D('2026-12-15T10:00')};}
test('patterns need 14 days of data',()=>{
  assert.deepEqual(RL.patterns(fixture(13)),[]);
});
test('patterns describe sleep and time-of-day effects',()=>{
  const p=RL.patterns(fixture(14));
  assert.ok(p.includes("You're in a better mood after 7+ hours of sleep"),p.join('|'));
  assert.ok(p.includes('Afternoons are usually your low point'),p.join('|'));
  assert.ok(p.includes('Low days often follow less than 6 hours of sleep'),p.join('|'));
});

test('badges are earned for consistency and habits',()=>{
  const seven=nights({12:on,13:on,14:on,15:on,16:on,17:on,18:on});
  assert.ok(RL.badges({sleep:seven,entries:[],settings:T}).includes('week1'));
  assert.ok(!RL.badges({sleep:nights({12:on,13:on,14:off,15:on,16:on,17:on,18:on}),entries:[],settings:T}).includes('week1'));
  const mornings=[12,13,14,15,16,17,18].map(d=>entry(`2026-12-${d}T08:00:00`,3,{src:'morning'}));
  assert.ok(RL.badges({sleep:{},entries:mornings,settings:T}).includes('checkin7'));
  assert.ok(RL.badges({sleep:{},entries:[entry('2026-12-18T22:10:00',3,{src:'winddown'})],settings:T}).includes('winddown'));
  assert.deepEqual(RL.badges({sleep:{},entries:[],settings:T}),[]);
});

test('sleep-only check-ins count towards Morning habit',()=>{
  const sleep={};for(let d=12;d<=18;d++)sleep['2026-12-'+d]={bed:'23:00',up:'07:00'};
  assert.ok(RL.badges({sleep,entries:[],settings:{bed:'02:00',wake:'10:00',window:15}}).includes('checkin7'));
});

test('sleep length follows clock changes when the date is known',()=>{
  const prev=process.env.TZ;process.env.TZ='Europe/London';
  try{
    assert.equal(RL.sleepMinutes('23:00','07:00','2027-03-28'),420); // clocks go forward
    assert.equal(RL.sleepMinutes('23:00','07:00','2027-10-31'),540); // clocks go back
    assert.equal(RL.sleepMinutes('23:00','07:00','2027-01-10'),480);
    assert.equal(RL.sleepMinutes('23:00','07:00'),480);
  }finally{if(prev===undefined)delete process.env.TZ;else process.env.TZ=prev}
});
