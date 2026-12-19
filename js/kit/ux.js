/* ---------- layers, focus and accessibility ----------
   Overlays stack from bottom to top: setup, sheet. (Copied from Pulse js/ux.js.) Whatever is under the top layer is made
   inert, so keyboard and screen-reader users can't land on buttons hidden behind it. Focus moves into a
   layer when it opens and goes back to the button that opened it when it closes. */
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmtDayLong=k=>parseKey(k).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
const fmtDayShort=k=>parseKey(k).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
const LAYERS=['#ob','#sheet'];
const focusStack=[];
function topLayer(){for(let i=LAYERS.length-1;i>=0;i--){const el=$(LAYERS[i]);if(el&&el.classList.contains('on'))return el}return null}
function syncInert(){
  const top=topLayer();
  const set=(el,off)=>{if(!el)return;el.inert=off;if(off)el.setAttribute('aria-hidden','true');else el.removeAttribute('aria-hidden')};
  set($('.app'),!!top);set($('nav.tabs'),!!top);
  LAYERS.forEach(s=>{const el=$(s);set(el,el!==top)});
  document.body.style.overflow=top?'hidden':'';
}
// A selector that finds the same control again after a re-render, so focus can return to it.
function findAgain(el){if(!el||el===document.body)return null;if(el.id)return '#'+CSS.escape(el.id);
  for(const a of el.getAttributeNames()){if(a.startsWith('data-')&&a!=='data-off'&&a!=='data-count'){const v=el.getAttribute(a);return `[${a}="${CSS.escape(v)}"]`}}return null}
function showLayer(el){if(!el.classList.contains('on')){const r=document.activeElement;focusStack.push({el,ret:r,sel:findAgain(r)})}el.classList.add('on');syncInert()}
function hideLayer(el){
  const was=el.classList.contains('on');el.classList.remove('on');syncInert();if(!was)return;
  const i=focusStack.map(x=>x.el).lastIndexOf(el);if(i<0)return;const f=focusStack.splice(i,1)[0],top=topLayer();
  let t=f.ret&&f.ret.isConnected?f.ret:(f.sel?document.querySelector(f.sel):null);
  if(t&&(top?top.contains(t):!t.closest('#ob,#sheet')))t.focus({preventScroll:true});else if(top)focusLayer(top);
}
// Moves focus to the layer's heading (not an input, so the phone keyboard doesn't cover the sheet).
function focusLayer(el,sel){requestAnimationFrame(()=>{if(!el.classList.contains('on'))return;
  const target=(sel&&el.querySelector(sel))||el.querySelector('[data-autofocus]')||el.querySelector('h2,h3');
  if(target){if(!target.matches('input,button,select,textarea,a')&&!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}})}
// Keeps Tab inside the top layer.
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const top=topLayer();if(!top)return;
  const f=[...top.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"]),summary')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;
  const a=f[0],z=f.at(-1);if(!top.contains(document.activeElement)){e.preventDefault();a.focus();return}
  if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});

/* ---------- sheets ----------
   Every sheet gets a close button. Sheets that hold a form (guard) ask before throwing away typed changes
   when closed by the X, the backdrop, Escape or a swipe. Saving closes them directly. */
function openSheet(html,o={}){
  const sh=$('#sheet');sh.dataset.dirty='';sh.dataset.guard=o.guard?'1':'';
  sh.innerHTML=`<div class="grab" aria-hidden="true"></div><button class="sheet-x" data-act="sheetX" aria-label="Close">${icon.x}</button>${html}
   <div class="discard" id="discard" role="alertdialog" aria-labelledby="discardT" hidden><span id="discardT">Discard your changes?</span><div class="row2"><button class="btn ghost sm" data-act="keepEdit">Keep editing</button><button class="btn sm" data-act="discard" style="background:var(--danger)">Discard</button></div></div>`;
  const h=sh.querySelector('h2');if(h){h.id='sheetTitle';sh.setAttribute('aria-labelledby','sheetTitle');sh.removeAttribute('aria-label')}else{sh.removeAttribute('aria-labelledby');sh.setAttribute('aria-label',o.label||'Details')}
  sh.style.transform='';sh.scrollTop=0;$('#sheetBg').classList.add('on');showLayer(sh);
  // Only jump into a text field on devices with a real keyboard; on phones that would cover half the sheet.
  focusLayer(sh,o.focus&&matchMedia('(pointer: fine)').matches?o.focus:null);
}
function closeSheet(){const sh=$('#sheet');sh.style.transform='';sh.dataset.dirty='';$('#sheetBg').classList.remove('on');hideLayer(sh)}
function tryCloseSheet(){const sh=$('#sheet');if(sh.dataset.guard&&sh.dataset.dirty){const d=$('#discard');if(d){d.hidden=false;d.querySelector('button').focus()}sh.style.transform='';return false}closeSheet();return true}
function markDirty(){$('#sheet').dataset.dirty='1'}
document.addEventListener('input',e=>{if(e.target.closest?.('#sheet')&&!e.target.matches('[type=search]'))markDirty()});

/* ---------- rolling numbers ----------
   Screen readers and copy get the real number; the animated digit reels are hidden from them. */
function countUp(el,to){
  const str=Math.round(to).toLocaleString();
  if(reduceMotion()){el.textContent=str;return}
  let n=0;el.removeAttribute('aria-label');
  el.innerHTML=`<span class="vh">${str}</span><span class="odw" aria-hidden="true">${[...str].map(ch=>/\d/.test(ch)?`<span class="od"><span class="odc" style="transition-delay:${(n++)*60}ms">${[0,1,2,3,4,5,6,7,8,9].map(d=>`<span>${d}</span>`).join('')}</span></span>`:`<span class="odp">${ch}</span>`).join('')}</span>`;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{let i=0;[...str].forEach(ch=>{if(/\d/.test(ch)){const c=el.querySelectorAll('.odc')[i++];if(c){c.style.transform=`translateY(-${ch}em)`;const g=c.children[+ch];if(g)c.parentNode.style.width=g.getBoundingClientRect().width+'px'}}})}));
}
