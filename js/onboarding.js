/* ---------- onboarding ----------
   Four short steps: welcome, usual times, a suggested target (one schedule for every day), and mood tags. */
const PROMISE='Private by design. Your logs are stored only on this phone.';
const ob={step:0,usual:{bed:'23:00',wake:'07:00'},t:null,tags:null};
const OB_STEPS=4;
function openOb(){ob.step=0;ob.usual={bed:S.settings.bed,wake:S.settings.wake};ob.t=null;ob.tags=[...STARTER_TAGS];showLayer($('#ob'));rOb()}
function closeOb(){hideLayer($('#ob'))}
const hm=m=>`${Math.floor(m/60)}h ${m%60}m`;
function obTop(){return `<div class="topb"><button class="back" data-obback aria-label="Back" ${ob.step?'':'hidden'}>${icon.arrow}</button><div class="bar" role="progressbar" aria-label="Setup progress" aria-valuemin="0" aria-valuemax="${OB_STEPS}" aria-valuenow="${ob.step+1}"><i style="width:${(ob.step+1)/OB_STEPS*100}%"></i></div></div>`}
function rOb(){const w=$('#obw');let body='',foot='';
  if(ob.step===0){
    body=`<div class="hello step"><div class="brand"><div class="logo" aria-hidden="true">${icon.moon}</div><div><b class="bname">Pulse Rest</b><span>Sleep schedule and mood</span></div></div>
      <h2>Steadier sleep, a clearer head.</h2><p class="lead">Keep a regular bedtime, check in on how you feel during the day, and see how the two connect.</p>
      <ul class="ticks"><li>${icon.check}${PROMISE}</li><li>${icon.check}Free, no account, no ads</li><li>${icon.check}Ten seconds a day</li></ul></div>`;
    foot=`<button class="btn wide" data-obnext>Get started</button><button class="link obskip" data-act="lookAround">Look around first with sample data</button>`;
  }else if(ob.step===1){
    body=`<div class="step"><h2>When do you usually go to bed and get up?</h2><p class="lead">Roughly is fine. We'll suggest a schedule you can keep.</p>
      <div class="g2 obtimes"><label>Bed<input type="time" id="obBed" value="${ob.usual.bed}" step="300"></label><label>Up<input type="time" id="obWake" value="${ob.usual.wake}" step="300"></label></div></div>`;
    foot=`<button class="btn wide" data-obnext>Next</button>`;
  }else if(ob.step===2){
    if(!ob.t)ob.t=RL.suggestTarget(ob.usual.bed,ob.usual.wake);
    const mins=RL.sleepMinutes(ob.t.bed,ob.t.wake);
    body=`<div class="step"><h2>Your target schedule</h2><p class="lead">The same times every day, weekends too. Steady times help your body clock more than extra hours.</p>
      <div class="g2 obtimes"><label>Bed<input type="time" id="tBed" value="${ob.t.bed}" step="300"></label><label>Up<input type="time" id="tWake" value="${ob.t.wake}" step="300"></label></div>
      <p class="muted" id="tLen">${hm(mins)} in bed${mins<420?`. That's under 7 hours. Most adults feel better with 7 to 9, so you could try going to bed a little earlier.`:''}</p>
      <h3 class="obh3">How close counts as on schedule?</h3><div class="chips" role="group" aria-label="Window">${[15,30,45,60].map(m=>`<button class="chip ${ob.t.window===m?'on':''}" data-win="${m}" aria-pressed="${ob.t.window===m}">±${m} min</button>`).join('')}</div></div>`;
    foot=`<button class="btn wide" data-obnext>Use this schedule</button>`;
  }else{
    const all=[...STARTER_TAGS,...EXTRA_TAGS];
    body=`<div class="step"><h2>What do you want to track?</h2><p class="lead">These tags appear when you log a mood. You can change them later.</p>
      <div class="chips wrapchips" role="group" aria-label="Mood tags">${all.map(t=>`<button class="chip ${ob.tags.includes(t)?'on':''}" data-tag="${t}" aria-pressed="${ob.tags.includes(t)}">${t}</button>`).join('')}</div>${FAM.alsoTry('pulse-rest')}</div>`;
    foot=`<button class="btn wide" data-obdone>Finish</button>`;
  }
  w.innerHTML=obTop()+body+`<div class="foot">${foot}</div>`;focusLayer($('#ob'));
}
function obRead(){
  if(ob.step===1){ob.usual={bed:$('#obBed').value||ob.usual.bed,wake:$('#obWake').value||ob.usual.wake};ob.t=null}
  if(ob.step===2){ob.t.bed=$('#tBed').value||ob.t.bed;ob.t.wake=$('#tWake').value||ob.t.wake}
}
$('#ob').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-obnext')){obRead();if((ob.step===1&&ob.usual.bed===ob.usual.wake)||(ob.step===2&&ob.t&&ob.t.bed===ob.t.wake)){toast('Bed and up times need to be different');return}ob.step=Math.min(ob.step+1,OB_STEPS-1);rOb();return}
  if(b.hasAttribute('data-obback')){obRead();ob.step=Math.max(0,ob.step-1);rOb();return}
  if(b.dataset.win){obRead();ob.t.window=+b.dataset.win;rOb();return}
  if(b.dataset.tag){const t=b.dataset.tag,i=ob.tags.indexOf(t);i<0?ob.tags.push(t):ob.tags.splice(i,1);b.classList.toggle('on',i<0);b.setAttribute('aria-pressed',String(i<0));return}
  if(b.hasAttribute('data-obdone')){Object.assign(S.settings,{bed:ob.t.bed,wake:ob.t.wake,window:ob.t.window,tags:ob.tags.length?ob.tags:[...STARTER_TAGS]});
    S.onboarded=true;save();closeOb();go('today');toast('All set. Sleep well.')}
});
$('#ob').addEventListener('input',e=>{if(e.target.id==='tBed'||e.target.id==='tWake'){obRead();const m=RL.sleepMinutes(ob.t.bed,ob.t.wake);$('#tLen').textContent=`${hm(m)} in bed`+(m<420?`. That's under 7 hours. Most adults feel better with 7 to 9, so you could try going to bed a little earlier.`:'')}});
// Open setup on the first real start (sample data waits for Start fresh).
// First visit: the same welcome as every Pulse app, with set-up first and sample data one tap away.
function boot(){if(!S.onboarded&&(!S.demo||!S.welcomed))openOb()}
ACTIONS.lookAround=()=>{S.welcomed=true;save();closeOb();render()};
