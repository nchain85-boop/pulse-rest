/* ---------- Today: a timeline of the day ----------
   Morning check-in (last night prefilled with the targets, plus a mood), mood any time, an evening wind-down card,
   and a gentle support card when several days in a row have been very low. */
const target=()=>({bed:S.settings.bed,wake:S.settings.wake,window:S.settings.window});
const clock=iso=>{const d=new Date(iso);return pad(d.getHours())+':'+pad(d.getMinutes())};
const hmLen=m=>`${Math.floor(m/60)}h ${m%60}m`;
const moodOf=n=>RL.MOODS.find(m=>m[0]===n);
const faces=(sel,cls='',label='How are you feeling?')=>`<div class="faces ${cls}" role="group" aria-label="${label}">${RL.MOODS.map(([n,e,l])=>`<button class="face" data-mood="${n}" aria-label="${l}" aria-pressed="${sel===n}"><span aria-hidden="true">${e}</span><small>${l}</small></button>`).join('')}</div>`;
const tagChips=(tags,sel)=>`<div class="chips" role="group" aria-label="Tags">${tags.map(t=>`<button class="chip ${sel.includes(t)?'on':''}" data-tag="${esc(t)}" aria-pressed="${sel.includes(t)}">${esc(t)}</button>`).join('')}</div>`;
const ci={bed:null,up:null,mood:null,tags:[]}; // the morning check-in being filled in

function rToday(){const now=new Date(),dk=RL.dayKeyFor(now),t=target(),out=[];
  if(RL.supportNeeded({entries:S.entries,today:now,lastShown:S.supportShown}))out.push(supportCard());
  const wd=RL.windDown(now,t,S.entries);if(wd)out.push(windCard(wd));
  if(dk===dkey(now)&&!S.sleep[dk])out.push(checkinCard());
  if(streakNow()===0&&Object.keys(S.sleep).length)out.push(`<p class="muted center">New streak starts tonight. Aim for ${S.settings.bed}.</p>`);
  out.push(timeline(dk));
  if(!S.demo)out.unshift(FAM.homeScreenBanner('Pulse Rest'));
  out.push(`<button class="btn wide nowbtn" data-act="moodNow">${icon.heart} How are you now?</button>`);
  const missed=[1,2,3,4,5,6,7].some(i=>!S.sleep[dkey(addDays(parseKey(dk),-i))]);
  if(missed)out.push(`<p class="center"><button class="link" data-act="addNight">Add a night you missed</button></p>`);
  if(!S.demo)out.push(FAM.strip('pulse-rest'),FAM.insightsCard('pulse-rest'));
  return out.join('');
}

function checkinCard(){const t=target();if(ci.bed==null){ci.bed=t.bed;ci.up=t.wake}
  return `<div class="card checkin"><h2>How did you sleep?</h2><p class="muted">Last night</p>
    ${timeRow('bed','Bed','ciBed',ci.bed)}${timeRow('up','Up','ciUp',ci.up)}
    <p class="cilen" id="ciLen">${ciLen()}</p>
    <h3 class="h3">How are you feeling?</h3>${faces(ci.mood,'ci','How are you feeling this morning?')}
    ${tagChips(S.settings.tags,ci.tags).replace('class="chips"','class="chips ci"')}
    <button class="btn wide" data-act="saveCheckin">Save</button></div>`}
function timeRow(k,label,id,v){return `<div class="trow"><label for="${id}">${label}</label><button class="stp" data-step="${k}:-5" aria-label="${label} 5 minutes earlier">−</button><input type="time" id="${id}" value="${v}" step="300"><button class="stp" data-step="${k}:5" aria-label="${label} 5 minutes later">+</button></div>`}
function ciLen(){const c=RL.checkNight(ci.bed,ci.up,RL.dayKeyFor(new Date()));if(!c.ok)return `<span class="warn">${esc(c.msg)}</span>`;
  const ok=RL.onTarget({bed:ci.bed,up:ci.up},target());return `${hmLen(c.mins)} · ${ok?'within your window ✓':'outside your window'}${c.confirm?' · that\'s a long night':''}`}

function timeline(dk){const log=S.sleep[dk],es=RL.entriesFor(S.entries,dk).sort((a,b)=>a.t<b.t?-1:1);
  const rows=[];
  if(log){const m=RL.sleepMinutes(log.bed,log.up,dk),ok=RL.onTarget(log,target());rows.push(`<li class="tl sleep"><span class="tm">${log.up}</span><span class="ic" aria-hidden="true">${icon.moon}</span><span class="tx">Slept ${log.bed} to ${log.up} · ${hmLen(m)}${ok?' · on schedule':''}</span><button class="link sm" data-act="editNight" data-k="${dk}">Edit</button></li>`)}
  es.forEach(e=>{const [,em,l]=moodOf(e.score);rows.push(`<li class="tl"><button class="tlb" data-entry="${e.id}" aria-label="${clock(e.t)}, ${l}. Edit"><span class="tm">${clock(e.t)}</span><span class="em" aria-hidden="true">${em}</span><span class="tx"><b>${l}</b>${e.tags.length?' · '+e.tags.map(esc).join(', '):''}${e.note?`<br><span class="muted">“${esc(e.note)}”</span>`:''}</span></button></li>`)});
  return `<div class="card"><h2>${fmtDayLong(dk)}</h2>${rows.length?`<ul class="tline">${rows.join('')}</ul>`:'<p class="muted">Nothing logged yet today.</p>'}</div>`}

