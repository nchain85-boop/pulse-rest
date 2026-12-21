// Today: morning check-in, mood any time, timeline, wind-down card and the support card.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-rest.v1')));
const settings={bed:'23:00',wake:'07:00',window:30,tags:['rested','calm','stressed','tired'],theme:'light'};
const ME=(o={})=>({v:1,demo:false,onboarded:true,settings,sleep:{},entries:[],...o});
const today=page=>page.locator('#v-today').innerText();

test('morning check-in is one tap on a normal night',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,ME());
  assert.equal(await page.inputValue('#ciBed'),'23:00');assert.equal(await page.inputValue('#ciUp'),'07:00');
  assert.match(await today(page),/8h 0m · within your window/);
  await page.click('[data-mood="4"]');await page.click('[data-act="saveCheckin"]');await page.waitForTimeout(200);
  const S=await state(page);
  assert.deepEqual(S.sleep['2026-12-19'],{bed:'23:00',up:'07:00'});
  assert.equal(S.entries.length,1);assert.equal(S.entries[0].score,4);assert.equal(S.entries[0].src,'morning');
  assert.equal(await page.locator('#ciBed').count(),0);
  assert.equal(await page.locator('#streakN').innerText(),'1');
  assert.match(await today(page),/08:00/);
}));

test('steppers move by 5 minutes',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,ME());
  await page.click('[data-step="bed:5"]');await page.click('[data-step="bed:5"]');
  assert.equal(await page.inputValue('#ciBed'),'23:10');
  await page.click('[data-step="up:-5"]');
  assert.equal(await page.inputValue('#ciUp'),'06:55');
}));

test('mood any time',()=>withPage({now:'2026-12-19T15:30:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-19':{bed:'23:00',up:'07:00'}}}));
  await page.click('[data-act="moodNow"]');
  await page.click('#sheet [data-mood="3"]');await page.click('#sheet [data-tag="stressed"]');
  await page.fill('#moodNote','long meeting');await page.click('[data-act="saveMood"]');await page.waitForTimeout(200);
  const t=await today(page);assert.match(t,/stressed/);assert.match(t,/long meeting/);assert.match(t,/15:30/);
  await page.click('[data-entry]');
  assert.ok(await page.locator('#sheet [data-act="delEntry"]').isVisible());
  await page.click('#sheet [data-mood="2"]');await page.click('[data-act="saveMood"]');
  const S=await state(page);assert.equal(S.entries.length,1);assert.equal(S.entries[0].score,2);
}));

test('late-night entry counts for yesterday',()=>withPage({now:'2026-12-20T01:15:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-19':{bed:'23:00',up:'07:00'}}}));
  assert.equal(await page.locator('#ciBed').count(),0,'no morning check-in before 4am');
  await page.click('[data-act="moodNow"]');await page.click('#sheet [data-mood="3"]');await page.click('[data-act="saveMood"]');
  assert.match(await today(page),/Saturday 19 December/);
  assert.match(await today(page),/01:15/);
}));

test('wind-down card before bed and after it',()=>withPage({now:'2026-12-19T22:05:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-19':{bed:'23:00',up:'07:00'}}}));
  assert.match(await today(page),/Bed in 55 min/);
  await page.click('#winddown [data-mood="4"]');await page.waitForTimeout(200);
  const S=await state(page);assert.equal(S.entries.at(-1).src,'winddown');
  assert.equal(await page.locator('#winddown').count(),0);
}));
test('wind-down after bedtime is gentle',()=>withPage({now:'2026-12-20T01:15:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-19':{bed:'23:00',up:'07:00'}}}));
  const card=page.locator('#winddown');
  assert.match(await card.innerText(),/Past your bedtime/);
  assert.doesNotMatch(await card.innerText(),/late/i);
  assert.equal(await card.evaluate(el=>/danger/.test(el.outerHTML)),false);
}));

test('support card after several very low days',()=>withPage({now:'2026-12-19T12:00:00'},async({page})=>{
  const low=d=>({id:'e'+d,t:`2026-12-${d}T09:00:00`,score:1,tags:[],note:'',src:'now'});
  await load(page,base,ME({entries:[low(15),low(17),low(19)]}));
  const t=await today(page);assert.match(t,/Samaritans/);assert.match(t,/116 123/);
  await page.click('[data-act="dismissSupport"]');
  assert.equal((await state(page)).supportShown,'2026-12-19');
  await page.reload();await page.waitForTimeout(300);
  assert.doesNotMatch(await today(page),/Samaritans/);
}));

test('missed nights can be logged late',()=>withPage({now:'2026-12-19T13:00:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-17':{bed:'23:00',up:'07:00'}}}));
  assert.match(await today(page),/Add a night you missed/);
  await page.click('[data-act="addNight"]');
  await page.fill('#nightDate','2026-12-18');await page.click('[data-act="saveNight"]');
  const S=await state(page);assert.deepEqual(S.sleep['2026-12-18'],{bed:'23:00',up:'07:00'});
}));

