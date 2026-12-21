/* ---------- Pulse kit 1.0.0: effects, overlays, toast and confirm (no sounds: calm apps) ---------- */
const FX={P:[],on:false};
function RM(){return matchMedia('(prefers-reduced-motion:reduce)').matches}
function fxCols(){const cs=getComputedStyle(document.documentElement);return [cs.getPropertyValue('--hot').trim()||'#ff5a36',cs.getPropertyValue('--hot2').trim()||'#ff8a3d','#ffc23d','#4dabf7','#6fd38f']}
function fxRun(){if(FX.on)return;FX.on=true;const c=$('#fx'),x=c.getContext('2d'),d=devicePixelRatio||1;c.width=innerWidth*d;c.height=innerHeight*d;
  const f=()=>{x.clearRect(0,0,c.width,c.height);FX.P=FX.P.filter(p=>p.life>0);
    FX.P.forEach(p=>{p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.vx*=p.drag;p.vy*=p.drag;p.a+=p.s;p.life--;const al=Math.min(1,p.life/p.fade);x.globalAlpha=al;x.fillStyle=p.c;x.save();x.translate(p.x*d,p.y*d);x.rotate(p.a);
      if(p.k==='dot'){x.beginPath();x.arc(0,0,p.r*d,0,7);x.fill()}else if(p.k==='star'){x.beginPath();for(let i=0;i<10;i++){const r=(i%2?p.r*.45:p.r)*d,an=i*Math.PI/5;x.lineTo(Math.cos(an)*r,Math.sin(an)*r)}x.fill()}else x.fillRect(-p.r*d,-p.r*d/2,p.r*2*d,p.r*d);x.restore()});
    x.globalAlpha=1;if(FX.P.length)requestAnimationFrame(f);else{FX.on=false;x.clearRect(0,0,c.width,c.height)}};requestAnimationFrame(f)}
function burst(x,y,o={}){if(RM())return;const cols=o.cols||fxCols(),n=o.n||16,sp=o.speed||5;for(let i=0;i<n;i++){const an=(o.ring?i/n*Math.PI*2:Math.random()*Math.PI*2),v=sp*(o.ring?1:.4+Math.random()*.8);FX.P.push({x,y,vx:Math.cos(an)*v,vy:Math.sin(an)*v-(o.up||0),g:o.g??.12,drag:.94,r:o.r||(2+Math.random()*2.5),c:cols[i%cols.length],a:Math.random()*6,s:(Math.random()-.5)*.3,life:o.life||40,fade:18,k:o.k||'dot'})}fxRun()}
function confetti(){if(RM())return;const cols=fxCols();for(let i=0;i<150;i++)FX.P.push({x:innerWidth/2,y:innerHeight*.45,vx:(Math.random()-.5)*16,vy:-Math.random()*17-4,g:.32,drag:.985,r:Math.random()*4+3,c:cols[i%5],a:Math.random()*6,s:Math.random()*.3-.15,life:150,fade:40,k:'rect'});fxRun()}
let tapX=innerWidth/2,tapY=innerHeight/2;addEventListener('pointerdown',e=>{tapX=e.clientX;tapY=e.clientY},true);
function centerOf(el){const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
const OQ=[];let oBusy=false;
function overlay(html,cls,after){OQ.push([html,cls,after]);if(!oBusy)nextOverlay()}
function nextOverlay(){const it=OQ.shift();if(!it){oBusy=false;return}oBusy=true;const [html,cls,after]=it;const el=document.createElement('div');el.className='celebrate '+(cls||'');el.innerHTML=html+'<p style="opacity:.7;font-size:14px;margin-top:14px">Tap to continue</p>';document.body.appendChild(el);let done=false;const fin=()=>{if(done)return;done=true;el.style.transition='opacity .3s';el.style.opacity='0';setTimeout(()=>{el.remove();after&&after();nextOverlay()},300)};el.addEventListener('click',fin);setTimeout(fin,2800)}
function streakFlare(n,o={}){overlay(`<div class="bigflame">${o.icon||icon.flame}</div><div class="flip"><span>${n-1}</span><span>${n}</span></div><h2>${esc(o.title||n+' in a row')}</h2><p>${esc(o.line||'Keep it going.')}</p>`,'flare');setTimeout(()=>confetti(),300);vib([30,40,80])}
function badgeFlip(b,o={}){overlay(`<div class="coin" style="--c:var(--hot)"><div class="face back">${icon.lock}</div><div class="face front">${o.icon||icon.trophy}</div></div><h2>Badge unlocked</h2><b>${esc(b.name)}</b><p>${esc(b.how)}</p>`,'badgeov');setTimeout(()=>confetti(),500);vib([20,30,60])}
/* ---------- toast ---------- */
// Toast and confirm buttons use one delegated listener each (no inline or property handlers, so a strict CSP is possible).
let tT,tUndo=null,askFn=null;
document.addEventListener('click',e=>{if(e.target.closest('#toastU')&&tUndo){const f=tUndo;tUndo=null;$('#toast').classList.remove('on');f()}
  else if(e.target.closest('#askYes')&&askFn){const f=askFn;askFn=null;closeSheet();f()}});
function toast(msg,undo){$('#toastT').textContent=msg;const u=$('#toastU');u.hidden=!undo;tUndo=undo||null;$('#toast').classList.add('on');clearTimeout(tT);tT=setTimeout(()=>$('#toast').classList.remove('on'),undo?4500:2200)}

/* ---------- confirm dialog ---------- */
// Confirm sheet. o.safe uses a normal button for actions that don't delete anything.
function ask(msg,yes,label='Erase',o={}){openSheet(`<h2>${esc(o.title||'Are you sure?')}</h2><p>${esc(msg)}</p><div class="g2"><button class="btn ghost" data-act="close">${esc(o.no||'Cancel')}</button><button class="btn${o.safe?'':' danger'}" id="askYes">${esc(label)}</button></div>`);askFn=yes}
