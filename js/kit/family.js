/* ---------- Pulse family 1.1.1 ----------
   The same file ships in every Pulse site (landing page, Pulse Fitness, Pulse Rest, Pulse Money): keep the copies identical.
   CI checks that every copy matches.
   The apps live on one web address, so they can share a small summary on this phone under pulse-family.v1.
   Each app publishes only its own short daily numbers (never notes or names) and reads the others' to show
   "your day across Pulse", cross-app insights, one backup for everything, reminders and local help.
   Nothing here talks to a server. The only outside links are ones the person taps (help services, Google Calendar). */
var FAM=(function(){
  const KEY='pulse-family.v1',KEEP_DAYS=120;
  const SVG=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const APPS={
    pulse:{name:'Pulse Fitness',url:'https://nchain85-boop.github.io/pulse-fitness/',what:'workouts and meals',store:'pulse.v1',bg:'linear-gradient(160deg,#ff5a36,#ff8a3d)',
      icon:SVG('<path d="M3 12h4l3-8 4 16 3-8h4"/>')},
    'pulse-rest':{name:'Pulse Rest',url:'https://nchain85-boop.github.io/pulse-rest/',what:'sleep and mood',store:'pulse-rest.v1',bg:'linear-gradient(160deg,#2e2a8c,#7c4dd6)',
      icon:SVG('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')},
    'pulse-money':{name:'Pulse Money',url:'https://nchain85-boop.github.io/pulse-money/',what:'spending and bills',store:'pulse-money.v1',bg:'linear-gradient(160deg,#0b6b4b,#2fa37a)',
      icon:SVG('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 10h18M6 6l9-3 1 3"/>')}};
  const ORDER=['pulse','pulse-rest','pulse-money'];
  const HOME='https://nchain85-boop.github.io/pulse/',PRIVACY=HOME+'privacy.html';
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
     Comparisons of your own days. To avoid reporting chance patterns, an insight needs at least MIN_DAYS on each side,
     a gap big enough to matter, and a Welch t-test with p < ALPHA (about 1 in 100 odds that a gap that size is chance).
     On pure noise this fires well under 5% of the time (tests/insights.test.js runs 1,000 random trials).
     Wording describes what happened in your logs; it never says one thing causes another. */
  const MIN_DAYS=7,ALPHA=0.01;
  function series(o,id,field,{zero=false}={}){const e=o.apps[id];if(!e)return null;const m={};Object.entries(e.days||{}).forEach(([k,v])=>{if(v[field]!=null)m[k]=v[field]});
    if(zero&&e.from){for(let k=e.from,t=dk();k<=t;k=addDays(k,1))if(m[k]==null)m[k]=0}return m}
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
  const vari=a=>{const m=mean(a);return a.reduce((s,x)=>s+(x-m)*(x-m),0)/(a.length-1)};
  // Regularised incomplete beta (continued fraction), used for the t distribution.
  function lgam(x){const c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,0.1208650973866179e-2,-0.5395239384953e-5];let y=x,t=x+5.5;t-=(x+.5)*Math.log(t);let s=1.000000000190015;for(const k of c)s+=k/++y;return -t+Math.log(2.5066282746310005*s/x)}
  function betacf(a,b,x){let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<1e-30)d=1e-30;d=1/d;let h=d;
    for(let m=1;m<=200;m++){const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c;
      aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<3e-7)break}return h}
  function ibeta(a,b,x){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(lgam(a+b)-lgam(a)-lgam(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b}
  // Two-sided p-value of Welch's t-test for two samples.
  function welch(x,y){const nx=x.length,ny=y.length,vx=vari(x)/nx,vy=vari(y)/ny,se=Math.sqrt(vx+vy);if(!(se>0))return mean(x)===mean(y)?1:0;
    const t=(mean(x)-mean(y))/se,df=(vx+vy)**2/(vx*vx/(nx-1)+vy*vy/(ny-1));return ibeta(df/2,.5,df/(df+t*t))}
  // Returns {a,b,na,nb,p} (a = mean on "yes" days, b = mean on "no" days) when the gap is unlikely to be chance, else null.
  function compare(keys,test,val,minGap,rel){const yes=[],no=[];keys.forEach(k=>{const t=test(k),v=val(k);if(t==null||v==null)return;(t?yes:no).push(v)});
    if(yes.length<MIN_DAYS||no.length<MIN_DAYS)return null;const a=mean(yes),b=mean(no),gap=rel?(b>0?Math.abs(a-b)/b:0):Math.abs(a-b);
    if(gap<minGap)return null;const p=welch(yes,no);return p<ALPHA?{a,b,na:yes.length,nb:no.length,p}:null}
  const hm=m=>{m=Math.round(Math.abs(m));return m>=60?`${Math.floor(m/60)}h ${m%60}m`:`${m} min`};
  const days=(a,b)=>`over ${a+b} days`;
  function insights(){const o=read(),out=[],today=dk();
    const trained=series(o,'pulse','trained',{zero:true}),sleep=series(o,'pulse-rest','sleep'),mood=series(o,'pulse-rest','mood'),spent=series(o,'pulse-money','spent',{zero:true}),under=series(o,'pulse-money','under');
    const past=m=>m?Object.keys(m).filter(k=>k<today):[];
    if(trained&&sleep){const r=compare(past(trained),k=>trained[k]?1:0,k=>sleep[addDays(k,1)],20);
      if(r)out.push({app:'pulse-rest',text:`In your logs, nights after a training day have been about ${hm(r.a-r.b)} ${r.a>r.b?'longer':'shorter'} than other nights (${days(r.na,r.nb)}).`})}
    if(trained&&mood){const r=compare(past(trained),k=>trained[k]?1:0,k=>mood[k],0.4);
      if(r)out.push({app:'pulse',text:`Your mood has tended to be ${r.a>r.b?'brighter':'lower'} on days you train (${r.a.toFixed(1)} vs ${r.b.toFixed(1)} out of 5, ${days(r.na,r.nb)}).`})}
    if(spent&&sleep){const r=compare(past(spent),k=>sleep[k]==null?null:sleep[k]<390?1:0,k=>spent[k],0.2,true);
      if(r&&r.b>0){const pc=Math.round((r.a-r.b)/r.b*100);out.push({app:'pulse-money',text:`You've tended to spend about ${Math.abs(pc)}% ${pc>0?'more':'less'} on days after a short night (under 6½ hours, ${days(r.na,r.nb)}).`})}}
    if(under&&mood){const r=compare(past(under),k=>under[k],k=>mood[k],0.4);
      if(r)out.push({app:'pulse-money',text:`Your mood has tended to be ${r.a>r.b?'higher':'lower'} on days you stay within your daily amount (${days(r.na,r.nb)}).`})}
    return out}
  function used(){const o=read();return ORDER.filter(a=>o.apps[a]).length}
  function insightsCard(id){const list=insights();if(!list.length){if(used()<2)return '';
      return `<div class="card fam-card"><h2>Insights across Pulse</h2><p class="muted">Keep logging in your Pulse apps. Once there are a few weeks of days to compare, Pulse will point out clear patterns between your sleep, mood, training and spending. It stays quiet when a gap could just be chance.</p></div>`}
    const mine=[...list.filter(x=>x.app===id),...list.filter(x=>x.app!==id)].slice(0,3);
    return `<div class="card fam-card"><h2>Insights across Pulse</h2><ul class="fam-ins">${mine.map(x=>`<li><span class="fam-dot" style="background:${APPS[x.app].bg}"></span>${esc(x.text)}</li>`).join('')}</ul><p class="muted fam-note">Worked out on this phone from your own logs. Shown only when a gap is unlikely to be chance. A pattern, not proof of cause.</p></div>`}

  /* ---- one backup for the whole family ---- */
  function backupAll(){const apps={};ORDER.forEach(a=>{try{const v=JSON.parse(localStorage.getItem(APPS[a].store));if(v&&typeof v==='object')apps[a]=v}catch(e){}});
    return {app:'pulse-family',v:1,saved:new Date().toISOString(),apps}}
  const backupAllText=()=>JSON.stringify(backupAll());
  // With a passphrase the file is encrypted. Resolves to the number of apps included.
  async function backupAllFile(pass){const txt=backupAllText(),n=Object.keys(JSON.parse(txt).apps).length;
    download(pass?await lock(txt,pass,'pulse-family'):txt,`pulse-family-backup-${dk()}${pass?'-locked':''}.json`);return n}
  /* ---- optional passphrase for backup files ----
     Backup files are plain text by default, so anyone who opens the file can read it. A passphrase encrypts the file
     on this phone (AES-GCM, key from PBKDF2-SHA-256, 310,000 rounds). Nobody, including Pulse, can recover a lost passphrase. */
  const LOCK='pulse-locked',ROUNDS=310000;
  const b64=u=>{let s='';u=new Uint8Array(u);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
  const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const isLocked=o=>!!(o&&o.app===LOCK&&typeof o.data==='string'&&typeof o.salt==='string'&&typeof o.iv==='string');
  const canLock=()=>!!(typeof crypto!=='undefined'&&crypto.subtle);
  async function keyFor(pass,salt){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ROUNDS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
  async function lock(text,pass,label=''){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await keyFor(pass,salt);
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text));
    return JSON.stringify({app:LOCK,v:1,of:String(label).slice(0,40),kdf:'PBKDF2-SHA256',rounds:ROUNDS,salt:b64(salt),iv:b64(iv),data:b64(data)})}
  // Resolves to the original text, or rejects with Error('wrong-passphrase').
  async function unlock(o,pass){if(!isLocked(o))throw new Error('not-locked');try{const key=await keyFor(pass,unb64(o.salt));
      const out=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},key,unb64(o.data));return new TextDecoder().decode(out)}catch(e){throw new Error('wrong-passphrase')}}
  function download(txt,name,type='application/json'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;
    document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
  // What every backup screen says about the file.
  const BACKUP_NOTE=`The file holds everything you've logged, as readable text. Anyone who opens it can read it, so keep it somewhere private, or add a passphrase. <a href="${PRIVACY}#backups" target="_blank" rel="noopener">How backups work</a>`;
  // Optional passphrase fields for any backup sheet, and a reader that checks them. readPass(): '' = no passphrase, null = invalid (hint shown).
  const passFields=()=>`<details class="fam-lock"><summary>Protect the file with a passphrase (optional)</summary>
    <p class="muted fam-note">The file is then unreadable without it. Pulse can't recover a forgotten passphrase.</p>
    <label class="fl" for="famPass">Passphrase (8 or more characters)</label><input class="field" type="password" id="famPass" autocomplete="new-password">
    <label class="fl" for="famPass2">Type it again</label><input class="field" type="password" id="famPass2" autocomplete="new-password"></details>
    <p class="hint" id="famPassHint" role="alert"></p>`;
  function readPass(){const a=document.getElementById('famPass'),b=document.getElementById('famPass2'),h=document.getElementById('famPassHint'),say=t=>{if(h)h.textContent=t;return null};
    const p=a?a.value:'';if(!p)return '';if(!canLock())return say("This browser can't lock files. Save without a passphrase, or try another browser.");
    if(p.length<8)return say('Use 8 or more characters for the passphrase');if(!b||b.value!==p)return say("The two passphrases don't match");return p}
  // Locked file chosen for restore: ask for the passphrase, then hand the text to done(text).
  let pending=null;
  function askPass(o,done){pending={o,done};if(typeof openSheet!=='function')return;
    openSheet(`<h2>This backup is locked</h2><p class="muted">Enter the passphrase used when it was saved.</p><label class="fl" for="famUnlock">Passphrase</label>
      <input class="field" type="password" id="famUnlock" autocomplete="current-password"><p class="hint" id="famUnlockHint" role="alert"></p>
      <button class="btn wide" data-famunlock>Unlock and continue</button>`,{focus:'#famUnlock',label:'Unlock backup'})}
  if(typeof document!=='undefined')document.addEventListener('click',async e=>{const b=e.target.closest('[data-famunlock]');if(!b||!pending)return;
    const pass=document.getElementById('famUnlock').value,h=document.getElementById('famUnlockHint');b.disabled=true;
    try{const txt=await unlock(pending.o,pass),f=pending.done;pending=null;if(typeof closeSheet==='function')closeSheet();setTimeout(()=>f(txt),350)}
    catch(err){if(h)h.textContent="That passphrase doesn't match. Check it and try again."}finally{b.disabled=false}});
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
  /* ---- opened from another Pulse app on Android ----
     A link from an installed Pulse app opens the next app inside the first app's window, so Android paints the top and
     bottom bars in the first app's colour. A web page can't change that, but once this app is on the Home Screen it gets its own window and colour. */
  const isAndroid=()=>/Android/i.test(navigator.userAgent);
  function openedFrom(){if(typeof location==='undefined'||!document.referrer)return null;const here=location.href;
    const from=Object.values(APPS).find(a=>document.referrer.startsWith(a.url)&&!here.startsWith(a.url));return from?from.name:null}
  function homeScreenBanner(name){const o=read();if(standalone())return '';if(o.a2hs&&(Date.now()-new Date(o.a2hs))/864e5<14)return '';
    const from=isAndroid()&&openedFrom();
    if(from)return `<div class="card fam-a2hs" role="region" aria-label="Give ${esc(name)} its own window"><b>Give ${esc(name)} its own colour</b><p>You opened this from ${esc(from)}, so it's showing in that app's window and colours. Tap <b>⋮</b>, then <b>Open in Chrome</b>, then <b>⋮</b> and <b>Add to Home screen</b>. After that ${esc(name)} opens in its own window.</p><button class="btn ghost sm" data-famhide>Not now</button></div>`;
    if(!isIOS())return '';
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
  // Crisis lines: returns <li> items. Known country: its lines first. Unknown country: the worldwide finder first, then UK lines, labelled.
  function crisisItems(hint){const c=country(hint),local=!!CRISIS[c],row=([n,d])=>`<li><b>${esc(n)}</b>: ${esc(d)}</li>`;
    if(!local)return `<li>Wherever you are, ${ELSEWHERE}</li>`+CRISIS.GB.map(([n,d])=>row([n+' (UK)',d])).join('');
    return CRISIS[c].map(row).join('')+`<li>Somewhere else? ${ELSEWHERE}</li>`}
  // Money help: null keeps the app's own UK list (UK, or currency GBP with no other clue); [] means "show a general pointer".
  function moneyHelp(hint){const c=country(hint);return c==='GB'?null:c?(MONEY[c]||[]):[]}
  // Eating and body-image support, by country. Names and websites only; each site lists its current helpline hours and numbers.
  const EAT={GB:['Beat','https://www.beateatingdisorders.org.uk/','the UK eating disorder charity, with a free helpline'],IE:['Bodywhys','https://www.bodywhys.ie/','the eating disorders association of Ireland'],
    US:['ANAD','https://anad.org/','free eating disorder support'],CA:['NEDIC','https://nedic.ca/','the National Eating Disorder Information Centre'],
    AU:['Butterfly Foundation','https://butterfly.org.au/','national eating disorder support'],NZ:['EDANZ','https://www.ed.org.nz/','eating disorder support for New Zealand']};
  function eatingHelp(hint){const c=country(hint),r=EAT[c]||EAT.GB,where=EAT[c]?'':' (UK)';
    return `<a href="${r[1]}" target="_blank" rel="noopener">${esc(r[0])}${where}</a>, ${esc(r[2])}${EAT[c]?'':`. Elsewhere, ${ELSEWHERE}`}`}
  /* ---- family home and privacy ---- */
  function homeLink(){return `<div class="fam-home"><a href="${HOME}">Pulse family home</a><span aria-hidden="true">·</span><a href="${PRIVACY}">Privacy</a></div>`}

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
.fam-a2hs p{margin:6px 0 10px}.fam-also{margin-top:18px;text-align:left}
.fam-lock{margin:10px 0 0}.fam-lock summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}
.fam-home{display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;margin:18px 0 6px;font-size:14px;color:var(--mute)}
.fam-home a{color:inherit;text-decoration:underline;text-underline-offset:3px;display:inline-flex;align-items:center;min-height:44px;padding:0 4px}`;document.head.appendChild(s)}

  return {APPS,ORDER,KEY,HOME,PRIVACY,read,publish,forget,strip,insights,insightsCard,used,backupAll,backupAllText,backupAllFile,isFamily,restoreAll,summary,
    lock,unlock,isLocked,canLock,download,BACKUP_NOTE,passFields,readPass,askPass,welch,compare,MIN_DAYS,ALPHA,
    googleLink,icsFile,remindersHTML,bindReminders,homeScreenBanner,isIOS,isAndroid,openedFrom,country,crisisItems,moneyHelp,eatingHelp,homeLink,alsoTry,dk,addDays,VERSION:'1.1.1'};
})();
if(typeof module!=='undefined')module.exports=FAM;
