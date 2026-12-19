/* ---------- Trends: mood and sleep over time, patterns, weekly recap ---------- */
let range='week';
const RANGE_DAYS={week:7,month:30};
function rangeKeys(){const n=RANGE_DAYS[range],end=parseKey(RL.dayKeyFor(new Date()));return Array.from({length:n},(_,i)=>dkey(addDays(end,i-n+1)))}
function dataDays(){const s=new Set(Object.keys(S.sleep));S.entries.forEach(e=>s.add(RL.dayKeyFor(new Date(e.t))));return s.size}

function rTrends(){
  if(dataDays()<2)return `<div class="card empty"><h2>Your trends appear after a few check-ins</h2><p class="muted">Log last night and how you feel each day. After a couple of days you'll see your sleep and mood here, and after two weeks, patterns.</p></div>`;
  const keys=rangeKeys();
  return `<div class="seg" role="group" aria-label="Range">${['week','month'].map(r=>`<button data-range="${r}" aria-pressed="${range===r}" class="${range===r?'on':''}">${r==='week'?'Week':'Month'}</button>`).join('')}</div>
    ${recapCard()}
    <div class="card"><h2>Mood</h2><p class="muted">Daily average, with the day's range shaded.</p>${moodChart(keys)}</div>
    <div class="card"><h2>Sleep schedule</h2><p class="muted">Bed to wake each night. The band is your target window.</p>${sleepChart(keys)}</div>
    <div class="card"><h2>Sleep and mood together</h2><p class="muted">Hours slept (bars) with your mood (line).</p>${togetherChart(keys)}</div>
    ${patternsCard()}`;
}

/* ---- charts (plain SVG) ---- */
const CW=340,CH=170,PL_=28,PB=22,PT=8;
const xAt=(i,n)=>PL_+(i+.5)*(CW-PL_-6)/n;
function xLabels(keys){const n=keys.length;return keys.map((k,i)=>{const d=parseKey(k),show=n<=7||i%5===n%5||i===n-1;
  return show?`<text class="xl" x="${xAt(i,n)}" y="${CH-6}" text-anchor="middle">${n<=7?DAYS[d.getDay()]:d.getDate()}</text>`:''}).join('')}
function svg(cls,label,inner){return `<svg class="chart ${cls}" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="${esc(label)}">${inner}</svg>`}
function moodChart(keys){const n=keys.length,y=v=>PT+(5-v)/4*(CH-PT-PB);
  const day=keys.map(k=>{const es=RL.entriesFor(S.entries,k).map(e=>e.score);return es.length?{m:es.reduce((a,b)=>a+b,0)/es.length,lo:Math.min(...es),hi:Math.max(...es)}:null});
  const grid=[1,3,5].map(v=>`<line class="gl" x1="${PL_}" x2="${CW-6}" y1="${y(v)}" y2="${y(v)}"/><text class="yl" x="${PL_-6}" y="${y(v)+4}" text-anchor="end">${RL.MOODS[v-1][1]}</text>`).join('');
  const rng=day.map((d,i)=>d&&d.hi>d.lo?`<rect class="rng" x="${xAt(i,n)-4}" y="${y(d.hi)}" width="8" height="${y(d.lo)-y(d.hi)}" rx="4"/>`:'').join('');
  const segs=[];let cur=[];day.forEach((d,i)=>{if(d)cur.push(`${xAt(i,n)},${y(d.m)}`);else if(cur.length){segs.push(cur);cur=[]}});if(cur.length)segs.push(cur);
  const path=segs.map(s=>`<polyline class="ln" points="${s.join(' ')}"/>`).join('');
  const pts=day.map((d,i)=>d?`<circle class="pt" cx="${xAt(i,n)}" cy="${y(d.m)}" r="3.5"/>`:'').join('');
  const avg=day.filter(Boolean),label=avg.length?`Mood chart. Average ${(avg.reduce((a,d)=>a+d.m,0)/avg.length).toFixed(1)} out of 5 over ${avg.length} days.`:'Mood chart. No moods logged in this range.';
  return svg('moodc',label,grid+rng+path+pts+xLabels(keys))}
