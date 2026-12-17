/* MERLIN page transitions: fly from HQ into a department, and pull back out to HQ.
   Loaded in <head> (not deferred) so an arriving page is covered before its first paint.
   Leaving: links to other MERLIN pages play a short warp toward the click point, then navigate.
   Arriving: the page fades in from the warp. Going back to HQ plays the warp in reverse.
   Respects reduced motion, new-tab clicks and the back/forward cache. Uses MERLIN.perf when present. */
(()=>{
'use strict';
const KEY='merlin.warp',BG='#050913',D=document,R=D.documentElement;
const PAGES={'immersive.html':['HQ','#8f7bff'],'brief.html':['Morning Brief','#f5c76b'],'markets.html':['Markets','#a77bff'],'economy.html':['Economy','#2dd4bf'],'industry.html':['Industry','#f5a35b'],'politics.html':['Politics','#e879f9'],'financial-policy.html':['Financial Policy','#60a5fa'],'innovation.html':['Innovation','#a3e635'],'behavior.html':['Human Behavior','#fb7185'],'learn.html':['Learn','#cbd5e1'],'merlin.html':['Command Center','#8f7bff'],'resource-atlas.html':['Resource Atlas','#5ee7ff'],'index.html':['Classic Terminal','#60a5fa'],'ambient.html':['Ambient','#8f7bff']};
const HQ='immersive.html';
const file=u=>{const f=u.pathname.split('/').pop();return f===''?'index.html':f};
const here=file(location);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tier=()=>{const P=window.MERLIN&&MERLIN.perf;return P&&P.tier!=null?P.tier:matchMedia('(pointer:coarse)').matches?1:2};
const dpr=()=>{const P=window.MERLIN&&MERLIN.perf;return P&&P.dpr?P.dpr():Math.min(2,devicePixelRatio||1)};
const ss={get(){try{return JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{return null}},set(v){try{sessionStorage.setItem(KEY,JSON.stringify(v))}catch{}},del(){try{sessionStorage.removeItem(KEY)}catch{}}};
const hexA=(h,a)=>{const n=parseInt(String(h).slice(1,7),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
const ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

/* ---------- arrival cover, before first paint ---------- */
const rec=ss.get();ss.del();
const arriving=!reduced&&rec&&rec.to===here&&Date.now()-rec.t<6000;
const st=D.createElement('style');st.id='warpStyle';
st.textContent=`html.warp-arrive body::after{content:"";position:fixed;inset:0;z-index:2147483646;pointer-events:none;background:radial-gradient(circle at 50% 50%,var(--warp-c,#8f7bff) 0,${BG} 34%)}
.warp-canvas{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;pointer-events:none}
.warp-label{position:fixed;left:50%;top:calc(50% + 46px);padding:7px 12px 7px 16px;border-radius:6px;background:rgba(5,9,19,.55);z-index:2147483647;pointer-events:none;transform:translate(-50%,-50%);font:700 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.32em;text-transform:uppercase;color:#fff;text-shadow:0 0 14px var(--warp-c),0 0 2px var(--warp-c);white-space:nowrap;opacity:0;transition:opacity .18s}
.warp-label.on{opacity:1}
html.warp-busy body{pointer-events:none}`;
(D.head||R).appendChild(st);
if(arriving){R.classList.add('warp-arrive');R.style.setProperty('--warp-c',rec.c||'#8f7bff');setTimeout(()=>R.classList.remove('warp-arrive'),3000)}

/* ---------- starfield ---------- */
function field(n,W,H){const m=Math.hypot(W,H)*.62;return Array.from({length:n},()=>({a:Math.random()*Math.PI*2,d:Math.pow(Math.random(),.7)*m,s:.5+Math.random(),w:.6+Math.random()*1.4,tint:Math.random()<.45}))}
function stage(color,text){const c=D.createElement('canvas');c.className='warp-canvas';c.setAttribute('aria-hidden','true');
 const k=dpr(),W=innerWidth,H=innerHeight;c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);
 R.appendChild(c);let lab=null;if(text){lab=D.createElement('div');lab.className='warp-label';lab.style.setProperty('--warp-c',color);lab.textContent=text;R.appendChild(lab)}
 return{c,g,W,H,lab,done(){c.remove();lab&&lab.remove()}}}
/* draw one frame. speed: streak length factor; cover: 0..1 dark veil; glow: 0..1 color bloom at focus; dir: +1 outward, -1 inward */
function paint(S,stars,fx,fy,color,speed,cover,glow,dir){const{g,W,H}=S,m=Math.hypot(W,H);
 g.clearRect(0,0,W,H);
 if(cover>0){g.fillStyle=hexA(BG,Math.min(1,cover));g.fillRect(0,0,W,H)}
 if(glow>0){const r=Math.max(40,m*.5*glow),gr=g.createRadialGradient(fx,fy,0,fx,fy,r);gr.addColorStop(0,hexA(color,.55*glow));gr.addColorStop(.35,hexA(color,.18*glow));gr.addColorStop(1,hexA(color,0));g.fillStyle=gr;g.fillRect(0,0,W,H)}
 g.lineCap='round';g.globalCompositeOperation='lighter';
 for(const p of stars){const ca=Math.cos(p.a),sa=Math.sin(p.a),d=p.d,len=Math.min(m*.45,speed*p.s*(8+d*.35));
  const d0=dir>0?Math.max(0,d-len):d+len;const x1=fx+ca*d,y1=fy+sa*d,x0=fx+ca*d0,y0=fy+sa*d0;
  const al=Math.min(1,.25+d/(m*.25))*(.55+.45*Math.min(1,speed/4));
  g.strokeStyle=p.tint?hexA(color,al):`rgba(235,242,255,${al*.9})`;g.lineWidth=p.w*(1+Math.min(1.5,speed/8));
  g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}
 g.globalCompositeOperation='source-over'}

/* ---------- leaving ---------- */
let leaving=false;
function go(href,o={}){
 let u;try{u=new URL(href,location.href)}catch{location.href=href;return}
 const to=file(u),info=PAGES[to],T=tier();
 if(leaving)return;
 if(reduced||!info||u.origin!==location.origin||T<1&&!o.force){location.href=u.href;return}
 leaving=true;const back=to===HQ,color=o.color||info[1];
 ss.set({to,from:here,c:color,back,t:Date.now()});
 prefetch(u.href);
 const S=stage(color,(back?'◂ ':'')+(back?'Back to HQ':info[0])),n=T>1?240:120;
 const W=S.W,H=S.H,fx=back?W/2:(o.x??W/2),fy=back?H/2:(o.y??H/2);
 const stars=field(n,W,H),dur=T>1?520:380,t0=performance.now();let last=t0;
 R.classList.add('warp-busy');
 const body=D.body,zoom=T>1&&body;
 if(zoom){body.style.transformOrigin=`${fx+scrollX}px ${fy+scrollY}px`;body.style.transition=`transform ${dur}ms cubic-bezier(.55,0,.8,.3),filter ${dur}ms`;body.style.transform=back?'scale(.9)':'scale(1.12)';body.style.filter='brightness(.55)'}
 setTimeout(()=>S.lab&&S.lab.classList.add('on'),dur*.25);
 const tick=now=>{const p=Math.min(1,(now-t0)/dur),dt=Math.min(50,now-last)/16.7;last=now;
  const v=1+22*p*p;for(const s of stars){s.d+=(back?-1:1)*v*s.s*dt*(back?.9:1.1);const m=Math.hypot(W,H)*.62;if(s.d>m)s.d-=m;if(s.d<0)s.d+=m}
  paint(S,stars,fx,fy,color,v,ease(.25,.95,p),ease(.1,1,p),back?-1:1);
  if(p<1)requestAnimationFrame(tick);else location.href=u.href};
 requestAnimationFrame(tick);
 setTimeout(()=>{if(leaving)location.href=u.href},dur+600);
}
function prefetch(href){if(D.querySelector(`link[rel=prefetch][href="${CSS.escape(href)}"]`))return;const l=D.createElement('link');l.rel='prefetch';l.href=href;D.head.appendChild(l)}
function eligible(a,e){
 if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return null;
 if(a.target&&a.target!=='_self'||a.hasAttribute('download')||a.dataset.warp==='off')return null;
 const href=a.getAttribute('href');if(!href||href.startsWith('#')||/^(mailto|tel|javascript):/i.test(href))return null;
 let u;try{u=new URL(a.href,location.href)}catch{return null}
 if(u.origin!==location.origin||!PAGES[file(u)])return null;
 if(file(u)===here)return null; // same page (hash jumps etc.)
 return u}
D.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]'),u=eligible(a,e);if(!u||reduced)return;
 e.preventDefault();const r=a.getBoundingClientRect(),x=e.clientX||r.left+r.width/2,y=e.clientY||r.top+r.height/2;
 go(u.href,{x,y,color:a.style.getPropertyValue('--c')||undefined})});
/* warm the cache on hover/touch so the arrival is quick */
D.addEventListener('pointerover',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;try{const u=new URL(a.href,location.href);if(u.origin===location.origin&&PAGES[file(u)]&&file(u)!==here)prefetch(u.href)}catch{}},{passive:true});
/* back/forward cache: undo the leaving state if the user comes back */
addEventListener('pageshow',e=>{if(!e.persisted)return;leaving=false;R.classList.remove('warp-busy','warp-arrive');D.querySelectorAll('.warp-canvas,.warp-label').forEach(n=>n.remove());const b=D.body;if(b){b.style.transform=b.style.filter=b.style.transition=b.style.transformOrigin=''}});

