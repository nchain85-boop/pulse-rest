// The Pulse family: Rest shares sleep and mood numbers, shows the other apps, insights, reminders, family backup and local crisis lines.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const day=n=>{const d=new Date(2026,11,19-n,12);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const settings={bed:'23:00',wake:'07:00',window:30,tags:['calm'],theme:'system'};
// Trained every other day; sleep is an hour longer the night after training, mood brighter on training days.
const sleep={},entries=[],trained={};
for(let i=0;i<=16;i++){const tr=(i+1)%2===0;sleep[day(i)]=tr?{bed:'22:30',up:'07:30'}:{bed:'23:00',up:'07:00'}}
for(let i=1;i<=16;i++){const t=i%2===0;if(t)trained[day(i)]={trained:1};entries.push({id:'e'+i,t:day(i)+'T12:00:00',score:t?5:3,tags:[],note:'',src:'now'})}
const ME=()=>({v:1,demo:false,onboarded:true,settings,sleep,entries});
const fam=()=>JSON.stringify({v:1,apps:{pulse:{line:'Workout done today ✓',from:day(16),days:trained,updated:new Date('2026-12-19T08:00').toISOString()}}});

test('Today shows the other apps and insights; Rest publishes numbers only',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,ME(),{'pulse-family.v1':fam()});
  const t=await page.locator('#v-today').innerText();
  assert.match(t,/Across Pulse/);assert.match(t,/Workout done today/);assert.match(t,/Try it for spending and bills/);
  assert.match(t,/nights after a training day have been about 1h 0m longer/);assert.match(t,/tended to be brighter on days you train/);assert.match(t,/unlikely to be chance/);
  const mine=await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-family.v1')).apps['pulse-rest']);
  assert.match(mine.line,/^Slept 8h 00m · on schedule/);assert.deepEqual(Object.keys(mine.days[day(2)]).sort(),['mood','sleep']);
  assert.deepEqual(errors,[]);
}));

test('reminders follow the sleep schedule',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,ME());await page.click('#tabs [data-tab=you]');
  const t=await page.locator('#v-you').innerText();assert.match(t,/Every night at 22:30/);assert.match(t,/Every morning at 07:00/);
}));

test('a family backup is offered as restore-all',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,ME());await page.click('#tabs [data-tab=you]');await page.click('[data-act=restore]');
  await page.fill('#restoreTxt',JSON.stringify({app:'pulse-family',v:1,apps:{'pulse-rest':ME(),'pulse-money':{spends:[]}}}));await page.click('[data-act=doRestore]');
  assert.match(await page.locator('#sheet').innerText(),/Pulse Rest, Pulse Money/);
}));

test('crisis lines follow the phone\'s country',()=>withPage({now:'2026-12-19T10:00',locale:'en-US'},async({page})=>{
  const low=[];for(let i=0;i<4;i++)low.push({id:'l'+i,t:day(i)+'T09:00:00',score:1,tags:[],note:'',src:'now'});
  await load(page,base,{...ME(),entries:low});
  const t=await page.locator('#v-today').innerText();assert.match(t,/988/);assert.doesNotMatch(t,/NHS 111/);
}));
