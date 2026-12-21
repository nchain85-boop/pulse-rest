/* ---------- Rest engine: pure logic, no DOM ----------
   Everything here is deterministic and tested in tests/rest.test.js.
   Loaded in the browser as a classic script (exposes the global RL) and in Node with require().
   Times are 'HH:MM' strings, days are 'YYYY-MM-DD' keys in local time. */
var RL=(function(){
  const pad=n=>String(n).padStart(2,'0');
  const K=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const P=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
  const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
  const WS=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());return add(x,-((x.getDay()+6)%7))};
  const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;

  const toMin=t=>{const [h,m]=String(t).split(':').map(Number);return h*60+m};
  const fromMin=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
  // Minutes asleep. A wake time at or before the bedtime means the night crossed midnight.
  // Pass the wake date to follow clock changes (the night the clocks go forward is an hour shorter).
  const sleepMinutes=(bed,up,wakeKey)=>{const d=toMin(up)-toMin(bed),plain=d<=0?d+1440:d;if(!wakeKey)return plain;
    const u=P(wakeKey);u.setHours(Math.floor(toMin(up)/60),toMin(up)%60,0,0);
    const bb=P(wakeKey);if(d<=0)bb.setDate(bb.getDate()-1);bb.setHours(Math.floor(toMin(bed)/60),toMin(bed)%60,0,0);
    return Math.round((u-bb)/60000)};
  // Checks a night before it is saved. Same bed and up time would be read as 0 or 24 hours, so it is refused.
  // Very long nights (over 14 hours) are allowed only after the person confirms. Returns {ok, mins, confirm?, msg?}.
  const LONG_NIGHT=14*60;
  function checkNight(bed,up,wakeKey){if(!bed||!up)return {ok:false,mins:0,msg:'Fill in both times'};
    if(toMin(bed)===toMin(up))return {ok:false,mins:0,msg:'Bed and up times are the same. Check the times: a night crossing midnight is fine, for example 23:00 to 07:00.'};
    const mins=sleepMinutes(bed,up,wakeKey);if(mins<=0||mins>=1440)return {ok:false,mins,msg:'That night doesn\'t add up. Check the times.'};
    return mins>LONG_NIGHT?{ok:true,mins,confirm:true}:{ok:true,mins}}
  const circDiff=(a,b)=>{const d=Math.abs(toMin(a)-toMin(b))%1440;return Math.min(d,1440-d)};
  const onTarget=(log,t)=>!!log&&circDiff(log.bed,t.bed)<=t.window&&circDiff(log.up,t.wake)<=t.window;
  // Until 4am you haven't slept yet, so the time still belongs to the day before.
  const CUTOFF=4*60;
  const dayKeyFor=d=>K(d.getHours()*60+d.getMinutes()<CUTOFF?add(d,-1):d);

  /* ---- streak: nights on schedule ----
     Same shape as Pulse's gentle streak: one missed or off-target night a week (Mon to Sun) is bridged by a freeze
     when the night before it was on schedule. A night belongs to the date you woke up. */
  function streak({sleep,target,today}){
    const active=k=>onTarget(sleep[k],target);
    let d=new Date(today.getFullYear(),today.getMonth(),today.getDate()),cur=0;const frozen=new Set(),usedWk=new Set();
    const todayDone=active(K(d));if(!todayDone)d=add(d,-1);
    for(let i=0;i<4000;i++){const k=K(d);
      if(active(k)){cur++;d=add(d,-1);continue}
      const wk=K(WS(d)),prev=add(d,-1);
      if(cur>0&&!usedWk.has(wk)&&active(K(prev))){usedWk.add(wk);frozen.add(k);d=prev;continue}
      break}
    const thisWk=K(WS(today));
    return {cur,todayDone,frozen,freezeUsed:[...frozen].some(k=>K(WS(P(k)))===thisWk)};
  }

  const entriesFor=(entries,k)=>entries.filter(e=>dayKeyFor(new Date(e.t))===k);
  const dailyMood=(entries,k)=>mean(entriesFor(entries,k).map(e=>e.score));

  /* ---- support rule ----
     Very low days (daily mean under 1.5) on 3 of the last 5 days, or a very low entry tagged hopeless today.
     Shown at most once every 3 days. */
  const SUPPORT_TAGS=['hopeless'];
  function supportNeeded({entries,today,lastShown}){
    const tk=dayKeyFor(today),td=P(tk);
    if(lastShown&&Math.round((td-P(lastShown))/864e5)<3)return false;
    let lowDays=0;for(let i=0;i<5;i++){const m=dailyMood(entries,K(add(td,-i)));if(m!=null&&m<1.5)lowDays++}
    if(lowDays>=3)return true;
    return entriesFor(entries,tk).some(e=>e.score===1&&(e.tags||[]).some(t=>SUPPORT_TAGS.includes(t)));
  }

  const round15=t=>fromMin(Math.round(toMin(t)/15)*15);
  function suggestTarget(usualBed,usualWake){const bed=round15(usualBed),wake=round15(usualWake);
    return {bed,wake,window:30,short:sleepMinutes(bed,wake)<420}}

  /* ---- wind-down ----
     From an hour before target bedtime to three hours after it, unless a mood was logged in that time. */
  function windDown(now,target,entries){
    const m=now.getHours()*60+now.getMinutes(),start=toMin(target.bed)-60,diff=((m-start)%1440+1440)%1440;
    if(diff>240)return null;
    const from=new Date(now.getTime()-diff*60000);from.setSeconds(0,0);
    if(entries.some(e=>{const t=new Date(e.t);return t>=from&&t<=now}))return null;
    return diff<60?{mode:'soon',minsToBed:60-diff}:{mode:'late',minsToBed:0};
  }

  /* ---- patterns ----
     Plain-language findings once there are 14 days with both a sleep log and a mood. */
  const MIN_DAYS=14;
  const BUCKETS=[['Mornings',m=>m>=CUTOFF&&m<720],['Afternoons',m=>m>=720&&m<1080],['Evenings',m=>m>=1080||m<CUTOFF]];
  function patterns({sleep,entries,today}){
    const end=P(dayKeyFor(today)),days=[];
    for(let i=0;i<90;i++){const k=K(add(end,-i)),m=dailyMood(entries,k);if(sleep[k]&&m!=null)days.push({k,m,mins:sleepMinutes(sleep[k].bed,sleep[k].up,k)})}
    if(days.length<MIN_DAYS)return [];
    const out=[];
    const split=(lim,txt)=>{const hi=days.filter(d=>d.mins>=lim).map(d=>d.m),lo=days.filter(d=>d.mins<lim).map(d=>d.m);
      if(hi.length>=3&&lo.length>=3&&mean(hi)-mean(lo)>=0.5)out.push(txt)};
    split(420,"You're in a better mood after 7+ hours of sleep");
    const keys=new Set(days.map(d=>d.k)),es=entries.filter(e=>keys.has(dayKeyFor(new Date(e.t))));
    const b=BUCKETS.map(([name,f])=>{const s=es.filter(e=>{const t=new Date(e.t);return f(t.getHours()*60+t.getMinutes())}).map(e=>e.score);return {name,n:s.length,avg:mean(s)}});
    if(b.every(x=>x.n>=5)){const lo=b.reduce((a,x)=>x.avg<a.avg?x:a);if(b.every(x=>x===lo||x.avg-lo.avg>=0.4))out.push(`${lo.name} are usually your low point`)}
    split(360,'Low days often follow less than 6 hours of sleep');
    return out;
  }

  /* ---- badges: consistency and habits only ---- */
  const BADGES=[
    {id:'week1',name:'Steady week',how:'Seven nights in a row on schedule.'},
    {id:'nights30',name:'Thirty steady nights',how:'Thirty nights on schedule in total.'},
    {id:'checkin7',name:'Morning habit',how:'A morning check-in seven days in a row.'},
    {id:'winddown',name:'Wind-down',how:'Check in from the evening wind-down card.'}];
  const longestRun=keys=>{const s=[...new Set(keys)].sort();let best=0,run=0,prev=null;
    for(const k of s){run=prev&&K(add(P(prev),1))===k?run+1:1;best=Math.max(best,run);prev=k}return best};
  function badges(state){const t=state.settings,sleep=state.sleep||{},entries=state.entries||[],out=[];
    const onKeys=Object.keys(sleep).filter(k=>onTarget(sleep[k],t));
    if(longestRun(onKeys)>=7)out.push('week1');
    if(onKeys.length>=30)out.push('nights30');
    // A morning check-in is a logged night or a morning mood, whichever the person did.
    if(longestRun([...Object.keys(sleep),...entries.filter(e=>e.src==='morning').map(e=>dayKeyFor(new Date(e.t)))])>=7)out.push('checkin7');
    if(entries.some(e=>e.src==='winddown'))out.push('winddown');
    return out;
  }

  const MOODS=[[1,'😞','Very low'],[2,'🙁','Low'],[3,'😐','Okay'],[4,'🙂','Good'],[5,'😄','Great']];
  return {toMin,fromMin,sleepMinutes,checkNight,LONG_NIGHT,circDiff,onTarget,dayKeyFor,streak,entriesFor,dailyMood,supportNeeded,SUPPORT_TAGS,
    suggestTarget,windDown,patterns,MIN_DAYS,badges,BADGES,MOODS,_d:{K,P,add,WS,mean}};
})();
if(typeof module!=='undefined')module.exports=RL;
