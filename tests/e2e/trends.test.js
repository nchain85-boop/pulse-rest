// Trends: mood and sleep charts, patterns after two weeks, and the weekly recap with a private share card.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const settings={bed:'23:00',wake:'07:00',window:30,tags:['calm'],theme:'light'};
// n days from 1 December: 9 good nights then short ones; afternoons dip (same as the unit-test fixture).
function data(n){const sleep={},entries=[];
  for(let i=1;i<=n;i++){const k='2026-12-'+String(i).padStart(2,'0'),good=i<=9;
    sleep[k]=good?{bed:'23:00',up:'07:00'}:{bed:'01:00',up:'06:30'};const s=good?[5,3,5]:[4,2,3];
    ['08:00','14:00','20:00'].forEach((h,j)=>entries.push({id:k+h,t:`${k}T${h}:00`,score:s[j],tags:[],note:'',src:j?'now':'morning'}))}
  return {v:1,demo:false,onboarded:true,settings,sleep,entries}}
const trends=async page=>{await page.click('#tabs [data-tab=trends]');await page.waitForTimeout(200);return page.locator('#v-trends')};

test('empty state',()=>withPage({now:'2026-12-15T10:00:00'},async({page})=>{
  await load(page,base,{v:1,demo:false,onboarded:true,settings,sleep:{},entries:[]});
  const v=await trends(page);
  assert.match(await v.innerText(),/Your trends appear after a few check-ins/);
  assert.equal(await v.locator('svg.chart').count(),0);
}));

test('13 days shows charts but no patterns',()=>withPage({now:'2026-12-14T10:00:00'},async({page})=>{
  await load(page,base,data(13));
  const v=await trends(page);
  assert.ok(await v.locator('svg.chart').count()>=2);
  assert.equal(await v.locator('.pattern').count(),0);
  assert.match(await v.innerText(),/13 of 14/);
}));

test('14 days shows patterns',()=>withPage({now:'2026-12-15T10:00:00'},async({page})=>{
  await load(page,base,data(14));
  const v=await trends(page);
  assert.match(await v.innerText(),/Afternoons are usually your low point/);
  assert.ok(await v.locator('.pattern').count()>=2);
}));

test('week and month ranges',()=>withPage({now:'2026-12-15T10:00:00'},async({page})=>{
  await load(page,base,data(14));
  const v=await trends(page);
  assert.equal(await v.locator('svg.sleepc .nb').count(),7);
  await page.click('[data-range=month]');await page.waitForTimeout(150);
  assert.equal(await v.locator('svg.sleepc .nb').count(),30);
}));

test('sleep chart shows target band',()=>withPage({now:'2026-12-07T20:00:00'},async({page})=>{
  await load(page,base,data(7));
  const v=await trends(page);
  assert.equal(await v.locator('svg.sleepc .band').count(),1);
  assert.equal(await v.locator('svg.sleepc .nb.ok').count(),7);
}));

test('share card hides mood by default',()=>withPage({now:'2026-12-15T10:00:00'},async({page})=>{
  await load(page,base,data(14));
  await trends(page);
  await page.click('[data-act=recap]');await page.waitForTimeout(500);
  const txt=()=>page.locator('#shareText').innerText();
  assert.match(await txt(),/nights on schedule/);
  assert.doesNotMatch(await txt(),/mood/i);
  assert.doesNotMatch(await page.locator('#shareImg').getAttribute('alt'),/mood/i);
  await page.check('#shareMood');await page.waitForTimeout(150);
  assert.match(await txt(),/mood/i);
}));

test('late wake-ups stay inside the sleep chart',()=>withPage({now:'2026-12-07T20:00:00'},async({page})=>{
  const d=data(7);d.sleep['2026-12-06']={bed:'03:00',up:'12:30'};d.sleep['2026-12-05']={bed:'19:30',up:'04:00'};
  await load(page,base,d);
  const v=await trends(page);
  const boxes=await v.locator('svg.sleepc .nb').evaluateAll(els=>els.map(e=>[+e.getAttribute('y'),+e.getAttribute('height')]));
  for(const [y,h] of boxes){assert.ok(y>=8&&y+h<=148.01,`bar ${y}+${h} inside plot`);assert.ok(h>=0)}
  const late=boxes[5];assert.ok(late[1]>40,'a 9.5h night is drawn tall, not as a stub');
}));
