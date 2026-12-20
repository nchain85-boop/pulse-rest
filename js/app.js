/* ---------- app: tabs, render loop and global wiring ---------- */
const TABS=[['today','Today',icon.moon],['trends','Trends',icon.chart],['you','You',icon.user]];
const TITLES={today:'Today',trends:'Trends',you:'You'};
let tab='today';
$('#tabs').insertAdjacentHTML('beforeend',TABS.map(([k,l,ic])=>`<button data-tab="${k}">${ic}<span>${l}</span></button>`).join(''));
function go(t,push=true){
  if(!TITLES[t])t='today';tab=t;
  $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+t));
  $$('#tabs button').forEach((b,i)=>{const on=b.dataset.tab===t;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');if(on)$('#pill').style.left=`${i*33.333}%`});
  render();
  if(push&&location.hash!=='#'+t)history.replaceState(null,'','#'+t);
  window.scrollTo({top:0,behavior:'smooth'});
}
// Each tab's view module defines its renderer (rToday, rTrends, rYou); header extras come from renderHeader.
function render(){
  $('#title').textContent=TITLES[tab];
  const fn={today:'rToday',trends:'rTrends',you:'rYou'}[tab];
  if(typeof window[fn]==='function')$('#v-'+tab).innerHTML=window[fn]();
  if(typeof renderDemo==='function')renderDemo();
  if(typeof window.renderHeader==='function')window.renderHeader();
  if(typeof window.afterRender==='function')window.afterRender(tab);
}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){vib(8);go(b.dataset.tab)}});
$('#sheetBg').addEventListener('click',tryCloseSheet);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sheet').classList.contains('on'))tryCloseSheet()});
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
  if(act==='sheetX')tryCloseSheet();else if(act==='close')closeSheet();
  else if(act==='keepEdit')$('#discard').hidden=true;else if(act==='discard')closeSheet();
  else if(ACTIONS[act])ACTIONS[act](a,e)});

document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!$('#sheet').classList.contains('on'))render()});
setInterval(()=>{if(tab==='today'&&document.visibilityState==='visible'&&!$('#sheet').classList.contains('on')&&!document.activeElement?.matches?.('input'))render()},60000);
function start(){if(typeof window.boot==='function')window.boot();if(typeof famPublish==='function')famPublish();go((location.hash||'#today').slice(1),false)}
start();
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
