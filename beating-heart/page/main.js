'use strict';
{const $=s=>document.querySelector(s),qs=new URLSearchParams(location.search),REC=qs.has('rec'),cv=$('#c');
const phone=qs.has('lo')||matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<700;
const Q=phone?{stride:2,cells:420,sides:5,grid:26,taps:5,cellR:.115}:{stride:1,cells:1000,sides:7,grid:46,taps:9,cellR:.105};
let R=null;try{R=Renderer(cv,Q)}catch(e){console.error(e)}
if(!R)document.body.classList.add('nogl');else{
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S={az:.52,el:.12,r:26.5,ox:0,oy:.3,spin:still?0:.035,play:true,slow:1,cut:0,cutA:0,depth:.40,blood:true,volt:true,T:0,exp:.92,bloom:.11,fov:.80};
let m=null,H=null,skin=null,ves=null,valves=[],strMesh=null,blood=null,snd=null,glowBuf=null,cellC=null,cellR=null,scale=+(qs.get('scale')||1),hint=0,note='',noteT=0,poked=0,beats=0;
const Pf=$('#bar');const prog=k=>{Pf.style.width=k*100+'%'};
/* camera */
const eye=()=>{const c=Math.cos(S.el),p=[Math.cos(S.az)*c,Math.sin(S.el),Math.sin(S.az)*c];return mul(p,S.r)};
const tgt=()=>[S.ox,S.oy+(m?1.1:0),0];
const view=()=>{const e=eye(),t=tgt(),V=M.look(e,t,[0,1,0]),a=cv.width/cv.height,P=M.persp(S.fov,a,3,90);return{e,VP:M.mul(P,V)}};
/* the knife: a plane in the resting heart's own space, so a cut piece stays cut while the heart beats */
const cutPlane=()=>{const a=S.cutA,n=[Math.cos(a),0,Math.sin(a)],d=mix(6.2,-5.6,S.depth);return{n,d}};
let azT=null,elT=0;
/* swing the camera round so the cut face looks back at you */
const faceCut=()=>{let a=S.cutA;while(a-S.az>Math.PI)a-=2*Math.PI;while(S.az-a>Math.PI)a+=2*Math.PI;azT=a;elT=.10};
const cutState=()=>{if(S.cut<=0)return{v:[0,0,1,99],side:0};const{n,d}=cutPlane();return{v:[...n,d],side:1}};
const DEEP=[[0,'Nothing cut yet.'],[.16,'Through the front wall of the right ventricle.'],[.32,'A four chamber view: both ventricles, both valves, the wall between them.'],[.50,'Into the left ventricle. Its wall is about three times thicker, because it pushes blood round your whole body.'],[.70,'Through the back wall and the vein that drains the muscle itself.'],[.88,'Almost all of it gone.']];
/* the beat's shape, read from the simulation */
const B={k:1,l:1,t:0,r:1,la:1,ra:1};
const shape=()=>{const E=H.E;B.k=1-.30*E[0];B.l=1-.135*E[0];B.t=.30*E[0];B.r=1-.33*E[1];B.la=1-.13*E[2];B.ra=1-.13*E[3]};
/* valves */
const mkValves=()=>{const A=m.A,up=m.U;const ax=k=>norm(k);
 const mv=Valve(m,{c:m.MV,ax:mul(A,1),up:m.W,r:1.45,n:2,len:2.0,strings:1,paps:m.paps.slice(0,2),rot:.4});
 const tv=Valve(m,{c:m.TV,ax:mul(A,1),up:m.W,r:1.65,n:3,len:1.8,strings:1,paps:m.paps.slice(2,5),rot:0});
 const av=Valve(m,{c:m.AV,ax:mul(norm(sub([-1.55,3.0,1.0],m.AV)),-1),up:m.U,r:1.08,n:3,len:.95,nv:6});
 const pv=Valve(m,{c:m.PV,ax:mul(norm(sub([.78,4.35,1.15],m.PV)),-1),up:m.U,r:1.10,n:3,len:.95,nv:6});
 valves=[mv,av,tv,pv];for(const v of valves)v.mesh=R.mesh(v.pos,v.nor,v.ix,v.ex)};
const upValves=()=>{const t=H.S.t,str=[];for(let i=0;i<4;i++){const v=valves[i];v.upd(H.H.o[i],t,H.H.q[i]/900);const gl=R.gl;gl.bindBuffer(gl.ARRAY_BUFFER,v.mesh.b[0]);gl.bufferSubData(gl.ARRAY_BUFFER,0,v.pos);gl.bindBuffer(gl.ARRAY_BUFFER,v.mesh.b[1]);gl.bufferSubData(gl.ARRAY_BUFFER,0,v.nor);if(v.strings.length)str.push(...v.strings)}
 if(str.length){const g=stringMesh(str);if(!strMesh)strMesh=R.mesh(g.pos,g.nor,g.ix,g.ex);else{const gl=R.gl;gl.bindBuffer(gl.ARRAY_BUFFER,strMesh.b[0]);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.pos);gl.bindBuffer(gl.ARRAY_BUFFER,strMesh.b[1]);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.nor)}}};
