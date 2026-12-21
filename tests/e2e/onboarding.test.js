// Onboarding: one target schedule for every day, suggested from usual times.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const NEW={v:1,demo:false,onboarded:false};
async function usual(page,bed,wake){await page.click('[data-obnext]');await page.fill('#obBed',bed);await page.fill('#obWake',wake);await page.click('[data-obnext]')}

test('setup saves one target for every day',()=>withPage({},async({page})=>{
  await load(page,base,NEW);
  assert.ok(await page.locator('#ob').evaluate(el=>el.classList.contains('on')));
  assert.match(await page.locator('#obw').innerText(),/Private by design\. Your logs are stored only on this phone\./);
  await usual(page,'23:07','06:52');
  assert.equal(await page.inputValue('#tBed'),'23:00');assert.equal(await page.inputValue('#tWake'),'06:45');
  await page.click('[data-obnext]');
  await page.click('[data-obdone]');await page.waitForTimeout(300);
  const S=await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-rest.v1')));
  assert.equal(S.settings.bed,'23:00');assert.equal(S.settings.wake,'06:45');assert.equal(S.settings.window,30);
  assert.equal(S.onboarded,true);
  assert.ok(!(await page.locator('#ob').evaluate(el=>el.classList.contains('on'))));
  assert.equal(await page.locator('#title').innerText(),'Today');
}));

test('short sleep is flagged kindly',()=>withPage({},async({page})=>{
  await load(page,base,NEW);
  await usual(page,'01:00','06:30');
  assert.match(await page.locator('#obw').innerText(),/under 7 hours/);
}));

test('targets can be changed before accepting',()=>withPage({},async({page})=>{
  await load(page,base,NEW);
  await usual(page,'23:07','06:52');
  await page.fill('#tBed','22:30');await page.click('[data-win="45"]');
  await page.click('[data-obnext]');
  await page.click('#ob [data-tag="tired"]'); // unselect one starter tag
  await page.click('[data-obdone]');await page.waitForTimeout(300);
  const S=await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-rest.v1')));
  assert.equal(S.settings.bed,'22:30');assert.equal(S.settings.window,45);
  assert.ok(!S.settings.tags.includes('tired'));assert.ok(S.settings.tags.includes('calm'));
}));

test('first visit: welcome first, sample data one tap away, then setup stays closed',()=>withPage({},async({page})=>{
  await load(page,base,null);
  assert.ok(await page.locator('#ob').evaluate(el=>el.classList.contains('on')),'welcome opens first, like every Pulse app');
  await page.click('[data-act=lookAround]');
  assert.ok(!(await page.locator('#ob').evaluate(el=>el.classList.contains('on'))));
  assert.equal(await page.evaluate(()=>S.demo),true);
  await page.reload();await page.waitForTimeout(300);
  assert.ok(!(await page.locator('#ob').evaluate(el=>el.classList.contains('on'))),'sample data does not reopen setup');
}));

test('bed and up at the same time are refused in setup',()=>withPage({},async({page})=>{
  await load(page,base,NEW);
  await page.click('[data-obnext]');await page.fill('#obBed','07:00');await page.fill('#obWake','07:00');await page.click('[data-obnext]');
  assert.match(await page.locator('#toastT').innerText(),/need to be different/);
  assert.equal(await page.locator('#obBed').count(),1,'still on the times step');
}));
