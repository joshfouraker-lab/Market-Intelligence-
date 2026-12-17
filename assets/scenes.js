/* MERLIN living department scenes. Each returns a draw function for M.hero's `scene` option:
   scene(ctx,t,{W,H,Z,ptr,accent,narrow}) is called every frame behind the nucleus and in front of the sky.
   All scenes respect M.perf (detail() for counts, fancy() for glow) and draw nothing heavy per frame. */
(()=>{'use strict';const M=window.MERLIN;if(!M)return;
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const label=(ctx,x,y,t,col,small)=>{ctx.font=`600 ${small?10:11.5}px ui-monospace,Menlo,monospace`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+12;ctx.fillStyle='rgba(6,11,26,.72)';ctx.fillRect(x-w/2,y-9,w,18);ctx.fillStyle=col;ctx.fillText(t,x,y+.5)};
const S={};

/* ECONOMY: money circulating between households, businesses, government and the financial system (the core).
   flows: {spend,wages,taxes,benefits,credit} each 0..1 sets how busy that stream is. */
S.economy=(o={})=>{const F={spend:.6,wages:.6,taxes:.4,benefits:.4,credit:.5,...o};
 const LANES=[['hh','biz','spend','#f5c76b','Spending'],['biz','hh','wages','#4ade80','Paychecks'],['hh','gov','taxes','#a78bfa','Taxes'],['gov','hh','benefits','#22d3ee','Benefits'],['core','biz','credit','#60a5fa','Credit'],['biz','core','credit','#60a5fa',''],['gov','biz','benefits','#22d3ee','Contracts']];
 let P=null;const make=()=>{const n=Math.round(460*M.perf.detail());P=Array.from({length:n},(_,i)=>{const l=i%LANES.length;return{l,u:Math.random(),s:.0016+Math.random()*.0018,o:(Math.random()-.5)*16}})};
 return(ctx,t,{Z,narrow})=>{if(!P||P.length!==Math.round(460*M.perf.detail()))make();
  const cx=Z.x+Z.w*(narrow?.5:.55),cy=Z.y+Z.h*(narrow?.3:.33);
  const N={core:[cx,cy],hh:[Z.x+Z.w*(narrow?.14:.18),Z.y+Z.h*(narrow?.6:.56)],biz:[Z.x+Z.w*(narrow?.86:.84),Z.y+Z.h*(narrow?.58:.5)],gov:[Z.x+Z.w*(narrow?.18:.26),Z.y+Z.h*(narrow?.2:.24)]};
  const path=(a,b,k)=>{const[x0,y0]=N[a],[x1,y1]=N[b],mx=(x0+x1)/2,my=(y0+y1)/2,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,bend=(a<b?1:-1)*len*.18;return[mx-dy/len*bend,my+dx/len*bend]};
  const pt=(a,b,u,off)=>{const[x0,y0]=N[a],[x1,y1]=N[b],[qx,qy]=path(a,b),v=1-u;const x=v*v*x0+2*v*u*qx+u*u*x1,y=v*v*y0+2*v*u*qy+u*u*y1;const tx=2*v*(qx-x0)+2*u*(x1-qx),ty=2*v*(qy-y0)+2*u*(y1-qy),tl=Math.hypot(tx,ty)||1;return[x-ty/tl*off*Math.sin(u*Math.PI),y+tx/tl*off*Math.sin(u*Math.PI)]};
  ctx.save();ctx.lineWidth=1;
  LANES.forEach(([a,b,k,c])=>{const[x0,y0]=N[a],[x1,y1]=N[b],[qx,qy]=path(a,b);ctx.strokeStyle=rgba(c,.18+.22*F[k]);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(qx,qy,x1,y1);ctx.stroke()});
  ctx.globalCompositeOperation='lighter';
  for(const p of P){const[a,b,k,c]=LANES[p.l];p.u+=p.s*(.4+1.6*F[k]);if(p.u>1)p.u-=1;const[x,y]=pt(a,b,p.u,p.o);const al=Math.min(1,Math.sin(p.u*Math.PI)*(.6+.6*F[k]));ctx.fillStyle=rgba(c,al);ctx.fillRect(x-2,y-2,4,4)}
  ctx.globalCompositeOperation='source-over';
  [['hh','Households','#f5c76b'],['biz','Businesses','#4ade80'],['gov','Government','#a78bfa']].forEach(([k,n,c])=>{const[x,y]=N[k],pulse=.5+.5*Math.sin(t*2+x);
   const g=ctx.createRadialGradient(x,y,0,x,y,34);g.addColorStop(0,rgba(c,.45+.2*pulse));g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,34,0,7);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();label(ctx,x,y+22,n,c,narrow)});
  ctx.restore()}};

/* MARKETS: a 3D terrain whose ridgelines are real index paths (normalized), drifting slowly toward the viewer. */
S.markets=(series=[])=>{const rows=series.filter(s=>s?.length>8).map(s=>{const v=s.map(p=>p[1]),lo=Math.min(...v),hi=Math.max(...v)||1;return v.map(x=>(x-lo)/((hi-lo)||1))});
 if(!rows.length)return null;
 const COLS=48,ROWS=16,grid=Array.from({length:ROWS},(_,r)=>{const a=rows[r%rows.length],b=rows[(r+1)%rows.length],k=(r%1)+.5;return Array.from({length:COLS},(_,c)=>{const i=c/(COLS-1),ia=Math.round(i*(a.length-1)),ib=Math.round(i*(b.length-1));return a[ia]*(1-k)+b[ib]*k})});
 return(ctx,t,{Z,narrow,accent})=>{const x0=Z.x+Z.w*(narrow?.02:.06),x1=Z.x+Z.w*(narrow?.98:.98),yH=Z.y+Z.h*(narrow?.38:.42),yB=Z.y+Z.h*.98,amp=Z.h*(narrow?.16:.2),shift=(t*.12)%1;
  ctx.save();ctx.lineWidth=1;
  for(let r=ROWS-1;r>=0;r--){const d=((r+shift)%ROWS)/ROWS,z=1-d,y=yH+(yB-yH)*Math.pow(z,1.6),sc=.35+.65*Math.pow(z,1.3),cxm=(x0+x1)/2,hw=(x1-x0)/2*sc,row=grid[r];
   const alpha=.1+.55*Math.pow(z,1.4);ctx.beginPath();for(let c=0;c<COLS;c++){const x=cxm-hw+2*hw*c/(COLS-1),h=row[c]*amp*sc*(.85+.15*Math.sin(t*.8+c*.3+r));c?ctx.lineTo(x,y-h):ctx.moveTo(x,y-h)}
   ctx.strokeStyle=rgba(accent,alpha);ctx.stroke();
   if(r%4===0){ctx.fillStyle=rgba('#f5c76b',alpha*.9);for(let c=0;c<COLS;c+=6){const x=cxm-hw+2*hw*c/(COLS-1),h=row[c]*amp*sc;ctx.fillRect(x-1,y-h-1,2,2)}}}
  for(let c=0;c<COLS;c+=4){ctx.beginPath();for(let r=0;r<ROWS;r++){const d=((r+shift)%ROWS)/ROWS,z=1-d,y=yH+(yB-yH)*Math.pow(z,1.6),sc=.35+.65*Math.pow(z,1.3),cxm=(x0+x1)/2,hw=(x1-x0)/2*sc,x=cxm-hw+2*hw*c/(COLS-1),h=grid[r][c]*amp*sc;r?ctx.lineTo(x,y-h):ctx.moveTo(x,y-h)}ctx.strokeStyle=rgba(accent,.06);ctx.stroke()}
  ctx.restore()}};

/* POLITICS: a legislative chamber; seats light up in sweeping roll-call waves. busy 0..1 = how much policy news. */
S.politics=(busy=.5)=>{let seats=null,key='';
 return(ctx,t,{Z,narrow,accent})=>{const cx=Z.x+Z.w*(narrow?.5:.55),cy=Z.y+Z.h*(narrow?.84:.9),R=Math.min(Z.w*.46,Z.h*.62),k=Math.round(R)+':'+Math.round(cx);
  if(key!==k){key=k;seats=[];const rowsN=narrow?7:9;for(let r=0;r<rowsN;r++){const rr=R*(.45+.55*r/(rowsN-1)),n=Math.round(18+r*7.5);for(let i=0;i<n;i++){const a=Math.PI+Math.PI*(i+.5)/n;seats.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*.72,a,r,Math.random()])}}}
  const sweep=(t*(.18+.25*busy))%1.6-.3;ctx.save();
  for(const[x,y,a,r,rnd]of seats){const u=(a-Math.PI)/Math.PI,d=Math.abs(u-sweep),lit=clamp(1-d*5),vote=rnd<.5+.2*Math.sin(t*.2);
   ctx.fillStyle=lit>.02?rgba(vote?accent:'#f5c76b',.35+.65*lit):'rgba(150,165,210,.22)';const s=1.6+r*.12+lit*1.4;ctx.fillRect(x-s,y-s,s*2,s*2)}
  ctx.strokeStyle=rgba(accent,.18);ctx.beginPath();ctx.ellipse(cx,cy,R*1.04,R*.75,0,Math.PI,Math.PI*2);ctx.stroke();
  ctx.restore()}};