test('Today refreshes when the app comes back',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,ME());
  await page.evaluate(()=>{$('#v-today').innerHTML='stale'});
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  assert.match(await today(page),/How did you sleep/);
}));

test('sample data does not award badges',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,null);await page.click('[data-act=lookAround]');
  await page.click('[data-mood="4"]');await page.click('[data-act="saveCheckin"]');await page.waitForTimeout(200);
  assert.deepEqual((await state(page)).badges,[]);
  assert.equal(await page.locator('.celebrate.badgeov').count(),0);
}));

test('streak holds until you check in after one missed night',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  const sleep={};for(const d of [14,15,16,17])sleep['2026-12-'+d]={bed:'23:00',up:'07:00'};
  await load(page,base,ME({sleep}));
  assert.equal(await page.locator('#streakN').innerText(),'4');
}));

test('a broken streak gets kind copy',()=>withPage({now:'2026-12-19T13:00:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-10':{bed:'23:00',up:'07:00'},'2026-12-19':{bed:'02:00',up:'10:00'}}}));
  assert.match(await today(page),/New streak starts tonight/);
}));

test('clearing the wake time keeps the last one',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,ME());
  await page.fill('#ciUp','');
  assert.match(await today(page),/8h 0m/);
  await page.click('[data-act="saveCheckin"]');
  assert.deepEqual((await state(page)).sleep['2026-12-19'],{bed:'23:00',up:'07:00'});
}));

test('adding a night that is already logged asks first',()=>withPage({now:'2026-12-19T13:00:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-17':{bed:'22:00',up:'06:00'}}}));
  await page.click('[data-act="addNight"]');await page.fill('#nightDate','2026-12-17');await page.click('[data-act="saveNight"]');
  assert.ok(await page.locator('#askYes').isVisible());
  assert.deepEqual((await state(page)).sleep['2026-12-17'],{bed:'22:00',up:'06:00'});
}));

test('a night can be deleted',()=>withPage({now:'2026-12-19T13:00:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-19':{bed:'23:00',up:'07:00'}}}));
  await page.click('[data-act="editNight"]');await page.click('[data-act="delNight"]');
  assert.equal((await state(page)).sleep['2026-12-19'],undefined);
}));

test('cannot log a night that has not happened yet',()=>withPage({now:'2026-12-20T01:15:00'},async({page})=>{
  await load(page,base,ME({sleep:{'2026-12-19':{bed:'23:00',up:'07:00'}}}));
  await page.click('[data-act="addNight"]');
  assert.equal(await page.getAttribute('#nightDate','max'),'2026-12-19');
}));

test('face groups have their own labels',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,ME({settings:{...settings,bed:'08:30',wake:'16:30'}})); // wind-down card and check-in on screen together
  const labels=await page.locator('#v-today .faces').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')));
  assert.equal(labels.length,2);assert.notEqual(labels[0],labels[1]);
}));

test('a morning check-in with the same bed and up time is refused, not saved as 24 hours',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,{v:1,demo:false,onboarded:true,settings:{bed:'23:00',wake:'07:00',window:30,tags:[],theme:'system'},sleep:{},entries:[]});
  await page.fill('#ciBed','07:00');await page.fill('#ciUp','07:00');await page.dispatchEvent('#ciUp','input');
  assert.match(await page.locator('#ciLen').innerText(),/same/);
  await page.click('[data-act="saveCheckin"]');
  assert.match(await page.locator('#toastT').innerText(),/Bed and up times are the same/);
  assert.deepEqual((await state(page)).sleep,{});
}));

test('a night over 14 hours asks first; an overnight night saves normally',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,{v:1,demo:false,onboarded:true,settings:{bed:'23:00',wake:'07:00',window:30,tags:[],theme:'system'},sleep:{},entries:[]});
  await page.fill('#ciBed','18:00');await page.fill('#ciUp','10:00');await page.dispatchEvent('#ciUp','input');
  await page.click('[data-act="saveCheckin"]');
  assert.match(await page.locator('#sheet').innerText(),/16h 0m of sleep/);
  await page.click('[data-act=close]');assert.deepEqual((await state(page)).sleep,{},'nothing saved after Change times');
  await page.click('[data-act="saveCheckin"]');await page.click('#askYes');
  assert.deepEqual((await state(page)).sleep['2026-12-19'],{bed:'18:00',up:'10:00'});
  // normal overnight
  await page.evaluate(()=>{S.sleep={};save();render()});
  await page.fill('#ciBed','23:30');await page.fill('#ciUp','07:15');await page.dispatchEvent('#ciUp','input');await page.click('[data-act="saveCheckin"]');
  assert.deepEqual((await state(page)).sleep['2026-12-19'],{bed:'23:30',up:'07:15'});
}));
