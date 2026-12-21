// You: targets, tags, theme, backup and restore, badges, and the Pulse family line.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('fs');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const settings={bed:'23:00',wake:'07:00',window:30,tags:['calm','stressed'],theme:'system'};
const ME=(o={})=>({v:1,demo:false,onboarded:true,settings,sleep:{'2026-12-18':{bed:'23:00',up:'07:00'}},entries:[{id:'a',t:'2026-12-18T09:00:00',score:4,tags:[],note:'',src:'morning'}],...o});
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-rest.v1')));
const you=async page=>{await page.click('#tabs [data-tab=you]');await page.waitForTimeout(200);return page.locator('#v-you')};

test('change targets',()=>withPage({now:'2026-12-19T08:00:00'},async({page})=>{
  await load(page,base,ME({sleep:{}}));
  await you(page);await page.click('[data-act=targets]');
  await page.fill('#sBed','22:30');await page.click('#sheet [data-win="45"]');await page.click('[data-act=saveTargets]');
  const S=await state(page);assert.equal(S.settings.bed,'22:30');assert.equal(S.settings.window,45);
  await page.click('#tabs [data-tab=today]');
  assert.equal(await page.inputValue('#ciBed'),'22:30');
}));

test('add and remove a tag',()=>withPage({now:'2026-12-19T15:00:00'},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('[data-act=tags]');
  await page.click('#sheet [data-tag="grateful"]');await page.click('#sheet [data-tag="stressed"]');await page.click('[data-act=saveTags]');
  const S=await state(page);assert.ok(S.settings.tags.includes('grateful'));assert.ok(!S.settings.tags.includes('stressed'));
  await page.click('#tabs [data-tab=today]');await page.click('[data-act=moodNow]');
  assert.equal(await page.locator('#sheet [data-tag="grateful"]').count(),1);
}));

test('theme dark persists',()=>withPage({},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('[data-theme-pick=dark]');
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
  await page.reload();await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
}));

test('backup round trip',()=>withPage({now:'2026-12-19T10:00:00'},async({page})=>{
  await load(page,base,ME());
  await you(page);
  await page.click('[data-act=backup]');assert.match(await page.locator('#sheet').innerText(),/readable text/);
  const [dl]=await Promise.all([page.waitForEvent('download'),page.click('[data-act=backupGo]')]);
  assert.equal(dl.suggestedFilename(),'pulse-rest-backup-2026-12-19.json');
  const txt=fs.readFileSync(await dl.path(),'utf8');
  await page.evaluate(()=>{S=fresh();S.onboarded=true;save();render()});
  await page.click('[data-act=restore]');await page.fill('#restoreTxt',txt);await page.click('[data-act=doRestore]');
  await page.click('#askYes');
  const S=await state(page);assert.equal(S.entries.length,1);assert.ok(S.sleep['2026-12-18']);assert.equal(S.app,undefined);
}));

test('refuses a Pulse fitness backup',()=>withPage({},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('[data-act=restore]');
  await page.fill('#restoreTxt',JSON.stringify({settings:{kcal:2000},sessions:[],food:[]}));await page.click('[data-act=doRestore]');
  assert.match(await page.locator('#toastT').innerText(),/This backup is from Pulse Fitness/);
  assert.equal((await state(page)).entries.length,1);
}));

test('refuses junk',()=>withPage({},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('[data-act=restore]');
  await page.fill('#restoreTxt','hello');await page.click('[data-act=doRestore]');
  assert.match(await page.locator('#toastT').innerText(),/That doesn't look like a Pulse Rest backup/);
}));

