/* MERLIN HQ, the great hall: a round workshop whose platforms ride up and down like lifts.
   Each department is one platform with a small working scene on it. Height = how much needs attention there.
   The staircase round the lantern tower in the middle is the S&P 500: one step per trading day, longer step = higher close.
   Used by immersive.html. hall({canvas,deps,spx,...}) returns a small control object, or null without WebGL. */
import P,{T,G,M as MT,box,cyl,sph,at,bar,mat,glowMat,block,rng} from './props3d.js';
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ease=x=>x*x*(3-2*x);
const HV=['#f58a2c','#d6f03a','#2f6fd6','#d9423a'],FOLK=['#f2a93b','#7a4fc0','#3a9a62','#d9423a','#2f6fd6'];

/* ---------- what stands on each platform: about 14 wide, 9 deep, up to 8.5 tall, front is +z ---------- */
const put=(g,n,f)=>{for(let i=0;i<n;i++)g.add(f(i))};
const SCENE={
 brief(g,D,r){const wood=mat('#8a5a3a',{r:.7});g.add(box(9,.3,3.4,wood,0,2.1,1.2),box(.4,2.1,3,wood,-4,0,1.2),box(.4,2.1,3,wood,4,0,1.2));
  const d=at(P.doc(),-.4,3.1,.6,.1,.95);d.rotation.x=.5;g.add(d,at(P.bulb(),3.2,2.4,.8,0,.85),at(P.books(4),-3.3,2.4,.9,.3,.55));
  g.add(at(P.dish(),4.9,0,-3.4,-.6,.8),at(P.books(6),-5.4,0,-2.6,.4,.9));put(g,3,i=>at(P.person(FOLK[i],null),-2.6+i*2.6,0,4.3,Math.PI+(i-1)*.3,1.7));
  const p=at(P.person('#d9423a','#fff4e2'),1.4,0,-1.2,0,2.2);D(p,(o,t)=>{o.position.y=Math.abs(Math.sin(t*2.2))*.12})},
 markets(g,D,r){g.add(at(P.philly(.6),0,0,-2.4,0,.2));put(g,6,i=>at(P.coins(3+i*2,r),-5+i*2,0,2.6,0,.85));
  const v=[.5,.8,.62,1.1,.9,1.4,1.75];put(g,2,i=>at(P.person(FOLK[i+2],null),-3+i*6,0,4.6,Math.PI,1.7));put(g,2,i=>at(P.tree(r),i?6.2:-6.2,0,-.4,0,1.2))},
 economy(g,D,r){put(g,3,i=>at(P.shop(r,i),-4.4+i*3.6,0,-2.8,0,1));g.add(at(P.house(r),5.4,0,-.2,-.5,.75));
  const c=at(P.car('#d9423a'),0,.05,3.3,0,1.5);D(c,(o,t)=>{const u=(t*.09)%1;o.position.x=lerp(-5.4,5.4,u<.5?ease(u*2):ease(2-u*2));o.rotation.y=u<.5?0:Math.PI});g.add(c,box(13,.05,2.6,mat('#2a3040',{r:.95}),0,0,3.3));
  put(g,6,i=>at(P.person(FOLK[i%5],null),-5+i*1.9,0,.7+r()*.9,r()*6,1.35));put(g,2,i=>at(P.lamp(),i?6:-6.4,0,1.4,0,1.2))},
 industry(g,D,r){g.add(at(P.frame(3,3,1),-5.6,0,-3.8,0,.95),at(P.dump(),-3.4,0,3.4,.25,1.1),at(P.excavator(),1.8,0,2.6,.5,1.1));
  const c=at(P.crane(9,.4),4.6,0,-2.6,0,.72);D(c.userData.jib,(o,t)=>{o.rotation.y=2.6+Math.sin(t*.22)*.9});g.add(c);
  put(g,4,i=>at(P.person(HV[i],['#ffc02e','#fff'][i%2]),-.6+i*1.5,0,4.7-(i%2)*.7,Math.PI+r(),1.5));put(g,4,i=>cyl(.3,.8,MT.ORANGE,-6.2+i*1.1,0,5,.05,12))},
 politics(g,D,r){g.add(at(P.capitol(),0,0,-1.8,0,.47),box(2.4,.08,5,MT.CONC,0,0,3));put(g,6,i=>at(P.tree(r),(i%2?1:-1)*(3+(i>>1)*1.3),0,1.6+(i%3)*1.1,0,1));
  put(g,5,i=>at(P.person(['#2a3552','#d9423a','#5c6a86'][i%3],null),-.8+(i%3)*.8,.08,1.6+i*.75,r()*6,1.3));put(g,2,i=>at(P.lamp(),i?1.8:-1.8,0,4.6,0,1.2))},
 fp(g,D,r){g.add(at(P.temple(6,'#e6eaf2'),0,0,-2.4,0,.95),at(P.scales(),4.6,0,2.4,-.3,.8),at(P.goldbars(),-4.6,0,2.6,.4,.85));put(g,3,i=>at(P.coins(4+i*3,r),-1.8+i*1.8,0,3.2,0,.85));put(g,2,i=>at(P.person(FOLK[i+1],null),-1.2+i*2.6,0,4.8,Math.PI,1.5))},
 behavior(g,D,r){/* a head with clockwork in it */
  const h=G(sph(2.5,mat('#8a63e0',{r:.5}),0,5,0,28),cyl(1.1,2.2,mat('#8a63e0',{r:.5}),0,1.5,.0,1.3),cyl(2,.5,MT.WOOD,0,.9),box(1.2,.9,1.1,mat('#8a63e0',{r:.5}),2.3,4.2));h.children[0].scale.set(1,1.12,.9);h.position.set(0,0,-2.2);g.add(h);
  const gear=(R,c)=>{const w=G(cyl(R*.8,.3,mat(c,{r:.35,m:.5}),0,-.15)),n=9;for(let i=0;i<n;i++){const a=i/n*TAU;const b=box(R*.32,.3,R*.28,mat(c,{r:.35,m:.5}),Math.cos(a)*R*.86,-.15,Math.sin(a)*R*.86);b.rotation.y=-a;w.add(b)}w.add(cyl(R*.25,.36,MT.DARK,0,-.18));const o=G(w);w.rotation.x=0;o.rotation.x=Math.PI/2;return[o,w]};
  [[1.15,'#ffc861',-.5,5.7,1],[.8,'#ff8f6b',.95,4.5,-1.44]].forEach(([R,c,x,y,s])=>{const[o,w]=gear(R,c);o.position.set(x,y,.35);D(w,(q,t)=>{q.rotation.y=t*.6*s});g.add(o)});
  put(g,9,i=>at(P.person(FOLK[i%5],null),-5.4+i*1.35,0,2.6+(i%3)*.9,Math.PI+(r()-.5),1.55));put(g,2,i=>at(P.tree(r),i?5.6:-5.6,0,-2,0,1.4))},
 learn(g,D,r){g.add(at(P.books(7),-3.6,0,-1.6,.3,1.1),at(P.books(4),3.6,0,-1.4,-.3,1.2),at(P.bulb(),-3.6,3.85,-1.6,0,1.25),at(P.hourglass(),3.6,2.4,-1.4,0,1),at(P.books(2),0,0,2.6,.2,1));
  put(g,3,i=>at(P.person(FOLK[i],null),-1.3+i*1.3,1,2.6,(i-1)*.4,1.4));put(g,2,i=>at(P.lamp(),i?6:-6.2,0,2.6,0,1.3))}
};

