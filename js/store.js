/* ---------- saved data ----------
   Everything lives on this phone in localStorage under pulse-rest.v1. Pulse (fitness) uses pulse.v1 on the same
   site; never touch it. migrate() fills in anything missing so older or partial data keeps working. */
const KEY='pulse-rest.v1';
const STARTER_TAGS=['rested','calm','happy','energised','tired','stressed','anxious','low'];
const EXTRA_TAGS=['hopeless','lonely','grateful','focused'];
function fresh(){return {v:1,demo:false,onboarded:false,
  settings:{bed:'23:00',wake:'07:00',window:30,tags:[...STARTER_TAGS],theme:'system'},
  sleep:{},entries:[],badges:[],lastBackup:null,backupNag:null,supportShown:null}}
// Saved data can come from a backup file someone was sent, so every field is checked before it reaches the page.
const HHMM=/^([01]\d|2[0-3]):[0-5]\d$/,DAYK=/^\d{4}-\d\d-\d\d$/,SAFEID=/^[\w-]{1,40}$/;
function migrate(o){const n=fresh(),out={...n,...o,settings:{...n.settings,...(o&&o.settings||{})}},g=out.settings;
  if(!HHMM.test(g.bed))g.bed=n.settings.bed;if(!HHMM.test(g.wake))g.wake=n.settings.wake;
  if(![15,30,45,60].includes(g.window))g.window=30;if(!['system','light','dark'].includes(g.theme))g.theme='system';
  g.tags=Array.isArray(g.tags)?g.tags.filter(t=>typeof t==='string'&&t.length<=24):[...STARTER_TAGS];
  const sl=out.sleep&&typeof out.sleep==='object'&&!Array.isArray(out.sleep)?out.sleep:{};out.sleep={};
  Object.entries(sl).forEach(([k,v])=>{if(DAYK.test(k)&&v&&HHMM.test(v.bed)&&HHMM.test(v.up))out.sleep[k]={bed:v.bed,up:v.up}});
  out.entries=(Array.isArray(out.entries)?out.entries:[]).filter(e=>e&&Number.isInteger(e.score)&&e.score>=1&&e.score<=5&&!isNaN(new Date(e.t)))
    .map(e=>({id:SAFEID.test(e.id)?e.id:uid(),t:new Date(e.t).toISOString(),score:e.score,tags:Array.isArray(e.tags)?e.tags.filter(t=>typeof t==='string').slice(0,12):[],
      note:typeof e.note==='string'?e.note.slice(0,200):'',src:['morning','now','winddown'].includes(e.src)?e.src:'now'}));
  out.badges=Array.isArray(out.badges)?out.badges.filter(b=>RL.BADGES.some(x=>x.id===b)):[];
  ['lastBackup','backupNag','supportShown'].forEach(k=>{if(out[k]!=null&&!DAYK.test(out[k]))out[k]=null});
  out.v=1;return out}
let S;
// All Pulse apps share one web address, so they share the phone's storage allowance. If saving fails, say so once
// rather than losing changes without a word. Once there is real data, ask the browser not to clear it when space runs low.
let saveWarned=false,persistAsked=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!saveWarned&&typeof toast==='function'){saveWarned=true;toast("Your phone couldn't save that. Free up some space, then save a backup.")}}
  if(!persistAsked&&!S.demo&&navigator.storage?.persist){persistAsked=true;navigator.storage.persist().catch(()=>{})}
  famPublish()}
// Share last night's sleep and each day's average mood (numbers only, never notes or tags) with the other Pulse apps on this phone.
// Sample data is never shared.
function famPublish(){if(typeof FAM==='undefined'||!S)return;try{if(S.demo||!S.onboarded){FAM.forget('pulse-rest');return}
  const days={},cut=FAM.addDays(dkey(),-120),moods={};
  Object.entries(S.sleep).forEach(([k,v])=>{if(k>=cut)days[k]={sleep:RL.sleepMinutes(v.bed,v.up,k)}});
  S.entries.forEach(e=>{const k=RL.dayKeyFor(new Date(e.t));if(k>=cut)(moods[k]??=[]).push(e.score)});
  Object.entries(moods).forEach(([k,a])=>{(days[k]??={}).mood=Math.round(a.reduce((s,x)=>s+x,0)/a.length*10)/10});
  const dk=RL.dayKeyFor(new Date()),log=S.sleep[dk],t={bed:S.settings.bed,wake:S.settings.wake,window:S.settings.window};
  const len=m=>`${Math.floor(m/60)}h ${pad(m%60)}m`;
  FAM.publish('pulse-rest',{line:log?`Slept ${len(RL.sleepMinutes(log.bed,log.up,dk))}${RL.onTarget(log,t)?' · on schedule':''}`:"Last night isn't logged yet",days})}catch(e){}}

/* Sample data: three weeks ending last night, so Today, Trends and patterns have something to show.
   A small seeded random keeps it the same on every load. */
function seedDemo(){
  const n=fresh();n.demo=true;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const now=new Date(),todayKey=RL.dayKeyFor(now),t0=parseKey(todayKey);
  const at=(k,hhmm)=>{const [h,m]=hhmm.split(':').map(Number),d=parseKey(k);if(h<4)d.setDate(d.getDate()+1);d.setHours(h,m,0,0);return d.toISOString()};
  for(let i=21;i>=1;i--){const k=dkey(addDays(t0,-i)),short=rnd()<.3;
    const bed=RL.fromMin(RL.toMin(short?'00:20':'23:00')+Math.round((rnd()-.5)*40)),up=RL.fromMin(RL.toMin(short?'06:30':'07:00')+Math.round((rnd()-.5)*30));
    n.sleep[k]={bed,up};
    const base=short?2.6:3.9,mk=(h,adj,src,tags)=>({id:uid(),t:at(k,h),score:Math.max(1,Math.min(5,Math.round(base+adj+(rnd()-.5)))),tags,note:'',src});
    n.entries.push(mk('07:40',.3,'morning',[short?'tired':'rested']));
    if(rnd()<.8)n.entries.push(mk('15:10',-.7,'now',[rnd()<.5?'stressed':'calm']));
    if(rnd()<.6)n.entries.push(mk('22:15',.2,'winddown',['calm']));
  }
  return n;
}
function startFresh(){const keep=S?.settings?.theme;S=fresh();if(keep)S.settings.theme=keep;save();render();if(typeof openOb==='function')openOb()}
function loadState(){let raw=null;try{raw=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!raw||typeof raw!=='object'){S=seedDemo();save()}else{const before=JSON.stringify(raw);S=migrate(raw);if(JSON.stringify(S)!==before)save()}}
loadState();

// Sample-data banner on Today.
function renderDemo(){$('#demo').innerHTML=S.demo&&tab==='today'?`<div class="banner" role="region" aria-label="Sample data"><span>This is sample data, so you can look around.</span><button data-act="startFresh">Start fresh</button></div>`:''}
ACTIONS.startFresh=()=>{if(S.demo||(!S.entries.length&&!Object.keys(S.sleep).length)){startFresh();return}
  ask('This erases all your sleep logs and moods on this phone. Save a backup first if you might want them back.',startFresh,'Erase everything',{title:'Erase everything?'})};
