/* HQ's data panels (attention ranking, since your last visit, watchlist, clock, departments, voice), shown on orbit.html.
   Same logic and same saved visit memory as the classic HQ in immersive.html. */
(async()=>{
const M=window.MERLIN;if(!M||!document.getElementById('app'))return;const{el,$}=M;
await M.load();M.keepFresh();
const S=M.S,now=Date.now();
const DEPT={
 brief:['Morning Brief','brief.html','#f5c76b'],
 markets:['Markets','markets.html','#a77bff'],
 economy:['Economy','economy.html','#2dd4bf'],
 industry:['Industry','industry.html','#f5a35b'],
 politics:['Politics','politics.html','#e879f9'],
 fp:['Financial Policy','financial-policy.html','#60a5fa'],
 behavior:['Human Behavior','behavior.html','#fb7185','Behavior'],
 learn:['Learn','learn.html','#cbd5e1']};
const GROUP={labor:['economy','Jobs','economy.html#jobs'],inflation:['economy','Inflation','economy.html#inflation'],consumer:['economy','Consumers','economy.html#consumers'],trades:['industry','Construction','industry.html#construction'],growth:['economy','Growth','economy.html#growth'],credit:['economy','Credit','economy.html#credit'],liquidity:['economy','Fed & liquidity','economy.html#fed'],global:['economy','Global','economy.html#global'],markets:['markets','Markets','markets.html#pulse'],rates:['markets','Rates','markets.html#rates']};
const FREQ={d:'daily',w:'weekly',m:'monthly',q:'quarterly'};
const series=(M.markets?.series||[]).filter(s=>s.obs?.length>3&&!s.id.endsWith('_CH'));

/* ---- visit memory: what changed since the last visit on this device ---- */
const lastDates=Object.fromEntries(series.map(s=>[s.id,s.obs.at(-1)[0]]));
const prev=M.store.get('hq',null);
let base=null;
if(prev){base=now-prev.seen<30*60e3?(prev.base||null):{t:prev.seen,last:prev.last||{}}}
M.store.set('hq',{seen:now,last:lastDates,base});
const since=base?base.t:now-24*36e5;
const ago=t=>{const m=Math.max(0,Math.round((now-t)/6e4));return m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const when=t=>new Date(t).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'});

/* ---- signals ---- */
const reg=M.markets?M.regime():null,mkt=M.marketStatus();
const moves=series.map(s=>{const z=M.surprise(s);if(!z)return null;return{s,z:z.z,L:M.latest(s)}}).filter(Boolean).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z));
const brief=M.brief,briefCur=brief?.date===M.todayNY,lead=brief?.stories?.find(x=>x.lead)||brief?.stories?.[0],talk=[].concat(brief?.talk||[])[0];
const rel=(M.research?.items||[]).map(r=>({...r,t:Date.parse(r.published||r.collected)})).filter(r=>r.t).sort((a,b)=>b.t-a.t);
const ADV=/retire|401|erisa|investor|annuit|health|benefit|small business/i;
const items=[];
// 1. unusual moves, one item per data group
// a move loses 6 points a day once it has been out for more than a day, so last month's figures don't hold the top spots until the next release
const AGE={d:0,w:7,m:45,q:120},fade=m=>Math.min(50,6*Math.max(0,Math.round((Date.parse(M.todayNY)-Date.parse(M.tm.shift(m.s.obs.at(-1)[0],AGE[m.s.freq]??0)))/864e5)-1));
const byG={};moves.filter(m=>Math.abs(m.z)>=2).forEach(m=>{m.sc=Math.min(96,46+Math.abs(m.z)*12)-fade(m);(byG[m.s.group]=byG[m.s.group]||[]).push(m)});Object.values(byG).forEach(a=>a.sort((x,y)=>y.sc-x.sc));
Object.entries(byG).forEach(([g,ms])=>{const[dep,gl,href]=GROUP[g]||['economy',g,'economy.html'],top=ms[0],z=Math.abs(top.z),verb=top.L.ch.d>0?'rose':top.L.ch.d<0?'fell':'held';
 items.push({dep,href,score:Math.max(8,Math.min(96,top.sc+(ms.length-1)*2)),tag:`${DEPT[dep][0]} · ${gl}`,title:`${top.s.label} ${verb} ${top.L.ch.t.replace(/^\+/,'')}${ms.length>1?` (+${ms.length-1} more)`:''}`,
  why:`${(x=>x?x.label+': '+x.why+' ':'')(M.meaning(top.s))}${z.toFixed(1)}× its typical ${FREQ[top.s.freq]||''} move, ${M.dateLabel(top.s)}.${ms.length>1?' Also unusual: '+ms.slice(1,3).map(m=>m.s.label).join(', ')+'.':''}`})});
// 2. brief takeaway and lead story
if(talk)items.push({dep:'brief',href:'brief.html#talk',score:briefCur?74:38,tag:'Brief · Takeaway',title:briefCur?'Today’s takeaway is ready':`Takeaway from ${M.fmtDay(brief.date,{weekday:'long',month:'short',day:'numeric'})}`,why:talk.why||talk.q});
if(lead)items.push({dep:'brief',href:'brief.html#stories',score:briefCur?60:30,tag:'Brief · Lead story',title:lead.title,why:lead.why||lead.short||''});
// 3. calendar: today and tomorrow
const dayDiff=d=>Math.round((Date.parse(d+'T12:00:00')-Date.parse(M.todayNY+'T12:00:00'))/864e5);
const calDept=w=>/hous|build|homebuild|construct|lennar/i.test(w)?'industry':/gdp|pce|inflation|cpi|jobs|claims|payroll|retail|durable/i.test(w)?'economy':'markets';
(brief?.calendar||[]).forEach(c=>{const k=dayDiff(c.date);if(k<0||k>1)return;const dep=calDept(c.what);items.push({dep,href:DEPT[dep][1],score:k===0?64:48,tag:`${k===0?'Today':'Tomorrow'} · Calendar`,title:c.what,why:c.note||'On the calendar.'})});
// 4. market posture
const vix=S('VIXCLS'),vx=vix?M.latest(vix).v:null;
if(reg&&(reg.lean==='cautious'||vx>=20))items.push({dep:'markets',href:'markets.html#regime',score:Math.min(80,48+(vx>20?(vx-20)*3:0)+(reg.lean==='cautious'?8:0)),tag:'Markets · Regime',title:vx>=20?'Volatility is elevated':'Markets read cautious',why:`${reg.tally.supportive} supportive, ${reg.tally.neutral} neutral, ${reg.tally.caution} caution signals${vx?`, with the VIX at ${vx.toFixed(1)}`:''}. ${mkt.open?'The market is open.':'The market is closed.'}`});
else if(reg)items.push({dep:'markets',href:'markets.html#regime',score:22,tag:'Markets · Regime',title:`Markets read ${reg.lean}`,why:`${reg.tally.supportive} supportive, ${reg.tally.neutral} neutral, ${reg.tally.caution} caution signals.`});
// 5. retirement and investor official releases
const newRel=rel.filter(r=>r.t>since),advRel=(newRel.length?newRel:rel.filter(r=>r.t>now-3*864e5)).filter(r=>(r.source==='SEC'||r.source==='DOL')&&ADV.test(r.title+' '+(r.summary||'')));
if(advRel.length)items.push({dep:'fp',href:'financial-policy.html#releases',score:Math.min(70,36+advRel.length*7),tag:'Financial Policy · SEC & DOL',title:`${advRel.length} SEC/DOL release${advRel.length>1?'s':''} touch retirement plans or investors`,why:'Latest: '+advRel[0].title});
const fedRel=rel.filter(r=>r.t>Math.min(since,now-2*864e5)&&r.source==='Federal Reserve');
if(fedRel.length)items.push({dep:'markets',href:'markets.html#releases',score:24+fedRel.length*3,tag:'Markets · Federal Reserve',title:`${fedRel.length} Federal Reserve release${fedRel.length>1?'s':''}`,why:'Latest: '+fedRel[0].title});
// 6. trades stories, your tracked bills, learning
const trades=(brief?.stories||[]).filter(s=>s.dept==='trades');
if(trades.length>=2)items.push({dep:'industry',href:'industry.html',score:briefCur?40:22,tag:'Industry · The trades',title:`${trades.length} trades stories in the brief`,why:trades.slice(0,2).map(s=>s.title).join(' · ')});
const pol=(brief?.stories||[]).filter(s=>s.dept==='policy');
if(pol.length)items.push({dep:'politics',href:'politics.html',score:briefCur?30:16,tag:'Politics · Policy stories',title:pol[0].title,why:pol.length>1?`Plus ${pol.length-1} more policy stor${pol.length>2?'ies':'y'} today.`:(pol[0].why||'')});
const bills=M.store.get('bills',[]);
if(bills.length)items.push({dep:'politics',href:'politics.html',score:26,tag:'Politics · Your tracker',title:`${bills.length} bill${bills.length>1?'s':''} on your watch list`,why:'Check for status changes: '+bills.slice(0,2).map(b=>b.name).join(', ')});
const acad=Object.keys(M.store.get('academy',{})).length;
items.push({dep:'learn',href:'learn.html#academy',score:12,tag:'Learn · Academy',title:acad>=12?'Academy complete':`Week ${acad+1} of 12 is next`,why:brief?.learn?.t?'Today’s concept: '+brief.learn.t:'A few minutes keeps the streak.'});
items.sort((a,b)=>b.score-a.score);
const heat={};Object.keys(DEPT).forEach(k=>heat[k]=0);items.forEach(i=>heat[i.dep]+=i.score);
const hMax=Math.max(1,...Object.values(heat));
const top=items.slice(0,5),urgent=Math.min(5,items.filter(i=>i.score>=50).length);

/* ---- headline ---- */
const hr=+new Date().toLocaleString('en-US',{timeZone:'America/New_York',hour:'numeric',hourCycle:'h23'});
const greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
$('eyebrow').textContent='MERLIN HQ · '+M.fmtDay(M.todayNY,{weekday:'long',month:'long',day:'numeric'});
$('headline').textContent=`${greet}. ${urgent?`${urgent>1?['','','Two','Three','Four','Five'][urgent]+' things deserve':'One thing deserves'} your attention.`:'A quiet tape. Nothing urgent.'}`;
const msTxt=(x=>x.charAt(0).toUpperCase()+x.slice(1))(mkt.text.replace(' · ',', ').toLowerCase().replace('nyse','NYSE'));

/* ---- since feed ---- */
const feed=[];
newRel.slice(0,12).forEach(r=>feed.push({t:r.t,src:r.source,c:r.source==='SEC'?'#60a5fa':r.source==='BEA'?'#2dd4bf':r.source==='DOL'?'#f472b6':'#a77bff',title:r.title,url:M.safeUrl(r.url)}));
let printed=[];
if(base){printed=series.filter(s=>base.last[s.id]&&base.last[s.id]!==lastDates[s.id]);const gen=Date.parse(M.markets.generated)||now;
 printed.slice(0,10).forEach(s=>{const L=M.latest(s);feed.push({t:gen,src:'DATA',c:'#f5c76b',title:`${s.label} ${M.fmtVal(s,L.v)} (${L.ch.t||'unchanged'}), ${M.dateLabel(s)}`,go:GROUP[s.group]?.[2]})})}
if(brief&&Date.parse(brief.date+'T09:00:00-05:00')>since)feed.push({t:Date.parse(brief.date+'T09:00:00-05:00'),src:'BRIEF',c:'#f5c76b',title:`Morning Brief published (${brief.updated||'today'}): ${lead?.title||''}`,go:'brief.html'});
feed.sort((a,b)=>b.t-a.t);
$('sinceWhen').textContent=base?'since '+when(base.t):'last 24 hours';
$('feed').replaceChildren(...(feed.length?feed.map(f=>el('li',{},el('time',{datetime:new Date(f.t).toISOString(),text:ago(f.t)}),el('div',{},el('span',{class:'src',style:`--c:${f.c}`,text:f.src}),f.url?el('a',{href:f.url,target:'_blank',rel:'noopener',text:f.title}):f.go?el('a',{href:f.go,text:f.title}):el('span',{text:f.title})))):[el('li',{},el('time',{text:'—'}),el('span',{text:'Nothing new from the official feeds since your last visit.'}))]));
$('sinceNote').textContent=base?`${newRel.length} official release${newRel.length===1?'':'s'} and ${printed.length} new data print${printed.length===1?'':'s'} since ${when(base.t)}.`:'First visit on this device, so this shows the last 24 hours. Next time it starts from your last visit.';
$('sit').textContent=[base?`Since ${when(base.t)}: ${newRel.length} release${newRel.length===1?'':'s'}, ${printed.length} new data print${printed.length===1?'':'s'}`:`${newRel.length} official release${newRel.length===1?'':'s'} in the last day`,reg&&`markets read ${reg.lean}`,msTxt].filter(Boolean).join(' · ')+'.';

/* ---- calendar ---- */
const cal=(brief?.calendar||[]).filter(c=>dayDiff(c.date)>=0).slice(0,5);
$('clock').replaceChildren(...(cal.length?cal.map(c=>{const k=dayDiff(c.date);return el('li',{},el('span',{class:'d'+(k===0?' today':''),text:k===0?'TODAY':k===1?'TOMORROW':M.fmtDay(c.date,{weekday:'short',month:'short',day:'numeric'}).toUpperCase()}),el('div',{},el('span',{text:c.what}),c.note?el('small',{text:c.note}):null))}):[el('li',{},el('span',{class:'d',text:'—'}),el('span',{text:'No dated events in the latest brief.'}))]));

/* ---- attention queue ---- */
$('attnAge').textContent=(M.markets?`Market data collected ${when(Date.parse(M.markets.generated))}. `:'')+(briefCur?`Brief: today, ${brief.updated||''}.`:brief?`Today’s brief isn’t in yet; showing ${M.fmtDay(brief.date,{weekday:'long',month:'short',day:'numeric'})}.`:'');
const setFocus=k=>document.querySelectorAll('[data-dep]').forEach(n=>n.classList.toggle('on',n.dataset.dep===k));
$('queue').replaceChildren(...top.map((it,i)=>{const a=el('a',{class:'att',href:it.href,'data-dep':it.dep,style:`--c:${DEPT[it.dep][2]}`},el('span',{class:'rank',text:String(i+1).padStart(2,'0')}),el('span',{class:'tag',text:it.tag}),el('b',{text:it.title}),el('p',{text:it.why}),el('span',{class:'meter'},el('span',{},el('i',{style:`width:${Math.round(it.score)}%`})),Math.round(it.score)+' pts'));
 a.addEventListener('pointerenter',()=>setFocus(it.dep));a.addEventListener('pointerleave',()=>setFocus(null));a.addEventListener('focus',()=>setFocus(it.dep));a.addEventListener('blur',()=>setFocus(null));return el('li',{},a)}));

/* ---- department dock ---- */
const live={brief:brief?(briefCur?'Ready · 3 min':'From '+M.fmtDay(brief.date,{month:'short',day:'numeric'})):'',markets:S('SP500')?'S&P '+M.fmtVal(S('SP500'),M.latest(S('SP500')).v):'',economy:S('UNRATE')?'Jobless '+M.fmtVal(S('UNRATE'),M.latest(S('UNRATE')).v):'',industry:S('TTLCONS')?'Constr. '+M.fmtVal(S('TTLCONS'),M.latest(S('TTLCONS')).v):'',politics:pol.length+' policy stories',fp:advRel.length+' SEC/DOL items',behavior:'Crowd mood',learn:acad+' of 12 weeks'};
$('dock').replaceChildren(...Object.entries(DEPT).map(([k,[l,h,c]])=>{const n=items.filter(i=>i.dep===k&&i.score>=30).length,hv=heat[k]/hMax;const a=el('a',{href:h,'data-dep':k,style:`--c:${c};--h:${hv.toFixed(2)}`},el('b',{text:l}),el('span',{text:live[k]||''}),el('span',{text:n?`${n} signal${n>1?'s':''}`:'calm'}),el('span',{class:'heat'},el('i',{style:`width:${Math.round(hv*100)}%`})));
 a.addEventListener('pointerenter',()=>setFocus(k));a.addEventListener('pointerleave',()=>setFocus(null));a.addEventListener('focus',()=>setFocus(k));a.addEventListener('blur',()=>setFocus(null));return a}));
$('foot').textContent=`Data: FRED (collected ${M.markets?.generated?ago(Date.parse(M.markets.generated)):'n/a'}), Fed, SEC and BEA feeds, and the Morning Brief. “Since your last visit” is remembered only in this browser. For your own research; not investment advice.`;

/* ---- voice ---- */
const wave=$('wave'),sp=$('speak');
if(!M.voice.ok)sp.hidden=true;else $('pause').before(M.voice.picker());
sp.onclick=()=>{if(M.voice.speaking()){M.voice.stop();return}const txt=[$('headline').textContent,$('sit').textContent,...top.map((it,i)=>`${['First','Second','Third','Fourth','Fifth'][i]}: ${it.title.replace(/[.!?]$/,'')}. ${/[.!?]$/.test(it.why)?it.why:it.why+'.'}`),'That’s the picture. Have a great day.'].join(' ');
 M.voice.speak(txt,{onstart:()=>{wave.classList.add('on');sp.textContent='■ Stop'},onend:()=>{wave.classList.remove('on');sp.textContent='▶ Brief me out loud'}})};
$('cmd').onclick=()=>M.command();
$('app').setAttribute('aria-busy','false');
/* ---- watchlist: the numbers you star, flagged when today's move is unusual for that series ---- */
const WDEF=['SP500','DGS10','MORTGAGE30US','VIXCLS','DCOILWTICO'];
function watch(){const box=$('watch');if(!box)return;const ids=M.store.get('watch',WDEF).filter(id=>S(id)),rows=ids.map(id=>{const s=S(id),L=M.latest(s),z=M.surprise(s),hot=z&&Math.abs(z.z)>=2;return{s,L,z,hot}}).sort((a,b)=>b.hot-a.hot);
 const n=rows.filter(r=>r.hot).length;$('watchN').textContent=n?`${n} unusual move${n>1?'s':''}`:'All quiet';$('watchN').className=n?'hot':'';
 $('watchList').replaceChildren(...(rows.length?rows.map(({s,L,z,hot})=>{const v=M.win(s).map(o=>o[1]).slice(-40),lo=Math.min(...v),hi=Math.max(...v),pts=v.map((y,i)=>`${(i/(v.length-1||1)*60).toFixed(1)},${(16-(y-lo)/((hi-lo)||1)*14).toFixed(1)}`).join(' ');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 60 18');svg.setAttribute('aria-hidden','true');svg.innerHTML=`<polyline fill="none" stroke="currentColor" stroke-width="1.4" points="${pts}"/>`;
  return el('li',{class:hot?'hot':''},el('span',{class:'nm',text:s.label}),svg,el('b',{text:M.fmtVal(s,L.v)}),el('em',{class:L.ch.d>0?'up':L.ch.d<0?'down':'',text:L.ch.t||'—'}),hot?el('small',{text:`${Math.abs(z.z).toFixed(1)}× its usual move`}):'')}):[el('li',{class:'empty',text:'Star a few numbers to watch them here.'})]));
 const ed=$('watchEdit');if(!ed.hidden){const all=series.slice().sort((a,b)=>a.label.localeCompare(b.label));ed.replaceChildren(...all.map(s=>el('label',{},el('input',{type:'checkbox',checked:ids.includes(s.id)||null,onchange:e=>{const cur=M.store.get('watch',WDEF).filter(x=>x!==s.id);if(e.target.checked)cur.push(s.id);M.store.set('watch',cur);watch()}}),s.label)))}}
$('watchBtn').onclick=()=>{const ed=$('watchEdit');ed.hidden=!ed.hidden;$('watchBtn').textContent=ed.hidden?'☆ Edit':'Done';$('watchBtn').setAttribute('aria-expanded',String(!ed.hidden));watch()};
watch();
})().catch(e=>{console.error(e);document.getElementById('app')?.setAttribute('aria-busy','false')});