/* blood: cells ride their route, held at a shut valve and let through when it opens */
const moveBlood=dt=>{if(!blood)return;const q=H.H.q,c=cellC,r=cellR;const sp=[];for(let k=0;k<6;k++)sp.push(0);
 for(let i=0;i<blood.cells.length;i++){const b=blood.cells[i],R0=blood.R[b.r],v=b.r<2?[q[2],q[3]]:[q[0],q[1]];
  let gate=1,near=9;for(let k=0;k<2;k++){const d=R0.d[k],dist=b.u-d;if(dist<0&&dist>-.085){near=Math.min(near,-dist);if(v[k]<=.4)gate=0}}
  const vel=b.r<2?Math.max(q[2],q[3],H.H.qv*.6):Math.max(q[0],q[1],H.H.qpv*.6);
  const speed=(.0065+vel/900*.085)*b.sp*gate;b.u+=speed*dt*(1+.4*Math.sin(H.S.t*2+b.ph));
  if(b.u>=1){b.u-=1;b.ox=b.r<2?0:1}
  const p=blood.at(b,b.u),w=p[3];const sc=clamp(w*.52,.12,1.0);
  c[i*4]=p[0]+b.w[0]*sc;c[i*4+1]=p[1]+b.w[1]*sc;c[i*4+2]=p[2]+b.w[2]*sc;
  const lung=b.r<2?smooth(b.u,.80,.95):0,oxy=b.r<2?(b.ox=Math.max(b.ox,lung),b.ox):1-smooth(b.u,.62,.80);
  c[i*4+3]=oxy;const a=H.S.t*(.8+b.sp)+b.ph;r[i*4]=Math.cos(a)*.6;r[i*4+1]=.5;r[i*4+2]=Math.sin(a)*.6;r[i*4+3]=a}
 R.setCells(c,r)};
const smooth=(x,a,b)=>sstep(a,b,x);
/* trace */
const ec=$("#ecg"),e2=ec.getContext("2d"),TR=[];let trT=0,trG=-1;
/* the R wave is several times the rest of the trace, so the gain follows the tallest spike on screen */
const drawTrace=()=>{const w=ec.width,h=ec.height;e2.clearRect(0,0,w,h);const n=TR.length;
 let hi=0,lo=0;for(let i=0;i<n;i++){const v=TR[i];if(v>hi)hi=v;if(v<lo)lo=v}
 const want=Math.min(2.4,.92/Math.max(.22,hi-lo*.55));if(trG<0)trG=want;else trG+=(want-trG)*(want<trG?.35:.12);
 const mid=h*.56,amp=h*.42,y=i=>mid-Math.max(-1.25,Math.min(1.25,TR[i]*trG))*amp;
 e2.strokeStyle='#ff6a5a';e2.lineWidth=2.4;e2.lineJoin='round';e2.beginPath();
 for(let i=0;i<n;i++){const x=i/(n-1)*w;i?e2.lineTo(x,y(i)):e2.moveTo(x,y(i))}e2.stroke();
 e2.fillStyle='#ff9d8a';e2.beginPath();e2.arc(w-1.5,y(n-1),2.6,0,6.3);e2.fill()};
