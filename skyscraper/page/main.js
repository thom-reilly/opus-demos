'use strict';
const $=q=>document.querySelector(q),QS=new URLSearchParams(location.search),REC=QS.has('rec');
const END=1427;
const STAGES=[
{t:'Clear the lot',b:'Clear the lot',d:0,s:4.5,x:'It starts as a parking lot. The cars leave, a fence goes up, and steel posts get driven in around the edge so the street can’t cave in.'},
{t:'Dig down to rock',b:'Dig',d:11,s:10,x:'Sixty-five feet down, first through dirt, then solid rock. The dots on the walls are cables drilled sideways into the ground. They hold the walls back.'},
{t:'Lay the steel mat',b:'Lay the rebar',d:149,s:8,x:'Rods tie the base to the rock. Then crews lay two layers of steel bars by hand, 9 feet deep in all. The real thing is packed tighter than this.'},
{t:'Pour for 27 hours',b:'Pour the base',d:189.4,s:10,x:'The base has to set as one piece, so the trucks can’t stop coming. One Vanderbilt in New York did its big pour in 27 hours straight. This one takes about 1,300 truckloads.'},
{t:'Climb out of the hole',b:'Build the basement',d:192.6,s:9,x:'Basement walls and floors now hold back the ground, so the cables aren’t needed. Two cranes go up beside the hole. They’ll climb with the tower.'},
{t:'Steel goes first',b:'Raise the steel',d:318,s:10,x:'Columns come two floors long. Ironworkers stand them up, bolt in the beams and move up. It’s about eight days a floor here. 7 World Trade Center did one every four.'},
{t:'Everyone chases the steel',b:'Keep climbing',d:480,s:10,x:'Bare steel on top. Under it metal deck, then wet concrete. The concrete core follows about 10 floors down, then gray fireproofing. Each crew moves into the floor the last one just left.'},
{t:'Hang the glass',b:'Hang the glass',d:640,s:10,x:'Panels show up finished, glass and all, and hang from the edge of each floor. The open strip up the east side is for the outside elevator. It closes last.'},
{t:'Set the last beam',b:'Top it out',d:800,s:12,x:'Topping out. The last beam goes up painted white with a flag and a small evergreen on it. That’s a real ironworker tradition.'},
{t:'Crown, spire and a giant weight',b:'Add the crown',d:880,s:11,x:'The spire takes it to 1,312 feet. Behind the crown glass hangs a 500 ton weight on cables. When wind pushes the tower one way, the weight lags behind and pulls it back. Slice it open to see it.'},
{t:'Send the cranes home',b:'Take the cranes down',d:1056,s:9,x:'Each crane lowers itself the way it went up, one section at a time. The outside elevator comes off and the last strip of glass goes in.'},
{t:'Turn the lights on',b:'Turn the lights on',d:1196,s:13,x:'Walls, wiring, desks, people. Each floor lights up as it’s finished. One Vanderbilt took 1,427 days from groundbreaking to opening, so this one does too.'}];
const NS=STAGES.length,dayAt=s=>{const i=Math.min(NS-1,Math.floor(s)),u=s-i,a=STAGES[i].d,b=i+1<NS?STAGES[i+1].d:END;return mix(a,b,u)};
/* clock time along the build: several real sunrises and sunsets, chosen for each stage */
const TOD=[[0,8.2],[1,9.0],[2,10.6],[2.7,12.6],[2.92,17.8],[3.12,20.6],[3.75,28.5],[4,30.7],[4.5,32.4],[5,33.6],[5.9,40.6],[6.45,42.9],[7,53.9],[7.25,54.9],[8,60.5],[8.8,65.35],[9,65.7],[9.22,66.1],[9.42,78.6],[10,82],[11,89.2],[11.4,90.1],[12,90.42]];
const CAM=[/* s, target xyz, yaw, pitch, distance */
[0,[0,2,0,.62,.50,150]],[1,[0,-4,0,.80,.62,125]],[1.5,[-4,-10,0,.45,.62,92]],[2,[0,-14,0,.95,.55,88]],[2.6,[0,-17,2,1.2,.86,66]],[3,[0,-15,0,1.0,.55,98]],[3.5,[0,-10,2,.72,.62,118]],[4,[0,-8,0,.55,.55,118]],[4.6,[0,4,0,.80,.42,135]],[5,[0,18,0,.95,.26,150]],[5.6,[0,62,0,.70,.13,205]],[6,[0,104,0,.55,.10,190]],[6.6,[0,145,0,.98,.10,185]],[7,[0,172,0,1.2,.13,330]],[7.5,[0,185,0,1.0,.05,300]],[8,[0,250,0,.72,.10,210]],[8.55,[-2,322,0,.62,.17,105]],[8.85,[0,331,2,.95,.10,72]],[9,[0,334,0,1.1,.12,96]],[9.5,[0,348,0,1.42,.06,150]],[10,[0,330,0,.95,.02,300]],[10.5,[0,235,0,.8,.10,430]],[11,[0,196,0,1.02,.07,590]],[11.45,[0,200,0,1.12,.05,575]],[12,[0,206,0,1.22,.075,610]]];
const cv=$('#c');let R;try{R=Renderer(cv)}catch(e){console.error(e)}
if(!R){document.body.classList.add('nogl')}else(async()=>{
let s=+(QS.get('s')||0),target=s,playing=false,all=false,T=+(QS.get('T')||20),last=0,sunMode='auto',view=QS.get('v')||'auto',slice=QS.has('slice'),snd=null,hud=true;
let off={yaw:+(QS.get('yaw')||0),pit:+(QS.get('pit')||0),zoom:+(QS.get('zoom')||1)},vel={y:0,p:0},spin=0;const cam={};let blend=null;
const mobile=matchMedia('(pointer:coarse)').matches;let q=mobile?0:1,scale=+(QS.get('scale')||1);
/* cranes: one lift every half minute, more when the days fly by */
const cranes=(day)=>TOWER.CR.map((c,i)=>{const y=TOWER.craneTop(c,day);const on=y>30&&day<c.down[0]&&day>256;let ph=day*.045+T*.026+i*.5;const tb=i===0&&day>846&&day<884;let u=fract(ph);if(tb)u=keys([[846,.06],[858,.36],[869,.50],[873.5,.585],[876,.62],[884,.95]],day);
 const pick=i===0?-1.57:-.12,k=Math.floor(ph),put=(i===0?-.12:-1.45)+(tb?0:(hash(k*3+i)-.5)*.5);const sw=sstep(.30,.50,u)*(1-sstep(.70,.88,u));const a=y>=0&&!on?.6+i:mix(pick,put,sw)+Math.sin(T*.05+i)*.015;const lp=.84,lt=tb?1.05:mix(.95,1.18,hash(k*7+i));const luff=on?mix(lp,lt,sw):1.36;
 const base=M.mul(M.tr(c.x,Math.max(y,0),c.z),M.rotY(a)),jib=M.mul(base,M.mul(M.tr(2.2,1.6,0),M.rotZ(luff))),tip=M.pt(jib,[49.6,-.8,0]);const work=TOWER.yF(Math.min(TOWER.F,TOWER.steelTop(day)))+(day>880?12:0);const hy=mix(5,Math.min(tip[1]-9,work+16),sstep(.03,.33,u)*(1-sstep(.84,.995,u)))-(tb?mix(0,15.2,sstep(.5,.59,u))*(1-sstep(.62,.66,u)):11*sstep(.50,.58,u)*(1-sstep(.62,.68,u)));
 return{on,tip,hook:V(tip[0],hy,tip[2]),load:u<.60&&u>.015,last:tb,spin:tb?mix(1.1,1.5708,sstep(.40,.5,u))*1-1.5708+Math.PI/2*1:a+Math.sin(T*.3+i)*.25+1.2,base,jib,y}});
const sunAt=h=>{const a=(h-6)/12*Math.PI;return norm(V(Math.cos(a),Math.sin(a)*.80,Math.sin(a)*.52+.20))};
function state(dt){const day=dayAt(s);let tod=((keys(TOD,s,false)%24)+24)%24;if(sunMode==='day')tod=10.4;if(sunMode==='sunset')tod=17.72;if(sunMode==='night')tod=20.6;
 if(cam.tod===undefined||REC)cam.tod=tod;else{let d=tod-cam.tod;if(d>12)d-=24;if(d<-12)d+=24;cam.tod=((cam.tod+d*(1-Math.exp(-dt*(playing?14:3.5))))+24)%24}tod=cam.tod;
 const cr=cranes(day),W=cv.clientWidth||innerWidth,H=cv.clientHeight||innerHeight,asp=W/H,port=asp<.8;
 let k=keys(CAM,s,false);k=k.slice();k[3]+=spin;let fov=port?.98:.72;const topF=Math.max(0,TOWER.steelTop(day)),yT=TOWER.yF(topF);let eye,at,foc,dist;
 if(slice&&view==='auto'){k[3]=.30+Math.sin(spin)*.1;k[4]=Math.min(k[4],.16);if(s>3)k[5]*=mix(1,.8,sstep(5,8,s))}
 if(view==='sky'){k=[0,150,0,k[3]*.4+.85,.10,1500];}
 if(view==='auto'||view==='sky'){const d=k[5]*off.zoom*(port?1.18:1),y=k[3]+off.yaw,p=clamp(k[4]+off.pit,-.25,1.5);at=V(k[0],k[1],k[2]);if(port)at[1]-=d*.13*0;foc=at;dist=d;eye=add(at,V(Math.sin(y)*Math.cos(p)*d,Math.sin(p)*d,Math.cos(y)*Math.cos(p)*d));if(eye[1]<1.8)eye[1]=1.8+Math.max(0,(eye[1]-1.8))*.0}
 else{let y0,p0;if(view==='street'){eye=V(58,1.75,57);const ty=clamp(yT*.62,3,205);y0=Math.atan2(-58,-57);p0=Math.atan2(ty,81)*.92;fov=port?1.25:1.05}
  else if(view==='deck'){const f=day<300?-1:Math.min(day>880?73:Math.max(1,Math.floor((day-304)/8)),73),yy=day<192?1.75:day<300?1.75:TOWER.yF(f)+1.75,a=TOWER.half(f);eye=day<300?V(36.2,3.2,8):V(a-5.5,yy,a-4.2);y0=day<300?-1.9:-1.62;p0=day<300?-.42:-.02;fov=port?1.25:1.1}
  else{const c=cr[0];if(c.y>10){eye=M.pt(c.base,[3.5,2.9,2.3]);const l=add(c.hook,V(0,2,0)),d=sub(add(mul(l,.6),mul(V(0,yT,0),.4)),eye);y0=Math.atan2(d[0],d[2]);p0=clamp(Math.atan2(d[1],Math.hypot(d[0],d[2])),-1.15,.2);fov=port?1.3:1.15}else{eye=V(-27,40,30);y0=2.4;p0=-.8}}
  const y=y0-off.yaw,p=clamp(p0-off.pit,-1.5,1.5);const d=V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p));fov*=clamp(off.zoom,.35,1.3);at=add(eye,d);dist=view==='street'?150:60;foc=add(eye,mul(d,dist*.55));foc[1]=Math.max(foc[1],0)}
 if(blend){blend.t+=dt/1.6;const e=sstep(0,1,blend.t);if(blend.t<1){eye=mix3(blend.eye,eye,e);const D=norm(sub(at,eye)),D0=blend.dir;const m=norm(mix3(D0,D,e));at=add(eye,m);fov=mix(blend.fov,fov,e)}else blend=null}
 cam.eye=eye;cam.dir=norm(sub(at,eye));cam.fov=fov;
 /* leave room for the card at the bottom */
 const near=clamp(dist*.012,.25,3),Pj=M.persp(fov,asp,near,24000);const lift=view==='auto'||view==='sky'?(port?.20:.10):0;Pj[9]=-lift*1;const VP=M.mul(Pj,M.look(eye,at,[0,1,0]));
 const wind=Math.sin(T*.55)*.5+Math.sin(T*.23)*.3;const G=new Float32Array(128);const I=M.id();[I,cr[0].base,cr[0].jib,cr[1].base,cr[1].jib,I,I,M.tr(-Math.sin(T*.55-1.3)*.55,0,Math.cos(T*.4)*.12)].forEach((m,i)=>G.set(m,i*16));
 return{day,tod,sun:sunAt(tod),T,G,sway:wind*.16*sstep(500,900,day),eye,focus:foc,dist,VP,Pj,slice,dyn:dynamic(day,T,eye,cr),dig:digQ(day),level:Math.max(-19.9,lvl(day)),set:sstep(191.3,215,day),work:sstep(112,124,day)*(1-sstep(300,318,day)),fog:mix(1.05e-4,1.5e-4,sstep(6.6,7,s)*(1-sstep(7.4,7.8,s))),cloud:1,bank:keys([[6.75,0],[7.0,.95],[7.22,.9],[7.55,0]],s)*(sunMode==='auto'?1:0),vol:[8,18,26][q],expo:1,steady:!playing}}