function windCard(w){const soon=w.mode==='soon';
  return `<div class="card wind" id="winddown"><h2>${soon?`Bed in ${w.minsToBed} min`:'Past your bedtime'}</h2><p class="muted">${soon?'Time to start winding down. How was today?':'A quick check-in, then put the phone down. How was today?'}</p>${faces(null,'wd','How was today?')}</div>`}
function supportCard(){return `<div class="card support" role="region" aria-label="Support"><h2>It sounds like things have been hard</h2>
  <p>You've logged some very low days recently. You don't have to manage on your own. Talking to someone can help.</p>
  <ul class="plain">${FAM.crisisItems()}</ul>
  <button class="btn ghost" data-act="dismissSupport">Thanks, hide this for now</button></div>`}

/* ---- logging ---- */
function newEntry(score,tags,note,src){return {id:uid(),t:new Date().toISOString(),score,tags,note,src}}
function afterLog(){
  save();const got=S.demo?[]:RL.badges(S).filter(b=>!S.badges.includes(b));
  if(got.length){S.badges.push(...got);save();got.forEach(id=>badgeFlip(RL.BADGES.find(b=>b.id===id),{icon:icon.moon}))}
  render()}
// Until you check in, the streak shows as if last night will be on schedule, so one missed night doesn't read as 0
// while a freeze can still cover it.
function streakNow(){const t=target(),now=new Date(),r=RL.streak({sleep:S.sleep,target:t,today:now});if(r.todayDone)return r.cur;
  const k=RL.dayKeyFor(now),hyp=RL.streak({sleep:{...S.sleep,[k]:{bed:t.bed,up:t.wake}},target:t,today:now});return Math.max(r.cur,hyp.cur-1)}
// Asks before saving a night over 14 hours, refuses one that doesn't add up.
function nightOk(bed,up,k,go){const c=RL.checkNight(bed,up,k);if(!c.ok){toast(c.msg.split('. ')[0]);return}
  if(c.confirm){ask(`That's ${hmLen(c.mins)} of sleep. Is that right?`,go,'Yes, save it',{safe:true,title:'A long night',no:'Change times'});return}go()}
ACTIONS.saveCheckin=()=>{const dk=RL.dayKeyFor(new Date());nightOk(ci.bed,ci.up,dk,saveCheckinNow)};
function saveCheckinNow(){const dk=RL.dayKeyFor(new Date()),prev=streakNow();
  S.sleep[dk]={bed:ci.bed,up:ci.up};if(ci.mood)S.entries.push(newEntry(ci.mood,[...ci.tags],'','morning'));
  Object.assign(ci,{bed:null,up:null,mood:null,tags:[]});
  const cur=streakNow();if(cur>prev&&(cur===7||cur===30))streakFlare(cur,{icon:icon.moon,title:`${cur} nights on schedule`,line:cur>=30?'A month of steady sleep. Lovely.':'A full week of steady nights.'});else{const b=$('[data-act=saveCheckin]');if(b)burst(...centerOf(b))}
  vib(15);afterLog();toast('Morning check-in saved')}
ACTIONS.moodNow=()=>moodSheet();
ACTIONS.dismissSupport=()=>{S.supportShown=RL.dayKeyFor(new Date());save();render()};
ACTIONS.addNight=()=>nightSheet(dkey(addDays(parseKey(RL.dayKeyFor(new Date())),-1)));
ACTIONS.editNight=a=>nightSheet(a.dataset.k,true);

/* ---- mood sheet: add or edit an entry ---- */
let msh=null;
function moodSheet(id){const e=id?S.entries.find(x=>x.id===id):null;msh={id,score:e?.score||null,tags:e?[...e.tags]:[],src:e?.src||'now'};
  const tags=[...new Set([...S.settings.tags,...msh.tags])];
  openSheet(`<h2>${e?`Mood at ${clock(e.t)}`:'How are you now?'}</h2>${faces(msh.score,'ms')}
    <h3 class="h3">Anything to add?</h3>${tagChips(tags,msh.tags)}
    <label class="fl" for="moodNote">Note (optional)</label><input id="moodNote" maxlength="120" value="${esc(e?.note||'')}" placeholder="One line about it">
    <div class="g2"><button class="btn" data-act="saveMood">Save</button>${e?'<button class="btn ghost" data-act="delEntry">Delete</button>':'<button class="btn ghost" data-act="close">Cancel</button>'}</div>`,{guard:true})}