/* page words */
const say=(t,k)=>{if(t!==note){note=t;$('#note').textContent=t;noteT=H?H.S.t:0}};
const fmt=()=>{const st=H.stat,hr=H.S.hr;$('#hr').textContent=hr.toFixed(0);$('#bp').textContent=st.sys.toFixed(0)+'/'+st.dia.toFixed(0);$('#co').textContent=st.co.toFixed(1)};
/* set-up */
const start=async()=>{prog(.08);m=await loadHeart('heart.dat');prog(.35);
 R.setModel(m);const s=surface(m,Q.stride);prog(.62);skin=R.mesh(s.pos,s.nor,s.ix,new Float32Array(s.pos.length/3*4));
 const vg=tubeMesh(m.ves,Q.sides);ves=R.mesh(vg.pos,vg.nor,vg.ix,vg.ex);prog(.74);
 H=Heart(m);mkValves();prog(.88);
 blood=Blood(m,Q.cells);cellC=new Float32Array(Q.cells*4);cellR=new Float32Array(Q.cells*4);R.makeCells(Q.cells);
 glowBuf=new Uint8Array(m.en[0]*m.en[1]*m.en[2]*2);
 H.S.trace=(t,e)=>{if(t-trT>=.008){trT=t;TR.push(e*1.9);if(TR.length>340)TR.shift()}};for(let i=0;i<620;i++){H.step(1/60);if(i%120===0)prog(.88+.1*i/620)}/* let it settle before anyone looks */
 while(TR.length<340)TR.unshift(0);
 K.ready=true;document.body.classList.remove('loading');prog(1);
 if(!REC)requestAnimationFrame(loop)};
/* one step of everything */
const step=dt=>{const d=Math.min(.05,dt)*S.slow*(S.play?1:0);if(d>0){H.S.trace=(t,e)=>{if(t-trT>=.008){trT=t;TR.push(e*1.9);if(TR.length>340)TR.shift()}};H.step(d)}
 shape();upValves();moveBlood(Math.max(d,1e-4));
 if(S.volt){H.glow(glowBuf,.010);R.spark(glowBuf)}
 for(const e of H.S.ev){if(e[0]==='shut'){if(snd)snd.shut(e[2],e[3],H.S.hr/62);if(e[2]===1)beats++}
  if(e[0]==='beat'&&e[2]<.62&&poked&&H.S.t-poked<1.4)say('There it is: an early beat, then a pause, then one that thumps. That pause is what people feel as a skipped beat.')}
 H.S.ev.length=0;
 if(snd)snd.update(Math.max(H.H.q[1],H.H.q[3]),H.S.hr,H.G.ex,S.play);
 S.T+=dt;if(S.spin&&!drag)S.az+=S.spin*dt;
 if(azT!==null&&!drag){const k=1-Math.exp(-dt*3.2);S.az+=(azT-S.az)*k;S.el+=(elT-S.el)*k;if(Math.abs(azT-S.az)<.004){S.az=azT;S.el=elT;azT=null}}};