/* INDUSTRY: a supply chain; containers ride a route from port to factory to job site. pace 0..1 = activity. */
S.industry=(pace=.5)=>{const STOPS=[['Port',.08,.7],['Factory',.36,.52],['Warehouse',.66,.66],['Job site',.93,.5]];let boxes=null;
 return(ctx,t,{Z,narrow,accent})=>{const pts=STOPS.map(([n,u,v])=>[n,Z.x+Z.w*u,Z.y+Z.h*(narrow?v*.95:v)]);
  const seg=pts.slice(1).map((p,i)=>[pts[i],p]);const tot=seg.reduce((s,[a,b])=>s+Math.hypot(b[1]-a[1],b[2]-a[2]),0);
  const at=d=>{for(const[a,b]of seg){const L=Math.hypot(b[1]-a[1],b[2]-a[2]);if(d<=L){const k=d/L;return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}d-=L}return[pts.at(-1)[1],pts.at(-1)[2]]};
  if(!boxes)boxes=Array.from({length:Math.round(16*M.perf.detail())+4},(_,i)=>({d:i/20,c:['#f5a35b','#60a5fa','#4ade80','#f5c76b'][i%4]}));
  ctx.save();ctx.strokeStyle=rgba(accent,.35);ctx.setLineDash([6,6]);ctx.lineDashOffset=-t*30*(.4+pace);ctx.lineWidth=1.5;ctx.beginPath();pts.forEach(([,x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
  for(const b of boxes){b.d=(b.d+.0009*(.4+pace*1.4))%1;const[x,y]=at(b.d*tot),bob=Math.sin(t*4+b.d*40)*1.2;ctx.fillStyle=rgba(b.c,.85);ctx.fillRect(x-5,y-4+bob,10,7);ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x-5,y-4+bob,10,1.5)}
  pts.forEach(([n,x,y],i)=>{const g=ctx.createRadialGradient(x,y,0,x,y,26);g.addColorStop(0,rgba(accent,.5));g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,26,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,3.5,0,7);ctx.fill();if(!narrow||i%3===0)label(ctx,x,y+20,n,'#ffd9b0',narrow)});
  ctx.restore()}};

/* INNOVATION: a small neural net; signals fire from inputs to an idea at the output. */
S.innovation=()=>{const L=[4,6,6,3];let sparks=[];
 return(ctx,t,{Z,narrow,accent})=>{const x0=Z.x+Z.w*(narrow?.08:.12),x1=Z.x+Z.w*(narrow?.92:.96),y0=Z.y+Z.h*.5,y1=Z.y+Z.h*.95;
  const nodes=L.map((n,l)=>Array.from({length:n},(_,i)=>[x0+(x1-x0)*l/(L.length-1),y0+(y1-y0)*(i+.5)/n]));
  ctx.save();ctx.lineWidth=.8;for(let l=0;l<L.length-1;l++)for(const a of nodes[l])for(const b of nodes[l+1]){ctx.strokeStyle=rgba(accent,.16);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
  if(Math.random()<.16*M.perf.detail()+.04){let path=[Math.floor(Math.random()*L[0])];for(let l=1;l<L.length;l++)path.push(Math.floor(Math.random()*L[l]));sparks.push({path,u:0})}
  sparks=sparks.filter(s=>(s.u+=.012)<L.length-1);ctx.globalCompositeOperation='lighter';
  for(const s of sparks){const l=Math.floor(s.u),k=s.u-l,a=nodes[l][s.path[l]],b=nodes[l+1][s.path[l+1]],x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;const g=ctx.createRadialGradient(x,y,0,x,y,16);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.3,rgba(accent,.8));g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-16,y-16,32,32)}
  ctx.globalCompositeOperation='source-over';
  nodes.forEach((col,l)=>col.forEach(([x,y],i)=>{const on=sparks.some(s=>Math.floor(s.u+.15)===l&&s.path[l]===i);ctx.fillStyle=on?'#fff':rgba(accent,.85);ctx.beginPath();ctx.arc(x,y,on?5.5:3.4,0,7);ctx.fill()}));
  ctx.restore()}};

