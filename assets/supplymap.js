/* MERLIN supply-chain world map.
   MERLIN.supplyMap(box) draws where key inputs come from and where they go, as arrows colored by stage
   (1 green = raw material, 2 yellow = processing, 3 orange = made into goods / shipped, 4 blue = US end use),
   marks the world's shipping chokepoints, and flags any chokepoint that today's world-news feed
   (data/events.json) mentions, so you can see which chains current events could hit.
   Routes and shares are simplified for illustration; they are not live shipping data. */
(()=>{
const M=window.MERLIN;if(!M)return;const{el}=M;
const STAGE=['#34d399','#facc15','#fb923c','#38bdf8'],RISK='#f43f5e';
const STAGE_NAME=['Raw material','Processing','Made / shipped','US end use'];
/* places: [lat, lon, label] */
const P={
 gulf:[26.5,51.2,'Persian Gulf producers'],qatar:[25.9,51.5,'Qatar LNG'],
 sask:[52.1,-106.6,'Saskatchewan potash'],belarus:[53.9,27.6,'Belarus potash'],trinidad:[10.6,-61.3,'Trinidad ammonia'],
 nola:[29.9,-90.1,'New Orleans / Gulf ports'],midwest:[41.6,-93.6,'US farm belt'],usgulf:[29.7,-95.0,'US Gulf Coast'],
 useast:[40.6,-74.1,'US East Coast'],uswest:[33.7,-118.2,'US West Coast'],uschi:[41.9,-87.6,'US Midwest'],ussouth:[32.4,-90.2,'US South pine'],
 alberta:[56.7,-111.4,'Alberta oil sands'],russia:[44.7,37.8,'Russia (Black Sea ports)'],odesa:[46.5,30.7,'Ukraine (Odesa ports)'],
 india:[22.3,69.7,'India refineries'],china:[31.2,121.5,'China (east coast)'],hebei:[39.0,117.7,'China steel mills'],
 europe:[51.9,4.5,'Europe (Rotterdam)'],egypt:[31.2,29.9,'Egypt & Middle East buyers'],mexico:[25.7,-100.3,'Mexico'],
 australia:[-20.3,118.6,'Australia (Pilbara)'],brazil:[-20.3,-40.3,'Brazil (iron ore, soy)'],brazilsoy:[-12.6,-55.7,'Brazil soy belt'],
 canada:[43.3,-79.8,'Canada (Ontario)'],korea:[35.1,129.0,'South Korea'],japan:[35.5,139.7,'Japan'],
 bc:[53.9,-122.7,'British Columbia'],quebec:[48.4,-71.1,'Quebec'],sweden:[60.7,17.1,'Sweden & Finland'],
 chile:[-23.6,-70.4,'Chile copper'],peru:[-15.8,-74.0,'Peru copper'],taiwan:[24.8,121.0,'Taiwan chip fabs'],
 neth:[51.4,5.4,'Netherlands (chip tools)'],malaysia:[5.4,100.3,'Malaysia (chip packaging)'],guinea:[10.9,-14.3,'Guinea bauxite'],
 /* routing waypoints */
 arabsea:[15,60],indian:[-5,75],capetown:[-36,20],gibraltar:[36,-8],atlantic:[30,-40],natlantic:[45,-35],satlantic:[-10,-25],
 caribbean:[18,-75],pacific:[32,-160],pacific2:[20,170],spacific:[-10,-110],eastmed:[34,25],aegean:[38,25],scs:[12,113],
 sumatra:[-2,95],biscay:[46,-12],northsea:[57,3]};
/* chokepoints and risk zones, matched against the news feed */
const Z={
 hormuz:{at:[26.6,56.3],name:'Strait of Hormuz',re:/hormuz|persian gulf|gulf of oman|\biran/i,why:'About a fifth of the world’s oil, a large share of its LNG, and much of its traded urea and ammonia fertilizer leave the Gulf this way.'},
 redsea:{at:[13.5,42.8],name:'Red Sea & Suez',re:/red sea|houthi|yemen|bab el|suez/i,why:'The shortcut between Asia, the Gulf and Europe/US East Coast. Ships diverting around Africa add one to two weeks.'},
 blacksea:{at:[43.0,34.5],name:'Black Sea',re:/black sea|ukrain|odesa|odessa|crimea|bosporus|novorossiysk/i,why:'Ukraine and Russia are among the biggest wheat, corn and sunflower-oil exporters. Russian oil, diesel and fertilizer also ship from here.'},
 malacca:{at:[2.5,101.5],name:'Strait of Malacca',re:/malacca|singapore strait/i,why:'Main sea lane between the Indian Ocean and East Asia. Much of China’s, Japan’s and Korea’s oil passes here.'},
 tstrait:{at:[24.3,119.6],name:'Taiwan Strait',re:/taiwan|south china sea|tsmc/i,why:'Taiwan makes the large majority of the world’s most advanced chips.'},
 panama:{at:[9.1,-79.7],name:'Panama Canal',re:/panama/i,why:'Shortcut for US Gulf grain and LNG to Asia. Drought has limited crossings in past years.'}};
/* chains. flow = [from, to, stage 1-4, via (waypoints / chokepoints), what moves] */
const CH=[
 {k:'fert',name:'Fertilizer → farms',stages:['Natural gas, potash and phosphate are pumped or mined','Plants turn them into ammonia, urea and potash fertilizer','Ships, rail and barges carry it to US farm country','Farmers apply it; costs show up in crop and food prices'],
  note:'Nitrogen fertilizer is made from natural gas, so it follows gas prices. Gulf producers export a large share of the world’s urea, which is why a Hormuz disruption can raise US farm costs months later at planting time.',
  flows:[['gulf','nola',2,['hormuz','arabsea','redsea','eastmed','gibraltar','atlantic'],'Urea & ammonia'],['sask','midwest',1,[],'Potash by rail'],['trinidad','nola',2,['caribbean'],'Ammonia'],
   ['russia','nola',2,['blacksea','aegean','gibraltar','atlantic'],'Urea & UAN'],['belarus','europe',1,[],'Potash'],['nola','midwest',4,[],'Barge up the Mississippi']]},
 {k:'oil',name:'Oil, diesel & asphalt',stages:['Crude oil is pumped','Refineries make gasoline, diesel, jet fuel and asphalt','Pipelines and tankers move the fuel','Trucks, equipment, flights and paving crews burn it'],
  note:'Canada is the largest source of US crude imports. Ukraine itself exports little fuel; the war matters because of Russia’s oil and diesel exports and strikes on Russian refineries and Black Sea ports. Hormuz matters even to the US because oil is priced globally.',
  flows:[['gulf','china',1,['hormuz','arabsea','indian','malacca','scs'],'Crude'],['gulf','europe',1,['hormuz','arabsea','redsea','eastmed','gibraltar','biscay'],'Crude'],['alberta','uschi',1,[],'Crude by pipeline'],
   ['russia','india',1,['blacksea','aegean','eastmed','redsea','arabsea'],'Crude & diesel'],['usgulf','useast',3,[],'Fuel by pipeline'],['usgulf','mexico',3,[],'Gasoline & diesel exports'],['usgulf','europe',3,['atlantic','biscay'],'Diesel & crude exports'],['uschi','midwest',4,[],'Farm & construction fuel']]},
 {k:'grain',name:'Grain & food',stages:['Wheat, corn and soybeans are grown','Elevators and ports collect and load the grain','It is shipped, milled and crushed','It becomes food, animal feed and cooking oil'],
  note:'When Black Sea shipping is disrupted, buyers in Egypt and the Middle East turn to other exporters, which can lift US and world grain prices.',
  flows:[['odesa','egypt',1,['blacksea','aegean'],'Wheat & corn'],['russia','egypt',1,['blacksea','aegean'],'Wheat'],['odesa','europe',1,['blacksea','aegean','eastmed','gibraltar','biscay'],'Corn & sunflower oil'],
   ['midwest','nola',2,[],'Grain by barge'],['nola','china',3,['caribbean','panama','pacific','pacific2'],'Corn & soybeans'],['brazilsoy','china',1,['satlantic','capetown','indian','sumatra','scs'],'Soybeans']]},
 {k:'steel',name:'Steel & rebar',stages:['Iron ore and coal are mined (US mills mostly melt scrap)','Mills make steel slab, coil, rebar and beams','Finished steel is traded across borders','Buildings, bridges, cars and equipment'],
  note:'Most US steel imports come from Canada, Mexico, Brazil and South Korea. China makes about half the world’s steel, so its demand drives iron-ore prices even though tariffs keep most Chinese steel out of the US.',
  flows:[['australia','hebei',1,['scs'],'Iron ore & coal'],['brazil','hebei',1,['satlantic','capetown','indian','sumatra','scs'],'Iron ore'],['canada','uschi',3,[],'Steel'],['mexico','usgulf',3,[],'Steel'],
   ['brazil','useast',2,['satlantic','atlantic'],'Semi-finished slab'],['korea','uswest',3,['pacific2','pacific'],'Steel pipe & coil'],['uschi','midwest',4,[],'Rebar & beams to jobsites']]},
 {k:'lumber',name:'Lumber & wood',stages:['Trees are harvested','Sawmills cut lumber and make panels','Rail and trucks move it to dealers','Framing for homes and remodels'],
  note:'Canada supplies most of the softwood lumber the US imports, so duties on Canadian lumber and Canadian wildfires both move framing costs. The US South is the largest US producer.',
  flows:[['bc','uswest',2,[],'Softwood lumber'],['bc','uschi',2,[],'Lumber by rail'],['quebec','useast',2,[],'Lumber'],['sweden','useast',2,['northsea','natlantic'],'Lumber'],['ussouth','usgulf',3,[],'Southern pine'],['uschi','midwest',4,[],'Framing for homes']]},
 {k:'copper',name:'Copper & electrical',stages:['Copper ore is mined','Smelters and refiners make copper cathode','Wire, cable, transformers and switchgear are made','The grid, data centers and every building'],
  note:'Chile and Peru are the top mining countries, and China refines much of the world’s copper. Transformers and switchgear have had long waits, which slows power and data-center projects.',
  flows:[['chile','china',1,['spacific','pacific2'],'Copper concentrate'],['peru','china',1,['spacific','pacific2'],'Copper concentrate'],['chile','usgulf',2,['panama','caribbean'],'Refined copper'],
   ['china','uswest',3,['pacific2','pacific'],'Wire, cable & gear'],['mexico','usgulf',3,[],'Electrical gear'],['korea','uswest',3,['pacific2','pacific'],'Power transformers'],['uswest','uschi',4,[],'Grid & data centers']]},
 {k:'chips',name:'Computer chips',stages:['Tools, wafers and chemicals','Fabs make the chips','Chips are packaged, tested and built into devices','Phones, cars, AI servers and equipment'],
  note:'A few places do the hardest steps: Dutch lithography tools, Japanese wafers and chemicals, and Taiwanese and Korean fabs. Tension in the Taiwan Strait is the biggest single risk.',
  flows:[['neth','taiwan',1,['biscay','gibraltar','eastmed','redsea','arabsea','indian','malacca','scs'],'Lithography tools'],['japan','taiwan',1,['tstrait'],'Wafers & chemicals'],['taiwan','malaysia',2,['scs'],'Chips to packaging'],
   ['taiwan','uswest',3,['tstrait','pacific2','pacific'],'Chips & servers'],['korea','uswest',2,['pacific2','pacific'],'Memory chips'],['malaysia','uswest',3,['scs','pacific2','pacific'],'Packaged chips']]},
 {k:'gas',name:'Natural gas & LNG',stages:['Gas is drilled','It is chilled into LNG for export','Tankers carry it to import terminals','Power plants, factories and fertilizer plants'],
  note:'The US is now the largest LNG exporter, so overseas shortages can pull up US gas and power prices. Qatar’s exports must pass Hormuz.',
  flows:[['qatar','europe',2,['hormuz','arabsea','redsea','eastmed','gibraltar','biscay'],'LNG'],['qatar','japan',2,['hormuz','arabsea','indian','malacca','scs'],'LNG'],['usgulf','europe',2,['atlantic','biscay'],'LNG'],
   ['usgulf','japan',2,['caribbean','panama','pacific','pacific2'],'LNG'],['usgulf','uschi',4,[],'Gas for power & industry']]},
 {k:'alum',name:'Aluminum',stages:['Bauxite is mined','It is refined to alumina and smelted to metal (needs cheap power)','Metal is rolled and extruded','Windows, siding, wiring, cans and vehicles'],
  note:'Canada, with cheap hydropower, supplies most US aluminum imports. Guinea and Australia mine most bauxite, and China smelts more than half the world’s aluminum.',
  flows:[['guinea','china',1,['satlantic','capetown','indian','sumatra','scs'],'Bauxite'],['australia','china',1,['scs'],'Bauxite & alumina'],['quebec','uschi',3,[],'Aluminum ingot'],['uschi','midwest',4,[],'Building products']]}];

const css=`.smap{position:relative;margin-top:14px;border:1px solid var(--line);border-radius:14px;background:#030914;overflow:hidden}
.smap .scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}.smap canvas{display:block;width:100%;min-width:820px;aspect-ratio:2.86/1;cursor:crosshair}
.smap .tip{position:absolute;pointer-events:none;max-width:300px;padding:9px 11px;border-radius:9px;background:rgba(4,9,22,.96);border:1px solid rgba(148,197,255,.35);font-size:13px;line-height:1.35;color:#e6f2ff;box-shadow:0 8px 28px rgba(0,0,0,.55);opacity:0;transition:opacity .12s}
.smap .tip b{display:block;margin-bottom:3px}.smap .tip.on{opacity:1}
.slegend{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:12px 2px 0;font-size:13px;color:var(--dim)}
.slegend span{display:inline-flex;align-items:center;gap:6px}.slegend i{width:22px;height:4px;border-radius:2px;display:inline-block}
.slegend .dia{width:10px;height:10px;transform:rotate(45deg);border-radius:1px}
.sgrid{display:grid;grid-template-columns:1.2fr 1fr;gap:16px;margin-top:16px}@media(max-width:860px){.sgrid{grid-template-columns:1fr}}
.sstages{display:grid;gap:8px}.sstage{display:flex;gap:12px;align-items:flex-start;padding:11px 13px;border:1px solid var(--line);border-radius:11px;background:var(--panel)}
.sstage .n{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#06101f;font-size:13px}
.sstage h4{margin:0 0 2px;font-size:15px}.sstage p{margin:0;color:var(--dim);font-size:13.5px}
.srisk{padding:13px 15px;border:1px solid var(--line);border-radius:11px;background:var(--panel)}.srisk h4{margin:0 0 8px;font-size:15px}
.srisk .z{padding:9px 0;border-top:1px solid var(--line)}.srisk .z:first-of-type{border-top:0}
.srisk .z b{display:flex;align-items:center;gap:7px}.srisk .z b i{width:9px;height:9px;border-radius:50%;flex:none}
.srisk .z p{margin:4px 0 0;font-size:13px;color:var(--dim)}.srisk .z a{display:block;margin-top:4px;font-size:13px;color:#fda4af;text-decoration:none}.srisk .z a:hover{text-decoration:underline}
.snote{margin:12px 0 0;font-size:14px;color:var(--dim)}`;

M.supplyMap=async(box,opts={})=>{
 if(!document.getElementById('smapcss'))document.head.append(el('style',{id:'smapcss',text:css}));
 const ev=await M.get('data/events.json');const items=(ev?.items||[]);
 const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
 /* which chokepoints does today's news touch? */
 const hits={};for(const[k,z]of Object.entries(Z)){const m=items.filter(i=>z.re.test((i.title||'')+' '+(i.summary||''))||(k==='hormuz'&&i.hormuz)||(i.lat!=null&&km(i.lat,i.lon,...z.at)<450));if(m.length)hits[k]=m}
 const riskOf=c=>[...new Set(c.flows.flatMap(f=>f[3].filter(v=>Z[v]&&hits[v])))];
 const watchOf=c=>[...new Set(c.flows.flatMap(f=>f[3].filter(v=>Z[v])))];

 const pills=el('div',{class:'pillrow',role:'group','aria-label':'Choose a supply chain'});
 const cv=el('canvas',{role:'img','aria-label':'World map of supply chains'}),tip=el('div',{class:'tip','aria-hidden':'true'});
 const map=el('div',{class:'smap'},el('div',{class:'scroll'},cv),tip);
 const legend=el('div',{class:'slegend'},...STAGE.map((c,i)=>el('span',{},el('i',{style:`background:${c}`}),`Stage ${i+1} · ${STAGE_NAME[i]}`)),
  el('span',{},el('i',{class:'dia',style:'background:#94a3b8'}),'Chokepoint'),el('span',{},el('i',{class:'dia',style:`background:${RISK}`}),'In today’s news'));
 const stagesBox=el('div',{class:'sstages'}),riskBox=el('div',{class:'srisk'}),note=el('p',{class:'snote'});
 const hint=M.coarse?el('p',{class:'note',style:'margin:6px 2px 0;font-size:12px',text:'Swipe the map sideways to see the whole world. Tap a dot or diamond for details.'}):'';
 box.append(pills,map,hint,legend,el('div',{class:'sgrid'},el('div',{},stagesBox,note),riskBox));

 let sel=opts.start||'all';
 const all={k:'all',name:'All chains',flows:CH.flatMap(c=>c.flows.map(f=>[...f,c]))};
 const chain=()=>sel==='all'?all:CH.find(c=>c.k===sel);
 [all,...CH].forEach(c=>{const r=c.k==='all'?Object.keys(hits).length:riskOf(c).length;
  pills.append(el('button',{type:'button',class:'pill','data-k':c.k,onclick:()=>{sel=c.k;render()}},c.name,r&&c.k!=='all'?el('span',{style:`color:${RISK};margin-left:6px`,text:'●','aria-label':'affected by current events'}):''))});

 /* land mask */
 const LAT0=76,LAT1=-50;
 /* the mask is white land on black sea with no transparency: turn it into a land-only alpha layer once */
 const land=await new Promise(res=>{const img=new Image();img.onload=()=>{try{const sy=Math.round((90-LAT0)/180*img.height),sh=Math.round((LAT0-LAT1)/180*img.height),c=document.createElement('canvas');c.width=img.width;c.height=sh;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,-sy);
   const d=g.getImageData(0,0,c.width,sh),a=d.data;for(let i=0;i<a.length;i+=4){const v=a[i];a[i]=a[i+1]=a[i+2]=255;a[i+3]=v}g.putImageData(d,0,0);res(c)}catch(e){res(null)}};img.onerror=()=>res(null);img.src='assets/earth-land.png'});
 let W=0,H=0,dpr=1,base=null;
 const xy=(lat,lon)=>[(lon+180)/360*W,(LAT0-lat)/(LAT0-LAT1)*H];
 const ptOf=k=>Z[k]?Z[k].at:P[k];
 /* a flow's path as screen points, split where it crosses the date line */
 const pathOf=f=>{const ks=[f[0],...f[3],f[1]];const ll=ks.map(ptOf).filter(Boolean);const segs=[[]];
  for(let i=0;i<ll.length;i++){const[a,b]=ll[i];if(i){const[pa,pb]=ll[i-1];if(Math.abs(b-pb)>180){const sgn=b<pb?1:-1,edge=sgn>0?180:-180,t=(edge-pb)/((b+sgn*360)-pb),lat=pa+(a-pa)*t;segs.at(-1).push(xy(lat,edge));segs.push([xy(lat,-edge)])}}segs.at(-1).push(xy(a,b))}
  return segs.filter(s=>s.length>1)};
 const smooth=(g,pts)=>{g.moveTo(...pts[0]);if(pts.length===2){g.lineTo(...pts[1]);return}for(let i=1;i<pts.length-1;i++){const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;g.quadraticCurveTo(pts[i][0],pts[i][1],i===pts.length-2?pts[i+1][0]:mx,i===pts.length-2?pts[i+1][1]:my)}};
 /* overland short hops get a gentle arc so they read as arrows */
 const arcPts=pts=>{if(pts.length!==2)return pts;const[a,b]=pts,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);return[a,[mx-dy*.18,my+dx*.18-L*.02],b]};

 const size=()=>{const r=cv.getBoundingClientRect();if(!r.width)return;dpr=Math.min(2.5,devicePixelRatio||1)*(M.perf.tier>0?1:.75);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  base=document.createElement('canvas');base.width=cv.width;base.height=cv.height;const g=base.getContext('2d');g.scale(dpr,dpr);
  const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#04111f');bg.addColorStop(1,'#020814');g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(120,170,255,.07)';g.lineWidth=1;for(let lo=-150;lo<=150;lo+=30){const x=xy(0,lo)[0];g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let la=60;la>=-40;la-=20){const y=xy(la,0)[1];g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
  if(land){const t=document.createElement('canvas');t.width=cv.width;t.height=cv.height;const tg=t.getContext('2d');tg.imageSmoothingQuality='high';
   tg.drawImage(land,0,0,t.width,t.height);
   tg.globalCompositeOperation='source-in';const lg=tg.createLinearGradient(0,0,0,t.height);lg.addColorStop(0,'#1b2f4d');lg.addColorStop(1,'#13233b');tg.fillStyle=lg;tg.fillRect(0,0,t.width,t.height);
   g.save();g.setTransform(1,0,0,1,0,0);g.shadowColor='rgba(90,160,255,.35)';g.shadowBlur=6*dpr;g.drawImage(t,0,0);g.restore()}
  /* US highlighted, since that is where these chains end */
  g.save();g.globalAlpha=.10;g.fillStyle='#38bdf8';const[ux,uy]=xy(49,-125),[vx,vy]=xy(25,-67);g.beginPath();g.ellipse((ux+vx)/2,(uy+vy)/2,(vx-ux)/2,(vy-uy)/2,0,0,7);g.fill();g.restore()};

 let hover=null,t0=performance.now(),last=0,raf=0,visible=true;
 const draw=now=>{if(!base)size();if(!base)return;const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(base,0,0);g.scale(dpr,dpr);
  const c=chain(),t=(now-t0)/1000,many=c.k==='all',fs=Math.max(10,Math.min(13,W/95));
  const nodes=new Map();
  for(const f of c.flows){const col=STAGE[f[2]-1],risk=f[3].some(v=>hits[v]),segs=pathOf(f);
   for(const s of segs){const pts=arcPts(s);
    g.save();g.lineCap='round';
    if(risk){g.strokeStyle=RISK;g.globalAlpha=.25+.15*Math.sin(t*3);g.lineWidth=many?5:7;g.beginPath();smooth(g,pts);g.stroke()}
    g.globalAlpha=many?.55:.9;g.strokeStyle=col;g.lineWidth=many?1.6:2.4;g.beginPath();smooth(g,pts);g.stroke();
    /* moving dashes show direction */
    g.globalAlpha=1;g.setLineDash([2,14]);g.lineDashOffset=-t*26;g.lineWidth=many?2.4:3.6;g.strokeStyle='#ffffff';g.globalAlpha=many?.35:.7;g.beginPath();smooth(g,pts);g.stroke();g.restore()}
   /* arrowhead at destination */
   const last2=segs.at(-1),pts=arcPts(last2),b=pts.at(-1),a=pts.at(-2),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),s=many?6:9;
   g.fillStyle=col;g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(b[0]-s*Math.cos(ang-.45),b[1]-s*Math.sin(ang-.45));g.lineTo(b[0]-s*Math.cos(ang+.45),b[1]-s*Math.sin(ang+.45));g.closePath();g.fill();
   for(const[k,st]of[[f[0],f[2]],[f[1],f[2]]])if(!nodes.has(k)||nodes.get(k).st>st)nodes.set(k,{st,f})}
  const boxes=[];
  /* nodes + labels */
  for(const[k,n]of nodes){const p=P[k];if(!p||!p[2])continue;const[x,y]=xy(p[0],p[1]),col=STAGE[n.st-1];
   g.fillStyle=col;g.strokeStyle='#020814';g.lineWidth=2;g.beginPath();g.arc(x,y,many?3.5:5,0,7);g.fill();g.stroke();
}
  /* chokepoints */
  const zs=many?Object.keys(Z):watchOf(c);
  for(const k of zs){const z=Z[k],[x,y]=xy(...z.at),hit=!!hits[k],r=hit?7:5.5;
   if(hit){g.save();const p=(t*0.8)%1;g.strokeStyle=RISK;g.globalAlpha=1-p;g.lineWidth=2;g.beginPath();g.arc(x,y,r+p*22,0,7);g.stroke();g.restore()}
   g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=hit?RISK:'#94a3b8';g.strokeStyle='#020814';g.lineWidth=2;g.fillRect(-r/1.4,-r/1.4,r*1.42,r*1.42);g.strokeRect(-r/1.4,-r/1.4,r*1.42,r*1.42);g.restore();
   g.font=`600 ${fs}px system-ui,sans-serif`;g.textAlign='center';const lab=z.name+(hit?' · in the news':''),tw=g.measureText(lab).width,ly=y-r-12;
   g.fillStyle=hit?'rgba(60,8,22,.92)':'rgba(8,16,32,.9)';g.strokeStyle=hit?'rgba(244,63,94,.8)':'rgba(148,163,184,.5)';g.lineWidth=1;g.beginPath();g.roundRect?g.roundRect(x-tw/2-6,ly-fs+1,tw+12,fs+7,5):g.rect(x-tw/2-6,ly-fs+1,tw+12,fs+7);g.fill();g.stroke();
   g.fillStyle=hit?'#fecdd3':'#e2e8f0';g.fillText(lab,x,ly+2);boxes.push([x-tw/2-6,ly-fs+1,tw+12,fs+7])}
  /* node labels: try below, above, right, left; skip if every spot overlaps another label */
  g.font=`${fs}px system-ui,sans-serif`;g.lineWidth=3.5;g.strokeStyle='rgba(2,8,20,.92)';g.fillStyle='#e2e8f0';
  for(const[k]of nodes){const p=P[k];if(!p||!p[2]||(many&&hover!==k))continue;const[x,y]=xy(p[0],p[1]),tw=g.measureText(p[2]).width;
   const spots=[[x-tw/2,y+7],[x-tw/2,y-fs-9],[x+9,y-fs/2-1],[x-tw-9,y-fs/2-1]];
   for(const[bx,by]of spots){const box=[bx-2,by-1,tw+4,fs+4];if(bx<2||bx+tw>W-2||by<2||by+fs>H-2)continue;if(boxes.some(o=>box[0]<o[0]+o[2]&&o[0]<box[0]+box[2]&&box[1]<o[1]+o[3]&&o[1]<box[1]+box[3]))continue;
    boxes.push(box);g.textAlign='left';g.strokeText(p[2],bx,by+fs-1);g.fillText(p[2],bx,by+fs-1);break}}
  cv._nodes=nodes;cv._zs=zs};
 const loop=now=>{raf=0;if(!visible)return;if(M.perf.due(now,last)){last=now;M.perf.time(()=>draw(now))}raf=requestAnimationFrame(loop)};
 const kick=()=>{if(!raf&&visible)raf=requestAnimationFrame(loop)};
 if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;kick()}).observe(cv);
 new ResizeObserver(()=>{base=null;size();draw(performance.now())}).observe(cv);
 if(M.reduced){visible=false}

 /* hover / tap for details */
 const near=(e)=>{const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;let best=null,bd=18;
  for(const k of cv._zs||[]){const[x,y]=xy(...Z[k].at),d=Math.hypot(x-mx,y-my);if(d<bd){bd=d;best={z:k,x,y}}}
  for(const[k]of cv._nodes||[]){const p=P[k];const[x,y]=xy(p[0],p[1]),d=Math.hypot(x-mx,y-my);if(d<bd){bd=d;best={n:k,x,y}}}return best};
 const showTip=b=>{if(!b){tip.classList.remove('on');hover=null;return}
  if(b.z){const z=Z[b.z],h=hits[b.z];tip.replaceChildren(el('b',{text:z.name}),z.why,h?el('div',{style:`margin-top:6px;color:#fda4af`,text:'In today’s news: '+h[0].title}):'')}
  else{hover=b.n;const c=chain(),fl=c.flows.filter(f=>f[0]===b.n||f[1]===b.n);tip.replaceChildren(el('b',{text:P[b.n][2]}),...fl.map(f=>el('div',{},el('span',{style:`color:${STAGE[f[2]-1]}`,text:'● '}),`${f[4]}${f[0]===b.n?' → '+(P[f[1]][2]):' ← '+P[f[0]][2]}${c.k==='all'?' ('+f[5].name+')':''}`)))}
  const mr=map.getBoundingClientRect(),cr=cv.getBoundingClientRect();let x=b.x+cr.left-mr.left+14,y=b.y+cr.top-mr.top+14;if(x>mr.width-310)x=Math.max(6,x-330);tip.style.left=x+'px';tip.style.top=Math.min(y,mr.height-90)+'px';tip.classList.add('on');if(M.reduced)draw(performance.now())};
 cv.addEventListener('pointermove',e=>showTip(near(e)));cv.addEventListener('pointerleave',()=>showTip(null));cv.addEventListener('click',e=>showTip(near(e)));

 const render=()=>{[...pills.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===sel)));const c=chain();
  if(c.k==='all'){stagesBox.replaceChildren(...STAGE.map((col,i)=>el('div',{class:'sstage'},el('span',{class:'n',style:`background:${col}`,text:String(i+1)}),el('div',{},el('h4',{text:STAGE_NAME[i]}),el('p',{text:['Where the raw input is pumped, mined or grown.','Where it is refined, smelted, milled or made into a usable material.','Where it is made into products or shipped toward buyers.','Where it ends up in the US economy: farms, jobsites, the grid, factories.'][i]})))));
   note.textContent='Pick a chain above to follow it step by step. Red diamonds are chokepoints that today’s world news mentions; chains that pass through them are marked with a red dot.'}
  else{stagesBox.replaceChildren(...c.stages.map((s,i)=>el('div',{class:'sstage'},el('span',{class:'n',style:`background:${STAGE[i]}`,text:String(i+1)}),el('div',{},el('h4',{text:STAGE_NAME[i]}),el('p',{text:s})))));note.textContent=c.note}
  const zs=c.k==='all'?Object.keys(Z):watchOf(c);
  riskBox.replaceChildren(el('h4',{text:c.k==='all'?'Chokepoints and today’s news':'Where this chain could get hit'}),
   ...(zs.length?zs.sort((a,b)=>!!hits[b]-!!hits[a]).map(k=>{const z=Z[k],h=hits[k]||[];const aff=CH.filter(x=>watchOf(x).includes(k)).map(x=>x.name);
    return el('div',{class:'z'},el('b',{},el('i',{style:`background:${h.length?RISK:'#94a3b8'}`}),z.name+(h.length?` · ${h.length} ${h.length===1?'story':'stories'} today`:' · quiet')),
     el('p',{text:z.why+(c.k==='all'&&aff.length?' Chains: '+aff.join(', ')+'.':'')}),...h.slice(0,2).map(i=>el('a',{href:i.url,target:'_blank',rel:'noopener noreferrer',text:'↗ '+i.title})))})
    :[el('p',{class:'note',text:'This chain runs mostly over land between Canada, the US and Mexico, so it avoids the big sea chokepoints. Watch trade policy, rail and wildfires instead.'})]),
   el('p',{class:'note',style:'margin-top:8px;font-size:12px',text:ev?.generated?'News checked '+new Date(ev.generated).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET. Matching is by keyword and location, so read the story before drawing conclusions.':'World news feed not available.'}));
  draw(performance.now());kick()};
 render();
};
})();