test('family and promise',()=>withPage({},async({page})=>{
  await load(page,base,ME());
  const v=await you(page);const t=await v.innerText();
  assert.match(t,/Private by design\. Your logs are stored only on this phone\./);
  assert.equal(await v.locator('a[href="https://nchain85-boop.github.io/pulse/"]').count(),1,'family home link');
  assert.equal(await v.locator('a[href="https://nchain85-boop.github.io/pulse/privacy.html"]').count(),2,'privacy links');
  assert.match(t,/Part of the Pulse family/);
  for(const app of ['fitness','money'])assert.equal(await v.locator(`a[href="https://nchain85-boop.github.io/pulse-${app}/"]`).count(),1,app);
}));

test('a backup from Pulse Money is named, not called junk',()=>withPage({},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('[data-act=restore]');
  await page.fill('#restoreTxt',JSON.stringify({app:'pulse-money',settings:{},spends:[]}));await page.click('[data-act=doRestore]');
  assert.match(await page.locator('#toastT').innerText(),/from Pulse Money/);
}));

test('badges show earned and how to earn the rest',()=>withPage({now:'2026-12-19T10:00:00'},async({page})=>{
  const sleep={};for(let d=12;d<=18;d++)sleep['2026-12-'+d]={bed:'23:00',up:'07:00'};
  await load(page,base,ME({sleep,badges:['week1']}));
  const v=await you(page);
  // seven logged nights in a row also count as seven morning check-ins
  assert.equal(await v.locator('.badge.got').count(),2);
  const got=(await v.locator('.badge.got').allInnerTexts()).join('|');
  assert.match(got,/Steady week/);assert.match(got,/Morning habit/);
  assert.match(await v.innerText(),/Thirty nights on schedule in total/);
}));

test('erase asks first when there is real data',()=>withPage({},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('#v-you [data-act=startFresh]');
  assert.ok(await page.locator('#askYes').isVisible());
  assert.equal((await state(page)).entries.length,1);
  await page.click('#askYes');
  assert.equal((await state(page)).entries.length,0);
}));

test('backup can be copied as text',()=>withPage({now:'2026-12-19T10:00:00'},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('[data-act=backupText]');
  const txt=await page.inputValue('#backupOut');
  const o=JSON.parse(txt);assert.equal(o.app,'pulse-rest');assert.equal(o.entries.length,1);
  assert.equal((await state(page)).lastBackup,'2026-12-19');
}));

test('locked backup: needs the passphrase to restore',()=>withPage({now:'2026-12-19T10:00:00'},async({page})=>{
  await load(page,base,ME());
  await you(page);await page.click('[data-act=backup]');
  await page.click('.fam-lock summary');await page.fill('#famPass','short');await page.click('[data-act=backupGo]');
  assert.match(await page.locator('#famPassHint').innerText(),/8 or more/);
  await page.fill('#famPass','long enough pass');await page.fill('#famPass2','different pass');await page.click('[data-act=backupGo]');
  assert.match(await page.locator('#famPassHint').innerText(),/don't match/);
  await page.fill('#famPass2','long enough pass');
  const [dl]=await Promise.all([page.waitForEvent('download'),page.click('[data-act=backupGo]')]);
  assert.equal(dl.suggestedFilename(),'pulse-rest-backup-2026-12-19-locked.json');
  const txt=fs.readFileSync(await dl.path(),'utf8');assert.ok(!/entries|sleep/.test(txt),'file is encrypted');
  await page.evaluate(()=>{S=fresh();S.onboarded=true;save();render()});
  await page.click('[data-act=restore]');await page.fill('#restoreTxt',txt);await page.click('[data-act=doRestore]');
  await page.waitForSelector('#famUnlock');await page.fill('#famUnlock','wrong pass');await page.click('[data-famunlock]');
  await page.waitForFunction(()=>/doesn't match/.test(document.querySelector('#famUnlockHint').textContent));
  await page.fill('#famUnlock','long enough pass');await page.click('[data-famunlock]');
  await page.waitForSelector('#askYes');await page.click('#askYes');
  const S=await state(page);assert.equal(S.entries.length,1);assert.ok(S.sleep['2026-12-18']);
}));