/* FINANCIAL POLICY: protective rings ripple outward from the core like layers of rules. */
S.policy=()=>(ctx,t,{Z,narrow,accent})=>{const cx=Z.x+Z.w*(narrow?.5:.55),cy=Z.y+Z.h*(narrow?.3:.33),R=Math.min(Z.w,Z.h)*.9;ctx.save();
 for(let i=0;i<6;i++){const k=((t*.07)+i/6)%1,r=R*(.18+k*.82);ctx.strokeStyle=rgba(accent,.6*(1-k));ctx.lineWidth=2;ctx.beginPath();for(let s=0;s<6;s++){const a=s/6*Math.PI*2+Math.PI/6+t*.02,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.62;s?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.stroke()}
 ctx.restore()};

/* LEARN: concepts appear as stars and get linked one by one, like a map you are filling in. */
S.learn=(n=24)=>{const st=Array.from({length:n},(_,i)=>{const r=M.rng(i*313+17);return[r(),r(),r()]});
 return(ctx,t,{Z,accent})=>{const shown=Math.floor((t*.8)%(n+8));ctx.save();ctx.lineWidth=1;
  for(let i=1;i<Math.min(shown,n);i++){const a=st[i-1],b=st[i];ctx.strokeStyle=rgba(accent,.45);ctx.beginPath();ctx.moveTo(Z.x+a[0]*Z.w,Z.y+Z.h*(.45+a[1]*.5));ctx.lineTo(Z.x+b[0]*Z.w,Z.y+Z.h*(.45+b[1]*.5));ctx.stroke()}
  st.forEach(([u,v,w],i)=>{const x=Z.x+u*Z.w,y=Z.y+Z.h*(.45+v*.5),on=i<shown;ctx.fillStyle=on?'#fff':rgba(accent,.5);ctx.beginPath();ctx.arc(x,y,on?3+w*1.5:1.8,0,7);ctx.fill()});ctx.restore()}};

M.SCENES=S;})();
