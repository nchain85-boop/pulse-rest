// App shell: loads clean and fully local, three tabs, offline, and a service worker that leaves Pulse alone.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const ready=page=>page.evaluate(async()=>{const reg=await navigator.serviceWorker.register('sw.js');const w=reg.installing||reg.waiting||reg.active;
  if(w.state!=='activated')await new Promise(res=>w.addEventListener('statechange',()=>{if(w.state==='activated')res()}));return caches.keys()});

test('loads with no errors and no outside requests',()=>withPage({},async({page,errors,requests})=>{
  await load(page,base,null);
  assert.deepEqual(errors,[]);
  const outside=requests.filter(u=>!u.startsWith(base));
  assert.deepEqual(outside,[]);
}));

test('three tabs switch views',()=>withPage({},async({page})=>{
  await load(page,base,{v:1,onboarded:true,demo:false});
  for(const [tab,title] of [['trends','Trends'],['you','You'],['today','Today']]){
    await page.click(`#tabs [data-tab=${tab}]`);await page.waitForTimeout(150);
    assert.ok(await page.locator('#v-'+tab).evaluate(el=>el.classList.contains('on')));
    assert.equal(await page.locator('#title').innerText(),title);
  }
}));

test('works offline after first visit',()=>withPage({},async({page,ctx})=>{
  await load(page,base,{v:1,onboarded:true,demo:false});
  await ready(page);
  await ctx.setOffline(true);
  await page.reload();await page.waitForTimeout(300);
  assert.equal(await page.locator('#title').innerText(),'Today');
  assert.equal(await page.locator('#tabs button').count(),3);
  assert.ok(await page.locator('#v-today').evaluate(el=>el.classList.contains('on')));
}));

test('only clears its own caches',()=>withPage({},async({page})=>{
  await page.goto(base+'/icons/icon-192.png');
  await page.evaluate(async()=>{await caches.open('pulse-v5');await caches.open('pulse-rest-0')});
  await page.goto(base+'/index.html');
  const keys=await ready(page);
  assert.ok(keys.includes('pulse-v5'),'Pulse cache kept: '+keys);
  assert.ok(!keys.includes('pulse-rest-0'),'old Rest cache removed: '+keys);
}));

test('link preview tags point at a small absolute image',async()=>{
  const fs=require('fs'),path=require('path');const html=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
  const img=html.match(/property="og:image" content="([^"]+)"/)[1];
  assert.equal(img,'https://nchain85-boop.github.io/pulse-rest/icons/og-image.jpg');
  assert.ok(fs.statSync(path.join(__dirname,'../../icons/og-image.jpg')).size<300*1024);
  assert.match(html,/name="twitter:card" content="summary_large_image"/);
});
