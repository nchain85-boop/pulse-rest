// Saved data: own storage key, migration of older or partial data, and sample data on first run.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-rest.v1')));

test('fresh start saves pulse-rest.v1 only',()=>withPage({},async({page})=>{
  await load(page,base,null);
  await page.evaluate(()=>startFresh());
  const keys=await page.evaluate(()=>Object.keys(localStorage));
  assert.ok(keys.includes('pulse-rest.v1'));
  assert.ok(!keys.includes('pulse.v1'));
}));

test('migrate fills missing fields',()=>withPage({},async({page})=>{
  await load(page,base,{v:1,sleep:{}});
  const S=await page.evaluate(()=>S);
  assert.equal(S.settings.bed,'23:00');assert.equal(S.settings.wake,'07:00');assert.equal(S.settings.window,30);
  assert.deepEqual(S.entries,[]);assert.deepEqual(S.settings.tags,['rested','calm','happy','energised','tired','stressed','anxious','low']);
  assert.equal(S.supportShown,null);
}));

test('demo banner offers to set up your own',()=>withPage({now:'2026-12-19T10:00:00'},async({page})=>{
  await load(page,base,null);await page.click('[data-act=lookAround]');
  let S=await state(page);
  assert.equal(S.demo,true);
  assert.ok(Object.keys(S.sleep).length>=20,'about three weeks of sample nights');
  assert.ok(S.entries.length>=21);
  assert.match(await page.locator('#demo').innerText(),/sample data/i);
  await page.click('#demo button:has-text("Set up my schedule")');
  S=await state(page);
  assert.equal(S.demo,false);assert.deepEqual(S.sleep,{});assert.deepEqual(S.entries,[]);
  assert.equal(await page.locator('#demo').innerText(),'');
}));

test('restored data with markup is cleaned before it is shown',()=>withPage({now:'2026-12-18T12:00:00'},async({page})=>{
  const bad={v:1,demo:false,onboarded:true,settings:{bed:'<b>x</b>',wake:'07:00',window:'"><i>',tags:['ok','<img src=x onerror=window.pwned=1>']},
    sleep:{'2026-12-18':{bed:'<img src=x onerror=window.pwned=1>',up:'07:00'},'"><img>':{bed:'23:00',up:'07:00'}},
    entries:[{id:'"><img src=x onerror=window.pwned=1>',t:'2026-12-18T09:00:00',score:4,tags:[],note:'',src:'now'},{id:'z',t:'nope',score:9}]};
  await load(page,base,bad);
  for(const t of ['today','trends','you']){await page.click(`#tabs [data-tab=${t}]`);await page.waitForTimeout(150)}
  assert.equal(await page.evaluate(()=>window.pwned),undefined);
  const S=await page.evaluate(()=>S);
  assert.equal(S.settings.bed,'23:00');assert.equal(S.settings.window,30);
  assert.deepEqual(Object.keys(S.sleep),[]);
  assert.equal(S.entries.length,1);assert.match(S.entries[0].id,/^[\w-]+$/);
}));