/* text and controls */
const el={t:$('#st'),x:$('#sx'),n:$('#sn'),go:$('#go'),sl:$('#sl'),day:$('#d1'),ht:$('#d2'),st:$('#d3'),cc:$('#d4')};let shown=-1;
const ticks=$('#ticks');STAGES.forEach((g,i)=>{const b=document.createElement('button');b.type='button';b.style.left=i/NS*100+'%';b.setAttribute('aria-label',`Step ${i+1}: ${g.t}`);b.dataset.track='step-'+(i+1);b.onclick=()=>{glide(i+.999>NS?NS:i+.02)};ticks.append(b)});
const nf=n=>Math.round(n).toLocaleString('en-US');
const tr=[['steel','Steel'],['floor','Floors'],['core','Core'],['skin','Glass']].map(([k,n])=>{const e=document.createElement('div');e.className='mk '+k;e.innerHTML=`<i></i><span>${n} <b></b></span>`;$('#rule').append(e);return{e,b:e.querySelector('b'),k}});
function ui(S){const i=Math.min(NS-1,Math.floor(s+1e-6)),g=STAGES[i],done=s>=NS-1e-6;if(i!==shown){shown=i;el.n.textContent=`Step ${i+1} of ${NS}`;el.t.textContent=g.t;el.x.textContent=g.x;[...ticks.children].forEach((b,j)=>b.classList.toggle('on',j<=i))}
 const nx=Math.abs(s-Math.round(s))<1e-4?Math.round(s):Math.ceil(s);const lb=playing?'Pause':done?'Build it again':STAGES[Math.min(NS-1,Math.floor(s+1e-6))].b;if(el.go.textContent!==lb)el.go.textContent=lb;
 if(document.activeElement!==el.sl||playing)el.sl.value=s;el.sl.style.setProperty('--p',s/NS*100+'%');el.sl.setAttribute('aria-valuetext',`Day ${nf(S.day)}, ${g.t}`);
 const d=S.day,st=TOWER.steelTop(d);const fl=(fn,o)=>{let f=0;while(f<73&&fn(f)+o<=d)f++;return f};const crown=sstep(876,965,d)*(TOWER.TOP-TOWER.ROOF);const h=d<291?0:TOWER.yF(st)+crown;
 el.day.textContent=nf(Math.max(1,d));el.ht.textContent=d<291?(d<12?'0':'-'+nf(20*3.281*Math.min(1,d<148?digQ(d):d<192?1-.145*clamp((d-190)/1.1):mix(.855,0,clamp((d-200)/85)))) ):nf(h*3.281);el.st.textContent=nf(TOWER.steel(d));el.cc.textContent=nf(d<191.2&&d>190?66*54*2.9*1.308*clamp((d-190)/1.125):TOWER.conc(d));
 const v={steel:st,floor:Math.min(73,fl(f=>TOWER.D.slab(f+1),4)),core:fl(TOWER.D.core,4),skin:fl(TOWER.D.skin,9)};const H=$('#rule').clientHeight;let lastY=-1e9;for(const m of tr){const f=v[m.k];let y=TOWER.yF(f)/TOWER.ROOF*H;m.b.textContent=Math.floor(Math.min(f,73));m.y=y}for(let j=tr.length-1;j>=0;j--){tr[j].ly=Math.max(tr[j].y,lastY+19);lastY=tr[j].ly}for(const m of tr){m.e.style.transform=`translateY(${-m.y}px)`;m.e.lastElementChild.style.transform=`translateY(${-(m.ly-m.y)-0}px)`}$('#rule').classList.toggle('on',d>300&&d<1062)}