ACTIONS.saveMood=()=>{if(!msh.score){toast('Pick how you feel first');return}const note=$('#moodNote').value.trim();
  if(msh.id){const e=S.entries.find(x=>x.id===msh.id);Object.assign(e,{score:msh.score,tags:msh.tags,note})}else S.entries.push(newEntry(msh.score,msh.tags,note,'now'));
  closeSheet();vib(12);afterLog();toast('Mood saved')};
ACTIONS.delEntry=()=>{const i=S.entries.findIndex(x=>x.id===msh.id);if(i<0)return;const [it]=S.entries.splice(i,1);closeSheet();save();render();
  toast('Entry deleted',()=>{S.entries.splice(i,0,it);save();render()})};

/* ---- night sheet: log or edit a night you missed ---- */
let nsh=null;
function nightSheet(k,edit){const log=S.sleep[k]||{bed:S.settings.bed,up:S.settings.wake};nsh={k,edit:!!edit};
  openSheet(`<h2>${edit?'Edit night':'Add a night'}</h2><label class="fl" for="nightDate">Morning you woke up</label><input type="date" id="nightDate" value="${k}" max="${RL.dayKeyFor(new Date())}" ${edit?'disabled':''}>
    <div class="g2 obtimes"><label>Bed<input type="time" id="nightBed" value="${log.bed}" step="300"></label><label>Up<input type="time" id="nightUp" value="${log.up}" step="300"></label></div>
    ${edit?'<div class="g2"><button class="btn" data-act="saveNight">Save</button><button class="btn ghost" data-act="delNight">Delete night</button></div>':'<button class="btn wide" data-act="saveNight">Save</button>'}`,{guard:true})}
ACTIONS.saveNight=()=>{const k=$('#nightDate').value,bed=$('#nightBed').value,up=$('#nightUp').value;if(!k||!bed||!up){toast('Fill in the date and both times');return}
  if(k>RL.dayKeyFor(new Date())){toast("That night hasn't happened yet");return}
  const put=()=>{S.sleep[k]={bed,up};closeSheet();afterLog();toast('Night saved')};
  nightOk(bed,up,k,()=>{if(!nsh?.edit&&S.sleep[k]){const o=S.sleep[k];ask(`You already logged ${fmtDayLong(k)} (${o.bed} to ${o.up}). Replace it?`,put,'Replace',{safe:true,title:'Replace this night?'});return}
    put()})};
ACTIONS.delNight=()=>{const k=nsh.k,old=S.sleep[k];delete S.sleep[k];closeSheet();save();render();toast('Night deleted',()=>{S.sleep[k]=old;save();render()})};

/* ---- taps on faces, tags and steppers ---- */
document.addEventListener('click',e=>{
  const st=e.target.closest('[data-step]');if(st){const [k,d]=st.dataset.step.split(':');ci[k]=RL.fromMin(RL.toMin(ci[k])+ +d);$(k==='bed'?'#ciBed':'#ciUp').value=ci[k];$('#ciLen').innerHTML=ciLen();vib(6);return}
  const en=e.target.closest('[data-entry]');if(en){moodSheet(en.dataset.entry);return}
  const f=e.target.closest('[data-mood]');
  if(f){const n=+f.dataset.mood,grp=f.closest('.faces');
    if(grp.classList.contains('wd')){S.entries.push(newEntry(n,[],'','winddown'));burst(...centerOf(f));vib(12);afterLog();toast('Sleep well');return}
    if(grp.classList.contains('ci'))ci.mood=n;else if(msh)msh.score=n;
    grp.querySelectorAll('.face').forEach(b=>b.setAttribute('aria-pressed',String(b===f)));vib(8);if(grp.classList.contains('ms'))markDirty();return}
  const tg=e.target.closest('[data-tag]');
  if(tg&&!tg.closest('#ob,.tagpick')){const list=tg.closest('.chips').classList.contains('ci')?ci.tags:msh?.tags;if(!list)return;const t=tg.dataset.tag,i=list.indexOf(t);
    i<0?list.push(t):list.splice(i,1);tg.classList.toggle('on',i<0);tg.setAttribute('aria-pressed',String(i<0));if(tg.closest('#sheet'))markDirty()}
});
document.addEventListener('input',e=>{if(e.target.id==='ciBed'||e.target.id==='ciUp'){const key=e.target.id==='ciBed'?'bed':'up';ci[key]=e.target.value||ci[key];$('#ciLen').innerHTML=ciLen()}});
function renderHeader(){$('#streakN').textContent=streakNow();$('#flame').setAttribute('aria-label',`${streakNow()} nights on schedule`);
  const h=new Date().getHours();const subs={trends:'How your sleep and mood are going.',you:'Schedule, reminders and settings.'};
  $('#sub').textContent=subs[tab]||(h<4||h>=21?'Wind down gently.':h<12?'Good morning.':h<18?'Good afternoon.':'Good evening.')}