function sleepChart(keys){const n=keys.length,t=target(),START=20*60,SPAN=16*60;
  // Times outside 20:00 to 12:00 sit at the nearer edge of the chart instead of wrapping round.
  const y=hhmm=>{let o=((RL.toMin(hhmm)-START)%1440+1440)%1440;if(o>SPAN)o=o>(SPAN+1440)/2?0:SPAN;return PT+o/SPAN*(CH-PT-PB)};
  const w=Math.max(4,Math.min(22,(CW-PL_-6)/n*.6)),win=t.window;
  const band=`<rect class="band" x="${PL_}" width="${CW-PL_-6}" y="${y(RL.fromMin(RL.toMin(t.bed)-win))}" height="${Math.max(2,y(RL.fromMin(RL.toMin(t.wake)+win))-y(RL.fromMin(RL.toMin(t.bed)-win)))}"/>`;
  const grid=['22:00','02:00','06:00','10:00'].map(h=>`<line class="gl" x1="${PL_}" x2="${CW-6}" y1="${y(h)}" y2="${y(h)}"/><text class="yl" x="${PL_-4}" y="${y(h)+4}" text-anchor="end">${h.slice(0,2)}</text>`).join('');
  let on=0,logged=0;
  const bars=keys.map((k,i)=>{const l=S.sleep[k],x=xAt(i,n)-w/2;if(!l)return `<rect class="nb none" x="${x}" y="${CH-PB}" width="${w}" height="0"/>`;
    logged++;const ok=RL.onTarget(l,t);if(ok)on++;const y1=y(l.bed),y2=y(l.up);return `<rect class="nb ${ok?'ok':'off'}" x="${x}" y="${y1}" width="${w}" height="${Math.max(3,y2-y1)}" rx="${w/2}"/>`}).join('');
  return svg('sleepc',`Sleep schedule chart. ${on} of ${logged} logged nights on schedule.`,band+grid+bars+xLabels(keys))}
function togetherChart(keys){const n=keys.length,yh=h=>PT+(1-Math.min(h,12)/12)*(CH-PT-PB),ym=v=>PT+(5-v)/4*(CH-PT-PB),w=Math.max(4,Math.min(22,(CW-PL_-6)/n*.6));
  const bars=keys.map((k,i)=>{const l=S.sleep[k];if(!l)return '';const h=RL.sleepMinutes(l.bed,l.up,k)/60;return `<rect class="hb" x="${xAt(i,n)-w/2}" y="${yh(h)}" width="${w}" height="${CH-PB-yh(h)}" rx="3"/>`}).join('');
  const grid=[4,8,12].map(h=>`<line class="gl" x1="${PL_}" x2="${CW-6}" y1="${yh(h)}" y2="${yh(h)}"/><text class="yl" x="${PL_-4}" y="${yh(h)+4}" text-anchor="end">${h}h</text>`).join('');
  const pts=keys.map((k,i)=>{const m=RL.dailyMood(S.entries,k);return m==null?null:`${xAt(i,n)},${ym(m)}`}).filter(Boolean);
  return svg('togc','Hours slept and mood by day.',grid+bars+(pts.length>1?`<polyline class="ln" points="${pts.join(' ')}"/>`:'')+pts.map(p=>{const [cx,cy]=p.split(',');return `<circle class="pt" cx="${cx}" cy="${cy}" r="3"/>`}).join('')+xLabels(keys))}

function patternsCard(){const p=RL.patterns({sleep:S.sleep,entries:S.entries,today:new Date()});
  if(p.length)return `<div class="card"><h2>Patterns</h2><ul class="plist">${p.map(x=>`<li class="pattern">${icon.bolt}<span>${esc(x)}</span></li>`).join('')}</ul></div>`;
  const end=parseKey(RL.dayKeyFor(new Date()));let have=0;for(let i=0;i<90;i++){const k=dkey(addDays(end,-i));if(S.sleep[k]&&RL.dailyMood(S.entries,k)!=null)have++}
  return `<div class="card"><h2>Patterns</h2><p class="muted">${have>=RL.MIN_DAYS?'Nothing stands out yet. Keep checking in and patterns will show here.':`Patterns appear after two weeks of sleep and mood check-ins (${Math.min(have,RL.MIN_DAYS)} of ${RL.MIN_DAYS} so far).`}</p></div>`}