const frame=()=>{const w=Math.round(cv.clientWidth*Math.min(devicePixelRatio||1,2)*scale),h=Math.round(cv.clientHeight*Math.min(devicePixelRatio||1,2)*scale);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}R.size(w,h);
 const V=view(),c=cutState();
 const{n,d}=cutPlane(),cx=norm(cross(n,[0,1,0])),cy=cross(n,cx),c0=mul(n,d);
 R.frame({m,B,cut:c.v,side:c.side*(S.cut>0?1:0),band:m.band,VP:V.VP,M:M.id(),eye:V.e,spark:S.volt?1:0,T:S.T,taps:Q.taps,dbg:K.dbg.shader||0,
  skin:K.dbg.noSkin?[]:[skin],thin:K.dbg.noThin?[]:[ves,strMesh,...valves.map(v=>v.mesh)],cells:S.blood&&!K.dbg.noThin,cellR:Q.cellR,
  cx,cy,c0,grid:Q.grid,pulse:Math.max(H.E[0],H.E[1]),cen:[.5-S.ox*.02,.52],exp:S.exp,bloom:S.bloom});
 drawTrace();fmt()};
/* loop with the sharpness rule from the roller coaster demo */
let low=null,wall=0,top=1,up=false;const sharp=(s,ft)=>{if(ft>24&&ft>wall*1.25){if(up){up=false;top=s=Math.max(.45,s/1.05*.98)}else if(low&&(low.n>2||s<=.45)){if(ft>low.ft*.9){s=low.s;wall=low.ft}low=null}else if(s>.45){low=low||{s,ft,n:0};low.n++;s=Math.max(.45,s*.88)}}else{up=false;low=null;if(ft<17.3){if(s<top){s=Math.min(top,s*1.05);up=true}}}return s};
let t0=0;const times=[];const loop=t=>{requestAnimationFrame(loop);const ms=t-t0,dt=Math.min(.05,ms/1000||.016);t0=t;if(document.hidden)return;step(dt);frame();
 if(ms<500)times.push(ms);if(times.length>45){const ft=times.sort((a,b)=>a-b)[23];times.length=0;if(!qs.has('scale'))scale=sharp(scale,ft)}};
/* what the visitor does */
const setRun=on=>{H.sprint(on);$('#run').setAttribute('aria-pressed',on);$('#run').querySelector('b').textContent=on?'Let it rest':'Make it sprint';say(on?'Sprinting. The slow nerve lets go first, so the rate jumps before anything else moves.':'')};
const scare=()=>{H.scare();say('Adrenaline is on its way. The jump comes in a second or two, then it takes half a minute to come back down.')};
const setCaf=on=>{H.coffee(on?3:0);$('#caf').setAttribute('aria-pressed',on);say(on?'Three coffees. Watch the top number climb about 8 points. The pulse barely moves, which surprises most people.':'')};
$('#run').onclick=()=>setRun(H.G.exT===0);$('#boo').onclick=scare;$('#caf').onclick=()=>setCaf(H.G.cafT===0);
const setCut=on=>{S.cut=on?1:0;$('#cut').setAttribute('aria-pressed',on);$('#cutbar').hidden=!on;S.spin=on||still?0:.035;if(on){cutSay();faceCut()}else azT=null};
const cutSay=()=>{let t=DEEP[0][1];for(const[k,s]of DEEP)if(S.depth>=k-.001)t=s;$('#cutsay').textContent=t};
$('#cut').onclick=()=>setCut(S.cut<=0);$('#depth').oninput=e=>{S.depth=+e.target.value/100;cutSay()};
$('#turn').onclick=()=>{S.cutA+=Math.PI/2;cutSay();faceCut()};
$('#blood').onclick=()=>{S.blood=!S.blood;$('#blood').setAttribute('aria-pressed',S.blood)};
$('#slow').onclick=()=>{S.slow=S.slow<1?1:.2;$('#slow').setAttribute('aria-pressed',S.slow<1);$('#slow').textContent=S.slow<1?'Normal speed':'Slow motion';say(S.slow<1?'One fifth speed. Watch the spark cross the muscle before the squeeze follows it.':'')};
$('#volt').onclick=()=>{S.volt=!S.volt;$('#volt').setAttribute('aria-pressed',S.volt);if(!S.volt){glowBuf.fill(0);R.spark(glowBuf)}};
$('#snd').onclick=()=>{if(!snd)snd=Sound();const on=snd.toggle();$('#snd').setAttribute('aria-pressed',on)};
$('#how').onclick=()=>$('#about').showModal();$('#x').onclick=()=>$('#about').close();$('#about').addEventListener('click',e=>{if(e.target===$('#about'))$('#about').close()});
/* turning, zooming, and poking the muscle */
const P=new Map();let drag=null,pinch=0,moved=0;
const ray=(x,y)=>{const V=view(),a=cv.clientWidth/cv.clientHeight,t=Math.tan(S.fov/2);const nx=(x/cv.clientWidth*2-1)*t*a,ny=-(y/cv.clientHeight*2-1)*t;const f=norm(sub(tgt(),V.e)),r=norm(cross(f,[0,1,0])),u=cross(r,f);return{o:V.e,d:norm(add(add(mul(r,nx),mul(u,ny)),f))}};
const hit=(x,y)=>{const{o,d}=ray(x,y);let t=4;for(let i=0;i<110;i++){const p=add(o,mul(d,t));if(S.cut>0){const{n,dd}=0,c=cutPlane();if(dot(p,c.n)-c.d>0){t+=.25;continue}}const q=wallAt(m,p);if(q<.004)return p;t+=Math.max(q*.85,.035);if(t>80)break}return null};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);moved=0;if(P.size===2){const[a,b]=[...P.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);drag='zoom'}else drag='look';document.body.classList.add('drag')});
cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const[x0,y0]=P.get(e.pointerId),dx=e.clientX-x0,dy=e.clientY-y0;P.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
 if(drag==='zoom'&&P.size===2){const[a,b]=[...P.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);zoom(pinch/q);pinch=q;return}
 if(drag==='look'){azT=null;S.az-=dx*.006;S.el=clamp(S.el+dy*.005,-1.35,1.35)}});