/* ---------- arriving ---------- */
function arrive(){const T=tier(),color=rec.c||'#8f7bff',info=PAGES[here],back=!!rec.back;
 if(T<1){R.classList.remove('warp-arrive');return}
 const S=stage(color,back?'HQ':info&&info[0]),W=S.W,H=S.H,fx=W/2,fy=H/2,n=T>1?220:110;
 S.lab&&S.lab.classList.add('on');
 const stars=field(n,W,H),dur=T>1?720:520,t0=performance.now();let last=t0,first=true;
 const body=D.body;if(T>1&&body){body.style.transformOrigin=`50% ${scrollY+H/2}px`;body.style.transform=back?'scale(1.08)':'scale(.94)';body.style.filter='brightness(.6)'}
 const tick=now=>{const p=Math.min(1,(now-t0)/dur),dt=Math.min(50,now-last)/16.7;last=now;
  const v=1+20*(1-p)*(1-p);for(const s of stars){s.d+=(back?-1:1)*v*s.s*dt;const m=Math.hypot(W,H)*.62;if(s.d>m)s.d-=m;if(s.d<0)s.d+=m}
  paint(S,stars,fx,fy,color,v,1-ease(.12,.8,p),1-ease(0,.7,p),back?-1:1);
  S.c.style.opacity=String(1-ease(.75,1,p));
  if(first){first=false;R.classList.remove('warp-arrive');
   if(T>1&&body){requestAnimationFrame(()=>{body.style.transition=`transform ${dur}ms cubic-bezier(.2,.7,.2,1),filter ${dur}ms`;body.style.transform='';body.style.filter=''})}}
  if(p>.35&&S.lab)S.lab.classList.remove('on');
  if(p<1)requestAnimationFrame(tick);else{S.done();if(body)setTimeout(()=>{body.style.transition=body.style.transformOrigin=''},80)}};
 requestAnimationFrame(tick)}
if(arriving){if(D.body)arrive();else D.addEventListener('DOMContentLoaded',arrive,{once:true})}

window.MerlinWarp={go,pages:PAGES};
})();
