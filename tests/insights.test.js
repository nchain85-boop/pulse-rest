// Noise and power checks for the family insights (FAM.insights). Run: node --test tests/
const test=require('node:test'),assert=require('node:assert');
const path=require('path');
const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.navigator={languages:['en-GB']};
const fs=require('fs');const FAM=require(['js/family.js','js/kit/family.js'].map(p=>path.join(__dirname,'..',p)).find(p=>fs.existsSync(p)));
// Seeded random numbers so every run is the same.
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
// Build n days of logs ending yesterday. effect: extra sleep minutes the night after training.
function seed(r,n,{effect=0,moodEffect=0,spendEffect=0,noise='uniform'}={}){
  for(const k in store)delete store[k];
  const today=FAM.dk(),from=FAM.addDays(today,-n),fit={},rest={},money={};
  for(let i=0;i<n;i++){const k=FAM.addDays(from,i),tr=r()<0.45;fit[k]={trained:tr?1:0};
    const prevTrained=fit[FAM.addDays(k,-1)]&&fit[FAM.addDays(k,-1)].trained;
    const jitter=noise==='uniform'?(r()*120-60):gauss(r)*45;
    const sleep=Math.round(450+jitter+(prevTrained?effect:0));
    const mood=Math.max(1,Math.min(5,Math.round(3+gauss(r)*1+(tr?moodEffect:0))));
    rest[k]={sleep,mood};
    const short=sleep<390,under=r()<0.6?1:0;
    money[k]={spent:Math.max(0,Math.round(2500+gauss(r)*1500+(short?spendEffect:0))),under};}
  FAM.publish('pulse',{from,days:fit});FAM.publish('pulse-rest',{from,days:rest});FAM.publish('pulse-money',{from,days:money});
}
test('insights stay quiet on pure noise: under 5% of 1,000 random trials, any insight',()=>{
  const r=rng(42);let fired=0,sleepFired=0;const sizes=[8,14,21,30,45,60,90,119];
  for(let t=0;t<1000;t++){seed(r,sizes[t%sizes.length],{noise:t%2?'uniform':'gauss'});const ins=FAM.insights();if(ins.length)fired++;if(ins.some(x=>x.app==='pulse-rest'))sleepFired++}
  console.log(`noise: any insight ${fired}/1000, sleep-after-training ${sleepFired}/1000`);
  assert.ok(sleepFired/1000<0.05,`sleep insight false positives ${sleepFired}/1000`);
  assert.ok(fired/1000<0.05,`any-insight false positives ${fired}/1000`);
});
test('the audit case (4 v 4 days, ±60 min noise) never fires now',()=>{
  const r=rng(7);let fired=0;for(let t=0;t<200;t++){seed(r,8);if(FAM.insights().some(x=>x.app==='pulse-rest'))fired++}
  assert.equal(fired,0);
});
test('a genuine pattern is still found: 45 min more sleep after training, 6 weeks of logs',()=>{
  const r=rng(99);let found=0;for(let t=0;t<200;t++){seed(r,42,{effect:45});if(FAM.insights().some(x=>x.app==='pulse-rest'&&/longer/.test(x.text)))found++}
  console.log(`power: found ${found}/200`);
  assert.ok(found/200>=0.8,`found only ${found}/200`);
});
test('a genuine mood pattern is found and the wording avoids causal claims',()=>{
  const r=rng(5);seed(r,60,{moodEffect:1});const ins=FAM.insights();const m=ins.find(x=>x.app==='pulse');
  assert.ok(m,'mood insight expected');assert.match(m.text,/tended to be brighter/);
  for(const x of ins){assert.doesNotMatch(x.text,/\b(because|causes?|makes you)\b/i)}
});
test('Welch t-test matches a textbook value',()=>{
  assert.equal(FAM.welch([1,2,3,4,5],[2,4,6,8,10]).toFixed(4),'0.1075');
});
test('locked backups: wrong passphrase refused, right one restores the text',async()=>{
  global.crypto=require('node:crypto').webcrypto;global.btoa=s=>Buffer.from(s,'binary').toString('base64');global.atob=s=>Buffer.from(s,'base64').toString('binary');
  const txt=JSON.stringify({app:'pulse-family',apps:{x:{a:1}}});const f=JSON.parse(await FAM.lock(txt,'correct horse','pulse-family'));
  assert.ok(FAM.isLocked(f));assert.ok(!f.data.includes('pulse-family'));
  await assert.rejects(FAM.unlock(f,'wrong'),/wrong-passphrase/);
  assert.equal(await FAM.unlock(f,'correct horse'),txt);
});
