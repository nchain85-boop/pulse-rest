// Unit tests for the shared Pulse family module (js/kit/family.js or js/family.js). Run with: npm test
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const mem={};global.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};
Object.defineProperty(globalThis,'navigator',{value:{languages:['en-GB'],userAgent:'node'},configurable:true,writable:true});
const file=['../js/kit/family.js','../js/family.js'].map(f=>path.join(__dirname,f)).find(f=>fs.existsSync(f));
const FAM=require(file);
const reset=()=>Object.keys(mem).forEach(k=>delete mem[k]);
const T=FAM.dk(),day=n=>FAM.addDays(T,-n);

test('publish keeps only numbers and recent days, forget removes the app',()=>{reset();
  FAM.publish('pulse',{line:'2 of 3 workouts',from:day(200),days:{[day(1)]:{trained:1,note:'x'},[day(150)]:{trained:1},bad:{trained:1}}});
  const e=FAM.read().apps.pulse;assert.deepEqual(Object.keys(e.days),[day(1)]);assert.deepEqual(e.days[day(1)],{trained:1});assert.equal(e.from,day(120));
  FAM.forget('pulse');assert.equal(FAM.read().apps.pulse,undefined);FAM.publish('nope',{});assert.deepEqual(FAM.read().apps,{});
});
test('insights need two apps and enough days on both sides',()=>{reset();
  const tr={},sl={},md={};for(let i=1;i<=20;i++){const t=i%2===0;if(t)tr[day(i)]={trained:1};sl[day(i-1)]={sleep:t?480:420,mood:3};md[day(i)]={...(sl[day(i)]||{}),mood:t?4.2:3}}
  FAM.publish('pulse',{from:day(20),days:tr});assert.equal(FAM.insights().length,0);
  const rest={};for(let i=0;i<=20;i++)rest[day(i)]={sleep:(i-1)%2===0&&i>0?480:420,mood:i%2===0?4.2:3};
  // night ending on day(i) follows day(i+1): trained when (i+1) is even
  for(let i=0;i<=20;i++)rest[day(i)].sleep=((i+1)%2===0)?480:420;
  FAM.publish('pulse-rest',{days:rest});
  const ins=FAM.insights().map(x=>x.text).join(' | ');
  assert.match(ins,/You sleep 1h 0m longer after days you train/);assert.match(ins,/Your mood is brighter on days you train/);
});
test('spending after short nights is compared as a percentage',()=>{reset();
  const rest={},money={};for(let i=1;i<=12;i++){const short=i%2===0;rest[day(i)]={sleep:short?330:470};money[day(i)]={spent:short?1500:1000}}
  FAM.publish('pulse-rest',{days:rest});FAM.publish('pulse-money',{from:day(12),days:money});
  assert.match(FAM.insights().map(x=>x.text).join(),/about 50% more on days after a short night/);
});
test('family backup collects every app and restores them',()=>{reset();
  mem['pulse.v1']=JSON.stringify({settings:{},sessions:[]});mem['pulse-money.v1']=JSON.stringify({spends:[1]});
  const b=JSON.parse(FAM.backupAllText());assert.equal(b.app,'pulse-family');assert.deepEqual(Object.keys(b.apps),['pulse','pulse-money']);
  assert.deepEqual(FAM.summary(b),['Pulse','Pulse Money']);reset();
  assert.deepEqual(FAM.restoreAll(b),['Pulse','Pulse Money']);assert.equal(mem['pulse-money.v1'],'{"spends":[1]}');
  assert.deepEqual(FAM.restoreAll({app:'pulse'}),[]);
});
test('calendar links repeat and local help follows the country',()=>{
  const g=FAM.googleLink({title:'Bedtime',details:'Wind down',time:'22:30',url:'https://x'});assert.match(g,/RRULE%3AFREQ%3DDAILY/);assert.match(g,/T223000\//);
  assert.match(FAM.googleLink({title:'Payday',details:'',time:'09:00',monthDay:31}),/BYMONTHDAY%3D28/);
  assert.match(FAM.crisisItems(),/116 123/);assert.equal(FAM.moneyHelp(),null);
  navigator.languages=['en-AU'];assert.match(FAM.crisisItems(),/13 11 14/);assert.match(FAM.moneyHelp()[0][0],/National Debt Helpline/);
  navigator.languages=['fr'];assert.equal(FAM.country('USD'),'US');assert.equal(FAM.country(),null);assert.match(FAM.crisisItems(),/Outside the UK/);
  navigator.languages=['en-GB'];
});