let glideTo=null;const glide=x=>{glideTo=clamp(x,0,NS);playing=false;all=false;relax=true};let relax=false;
const start=()=>{if(playing){playing=false;all=false;return}if(s>=NS-1e-4){s=0}glideTo=null;target=Math.min(NS,Math.floor(s+1e-4)+1);playing=true;relax=true;document.body.classList.add('used');snd&&snd.kick()};
el.go.onclick=start;$('#all').onclick=()=>{if(playing&&all){playing=false;all=false}else{if(s>=NS-1e-4)s=0;glideTo=null;all=true;target=NS;playing=true;relax=true;document.body.classList.add('used')}};
el.sl.max=NS;el.sl.oninput=()=>{playing=false;all=false;glideTo=+el.sl.value;document.body.classList.add('used')};
const from=()=>{blend={t:0,eye:cam.eye,dir:cam.dir,fov:cam.fov}};
const setV=v=>{from();view=v;off={yaw:0,pit:0,zoom:1};document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))};document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>setV(b.dataset.v));
const setS=m=>{sunMode=m;document.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===m))};document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>setS(b.dataset.s));
$('#cut').onclick=()=>{slice=!slice;$('#cut').setAttribute('aria-pressed',slice);from();if(slice&&view!=='auto')setV('auto');off={yaw:0,pit:0,zoom:1}};
$('#snd').onclick=()=>{if(!snd)snd=Sound();const on=snd.toggle();$('#snd').setAttribute('aria-pressed',on)};$('#how').onclick=()=>$('#about').showModal();$('#x').onclick=()=>$('#about').close();$('#about').onclick=e=>{if(e.target.id==='about')e.target.close()};
/* look around */
const pt=new Map();let pin=0;cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);relax=false;document.body.classList.add('drag')};
cv.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);const k=2.6/Math.min(innerWidth,innerHeight)*(view==='auto'||view==='sky'?1:.6);if(pt.size===1){off.yaw-=dx*k;off.pit+=dy*k;vel={y:-dx*k,p:dy*k}}else{const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)off.zoom=clamp(off.zoom*pin/d,.2,5);pin=d}};
const upP=e=>{pt.delete(e.pointerId);pin=0;if(!pt.size)document.body.classList.remove('drag')};cv.onpointerup=cv.onpointercancel=upP;cv.addEventListener('wheel',e=>{e.preventDefault();off.zoom=clamp(off.zoom*Math.exp(e.deltaY*.0011),.2,5);relax=false},{passive:false});
addEventListener('keydown',e=>{if($('#about').open||/INPUT/.test(e.target.tagName)&&e.key!==' ')return;if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();start()}const m={ArrowLeft:[-.08,0],ArrowRight:[.08,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]}[e.key];if(m&&e.target===cv){e.preventDefault();off.yaw+=m[0];off.pit+=m[1]}if(e.key==='+'||e.key==='=')off.zoom=clamp(off.zoom*.9,.2,5);if(e.key==='-')off.zoom=clamp(off.zoom*1.1,.2,5);if(e.key==='h')document.body.classList.toggle('bare')});
function step(dt){if(playing){const i=Math.min(NS-1,Math.floor(s+1e-6));const r=dt/STAGES[i].s;const left=target-s;let v=r;if(!all)v*=clamp(left*7,.12,1)*1.12;s=Math.min(target,s+v);if(target-s<.0015){s=target;playing=false;all=false;snd&&snd.ding()}}
 else if(glideTo!==null){s+=(glideTo-s)*(1-Math.exp(-dt*9));if(Math.abs(glideTo-s)<.0008){s=glideTo;glideTo=null}}
 if(!pt.size){off.yaw+=vel.y;off.pit+=vel.p;const f=Math.exp(-dt*6);vel.y*=f;vel.p*=f}else{vel.y*=.5;vel.p*=.5}if(relax&&playing){const f=Math.exp(-dt*1.4);off.yaw*=f;off.pit*=f;off.zoom=1+(off.zoom-1)*f}
 off.pit=clamp(off.pit,-1.5,1.6)}
