/* ---------- saved data ----------
   Everything lives on this phone in localStorage under pulse-rest.v1. Pulse (fitness) uses pulse.v1 on the same
   site; never touch it. migrate() fills in anything missing so older or partial data keeps working. */
const KEY='pulse-rest.v1';
const STARTER_TAGS=['rested','calm','happy','energised','tired','stressed','anxious','low'];
const EXTRA_TAGS=['hopeless','lonely','grateful','focused'];
function fresh(){return {v:1,demo:false,onboarded:false,
  settings:{bed:'23:00',wake:'07:00',window:30,tags:[...STARTER_TAGS],theme:'system'},
  sleep:{},entries:[],badges:[],lastBackup:null,backupNag:null,supportShown:null}}
function migrate(o){const n=fresh(),out={...n,...o,settings:{...n.settings,...(o&&o.settings||{})}};
  if(!out.sleep||typeof out.sleep!=='object'||Array.isArray(out.sleep))out.sleep={};
  if(!Array.isArray(out.entries))out.entries=[];
  if(!Array.isArray(out.badges))out.badges=[];
  if(!Array.isArray(out.settings.tags))out.settings.tags=[...STARTER_TAGS];
  out.v=1;return out}
let S;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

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
ACTIONS.startFresh=()=>startFresh();