export async function hall({canvas,deps,spx=[],perf,reduced=false,coarse=false,fly=false,onPick=()=>{},onMove=()=>{},onLanded=()=>{},hq=false}){
 let rd;try{rd=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch{return null}
 const fancy=hq||(perf.tier>1&&!coarse),r=rng(11),R=(a,b)=>a+(b-a)*r(),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;rd.shadowMap.autoUpdate=false;rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.18;
 const HAZE='#1c3a66',sc=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.5,420);sc.background=new T.Color(HAZE);sc.fog=new T.Fog(HAZE,46,250);
 const tx=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
 const glowT=tx(128,128,g=>{const k=g.createRadialGradient(64,64,0,64,64,64);k.addColorStop(0,'#fff');k.addColorStop(.22,'rgba(255,255,255,.42)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128)});
 const glow=(c,s,o=1,fog=true)=>{const p=new T.Sprite(new T.SpriteMaterial({map:glowT,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog}));p.scale.setScalar(s);return p};
 /* light: cool from the skylight, warm from the lantern tower and the floor */
 sc.add(new T.HemisphereLight('#d5e4ff','#8a5a4a',1.25));
 const sun=new T.DirectionalLight('#ffe6c4',2.7);sun.castShadow=true;sun.shadow.mapSize.set(fancy?3072:1536,fancy?3072:1536);Object.assign(sun.shadow.camera,{left:-56,right:56,top:52,bottom:-52,near:1,far:230});sun.shadow.bias=-.0006;sun.shadow.normalBias=.07;sc.add(sun,sun.target);
 const lamp=new T.PointLight('#ffb45e',2600,120,1.7);sc.add(lamp);
 {const s2=new T.Scene();s2.add(new T.Mesh(new T.SphereGeometry(40,16,12),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.75,.38,.2),vec3(.45,.65,1.),smoothstep(-.4,.5,h)),1.);}'})));const pm=new T.PMREMGenerator(rd);sc.environment=pm.fromScene(s2).texture;sc.environmentIntensity=.45;pm.dispose()}
 const dyn=[];
 /* everything that never moves inside a group is merged by material, so a platform draws in a few calls */
 const merge=root=>{root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),out=[];root.traverse(m=>{if(!m.isMesh||m.isInstancedMesh||m.userData.dyn||m.material.transparent)return;(by.get(m.material)||by.set(m.material,[]).get(m.material)).push(m)});
  for(const[mt,l]of by){let n=0;const gs=l.map(m=>{const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(inv.clone().multiply(m.matrixWorld));n+=g.attributes.position.count;return g}),p=new Float32Array(n*3),q=new Float32Array(n*3),u=new Float32Array(n*2);let o=0;for(const g of gs){p.set(g.attributes.position.array,o*3);q.set(g.attributes.normal.array,o*3);if(g.attributes.uv)u.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose()}const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(q,3));b.setAttribute('uv',new T.BufferAttribute(u,2));const m=new T.Mesh(b,mt);m.castShadow=m.receiveShadow=true;out.push(m);l.forEach(x=>x.removeFromParent())}root.add(...out);return root};

 /* ---------- the building ---------- */
 const RAD=112,TOP=78,BOT=-62;
 const wallT=tx(1024,512,(x,w,h)=>{x.fillStyle='#1d3c66';x.fillRect(0,0,w,h);
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){const X=i*128,Y=j*256,lit=(i*5+j*3)%7<4;
   x.fillStyle='#173054';x.fillRect(X,Y,14,256);x.fillStyle='#2b5486';x.fillRect(X+14,Y,3,256);
   const g=x.createLinearGradient(0,Y+40,0,Y+206);g.addColorStop(0,lit?'#ffe1a0':'#35669c');g.addColorStop(1,lit?'#f0894a':'#1f4675');x.fillStyle=g;x.beginPath();x.moveTo(X+34,Y+206);x.lineTo(X+34,Y+92);x.arc(X+72,Y+92,38,Math.PI,0);x.lineTo(X+110,Y+206);x.fill();
   x.fillStyle='#1d3c66';x.fillRect(X+70,Y+52,4,154);for(const yy of[92,130,168])x.fillRect(X+34,Y+yy,76,4);
   if(lit){x.fillStyle='#5a2f3c';const k=(i+j)%3;if(k===0){x.fillRect(X+42,Y+182,58,24);x.fillRect(X+52,Y+160,16,22)}else if(k===1){x.beginPath();x.arc(X+88,Y+168,9,0,7);x.fill();x.fillRect(X+78,Y+177,20,29)}else for(let b=0;b<6;b++)x.fillRect(X+40+b*11,Y+178-(b%3)*7,8,40)}
   x.fillStyle='#8a4f35';x.fillRect(X,Y+214,128,10);x.fillStyle='#e2a55a';x.fillRect(X,Y+211,128,3);x.fillStyle='#112644';x.fillRect(X,Y+224,128,14)}});
 wallT.wrapS=wallT.wrapT=T.RepeatWrapping;wallT.repeat.set(7,2.5);wallT.anisotropy=4;
 const wall=new T.Mesh(new T.CylinderGeometry(RAD,RAD,TOP-BOT,72,1,true),new T.MeshBasicMaterial({map:wallT,side:T.BackSide}));wall.position.y=(TOP+BOT)/2;sc.add(wall);
 const BRASS=mat('#d9a04e',{r:.35,m:.55}),OAK=mat('#a9683c',{r:.65}),OAK2=mat('#c98a52',{r:.6}),NAVY=mat('#274d80',{r:.7}),HULL=mat('#2d5a96',{r:.7,e:'#1c4a86',ei:.55}),torus=(R0,t,m,y,seg=96)=>{const o=new T.Mesh(new T.TorusGeometry(R0,t,8,seg),m);o.rotation.x=Math.PI/2;o.position.y=y;return o};
 {const g=G();for(let i=0;i<14;i++){const a=i/14*TAU,x=Math.cos(a)*(RAD-4),z=Math.sin(a)*(RAD-4);g.add(cyl(2,TOP-BOT,NAVY,x,BOT,z,2,14));for(let y=-34;y<74;y+=28)g.add(cyl(2.8,1.6,BRASS,x,y,z,2.8,14))}
  for(let y=-34;y<74;y+=28){const f=new T.Mesh(new T.RingGeometry(RAD-9,RAD,96),OAK);f.rotation.x=-Math.PI/2;f.position.y=y;const f2=f.clone();f2.rotation.x=Math.PI/2;g.add(f,f2,torus(RAD-9,.35,BRASS,y),torus(RAD-9,.16,BRASS,y+2.4))}
  g.add(cyl(RAD,1,mat('#6b4236',{r:.9}),0,BOT-1,0,RAD,72));for(const q of[16,34,52,74])g.add(torus(q,.5,BRASS,BOT+.2));
  /* skylight */
  const sky=new T.Mesh(new T.CircleGeometry(58,64),new T.MeshBasicMaterial({color:'#bfe4ff',fog:false}));sky.userData.dyn=true;sky.rotation.x=Math.PI/2;sky.position.y=TOP-1;g.add(sky,torus(58,2,BRASS,TOP-2),torus(30,.9,BRASS,TOP-2));for(let i=0;i<8;i++){const b=box(116,1,1,NAVY,0,TOP-3,0);b.rotation.y=i*Math.PI/8;g.add(b)}
  g.add(cyl(RAD,1,mat('#173054'),0,TOP,0,RAD,48));g.traverse(m=>{m.castShadow=false});merge(g).traverse(m=>{m.castShadow=false});sc.add(g);const s=glow('#bfe4ff',150,.45,false);s.position.y=TOP-10;sc.add(s)}
 /* lamps along the balconies and tiny lights on the floor */
 {const p=[],c=[],a1=new T.Color('#ffc46a'),a2=new T.Color('#ff8a5c');for(let y=-34;y<74;y+=28)for(let i=0;i<150;i++){const a=i/150*TAU;p.push(Math.cos(a)*(RAD-9.6),y-1-Math.abs(Math.sin(i*.42))*2.2,Math.sin(a)*(RAD-9.6));const k=i%4?a1:a2;c.push(k.r,k.g,k.b)}for(let i=0;i<340;i++){const a=r()*TAU,d=Math.sqrt(r())*100;p.push(Math.cos(a)*d,BOT+1.4,Math.sin(a)*d);c.push(a1.r,a1.g,a1.b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));sc.add(new T.Points(g,new T.PointsMaterial({size:3.4,map:glowT,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})))}

 /* ---------- the lantern tower and its staircase of closes ---------- */
 {const g=G(),GL=glowMat('#ffd48a',3.2);g.add(cyl(3.1,TOP-BOT,mat('#ffcf8a',{e:'#ff9a3c',ei:.85,r:.5}),0,BOT,0,3.1,24));for(let i=0;i<10;i++){const a=i/10*TAU;g.add(box(.5,TOP-BOT,.5,NAVY,Math.cos(a)*3.5,BOT,Math.sin(a)*3.5))}for(let y=BOT+6;y<TOP;y+=7)g.add(torus(3.75,.3,BRASS,y,32));
  const v=spx.slice(-66),n=v.length;if(n>3){const lo=Math.min(...v),hi=Math.max(...v),up=mat('#5fb4ff',{e:'#2f8cf0',ei:.7,r:.5}),dn=mat('#ff8a72',{e:'#e0503c',ei:.6,r:.5}),now=glowMat('#fff6da',4);
   v.forEach((x,i)=>{const L=1.6+(x-lo)/((hi-lo)||1)*6.4,a=i/n*TAU*2.5,y=-26+i*(50/n),s=box(L,.42,1.5,i===n-1?now:i&&x<v[i-1]?dn:up,4+L/2,0,0),o=G(s);o.rotation.y=-a;o.position.y=y;g.add(o);
    if(i%8===4)g.add(at(P.person(FOLK[(i>>3)%5],i%16===4?'#ffc02e':null),Math.cos(a)*(4+L*.6),y+.42,Math.sin(a)*(4+L*.6),-a,1.9))})}
  merge(g);sc.add(g);
  for(const y of[-30,-8,14,36]){const s=glow('#ffa648',34,.34);s.position.y=y;sc.add(s)}
  const m=new T.Sprite(new T.SpriteMaterial({map:tx(256,256,g=>{g.fillStyle='rgba(14,30,58,.94)';g.beginPath();g.arc(128,128,120,0,7);g.fill();g.lineWidth=11;g.strokeStyle='#e2a95c';g.stroke();g.fillStyle='#fff1d2';g.font='700 158px Georgia,serif';g.textAlign='center';g.fillText('M',128,182)}),transparent:true,fog:false}));m.scale.setScalar(10);m.position.set(0,33,0);sc.add(m);m.userData.m=1}

 /* ---------- the department platforms ---------- */
 const N=deps.length,RING=34,hiY=7.5,loY=-15,screens=[];
 const line=(x,v,W,H,col)=>{const lo=Math.min(...v),hi=Math.max(...v),n=v.length,X=i=>24+i/(n-1)*(W-48),Y=k=>H-20-(k-lo)/((hi-lo)||1)*(H*.3);x.beginPath();v.forEach((k,i)=>x.lineTo(X(i),Y(k)));x.lineWidth=8;x.lineJoin='round';x.strokeStyle=col;x.stroke();x.lineTo(X(n-1),H);x.lineTo(X(0),H);x.globalAlpha=.24;x.fillStyle=col;x.fill();x.globalAlpha=1;x.beginPath();x.arc(X(n-1),Y(v[n-1]),11,0,7);x.fillStyle='#fff';x.fill()};
 deps.forEach((d,i)=>{const a=i/N*TAU,g=G(),q=G(),D=(o,f)=>{o.traverse(m=>{m.userData.dyn=true});dyn.push([o,f]);if(!o.parent)q.add(o)};
  /* deck, rim, underside, frame */
  q.add(cyl(8.6,.5,OAK2,0,-.5,0,8.6,48),torus(8.65,.32,BRASS,-.25,64),cyl(3,2.6,HULL,0,-3.1,0,7.6,32),cyl(1,1,BRASS,0,-4,0,2.6,20));
  for(let k=0;k<15;k++){const b=Math.PI+.12+k*(Math.PI-.24)/14;q.add(cyl(.09,1.5,BRASS,Math.cos(b)*8.2,0,Math.sin(b)*8.2,.09,8))}
  {const t=new T.Mesh(new T.TorusGeometry(8.2,.12,6,40,Math.PI),BRASS);t.rotation.x=-Math.PI/2;t.position.y=1.5;q.add(t)}
  for(const s of[-1,1])q.add(box(.42,14.6,.42,NAVY,s*6.5,0,-5),cyl(.6,.5,BRASS,s*6.5,14.4,-5));q.add(box(14,.5,.6,BRASS,0,14.6,-5),box(13,4.9,.5,NAVY,0,9.6,-5));
  SCENE[d.k]?.(q,D,rng(i*13+5));merge(q);g.add(q);
  const W=640,H=240,scr=new T.Mesh(new T.PlaneGeometry(12.4,4.65),new T.MeshBasicMaterial({fog:true,map:tx(W,H,x=>{const b=x.createLinearGradient(0,0,0,H);b.addColorStop(0,'#0d2140');b.addColorStop(1,'#143360');x.fillStyle=b;x.fillRect(0,0,W,H);if(d.obs?.length>3)line(x,d.obs,W,H,d.color);
    x.fillStyle='#fff';x.textBaseline='alphabetic';let f=78;do x.font=`700 ${f}px system-ui,sans-serif`;while(x.measureText(d.big).width>W-56&&(f-=4)>30);x.fillText(d.big,28,86);x.fillStyle='#bcd3f5';x.font='500 32px system-ui,sans-serif';x.fillText(d.small||'',30,126,W-60);
    if(d.part!=null){x.fillStyle='#ffffff26';x.fillRect(30,172,W-60,26);x.fillStyle=d.color;x.fillRect(30,172,Math.max(10,(W-60)*d.part),26)}})}));scr.position.set(0,12.05,-4.7);g.add(scr);
  const u=glow(d.heat>.5?'#ffb14e':'#6db6ff',20,.5+.35*d.heat);u.position.y=-5;g.add(u);
  for(const s of[-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.09,.09,90,6),mat('#b9a58e',{r:.5}));w.position.set(s*6.5,60,-5);g.add(w)}
  sc.add(g);screens.push({d,i,g,a,ax:Math.sin(a)*RING,az:Math.cos(a)*RING,home:lerp(loY,hiY,d.lift),ph:R(0,6),y:0,ry:a})});

 /* ---------- the crowd: small lifts riding the full height, each with one worker ---------- */
 const CN=fancy?120:70,crowd=[],inst=(list,n,mt)=>{const m=new T.InstancedMesh(list,mt,n);m.frustumCulled=false;sc.add(m);return m};
 const one=g=>{merge(g);return g.children.filter(m=>m.isMesh)};
 const parts=one(G(cyl(1.7,.24,OAK2,0,-.24,0,1.7,20),torus(1.72,.1,BRASS,-.12,24),cyl(.4,.9,NAVY,0,-1.1,0,1.4,14),box(1.5,.12,.6,OAK,.2,.85,.3),box(.12,.85,.5,OAK,.75,0,.3),box(1.1,.75,.1,glowMat('#8fd8ff',1.6),.3,1.05,.15),cyl(.05,2.4,BRASS,-1.4,0,-.4,.05,6))).map(m=>inst(m.geometry,CN,m.material));
 const guys=one(at(P.person('#e0653e','#fff1d6'),0,0,0,0,1.5)).map(m=>inst(m.geometry,CN,m.material));
 const ropes=[];for(let i=0;i<CN;i++){const a=R(0,TAU),z=r(),d=z<.24?R(12,18):z<.42?R(48,55):R(88,99);crowd.push({x:Math.cos(a)*d,z:Math.sin(a)*d,lo:R(-50,-10),hi:R(8,56),per:R(18,46),ph:r(),ry:R(0,TAU),s:R(.9,1.6)});ropes.push([Math.cos(a)*d,Math.sin(a)*d])}
 {const m=inst(new T.CylinderGeometry(.045,.045,TOP-BOT,5),CN,new T.MeshBasicMaterial({color:'#7f93b8'})),q=new T.Matrix4();ropes.forEach(([x,z],i)=>m.setMatrixAt(i,q.makeTranslation(x,(TOP+BOT)/2,z)))}
 const lp=new Float32Array(CN*3),lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));{const p=new T.Points(lg,new T.PointsMaterial({size:3,map:glowT,color:'#ffb860',transparent:true,blending:T.AdditiveBlending,depthWrite:false}));p.frustumCulled=false;sc.add(p)}
 const FL=reduced?0:fancy?520:240,fa=new Float32Array(FL*3);for(let i=0;i<FL;i++){const a=R(0,TAU),d=Math.sqrt(r())*80;fa.set([Math.cos(a)*d,R(-50,74),Math.sin(a)*d],i*3)}const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fa,3));sc.add(new T.Points(fg,new T.PointsMaterial({size:.55,map:glowT,color:'#eaf4ff',transparent:true,opacity:.75,depthWrite:false})));

 /* soft bloom on strong computers only */
 let comp=null;if(fancy)try{const[{EffectComposer:E},{RenderPass:A},{UnrealBloomPass:B},{OutputPass:O}]=await Promise.all(['EffectComposer','RenderPass','UnrealBloomPass','OutputPass'].map(n=>import(`./vendor/jsm/postprocessing/${n}.js`)));comp=new E(rd,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}));comp.addPass(new A(sc,cam));comp.addPass(new B(new T.Vector2(256,256),.22,.5,.9));comp.addPass(new O())}catch{comp=null}

 /* ---------- camera and motion ---------- */
 let time=reduced?14:0,rate=1,paused=reduced,focus=-1,ang=-.32,yaw=0,vy=0,flyT=fly&&!reduced?0:-1,drag=null,seen=true,raf=0,last=0,frameN=0,W=1,H=1,tall=false,shift=0;
 const FLY=5.2,pos=V(0,20,90),look=V(),wp=V(),wl=V(),O=new T.Object3D(),mm=new T.Matrix4(),v3=V();
 const fit=()=>{const b=canvas.getBoundingClientRect();W=Math.max(1,b.width);H=Math.max(1,b.height);tall=W/H<.85;rd.setPixelRatio(Math.min(devicePixelRatio||1,fancy?1.75:perf.tier?1.5:1));rd.setSize(W,H,false);comp?.setPixelRatio(rd.getPixelRatio());comp?.setSize(W,H);cam.aspect=W/H;cam.fov=tall?58:42;view()};
 /* the words sit low on a phone and low left on a wide screen, so the picture's middle is moved away from them */
 const view=()=>{const s=1-shift*.35;tall?cam.setViewOffset(W,H,0,H*.15*s,W,H):cam.setViewOffset(W,H,-W*.13*s,H*.03,W,H);cam.updateProjectionMatrix()};
 const goal=()=>{if(focus>=0){const p=screens[focus],a=p.a+yaw,d=tall?37:30;wp.set(p.ax+Math.sin(a)*d,p.y+8.5,p.az+Math.cos(a)*d);wl.set(p.ax,p.y+(tall?3.5:5.2),p.az)}
  else{const a=ang+yaw,R0=tall?82:75;wp.set(Math.sin(a)*R0,9+Math.sin(time*.12)*4,Math.cos(a)*R0);wl.set(0,tall?-1:2,0)}};
 const lift=(c,t)=>{let u=(t/c.per+c.ph)%1;u=u<.5?u*2:2-u*2;return lerp(c.lo,c.hi,ease(clamp((u-.1)/.8)))};
 const update=dt=>{
  if(focus<0&&!drag&&flyT<0)ang+=dt*.045;if(!drag){yaw+=vy*dt;vy*=Math.exp(-dt*3);if(focus>=0)yaw*=Math.exp(-dt*.6)}
  goal();
  if(flyT>=0){flyT+=dt/FLY;const k=ease(clamp(flyT)),a=ang-2.6*(1-k),q=1-k;pos.set(Math.sin(a)*lerp(20,Math.hypot(wp.x,wp.z),k),lerp(66,wp.y,1-q*q*q),Math.cos(a)*lerp(20,Math.hypot(wp.x,wp.z),k));look.set(0,lerp(8,wl.y,k),0);if(flyT>=1){flyT=-1;onLanded()}}
  else{const k=1-Math.exp(-dt*(focus>=0?2.6:1.9));pos.lerp(wp,k);look.lerp(wl,k)}
  shift+=((focus>=0?1:0)-shift)*(1-Math.exp(-dt*2.5));view();cam.position.copy(pos);cam.lookAt(look);
  for(const p of screens){const bob=focus===p.i?.3:1;p.y=p.home+(Math.sin(time*.42+p.ph)*1.5+Math.sin(time*.17+p.ph*2)*1.1)*bob;p.g.position.set(p.ax,p.y,p.az);let d=Math.atan2(pos.x-p.ax,pos.z-p.az)-p.ry;d=Math.atan2(Math.sin(d),Math.cos(d));p.ry+=d*(1-Math.exp(-dt*2));p.g.rotation.y=p.ry}
  for(const[o,f]of dyn)f(o,time);
  crowd.forEach((c,i)=>{const y=lift(c,time);O.position.set(c.x,y,c.z);O.rotation.set(0,c.ry,0);O.scale.setScalar(c.s);O.updateMatrix();for(const m of parts)m.setMatrixAt(i,O.matrix);mm.copy(O.matrix);O.position.set(-.45,Math.abs(Math.sin(time*4+i))*.07,-.1);O.rotation.set(0,.5,0);O.scale.setScalar(1);O.updateMatrix();mm.multiply(O.matrix);for(const m of guys)m.setMatrixAt(i,mm);lp.set([c.x,y+2.4*c.s,c.z],i*3)});for(const m of[...parts,...guys])m.instanceMatrix.needsUpdate=true;lg.attributes.position.needsUpdate=true;
  if(FL){for(let i=0;i<FL;i++){fa[i*3+1]-=dt*(1.2+i%5*.3);fa[i*3]+=Math.sin(time*.5+i)*dt*.4;if(fa[i*3+1]<-52)fa[i*3+1]=74}fg.attributes.position.needsUpdate=true}
  const la=Math.atan2(pos.x,pos.z)+.7;sun.target.position.set(focus>=0?screens[focus].ax:0,focus>=0?screens[focus].y:0,focus>=0?screens[focus].az:0);sun.position.copy(sun.target.position).add(v3.set(Math.sin(la)*62,78,Math.cos(la)*62));lamp.position.set(0,12,0)};
 const tags=()=>onMove(screens.map(p=>{v3.set(p.ax,p.y-1.2,p.az);const d=v3.distanceTo(pos);v3.project(cam);const behind=focus<0&&Math.hypot(pos.x-p.ax,pos.z-p.az)>Math.hypot(pos.x,pos.z)-6;return{k:p.d.k,x:(v3.x+1)/2*W,y:(1-v3.y)/2*H,on:v3.z<1&&!behind&&flyT<0&&(focus<0||focus===p.i),d}}));
 const render=()=>{if(frameN++%(fancy?1:3)===0)rd.shadowMap.needsUpdate=true;comp?comp.render():rd.render(sc,cam);tags()};
 const loop=n=>{raf=0;if(paused&&!settle||!seen||document.hidden)return;raf=requestAnimationFrame(loop);const min=perf.tier<1?45:fancy?0:30;if(last&&n-last<min)return;const dt=Math.min(.06,last?(n-last)/1000:.016);last=n;if(!paused)time+=dt*rate;else settle--;perf.time(()=>{update(dt*(paused?1:rate));render()})};
 let settle=0;const kick=()=>{if(!raf){last=0;raf=requestAnimationFrame(loop)}};
 const snap=()=>{for(let i=0;i<90;i++)update(.05);frameN=0;render()};
 /* ---------- touch and mouse: sideways turns the room, up and down still scrolls the page ---------- */
 canvas.style.touchAction='pan-y';
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,m:0};vy=0});
 addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;drag.m+=Math.abs(dx)+Math.abs(e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;yaw-=dx*.0045;vy=clamp(-dx*.08,-1.2,1.2);if(paused){settle=30;kick()}},{passive:true});
 addEventListener('pointerup',e=>{if(!drag)return;const m=drag.m;drag=null;if(m<8&&e.target===canvas)tap(e)});addEventListener('pointercancel',()=>{drag=null});
 const ray=new T.Raycaster(),tap=e=>{if(flyT>=0){flyT=.999;return}const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/W*2-1,1-(e.clientY-b.top)/H*2),cam);let best=null;const c=V(),hit=V();for(const p of screens){c.set(p.ax,p.y+5,p.az);if(ray.ray.intersectSphere(new T.Sphere(c,9),hit)){const d=hit.distanceTo(pos);if(!best||d<best[0])best=[d,p]}}onPick(best?best[1].d.k:null)};
 new IntersectionObserver(es=>{seen=es[0].isIntersecting;if(seen)kick()}).observe(canvas);document.addEventListener('visibilitychange',kick);
 addEventListener('resize',()=>{const b=canvas.getBoundingClientRect();if(Math.abs(b.width-W)<1&&Math.abs(b.height-H)<1)return;fit();if(paused)render()});
 perf.onChange(()=>fit());fit();ang=-.32;if(flyT<0)snap();else update(.001);kick();
 return{go(k){focus=screens.findIndex(p=>p.d.k===k);yaw=0;vy=0;if(flyT>=0)flyT=.999;if(paused){reduced?snap():(settle=110,kick())}else kick()},home(){if(focus>=0)ang=screens[focus].a-.3;focus=-1;yaw=0;if(paused){reduced?snap():(settle=110,kick())}},
  fly(){if(reduced)return;focus=-1;flyT=0;paused=false;kick()},skip(){if(flyT>=0)flyT=.999},get flying(){return flyT>=0},get paused(){return paused},pause(v){paused=v;kick()},rate(v){rate=v},
  /* for tests and stills: jump to a moment and draw it */
  still(t,k){paused=true;cancelAnimationFrame(raf);raf=0;time=t;flyT=-1;focus=k?screens.findIndex(p=>p.d.k===k):-1;snap()}};
}