const lift=e=>{if(!P.delete(e.pointerId))return;if(drag==='look'&&moved<7&&e.type==='pointerup'){const p=hit(e.clientX,e.clientY);if(p){const r=H.poke(p);if(r){poked=H.S.t;say(r.ready?(r.top?'You set off the top chambers early. The wiring below only lets so many through.':'A cell fired where you touched. The wave is spreading from your finger.'):'That patch has just fired. It can’t fire again yet, and that is the one thing that keeps a heart from running away with itself.')}}}
 if(P.size===0){drag=null;document.body.classList.remove('drag')}};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);
const zoom=k=>{S.r=clamp(S.r*k,13,70)};cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-80,80)*.0015))},{passive:false});
addEventListener('keydown',e=>{if($('#about').open||/INPUT/.test(document.activeElement?.tagName))return;const k=e.key;
 if(k===' '){e.preventDefault();setRun(H.G.exT===0)}else if(k==='b'||k==='B')scare();else if(k==='ArrowLeft')S.az-=.1;else if(k==='ArrowRight')S.az+=.1;else if(k==='ArrowUp')S.el=clamp(S.el+.08,-1.35,1.35);else if(k==='ArrowDown')S.el=clamp(S.el-.08,-1.35,1.35);else if(k==='+'||k==='=')zoom(.9);else if(k==='-')zoom(1.1)});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});
const K=window.__heart={dbg:{},S,B,aim:(a,e)=>{azT=a;elT=e},hold:()=>{azT=null},get H(){return H},get m(){return m},R,step,frame,ready:false,say,setRun,scare,setCaf,setCut,poke:p=>H.poke(p),hit,view,sound:s=>{snd=s},get snd(){return snd},get blood(){return blood},get glow(){return glowBuf},valves,get scale(){return scale},TR};
start().catch(e=>{console.error(e);$('#load').innerHTML='<p>Could not build the heart: '+e.message+'</p>'})}}