/* ---- weekly recap ---- */
function lastWeek(){const ws=RL._d.WS(parseKey(RL.dayKeyFor(new Date())));const start=addDays(ws,-7);const keys=Array.from({length:7},(_,i)=>dkey(addDays(start,i)));return {start,keys}}
function weekStats(){const {start,keys}=lastWeek(),t=target(),logs=keys.filter(k=>S.sleep[k]);
  const on=logs.filter(k=>RL.onTarget(S.sleep[k],t)).length,mins=logs.map(k=>RL.sleepMinutes(S.sleep[k].bed,S.sleep[k].up,k));
  const moods=keys.map(k=>RL.dailyMood(S.entries,k)).filter(m=>m!=null);
  return {start,logged:logs.length,on,avg:mins.length?Math.round(mins.reduce((a,b)=>a+b,0)/mins.length):0,mood:moods.length?moods.reduce((a,b)=>a+b,0)/moods.length:null,streak:streakNow()}}
function recapCard(){const w=weekStats();if(w.logged<3)return '';
  return `<div class="card recap"><div class="muted">Week of ${fmtDayShort(dkey(w.start))}</div><h2>${w.on} of 7 nights on schedule</h2><button class="btn ghost" data-act="recap">See your weekly recap</button></div>`}
function shareLine(w,withMood){return `Pulse Rest · week of ${fmtDayShort(dkey(w.start))}: ${w.on} of 7 nights on schedule, ${w.streak}-night streak.`+(withMood&&w.mood!=null?` Average mood ${w.mood.toFixed(1)} of 5.`:'')}
function recapSheet(){const w=weekStats();
  openSheet(`<div class="muted">Week of ${fmtDayLong(dkey(w.start))}</div><h2 style="margin-top:4px">${w.on>=5?'A steady week':'Every night is a fresh start'}</h2>
    <div class="stats3"><div><b>${w.on}/7</b><span>on schedule</span></div><div><b>${hmLen(w.avg)}</b><span>average sleep</span></div><div><b>${w.mood==null?'–':w.mood.toFixed(1)}</b><span>average mood</span></div></div>
    <h3 class="h3">Share</h3><img id="shareImg" class="shareimg" alt="" width="300" height="300">
    <label class="chk"><input type="checkbox" id="shareMood"> Include mood</label>
    <p class="muted" id="shareText"></p>
    <button class="btn wide" data-act="share">Share</button>`);
  drawShare(w,false)}
function drawShare(w,withMood){const c=document.createElement('canvas');c.width=c.height=600;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,600,600);g.addColorStop(0,'#2a2466');g.addColorStop(1,'#7b4fe0');x.fillStyle=g;x.fillRect(0,0,600,600);
  x.fillStyle='#fff4d6';x.beginPath();x.arc(470,130,52,0,7);x.fill();x.fillStyle='#3a2f8f';x.beginPath();x.arc(495,110,44,0,7);x.fill();
  x.fillStyle='#fff';x.font='700 30px Outfit, sans-serif';x.fillText('Pulse Rest',48,80);
  x.font='800 120px Outfit, sans-serif';x.fillText(`${w.on}/7`,48,300);
  x.font='600 34px Inter, sans-serif';x.fillText('nights on schedule',48,350);
  x.font='600 30px Inter, sans-serif';x.fillText(`${w.streak}-night streak`,48,430);
  if(withMood&&w.mood!=null)x.fillText(`Average mood ${w.mood.toFixed(1)} / 5`,48,480);
  x.font='500 22px Inter, sans-serif';x.globalAlpha=.8;x.fillText('Private by design',48,550);
  const img=$('#shareImg');if(!img)return;img.src=c.toDataURL('image/png');const line=shareLine(w,withMood);img.alt=line;$('#shareText').textContent=line}
ACTIONS.recap=()=>recapSheet();
ACTIONS.share=async()=>{const line=$('#shareText').textContent,url=$('#shareImg').src;
  try{const blob=await (await fetch(url)).blob(),file=new File([blob],'pulse-rest-week.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:line});return}
    const a=document.createElement('a');a.href=url;a.download='pulse-rest-week.png';document.body.appendChild(a);a.click();a.remove();toast('Image saved')}catch(e){}};
document.addEventListener('change',e=>{if(e.target.id==='shareMood')drawShare(weekStats(),e.target.checked)});
document.addEventListener('click',e=>{const r=e.target.closest('[data-range]');if(r){range=r.dataset.range;render()}});
