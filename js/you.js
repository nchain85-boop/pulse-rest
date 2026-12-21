/* ---------- You: targets, tags, theme, badges, backup, about ---------- */
// Sister apps, in the same order and wording across the Pulse family.
const FAMILY=[['Pulse Fitness','https://nchain85-boop.github.io/pulse-fitness/','workouts and meals'],['Pulse Money','https://nchain85-boop.github.io/pulse-money/','spending and bills']];
function applyTheme(){const t=S.settings.theme,r=document.documentElement;if(t==='light'||t==='dark')r.dataset.theme=t;else delete r.dataset.theme;
  const dark=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.body.dataset.mode=dark?'dark':'light'}
applyTheme();
function backupDue(){if(S.demo||S.entries.length<10)return false;if(!S.lastBackup)return true;return (Date.now()-parseKey(S.lastBackup))/864e5>=7}

function rYou(){const t=S.settings,earned=new Set([...S.badges,...RL.badges(S)]);
  return `${backupDue()?`<div class="card nudge"><h2>Time for a backup</h2><p class="muted">Your data only lives on this phone. Save a copy now and then, in case you lose or change it.</p><button class="btn" data-act="backup">Save a backup</button></div>`:''}
  <div class="card"><h2>Your schedule</h2><p class="big">${t.bed} to ${t.wake}</p><p class="muted">Every day, within ±${t.window} minutes.</p><button class="btn ghost" data-act="targets">Change schedule</button></div>
  <div class="card"><h2>Mood tags</h2><p class="muted">${t.tags.map(esc).join(', ')||'No tags yet'}</p><button class="btn ghost" data-act="tags">Edit tags</button></div>
  <div class="card"><h2>Badges</h2><div class="badges">${RL.BADGES.map(b=>{const got=earned.has(b.id);return `<div class="badge ${got?'got':''}"><span class="bi" aria-hidden="true">${got?icon.moon:icon.lock}</span><b>${esc(b.name)}</b><small>${got?'Earned':esc(b.how)}</small></div>`}).join('')}</div></div>
  <div class="card"><h2>Appearance</h2><div class="seg seg3" role="group" aria-label="Theme">${[['system','Auto'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button data-theme-pick="${k}" aria-pressed="${t.theme===k}" class="${t.theme===k?'on':''}">${l}</button>`).join('')}</div></div>
  <div class="card"><h2>Backup</h2><p class="muted">${S.lastBackup?`Last saved ${fmtDayLong(S.lastBackup)}.`:'No backup saved yet.'}</p><div class="g2"><button class="btn ghost" data-act="backup">Save a backup</button><button class="btn ghost" data-act="restore">Restore</button></div><button class="link" data-act="backupText">Copy backup as text instead</button><button class="link" data-act="backupFamily">Back up all your Pulse apps in one file</button></div>
  ${remindersCard()}
  <div class="card about"><h2>About</h2><p><b>${PROMISE}</b> No account, no tracking, no ads. Calendar reminders are added only if you choose to. <a href="${FAM.PRIVACY}">Privacy notice</a></p>
    <p>Pulse Rest is not a medical tool. If you're worried about your sleep or your mood, talk to your GP.</p>
    <p class="family">${icon.heart}<span>Part of the Pulse family. Also try ${FAMILY.map(([n,u,d])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a> for ${d}`).join(' and ')}.</span></p>
    <button class="link" data-act="startFresh">Erase everything and start fresh</button></div>${FAM.homeLink()}`}

/* ---- schedule ---- */
let tsh=null;
function targetsSheet(){const t=S.settings;tsh={window:t.window};
  openSheet(`<h2>Your schedule</h2><p class="muted">One schedule for every day. Steady times help most.</p>
    <div class="g2 obtimes"><label>Bed<input type="time" id="sBed" value="${t.bed}" step="300"></label><label>Up<input type="time" id="sWake" value="${t.wake}" step="300"></label></div>
    <h3 class="h3">How close counts as on schedule?</h3><div class="chips" role="group" aria-label="Window">${[15,30,45,60].map(m=>`<button class="chip ${t.window===m?'on':''}" data-win="${m}" aria-pressed="${t.window===m}">±${m} min</button>`).join('')}</div>
    <button class="btn wide" data-act="saveTargets" style="margin-top:16px">Save</button>`,{guard:true})}
ACTIONS.targets=()=>targetsSheet();
ACTIONS.saveTargets=()=>{const bed=$('#sBed').value,wake=$('#sWake').value;if(!bed||!wake){toast('Fill in both times');return}
  if(bed===wake){toast('Bed and up times need to be different');return}
  Object.assign(S.settings,{bed,wake,window:tsh.window});ci.bed=null;save();closeSheet();render();toast('Schedule saved')};

/* ---- tags ---- */
let tgs=null;
function tagsSheet(){tgs=[...S.settings.tags];const all=[...new Set([...STARTER_TAGS,...EXTRA_TAGS,...tgs])];
  openSheet(`<h2>Mood tags</h2><p class="muted">Pick the tags you want when you log a mood.</p>
    <div class="chips tagpick" role="group" aria-label="Mood tags">${all.map(t=>`<button class="chip ${tgs.includes(t)?'on':''}" data-tag="${esc(t)}" aria-pressed="${tgs.includes(t)}">${esc(t)}</button>`).join('')}</div>
    <label class="fl" for="newTag">Add your own</label><div class="addtag"><input id="newTag" maxlength="20" placeholder="e.g. hopeful"><button class="btn sm" data-act="addTag">Add</button></div>
    <button class="btn wide" data-act="saveTags" style="margin-top:16px">Save</button>`,{guard:true})}
ACTIONS.tags=()=>tagsSheet();
ACTIONS.addTag=()=>{const v=$('#newTag').value.trim().toLowerCase();if(!v)return;if(!tgs.includes(v))tgs.push(v);
  const box=$('.tagpick');if(!box.querySelector(`[data-tag="${CSS.escape(v)}"]`))box.insertAdjacentHTML('beforeend',`<button class="chip on" data-tag="${esc(v)}" aria-pressed="true">${esc(v)}</button>`);$('#newTag').value='';markDirty()};
ACTIONS.saveTags=()=>{S.settings.tags=tgs;save();closeSheet();render();toast('Tags saved')};

/* ---- backup and restore ---- */
const backupName=()=>`pulse-rest-backup-${dkey()}.json`;
// Backups: a sheet explains what the file holds and offers an optional passphrase before saving.
ACTIONS.backup=()=>openSheet(`<h2>Save a backup</h2><p class="muted">One file with your sleep logs, moods, notes and settings from Pulse Rest.</p><p class="muted fam-note">${FAM.BACKUP_NOTE}</p>${FAM.passFields()}<button class="btn wide" data-act="backupGo">Save the file</button>`,{label:'Save a backup'});
ACTIONS.backupGo=async()=>{const p=FAM.readPass();if(p===null)return;const txt=JSON.stringify({app:'pulse-rest',...S});
  try{FAM.download(p?await FAM.lock(txt,p,'pulse-rest'):txt,backupName().replace('.json',p?'-locked.json':'.json'));S.lastBackup=dkey();save();closeSheet();render();toast(p?'Locked backup saved to your Downloads':'Backup saved to your Downloads')}catch(e){toast('Saving files is blocked here')}};
ACTIONS.backupText=async()=>{const txt=JSON.stringify({app:'pulse-rest',...S});S.lastBackup=dkey();save();
  openSheet(`<h2>Backup as text</h2><p class="muted">Copy this and keep it somewhere safe, like a note or an email to yourself. Paste it into Restore to bring everything back.</p><textarea id="backupOut" rows="6" readonly>${esc(txt)}</textarea><button class="btn wide" data-act="copyBackup" style="margin-top:12px">Copy</button>`);
  render()};
ACTIONS.copyBackup=async()=>{const el=$('#backupOut');try{await navigator.clipboard.writeText(el.value);toast('Copied')}catch(e){el.focus();el.select();toast('Select all and copy')}};
ACTIONS.restore=()=>openSheet(`<h2>Restore a backup</h2><p class="muted">Choose a Pulse Rest backup file, or paste its text.</p>
  <input type="file" id="restoreFile" accept="application/json,.json"><label class="fl" for="restoreTxt">Or paste the text</label><textarea id="restoreTxt" rows="4"></textarea>
  <button class="btn wide" data-act="doRestore" style="margin-top:12px">Restore</button>`);
ACTIONS.doRestore=()=>restoreText($('#restoreTxt').value);
function restoreText(txt){let o;try{o=JSON.parse(txt)}catch(e){o=null}
  if(FAM.isLocked(o)){FAM.askPass(o,restoreText);return {ok:true,locked:true}}
  if(FAM.isFamily(o))return restoreFamily(o);
  if(!o||typeof o!=='object'){toast("That doesn't look like a Pulse Rest backup");return {ok:false}}
  const ours=o.app==='pulse-rest'||(o.v&&Array.isArray(o.entries));
  const other=o.app==='pulse-money'?'Pulse Money':o.app==='pulse'||Array.isArray(o.sessions)||Array.isArray(o.food)?'Pulse Fitness':null;
  if(!ours){toast(other?`This backup is from ${other}. Restore it there instead.`:"That doesn't look like a Pulse Rest backup");return {ok:false}}
  ask('Restore this backup? It replaces everything currently stored in Pulse Rest on this phone.',()=>{const prev=JSON.stringify(S);const {app,...rest}=o;void app;
    S=migrate(rest);S.demo=false;S.onboarded=true;save();applyTheme();closeSheet();render();toast('Backup restored',()=>{S=JSON.parse(prev);save();applyTheme();render()})},'Restore',{safe:true,title:'Restore backup?'});
  return {ok:true}}
document.addEventListener('change',e=>{if(e.target.id==='restoreFile'){const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>restoreText(r.result);r.readAsText(f);e.target.value=''}});

document.addEventListener('click',e=>{
  const th=e.target.closest('[data-theme-pick]');if(th){S.settings.theme=th.dataset.themePick;save();applyTheme();render();return}
  const w=e.target.closest('#sheet [data-win]');if(w&&tsh){tsh.window=+w.dataset.win;w.parentNode.querySelectorAll('.chip').forEach(c=>{const on=c===w;c.classList.toggle('on',on);c.setAttribute('aria-pressed',String(on))});markDirty();return}
  const tg=e.target.closest('.tagpick [data-tag]');if(tg&&tgs){const t=tg.dataset.tag,i=tgs.indexOf(t);i<0?tgs.push(t):tgs.splice(i,1);tg.classList.toggle('on',i<0);tg.setAttribute('aria-pressed',String(i<0));markDirty()}
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyTheme);

/* ---- Pulse family: one backup for every app, and calendar reminders ---- */
ACTIONS.backupFamily=()=>openSheet(`<h2>Back up every Pulse app</h2><p class="muted">One file with everything stored on this phone by ${FAM.ORDER.filter(a=>localStorage.getItem(FAM.APPS[a].store)).map(a=>FAM.APPS[a].name).join(', ')||'your Pulse apps'}.</p><p class="muted fam-note">${FAM.BACKUP_NOTE}</p>${FAM.passFields()}<button class="btn wide" data-act="backupFamilyGo">Save the file</button>`,{label:'Back up every Pulse app'});
ACTIONS.backupFamilyGo=async()=>{const p=FAM.readPass();if(p===null)return;try{const n=await FAM.backupAllFile(p);S.lastBackup=dkey();save();closeSheet();render();toast(`${p?'Locked backup':'Backup'} of ${n} Pulse app${n===1?'':'s'} saved to your Downloads`)}catch(e){toast('Saving files is blocked here')}};
function restoreFamily(f){const names=FAM.summary(f);if(!names.length){toast('That backup is empty');return {ok:false}}
  ask(`This family backup has ${names.join(', ')}. Restoring replaces what each of those apps has stored on this phone.`,()=>{FAM.restoreAll(f);location.reload()},'Restore all',{safe:true,title:'Restore every app?'});return {ok:true}}
function restReminders(){const g=S.settings,wind=RL.fromMin((RL.toMin(g.bed)-30+1440)%1440),url=location.href.split('#')[0];
  return [{label:'Start winding down',when:`Every night at ${wind}, 30 minutes before bed`,title:'Pulse Rest: wind down',details:`Bed at ${g.bed}. Screens down, lights low.`,time:wind,url,file:'pulse-rest-winddown'},
    {label:'Morning check-in',when:`Every morning at ${g.wake}`,title:'Pulse Rest: morning check-in',details:'Log last night and how you feel. It takes a few seconds.',time:g.wake,url,file:'pulse-rest-morning'}]}
function remindersCard(){if(S.demo)return '';const list=restReminders();FAM.bindReminders(list);return `<div class="card"><h2>Reminders</h2>${FAM.remindersHTML(list)}</div>`}
