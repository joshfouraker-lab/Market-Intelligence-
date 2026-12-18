/* MERLIN "What the experts are saying": public central-bank and research commentary from data/experts.json.
   MERLIN.experts(box,{limit,topics,days,lead}) renders a tone summary, topic filters and a card list into box. */
(()=>{'use strict';
const M=window.MERLIN;if(!M)return;const{el}=M;
const css=`.xp-sum{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px;align-items:center;margin-bottom:14px}
.xp-sum h3{font-size:19px;margin:0 0 4px}.xp-sum p{margin:0;color:var(--dim);font-size:14px}
.xp-bar{display:flex;height:12px;border-radius:99px;overflow:hidden;gap:2px;margin:8px 0 6px}
.xp-bar span{transition:flex-grow 1s cubic-bezier(.2,.8,.2,1)}
.xp-key{display:flex;gap:14px;flex-wrap:wrap;font:500 12px ui-monospace,Menlo,monospace;color:var(--dim)}
.xp-key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;background:var(--c)}
.xp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px;margin-top:14px}
.xp{position:relative;display:grid;gap:7px;align-content:start;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px 14px;border-left:3px solid var(--tc);transition:transform .25s,border-color .25s,box-shadow .25s;opacity:0;transform:translateY(14px)}
.xp.in{opacity:1;transform:none;transition:opacity .6s,transform .6s cubic-bezier(.2,.8,.2,1),border-color .25s,box-shadow .25s}
.xp:hover{border-color:var(--tc);box-shadow:0 0 26px color-mix(in srgb,var(--tc) 22%,transparent);transform:translateY(-3px)}
.xp .src{display:flex;justify-content:space-between;gap:10px;font:600 11.5px ui-monospace,Menlo,monospace;letter-spacing:.04em;color:#9fb0dd;text-transform:uppercase}
.xp .who{font-weight:650;color:var(--gold);font-size:13.5px}
.xp h4{font-size:16px;line-height:1.3;margin:0}.xp h4 a{color:var(--ink);text-decoration:none}.xp h4 a:hover{text-decoration:underline}
.xp p{margin:0;font-size:14px;color:#cfd4ec;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.xp .tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.xp .tags span{font:500 11.5px ui-monospace,Menlo,monospace;padding:3px 8px;border-radius:99px;background:#ffffff0d;border:1px solid #ffffff1a;color:#b9c3e6}
.xp .tags .tone{color:var(--tc);border-color:color-mix(in srgb,var(--tc) 45%,transparent);background:color-mix(in srgb,var(--tc) 12%,transparent)}
.xp-root .pillrow{display:flex;gap:8px;flex-wrap:wrap}
.xp-root .pill{background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:7px 13px;font-size:13.5px;color:var(--dim);cursor:pointer}
.xp-root .pill[aria-pressed=true]{color:#081022;background:var(--accent,var(--gold));border-color:var(--accent,var(--gold));font-weight:650}
.xp-root .note{color:var(--faint,#8b93b5);font-size:12.5px}
@media(max-width:800px){.xp-sum{grid-template-columns:1fr}.xp-list{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.xp{opacity:1;transform:none}}`;
if(!document.getElementById('xp-css'))document.head.append(el('style',{id:'xp-css',text:css}));
const TONE={cautious:['Cautious','#f0645a'],neutral:['Neutral','#f5c76b'],constructive:['Constructive','#4ade80']};
const TOP={inflation:'Inflation',jobs:'Jobs',rates:'Rates',markets:'Markets',behavior:'Behavior',global:'Global',banks:'Banks',growth:'Growth'};
let data=null;
const load=()=>data||(data=fetch('data/experts.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null));
const when=d=>{if(!d)return'';const t=Date.parse(d),h=(Date.now()-t)/36e5;return h<1?'just now':h<24?Math.round(h)+'h ago':h<24*7?Math.round(h/24)+'d ago':new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'})};
M.experts=async(box,{limit=9,topics=null,days=21,skip=[],lead='What the experts are saying'}={})=>{
 const d=await load();const all=(d?.items||[]).filter(x=>M.safeUrl(x.url)&&!skip.includes(x.source)).map(x=>{const m=/^(.*?)\s+--\s+by\s+(.+)$/.exec(x.title||'');return m?{...x,title:m[1],who:x.who||m[2]}:x});if(!all.length){box.closest('section')?.setAttribute('hidden','');return 0}
 const cut=Date.now()-days*864e5,recent=all.filter(x=>Date.parse(x.published||x.collected)>=cut),pool=(recent.length>=6?recent:all.slice(0,40)).filter(x=>!topics||x.topics?.some(t=>topics.includes(t)));
 if(!pool.length){box.closest('section')?.setAttribute('hidden','');return 0}
 const n={cautious:0,neutral:0,constructive:0};pool.forEach(x=>n[x.tone]=(n[x.tone]||0)+1);
 const lean=n.cautious>=n.constructive*1.5&&n.cautious>n.neutral/2?'leaning cautious':n.constructive>=n.cautious*1.5?'leaning constructive':'mixed';
 const tc={};pool.forEach(x=>(x.topics||[]).forEach(t=>tc[t]=(tc[t]||0)+1));const hot=Object.entries(tc).sort((a,b)=>b[1]-a[1]);
 const bar=el('div',{class:'xp-bar',role:'img','aria-label':`${n.cautious} cautious, ${n.neutral} neutral, ${n.constructive} constructive`},Object.entries(TONE).map(([k,[,c]])=>el('span',{style:`flex-grow:0;flex-basis:0;background:${c}`,'data-n':n[k]||0})));
 const srcs=[...new Set(pool.map(x=>x.source))];
 const sum=el('div',{class:'xp-sum'},el('div',{},el('h3',{text:`${pool.length} pieces in the last ${recent.length>=6?days+' days':'stretch'}: ${lean}`}),el('p',{text:`From ${srcs.slice(0,5).join(', ')}${srcs.length>5?' and others':''}. Most discussed: ${hot.slice(0,3).map(([t])=>TOP[t]||t).join(', ').toLowerCase()||'mixed topics'}.`})),
  el('div',{},bar,el('div',{class:'xp-key'},Object.entries(TONE).map(([k,[l,c]])=>el('span',{style:'--c:'+c},el('i'),`${l} ${n[k]||0}`)))));
 let pick='all';const pills=el('div',{class:'pillrow',role:'group','aria-label':'Filter by topic'}),list=el('div',{class:'xp-list'});
 const render=()=>{[...pills.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===pick)));
  const rows=pool.filter(x=>pick==='all'||x.topics?.includes(pick)).slice(0,limit);
  list.replaceChildren(...rows.map((x,i)=>{const[tl,c]=TONE[x.tone]||TONE.neutral;const card=el('article',{class:'xp',style:'--tc:'+c},
   el('div',{class:'src'},el('span',{text:`${x.source} · ${x.kind}`}),el('span',{text:when(x.published||x.collected)})),x.who?el('span',{class:'who',text:x.who}):null,
   el('h4',{},el('a',{href:x.url,target:'_blank',rel:'noopener noreferrer',text:x.title})),x.summary?el('p',{text:x.summary}):null,
   el('div',{class:'tags'},el('span',{class:'tone',text:tl}),(x.topics||[]).map(t=>el('span',{text:TOP[t]||t}))));
   setTimeout(()=>card.classList.add('in'),60+i*70);return card}))};
 [['all','All'],...hot.slice(0,6).map(([t])=>[t,TOP[t]||t])].forEach(([k,t])=>pills.append(el('button',{type:'button',class:'pill','data-k':k,text:t,onclick:()=>{pick=k;render()}})));
 box.classList.add('xp-root');box.replaceChildren(sum,pills,list);render();
 const grow=()=>bar.querySelectorAll('span').forEach(s=>s.style.flexGrow=s.dataset.n);
 if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){io.disconnect();grow()}});io.observe(bar)}else grow();
 box.append(el('p',{class:'note',style:'margin-top:12px',text:`Public commentary collected automatically${d.generated?' (updated '+when(d.generated)+')':''}. The tone label is a simple keyword read of each title and summary, not a judgment of the author’s view. Read the original before relying on it.`}));
 return pool.length};
})();
