/* ---------- Pulse family 1.0.0 ----------
   The same file ships in every Pulse app (Pulse, Pulse Rest, Pulse Money): keep the copies identical.
   The apps live on one web address, so they can share a small summary on this phone under pulse-family.v1.
   Each app publishes only its own short daily numbers (never notes or names) and reads the others' to show
   "your day across Pulse", cross-app insights, one backup for everything, reminders and local help.
   Nothing here talks to a server. */
var FAM=(function(){
  const KEY='pulse-family.v1',KEEP_DAYS=120;
  const SVG=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const APPS={
    pulse:{name:'Pulse',url:'https://nchain85-boop.github.io/pulse-fitness/',what:'workouts and meals',store:'pulse.v1',bg:'linear-gradient(160deg,#ff5a36,#ff8a3d)',
      icon:SVG('<path d="M3 12h4l3-8 4 16 3-8h4"/>')},
    'pulse-rest':{name:'Pulse Rest',url:'https://nchain85-boop.github.io/pulse-rest/',what:'sleep and mood',store:'pulse-rest.v1',bg:'linear-gradient(160deg,#2e2a8c,#7c4dd6)',
      icon:SVG('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')},
    'pulse-money':{name:'Pulse Money',url:'https://nchain85-boop.github.io/pulse-money/',what:'spending and bills',store:'pulse-money.v1',bg:'linear-gradient(160deg,#0b6b4b,#2fa37a)',
      icon:SVG('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 10h18M6 6l9-3 1 3"/>')}};
  const ORDER=['pulse','pulse-rest','pulse-money'];
  const pad=n=>String(n).padStart(2,'0');
  const dk=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const addDays=(k,n)=>{const [y,m,d]=k.split('-').map(Number);return dk(new Date(y,m-1,d+n,12))};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DAYK=/^\d{4}-\d\d-\d\d$/;

  /* ---- shared summary ---- */
  function read(){try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&o.apps&&typeof o.apps==='object')return o}catch(e){}return {v:1,apps:{}}}
  function write(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
  // days: {'YYYY-MM-DD':{...numbers}}, from: first day the app was in use (days without an entry count as zero/none).
  function publish(id,{line='',from=null,days={}}={}){if(!APPS[id])return;const o=read(),cut=addDays(dk(),-KEEP_DAYS),clean={};
    Object.entries(days).forEach(([k,v])=>{if(DAYK.test(k)&&k>=cut&&v&&typeof v==='object'){const n={};Object.entries(v).forEach(([a,b])=>{if(typeof b==='number'&&isFinite(b))n[a]=b});clean[k]=n}});
    o.apps[id]={line:String(line).slice(0,80),from:DAYK.test(from)?(from<cut?cut:from):null,days:clean,updated:new Date().toISOString()};write(o)}
  function forget(id){const o=read();if(o.apps[id]){delete o.apps[id];write(o)}}
  const fresh=e=>e&&e.updated&&(Date.now()-new Date(e.updated))/864e5<3;

  /* ---- "your day across Pulse" ---- */
  function strip(id){const o=read();const rows=ORDER.filter(a=>a!==id).map(a=>{const A=APPS[a],e=o.apps[a],live=fresh(e);
    return `<a class="fam-row" href="${A.url}" target="_blank" rel="noopener"><span class="fam-ic" style="background:${A.bg}">${A.icon}</span><span class="fam-tx"><b>${A.name}</b><small>${live&&e.line?esc(e.line):e?'Open to catch up':'Try it for '+A.what}</small></span><span class="fam-go" aria-hidden="true">›</span></a>`}).join('');
    return `<div class="card fam-card"><h2>Across Pulse</h2>${rows}</div>`}

  /* ---- insights ----
     Simple comparisons of your own days, only shown with at least 4 days on each side and a clear gap. */
  function series(o,id,field,{zero=false}={}){const e=o.apps[id];if(!e)return null;const m={};Object.entries(e.days||{}).forEach(([k,v])=>{if(v[field]!=null)m[k]=v[field]});
    if(zero&&e.from){for(let k=e.from,t=dk();k<=t;k=addDays(k,1))if(m[k]==null)m[k]=0}return m}
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
  function split(keys,test,val){const yes=[],no=[];keys.forEach(k=>{const t=test(k),v=val(k);if(t==null||v==null)return;(t?yes:no).push(v)});return yes.length>=4&&no.length>=4?[mean(yes),mean(no)]:null}
  const hm=m=>{m=Math.round(Math.abs(m));return m>=60?`${Math.floor(m/60)}h ${m%60}m`:`${m} min`};
  function insights(){const o=read(),out=[],today=dk();
    const trained=series(o,'pulse','trained',{zero:true}),sleep=series(o,'pulse-rest','sleep'),mood=series(o,'pulse-rest','mood'),spent=series(o,'pulse-money','spent',{zero:true}),under=series(o,'pulse-money','under');
    const past=m=>m?Object.keys(m).filter(k=>k<today):[];
    if(trained&&sleep){const r=split(past(trained),k=>trained[k]?1:0,k=>sleep[addDays(k,1)]);
      if(r&&Math.abs(r[0]-r[1])>=20)out.push({app:'pulse-rest',text:`You sleep ${hm(r[0]-r[1])} ${r[0]>r[1]?'longer':'less'} after days you train.`})}
    if(trained&&mood){const r=split(past(trained),k=>trained[k]?1:0,k=>mood[k]);
      if(r&&Math.abs(r[0]-r[1])>=0.4)out.push({app:'pulse',text:`Your mood is ${r[0]>r[1]?'brighter':'lower'} on days you train (${r[0].toFixed(1)} vs ${r[1].toFixed(1)} out of 5).`})}
    if(spent&&sleep){const r=split(past(spent),k=>sleep[k]==null?null:sleep[k]<390?1:0,k=>spent[k]);
      if(r&&r[1]>0){const pc=Math.round((r[0]-r[1])/r[1]*100);if(Math.abs(pc)>=20)out.push({app:'pulse-money',text:`You spend about ${Math.abs(pc)}% ${pc>0?'more':'less'} on days after a short night (under 6½ hours).`})}}
    if(under&&mood){const r=split(past(under),k=>under[k],k=>mood[k]);
      if(r&&Math.abs(r[0]-r[1])>=0.4)out.push({app:'pulse-money',text:`Your mood is ${r[0]>r[1]?'higher':'lower'} on days you stay within your daily amount.`})}
    return out}
  function used(){const o=read();return ORDER.filter(a=>o.apps[a]).length}
  function insightsCard(id){const list=insights();if(!list.length){if(used()<2)return '';
      return `<div class="card fam-card"><h2>Insights across Pulse</h2><p class="muted">Keep logging in your Pulse apps. After about two weeks, you'll see how your sleep, mood, training and spending affect each other.</p></div>`}
    const mine=[...list.filter(x=>x.app===id),...list.filter(x=>x.app!==id)].slice(0,3);
    return `<div class="card fam-card"><h2>Insights across Pulse</h2><ul class="fam-ins">${mine.map(x=>`<li><span class="fam-dot" style="background:${APPS[x.app].bg}"></span>${esc(x.text)}</li>`).join('')}</ul><p class="muted fam-note">Worked out on this phone from your own logs. A pattern, not proof.</p></div>`}

  /* ---- one backup for the whole family ---- */
  function backupAll(){const apps={};ORDER.forEach(a=>{try{const v=JSON.parse(localStorage.getItem(APPS[a].store));if(v&&typeof v==='object')apps[a]=v}catch(e){}});
    return {app:'pulse-family',v:1,saved:new Date().toISOString(),apps}}
  const backupAllText=()=>JSON.stringify(backupAll());
  function backupAllFile(){const txt=backupAllText(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=`pulse-family-backup-${dk()}.json`;
    document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);return Object.keys(JSON.parse(txt).apps).length}
  const isFamily=o=>!!(o&&o.app==='pulse-family'&&o.apps&&typeof o.apps==='object');
  // Writes each app's saved data back; every app checks its own data again when it next opens. Returns the names restored.
  function restoreAll(o){if(!isFamily(o))return [];const done=[];ORDER.forEach(a=>{const v=o.apps[a];if(v&&typeof v==='object'&&!Array.isArray(v)){try{localStorage.setItem(APPS[a].store,JSON.stringify(v));done.push(APPS[a].name)}catch(e){}}});return done}
  const summary=o=>isFamily(o)?ORDER.filter(a=>o.apps[a]).map(a=>APPS[a].name):[];

  /* ---- reminders ----
     Web apps can't wake a phone by themselves without a server, so reminders go into the phone's own calendar,
     which alerts on time even when Pulse is closed. */
  function nextAt(time,rule){const [h,m]=time.split(':').map(Number),n=new Date();let d=new Date(n.getFullYear(),n.getMonth(),n.getDate(),h,m);
    if(rule.monthDay){d=new Date(n.getFullYear(),n.getMonth(),Math.min(rule.monthDay,28),h,m);if(d<n)d=new Date(n.getFullYear(),n.getMonth()+1,Math.min(rule.monthDay,28),h,m)}else if(d<n)d.setDate(d.getDate()+1);return d}
  const stamp=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';
  const rrule=r=>r.monthDay?`FREQ=MONTHLY;BYMONTHDAY=${Math.min(r.monthDay,28)}`:r.days?`FREQ=WEEKLY;BYDAY=${r.days.join(',')}`:'FREQ=DAILY';
  // r: {title, details, time:'HH:MM', days?:['MO','WE'], monthDay?:25, url}
  function googleLink(r){const s=nextAt(r.time,r),e=new Date(s.getTime()+10*60000);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(r.title)+'&details='+encodeURIComponent(r.details+(r.url?'\n'+r.url:''))+'&dates='+stamp(s)+'/'+stamp(e)+'&recur='+encodeURIComponent('RRULE:'+rrule(r))}
  function icsFile(r,name){const s=nextAt(r.time,r),e=new Date(s.getTime()+10*60000),t=x=>String(x).replace(/[\\,;]/g,m=>'\\'+m).replace(/\n/g,'\\n');
    const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pulse family//EN','BEGIN:VEVENT','UID:'+Date.now()+'-'+name+'@pulse','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(s),'DTEND:'+stamp(e),
      'RRULE:'+rrule(r),'SUMMARY:'+t(r.title),'DESCRIPTION:'+t(r.details+(r.url?'\n'+r.url:'')),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+t(r.title),'TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download=name+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
  // Rows for a reminders card; each row has a Google Calendar link and a button with data-famics="<index>" for other calendars.
  function remindersHTML(list){return `<ul class="fam-rem">${list.map((r,i)=>`<li><div><b>${esc(r.label)}</b><small>${esc(r.when)}</small></div><div class="fam-btns"><a class="btn alt sm" href="${esc(googleLink(r))}" target="_blank" rel="noopener">Google Calendar</a><button class="btn ghost sm" data-famics="${i}">Other calendar</button></div></li>`).join('')}</ul><p class="muted fam-note">Adds a repeating event with an alert to your phone's calendar. Change or delete it there any time.</p>`}
  let remList=[];
  function bindReminders(list){remList=list}
  if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-famics]');if(b&&remList[+b.dataset.famics]){const r=remList[+b.dataset.famics];icsFile(r,r.file||'pulse-reminder')}});

  /* ---- keep data safe on iPhone ----
     Safari can clear a website's saved data after about a week without a visit. Apps added to the Home Screen are kept. */
  const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  function homeScreenBanner(name){const o=read();if(!isIOS()||standalone())return '';if(o.a2hs&&(Date.now()-new Date(o.a2hs))/864e5<14)return '';
    return `<div class="card fam-a2hs" role="region" aria-label="Keep your data safe"><b>Keep ${esc(name)} safe on this iPhone</b><p>Safari can clear saved data from websites you haven't opened for a week. Tap <b>Share</b> <span aria-hidden="true">⬆︎</span>, then <b>Add to Home Screen</b>, and your streaks stay put.</p><button class="btn ghost sm" data-famhide>Not now</button></div>`}
  if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-famhide]');if(b){const o=read();o.a2hs=new Date().toISOString();write(o);b.closest('.fam-a2hs')?.remove()}});

  /* ---- local help ----
     Country from the phone's language setting (en-GB, en-US...), or a hint such as the chosen currency. */
  const CUR_COUNTRY={GBP:'GB',USD:'US',CAD:'CA',AUD:'AU',NZD:'NZ',INR:'IN',ZAR:'ZA',NGN:'NG'};
  function country(hint){for(const l of navigator.languages||[navigator.language||'']){const m=/-([A-Z]{2})\b/i.exec(l);if(m)return m[1].toUpperCase()}return CUR_COUNTRY[hint]||null}
  const CRISIS={GB:[['Samaritans','call 116 123, free, any time, day or night'],['NHS 111','for urgent help with your mental health']],
    IE:[['Samaritans','call 116 123, free, any time, day or night']],US:[['988 Suicide & Crisis Lifeline','call or text 988, any time']],
    CA:[['9-8-8 Suicide Crisis Helpline','call or text 988, any time']],AU:[['Lifeline','call 13 11 14, any time']],NZ:[['Need to talk?','call or text 1737, free, any time']]};
  const MONEY={IE:[['MABS','https://www.mabs.ie/','free, confidential money advice']],US:[['NFCC','https://www.nfcc.org/','non-profit credit counselling']],
    CA:[['Credit Counselling Canada','https://creditcounsellingcanada.ca/','non-profit credit counselling']],AU:[['National Debt Helpline','https://ndh.org.au/','free financial counselling, call 1800 007 007']],
    NZ:[['MoneyTalks','https://www.moneytalks.co.nz/','free financial helpline']]};
  const ELSEWHERE='<a href="https://findahelpline.com" target="_blank" rel="noopener">find a helpline near you</a>';
  // Crisis lines: returns <li> items. GB is the default when the country is unknown.
  function crisisItems(hint){const c=country(hint),list=CRISIS[c]||CRISIS.GB,local=!!CRISIS[c];
    return list.map(([n,d])=>`<li><b>${esc(n)}</b>: ${esc(d)}</li>`).join('')+`<li>${local&&c!=='GB'?'Somewhere else? ':'Outside the UK, '}${ELSEWHERE}</li>`}
  // Money help outside the UK: [name,url,detail] rows, or null to keep the app's own UK list.
  function moneyHelp(hint){const c=country(hint);return c&&c!=='GB'?(MONEY[c]||[]):null}

  /* ---- also try (end of setup) ---- */
  function alsoTry(id){return `<div class="fam-also"><p class="muted">Part of the Pulse family, free and private:</p>${ORDER.filter(a=>a!==id).map(a=>{const A=APPS[a];return `<a class="fam-row" href="${A.url}" target="_blank" rel="noopener"><span class="fam-ic" style="background:${A.bg}">${A.icon}</span><span class="fam-tx"><b>${A.name}</b><small>For ${A.what}</small></span><span class="fam-go" aria-hidden="true">›</span></a>`}).join('')}</div>`}

  /* ---- styles (uses each app's own colour variables) ---- */
  if(typeof document!=='undefined'&&!document.getElementById('famcss')){const s=document.createElement('style');s.id='famcss';s.textContent=`
.fam-row{display:flex;align-items:center;gap:12px;padding:10px 0;color:inherit;text-decoration:none;min-height:44px}
.fam-row+.fam-row{border-top:1px solid var(--line)}
.fam-ic{width:40px;height:40px;border-radius:12px;flex:none;display:grid;place-items:center;color:#fff}.fam-ic svg{width:22px;height:22px}
.fam-tx{flex:1;min-width:0;display:flex;flex-direction:column}.fam-tx small{color:var(--mute);font-size:14px}
.fam-go{color:var(--mute);font-size:22px}
.fam-ins{list-style:none;margin:0;padding:0}.fam-ins li{display:flex;gap:10px;align-items:flex-start;padding:6px 0;line-height:1.4}
.fam-dot{width:10px;height:10px;border-radius:50%;flex:none;margin-top:7px}
.fam-note{font-size:13px;margin:8px 0 0}
.fam-rem{list-style:none;margin:0;padding:0}.fam-rem li{display:flex;flex-direction:column;gap:8px;padding:10px 0}.fam-rem li+li{border-top:1px solid var(--line)}
.fam-rem small{display:block;color:var(--mute);font-size:14px}.fam-btns{display:flex;gap:8px;flex-wrap:wrap}.fam-btns a.btn{display:inline-flex;align-items:center;text-decoration:none}
.fam-a2hs p{margin:6px 0 10px}.fam-also{margin-top:18px;text-align:left}`;document.head.appendChild(s)}

  return {APPS,ORDER,KEY,read,publish,forget,strip,insights,insightsCard,used,backupAll,backupAllText,backupAllFile,isFamily,restoreAll,summary,
    googleLink,icsFile,remindersHTML,bindReminders,homeScreenBanner,isIOS,country,crisisItems,moneyHelp,alsoTry,dk,addDays,VERSION:'1.0.0'};
})();
if(typeof module!=='undefined')module.exports=FAM;