/* keep it smooth: drop resolution first, then light steps */
let acc=0,cnt=0,slow=0;const fit=()=>{const dpr=Math.min(devicePixelRatio||1,2),w=cv.clientWidth,h=cv.clientHeight;const cap=(mobile?1.5e6:3.1e6)*scale;let k=dpr;if(w*h*k*k>cap)k=Math.sqrt(cap/(w*h));const a=Math.max(2,Math.round(w*k)),b=Math.max(2,Math.round(h*k));if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}R.resize(a,b,4)};
function frame(t){carFar=q?2600:800;const dt=Math.min(.1,(t-last)/1000||.016);last=t;if(!document.hidden){T+=dt;step(dt);fit();const S=state(dt);R.draw(S);ui(S);snd&&snd.update(S,playing,s);
  if(t>4000&&!REC){acc+=dt;cnt++;if(cnt===50){const a=acc/cnt;if(a>.0235&&scale>.3){scale*=.78}else if(a>.0235&&q>0)q--;acc=cnt=0}}}
 requestAnimationFrame(frame)}
window.__sky={at(x,t,o={}){s=x;T=t;playing=false;glideTo=null;if(o.view)view=o.view;if(o.slice!==undefined)slice=o.slice;if(o.sun)sunMode=o.sun;if(o.off)off=o.off;if(o.q!==undefined)q=o.q;if(o.w){cv.style.width=o.w+'px';cv.style.height=o.h+'px';cv.width=o.w*(o.k||1);cv.height=o.h*(o.k||1);R.resize(cv.width,cv.height,4)}else fit();cam.tod=undefined;blend=null;shown=-1;const S=state(0);R.draw(S);ui(S);return S.day},draw(){const S=state(0);R.draw(S)},info(){const S=state(0);return{day:S.day,tod:S.tod,eye:S.eye}},gl:R.gl,END:NS,get s(){return s},stats:()=>({scale,q,size:R.size()})};
document.body.classList.add('ready');if(REC)return;requestAnimationFrame(frame)})();
