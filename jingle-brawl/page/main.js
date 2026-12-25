'use strict';
const $=s=>document.querySelector(s),qs=new URLSearchParams(location.search),REC=qs.has('rec'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=$('#c'),R=(()=>{try{return Renderer(cv,Prim.list())}catch(e){console.error(e);return null}})();
if(!R)document.body.classList.add('nogl');else(()=>{
const art=Artist(R);art.scenery();const phone=matchMedia('(pointer:coarse)').matches,body=document.body;
const store={get(){try{return JSON.parse(localStorage.getItem('jingle-brawl'))||{}}catch(e){return{}}},set(o){try{localStorage.setItem('jingle-brawl',JSON.stringify({...store.get(),...o}))}catch(e){}}};
let saved=store.get(),want=saved.mute!==true,snd=null,paused=false,t=0,shake=0,flash=0,flare=0,kick=0,zoom=0,dim=0,hurt=0;
/* ---------- moods: dusk, deep night, green night, Christmas morning ---------- */
const MOODS=[
 {s0:[.012,.028,.10],s1:[.05,.055,.17],s2:[.34,.15,.16],a0:[.10,.95,.55],a1:[.45,.18,.85],sun:[.20,.07,.03],fog:[.075,.060,.120],key:[-.55,.85,.75],keyc:[.62,.72,1.05],as:[.13,.17,.32],ag:[.09,.08,.15],aur:.42,star:.9,tint:[1,1,1]},
 {s0:[.006,.018,.07],s1:[.014,.040,.13],s2:[.04,.10,.20],a0:[.05,.95,.62],a1:[.20,.35,1.0],sun:[0,0,0],fog:[.020,.040,.085],key:[-.55,.85,.75],keyc:[.55,.72,1.10],as:[.10,.16,.31],ag:[.05,.08,.14],aur:.62,star:1.1,tint:[1,1,1]},
 {s0:[.020,.012,.075],s1:[.055,.022,.13],s2:[.16,.05,.19],a0:[.95,.20,.55],a1:[.30,.25,1.0],sun:[.02,0,.04],fog:[.055,.030,.095],key:[-.55,.85,.75],keyc:[.70,.66,1.10],as:[.16,.14,.32],ag:[.09,.06,.14],aur:.62,star:1.1,tint:[1,1,1]},
 {s0:[.07,.17,.40],s1:[.36,.30,.46],s2:[1.05,.46,.22],a0:[.6,.8,.5],a1:[.9,.5,.7],sun:[1.1,.52,.18],fog:[.42,.27,.27],key:[.35,.55,-.45],keyc:[1.15,.80,.55],as:[.22,.25,.38],ag:[.16,.12,.13],aur:.12,star:.1,tint:[1.02,1,.98]}];
const moodAt=n=>n<1?0:n<=4?(n-1)/6:n<=8?.75+(n-5)*.12:n<=11?1.5+(n-9)*.25:n===12?2.35:n===13?3:((n-13)%8)/4*1;
let mood=0;const look=()=>{const i=Math.min(MOODS.length-2,mood|0),k=clamp(mood-i),a=MOODS[i],b=MOODS[i+1],o={};for(const q in a)o[q]=Array.isArray(a[q])?mix3(a[q],b[q],k):mix(a[q],b[q],k);return o};
/* ---------- the screen ---------- */
let vw=1,vh=1,scale=+qs.get('scale')||1,dirty=true,safe=0,cam;const layout=()=>{vw=innerWidth;vh=innerHeight;dirty=true;safe=parseFloat(getComputedStyle(body).paddingTop)||0};
const fit=()=>{dirty=false;const d=Math.min(devicePixelRatio||1,2)*scale,px=vw*vh*d*d,cap=Math.min(1,Math.sqrt((phone?1.15e6:2.6e6)/px));R.size(Math.max(2,Math.round(vw*d*cap)),Math.max(2,Math.round(vh*d*cap)))};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));
const C0={y:3.75,ty:4.35,x:0,dist:13.4};let orbit=0,orbitTo=0,lift=0;
function camera(){const a=vw/vh,wide=clamp((a-.6)/.9),fov=2*Math.atan(clamp(.232/a,.375,.62))*(1-zoom*.20),sh=calm?0:shake,big=G.key==='tree'||G.key==='house'||G.key==='wall'||G.key==='chimney'?1:0;lift+=(big-lift)*.05;
 const an=orbit+Math.sin(t*.23)*.035,D=C0.dist+lift*.9-kick*.25,f=focus,ty=mix(C0.ty+lift*.55,f[1]*.5+C0.ty*.5,zoom),tx=f[0]*.35*zoom,eye=[Math.sin(an)*D+Math.sin(t*47)*sh*.06,C0.y+Math.sin(t*.31)*.08+Math.sin(t*53+1)*sh*.06,Math.cos(an)*D],T=[tx+Math.sin(t*41+2)*sh*.05,ty,0];
 const V=M.look(eye,T,[Math.sin(t*37)*sh*.006,1,0]),P=M.persp(fov,a,.3,190),VP=M.mul(P,V),rt=[V[0],V[4],V[8]],up=[V[1],V[5],V[9]],fw=[-V[2],-V[6],-V[10]],th=Math.tan(fov/2);
 return{eye,fwd:fw,VP,IV:M.inv(VP),rt,up,th,a,px(p){const d=sub(p,eye),z=dot(d,fw);return[(dot(d,rt)/(z*th*a)*.5+.5)*vw,(.5-dot(d,up)/(z*th)*.5)*vh,z]},ray(x,y){return norm(add(add(fw,mul(rt,(x/vw*2-1)*th*a)),mul(up,(1-y/vh*2)*th)))},at(u,v,d){return add(eye,add(mul(fw,d),add(mul(rt,u*th*a*d),mul(up,v*th*d))))}}}
let focus=[0,4,0];
/* ---------- little lights, snow and rings ---------- */
const parts=[],rings=[],pulses=[],bolts=[],splats=[];const rnd=Math.random;
const glow=(x,y,z,c,o={})=>{if(parts.length<620)parts.push({x,y,z,vx:0,vy:0,vz:0,g:0,d:0,t:0,T:1,s:.2,e:0,a:1,k:0,r:0,w:0,c,...o})};
const sprinkle=(x,y,z,c,n,v,o={})=>{for(let i=0;i<n;i++){const a=rnd()*6.283,b=Math.acos(rnd()*2-1),q=v*(.35+rnd()*.75);glow(x,y,z,c,{vx:Math.sin(b)*Math.cos(a)*q,vy:Math.cos(b)*q+(o.up||0),vz:Math.sin(b)*Math.sin(a)*q,g:o.g??6,d:o.d??1.2,T:(o.T||.8)*(.6+rnd()*.7),s:(o.s||.12)*(.6+rnd()*.8),k:o.k??0,r:rnd()*6,w:(rnd()-.5)*8})}};
const powder=(x,y,z,n,v,s=.5)=>{for(let i=0;i<n;i++){const a=rnd()*6.283,b=Math.acos(rnd()*2-1),q=v*(.2+rnd());glow(x,y,z,[.75,.85,1],{vx:Math.sin(b)*Math.cos(a)*q,vy:Math.cos(b)*q+.6,vz:Math.sin(b)*Math.sin(a)*q+.5,g:2.6,d:3,T:.35+rnd()*.5,s:s*(.35+rnd()*.6),e:.9,a:.34,k:1,r:rnd()*6,w:(rnd()-.5)*2})}};
/* every pitch has a colour; the same colour shows in the ice, in the light that flies up, and in the sky */
const HUES=['#ff3a5e','#ff6a2a','#ffb01e','#e8e03a','#7ee83a','#22e07a','#1fe0c0','#28b4ff','#4a78ff','#8a5cff','#d050ff','#ff4ac0'].map(hx),hue=m=>HUES[(m*7)%12];
/* ---------- the carol: notes land on a steady beat, so any collapse comes out as music ---------- */
const TUNES=['bells','deck','wish','tree'],STEP=.1;let tune=SONGS.bells.all,ni=0,beat=0,nextAt=0,nq=[],lastC='C';const clock=()=>snd&&snd.ctx.state==='running'?snd.ctx.currentTime:rt;let rt=0;
const note=(x,y,z,lamp)=>{const n=tune[ni++%tune.length];nq.push({n,x,y,z,lamp})};
function music(){const now=clock();if(nextAt<now-.3||nextAt>now+1)nextAt=now+.03;while(nextAt<now+.06){const at=nextAt,k=G.chain;if(beat%4===0&&snd&&(G.mode==='play'||G.mode==='pick'||G.mode==='fever'))snd.beat(at,beat/4,lastC,k);const m=nq.length>14?2:1;for(let j=0;j<m&&nq.length;j++){const q=nq.shift();lastC=q.n.c;if(snd)snd.note(at+j*STEP/2,q.n,k);later.push({at:at+j*STEP/2,q})}beat++;nextAt+=STEP}
 for(let i=later.length-1;i>=0;i--)if(later[i].at<=now||later[i].at>now+2){const{q}=later.splice(i,1)[0];sing(q)}}
const later=[];function sing(q){const c=hue(q.n.m),k=q.lamp?1.5:1;rings.push({x:q.x,z:q.z,t:0,s:1.25*k,c:mul(c,1.2)});pulses.push({a:clamp(q.x*.05+(rnd()-.5)*.42,-.6,.6),t:0,k0:.85*k,k:0,c});for(let i=0;i<(q.lamp?5:2);i++)glow(q.x+(rnd()-.5)*.4,.3,q.z+(rnd()-.5)*.4,mul(c,2.4),{vx:(rnd()-.5)*2.4,vy:7+rnd()*5,vz:-3-rnd()*4,g:-7,d:.4,T:1.5+rnd()*.6,s:.17+rnd()*.12,tr:1})}
/* ---------- words on the screen ---------- */
const show=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt},pops=$('#pops');function pop(p,txt,cls=''){const s=Array.isArray(p)?cam.px(p):p;if(pops.childElementCount>7)pops.firstChild.remove();const e=document.createElement('div');e.className='pop '+cls;e.textContent=txt;e.style.left=clamp(s[0],54,vw-54)+'px';e.style.top=clamp(s[1],150,vh-120)+'px';pops.append(e);setTimeout(()=>e.remove(),1000)}
let ce=0;const cheer=(a,b='',cls='')=>{const c=$('#cheer');c.className='';void c.offsetWidth;c.replaceChildren(Object.assign(document.createElement('b'),{textContent:a}),Object.assign(document.createElement('span'),{textContent:b}));c.className='on '+cls};
let tipK='';const tip=(k,s)=>{if(tipK===k)return;tipK=k;const e=$('#tip');if(k){e.textContent=s;e.classList.add('on')}else e.classList.remove('on')};
const say=()=>{const s=G.snow-(G.hold&&G.mode==='play'?COST[G.hold.size]:0);show($('#snow b'),String(Math.max(0,s)));$('#snow').classList.toggle('low',G.mode==='play'&&G.snow<=2)};
function lights(){const e=$('#lights');if(e.childElementCount!==G.total)e.replaceChildren(...Array.from({length:G.total},()=>document.createElement('i')));[...e.children].forEach((x,i)=>x.className=i<G.total-G.lamps?'out':'');e.setAttribute('aria-label',G.lamps+' lights left')}
const count=(el,to,ms=900)=>{const s=performance.now();const f=n=>{const k=clamp((n-s)/ms);el.textContent=Math.round(to*(1-(1-k)**3)).toLocaleString('en-US');if(k<1)requestAnimationFrame(f)};REC?el.textContent=to.toLocaleString('en-US'):requestAnimationFrame(f)};
/* ---------- what the game tells us ---------- */
let intro=0,shown=0,kn=0,friendK=9;const played=()=>saved.runs>0;
const on={
 tower(d){intro=0;tune=SONGS[TUNES[(G.tower-1)%4]].all;ni=0;orbitTo=[0,.16,-.15,.10,-.12][G.tower%5];lights();show($('#num'),'Tower '+G.tower);if(G.mode!=='title'&&G.tower>1){cheer(d.name,d.big?'A big one':'','name');}if(G.tower>1)note(0,1,-2,1)},
 mode(m){body.dataset.s=m;if(m==='pick')orbitTo=0;say()},
 pack(n){if(snd)snd.pack(n);if(navigator.vibrate&&phone)try{navigator.vibrate(n*4)}catch(e){}},dry(){if(snd)snd.dry()},
 throw({size}){kick=.4+size*.14;if(snd)snd.toss(size>2)},
 hit(h){const s=h.size;powder(h.x,h.y,h.z+.2,5+s*3,2+s*.8,.26+s*.11);sprinkle(h.x,h.y,h.z+.2,[1.2,1.5,1.9],6+s*4,3+s*1.2,{s:.055,T:.7,g:8,up:1});if(snd)snd.splat(.35+s*.13,s>3);shake=Math.max(shake,s*.16);if(s>3)flare=Math.max(flare,.05)},
 puff(b){powder(b.x,Math.max(.1,b.y),b.z,b.why==='miss'?5:3+b.r*8,1.4,.25+b.r*.6)},
 bang(b){const k=b.small?.55:1;sprinkle(b.x,b.y,b.z,[3,1.5,.45],b.small?12:34,b.small?5:10,{s:.15*k+.04,T:.7,g:5});glow(b.x,b.y,b.z,[3.2,1.7,.7],{T:.22,s:2.6*k,e:3});powder(b.x,b.y,b.z,b.small?3:9,3,.9*k);rings.push({x:b.x,z:b.z,t:0,s:1.6*k,c:[1.5,.6,.15]});blasts.push({p:[b.x,b.y,b.z],t:0,k});shake=Math.max(shake,b.small?.4:1);flare=Math.max(flare,b.small?.04:.14);if(snd)snd.bang(!b.small)},
 knock(h){const n=performance.now();if(n-kn<38)return;kn=n;if(snd)snd.knock(h.v,h.a.m+h.b.m>2)},
 shatter(b){for(let i=0;i<14;i++)glow(b.x+(rnd()-.5)*b.hx*2,b.y+(rnd()-.5)*b.hy*2,b.z+(rnd()-.5)*b.hz*2,[1.1,1.7,2.1],{vx:(rnd()-.5)*5,vy:rnd()*4,vz:(rnd()-.2)*5,g:11,d:.4,T:.7+rnd()*.5,s:.10+rnd()*.13,k:2,r:rnd()*6,w:(rnd()-.5)*12});if(snd)snd.glass()},
 zap(z){bolts.push({...z,t:0,s:rnd()*99});sprinkle(...z.b,[1.6,2.2,3],10,4,{s:.1,T:.5});if(snd)snd.zap()},
 land({b,pts,chain,lamp}){note(b.x,0,b.z,lamp);if(lamp){sprinkle(b.x,.4,b.z,[3,1.9,.6],22,5.5,{s:.13,up:3,T:1});glow(b.x,.4,b.z,[3,1.8,.6],{T:.35,s:2.2,e:2});blasts.push({p:[b.x,.8,b.z],t:0,k:.6});lights();pop([b.x,1.2,b.z],'+'+pts,'warm')}
  if(chain>2){const e=$('#chain');show(e.firstChild,'×'+chain);e.className='on c'+(chain>=24?4:chain>=14?3:chain>=8?2:1);e.style.setProperty('--z',1+Math.min(1,chain/40));e.firstChild.style.animation='none';void e.offsetWidth;e.firstChild.style.animation=''}},
 chain({w,s}){cheer(w,s?'+'+s+' snow':'','c');if(snd)snd.power()},chainEnd(){$('#chain').className=''},
 gain({n,x,y,z}){pop([x,y+.8,z],'+'+n+' snow','snow')},
 elf(b){pop([b.x,1.6,b.z],'+1 snow','snow');if(snd)snd.thud()},bonk(b){if(snd)snd.yelp(.85+b.seed*.5)},
 wind(b){if(snd)snd.giggle(.9+b.seed*.4)},elfthrow(){if(snd)snd.lob()},block(q){powder(q.x,q.y,q.z,10,3,.5);pop([q.x,q.y,q.z],'Blocked! +1 snow','snow');if(snd)snd.splat(.6)},
 smack({hold,n}){splats.push({x:.5+(rnd()-.5)*.5,y:.55+rnd()*.2,s:.20,t:0});shake=1;hurt=1;if(snd)snd.ouch();cheer(hold?'It shrank!':'Hit!',hold?'Dodge by throwing first, or hit theirs in the air':n?'−1 snow':'','dull')},
 friend(){friendK=0;if(snd)snd.toss(false)},
 drama(){if(snd)snd.roll(1.0)},
 clear({one}){flare=.16;shake=.8;if(snd)snd.boomer();for(let i=0;i<7;i++)pulses.push({a:-.6+i*.2,t:-i*.13,k0:1.3,k:0,c:HUES[(i*5)%12]});sprinkle(0,TOP+1,0,[2.6,2,1],60,9,{T:1.5,s:.16,up:4});cheer(one?'One throw!':G.big?'Down it goes!':['Lights out!','Timber!','All down!','Joy to the world!'][G.tower%4],one?'+2 snow':'','big')},
 fever(){shake=1.4;if(snd)snd.bang(1);for(let i=0;i<26;i++)glow((rnd()-.5)*5,TOP+rnd(),(rnd()-.5)*2,mul(HUES[rnd()*12|0],2.6),{vy:9+rnd()*9,vx:(rnd()-.5)*5,vz:-rnd()*4,g:4,d:.4,T:1.7,s:.24})},
 pick({k,x,y,z,n}){sprinkle(x,y,z,[2.6,2.2,1.2],40,7,{T:1,s:.15,up:2});rings.push({x,z,t:0,s:2,c:[1.6,1.2,.4]});if(snd)snd.power();cheer(UPS[k].name+(n>1?' ×'+n:''),UPS[k].text,'pick');say()},
 morning(){cheer('Merry Christmas!','You lit the whole tree. Keep going?','big');store.set({won:1})},
 fade(b){sprinkle(b.x,Math.max(.3,b.y),b.z,b.tag==='lamp'?[2.4,1.5,.5]:[.9,1.1,1.6],4,1.6,{g:-3,T:.9,s:.10})},
 over({left}){const s=saved=store.get(),bt=Math.max(s.tower||0,G.tower),bs=Math.max(s.score||0,G.score),rec=G.score>(s.score||0);store.set({tower:bt,score:bs,runs:(s.runs||0)+1});saved=store.get();if(snd)snd.over();setTimeout(()=>{show($('#o-h'),left===1?'One light left!':'Out of snow');show($('#o-t'),`You got to tower ${G.tower}, “${G.name}”.`);count($('#o-s'),G.score);show($('#o-b'),rec&&s.runs?'New best!':s.runs?`Best: ${bs.toLocaleString('en-US')}, tower ${bt}`:'');$('#over').classList.add('up')},REC?0:650)}};
const blasts=[];const G=Game({emit:(k,d)=>on[k]&&on[k](d),seed:+qs.get('seed')||Date.now()%1e6});
/* ---------- fingers ---------- */
/* An iPhone only lets sound start from a finished tap, and its silent switch mutes web sound unless the page asks for "playback". */
let quiet=null;const sound=()=>{if(REC)return;if(!snd){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}try{snd=Sound()}catch(e){return}snd.set(want);if(!navigator.audioSession&&/iP(hone|ad|od)/.test(navigator.userAgent)){/* before iOS 17: a silent looping track moves the page to the media channel */quiet=new Audio(hush());quiet.loop=true;quiet.setAttribute('playsinline','')}}if(snd.ctx.state!=='running'&&snd.ctx.resume)snd.ctx.resume().catch(()=>{});if(quiet&&want&&quiet.paused)quiet.play().catch(()=>{})};
const hush=()=>{const n=8000,b=new Uint8Array(44+n),d=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);b.fill(128,44);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))};
for(const e of['touchend','pointerup','click','keydown'])addEventListener(e,sound,{capture:true,passive:true});
const ptr={id:null,x:0,y:0,t:0,off:0,touch:false};const spot=()=>[ptr.x,ptr.y-ptr.off];
const target=()=>{const[x,y]=spot();return G.aim(cam.eye,cam.ray(x,y))};
function begin(){G.start(REC?+qs.get('seed')||1:Date.now()%1e6);$('#over').classList.remove('up');ptr.id=null;nq=[];shown=0;tipK='';say();$('#score').textContent='0'}
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(paused||ptr.id!==null)return;if(G.mode==='title'){begin();intro=9}if(G.mode==='over'){return}ptr.id=e.pointerId;ptr.x=e.clientX;ptr.y=e.clientY;ptr.t=0;ptr.off=0;ptr.touch=e.pointerType==='touch';try{cv.setPointerCapture(e.pointerId)}catch(q){}G.press()});
cv.addEventListener('pointermove',e=>{if(e.pointerId===ptr.id){ptr.x=e.clientX;ptr.y=e.clientY}});
const letgo=(e,ok)=>{if(e.pointerId!==ptr.id)return;ptr.id=null;if(!G.hold)return;if(ok&&!paused){const a=target();G.release(a.p)}else G.cancel()};cv.addEventListener('pointerup',e=>{ptr.x=e.clientX;ptr.y=e.clientY;letgo(e,true)});cv.addEventListener('pointercancel',e=>letgo(e,false));cv.addEventListener('contextmenu',e=>e.preventDefault());for(const ev of['touchstart','touchmove','gesturestart'])document.addEventListener(ev,e=>{if(e.target===cv)e.preventDefault()},{passive:false});
const again=()=>{sound();begin()};$('#go').onclick=again;$('#over').addEventListener('click',e=>{if(e.target.id==='over')again()});
const mute=()=>{for(const b of document.querySelectorAll('.snd')){b.textContent=want?'Sound on':'Sound off';b.setAttribute('aria-pressed',want)}};for(const b of document.querySelectorAll('.snd'))b.onclick=()=>{want=!want;store.set({mute:!want});sound();if(snd)snd.set(want);if(quiet&&!want)quiet.pause();mute()};mute();
const pause=p=>{if(G.mode==='title'||G.mode==='over')p=false;paused=p;body.classList.toggle('paused',p);if(p){G.cancel();ptr.id=null}};$('#pause').onclick=()=>pause(true);$('#resume').onclick=()=>{sound();pause(false)};$('#quit').onclick=()=>{pause(false);begin()};
$('#copy').onclick=async()=>{const u=location.href.split(/[?#]/)[0],s=`I got to tower ${G.tower} in Jingle Brawl: ${G.score.toLocaleString('en-US')} points, best chain ×${G.best}. ${/claude|localhost|^file/.test(u)?'':u}`.trim();try{await navigator.clipboard.writeText(s);show($('#copy'),'Copied')}catch(e){show($('#copy'),'Could not copy')}setTimeout(()=>show($('#copy'),'Copy my score'),1600)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);if(snd&&snd.ctx.suspend)snd.ctx.suspend()}else if(snd&&snd.ctx.resume)snd.ctx.resume()});addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='p')pause(!paused);else if(e.key===' '&&G.mode==='over')again()});
/* ---------- time ---------- */
const age=(L,dt,T)=>{for(let i=L.length-1;i>=0;i--){L[i].t+=dt;if(L[i].t>T)L.splice(i,1)}};let score=0;
function step(dt){t+=dt;rt+=dt;if(G.mode==='title')intro=9;else intro+=dt;
 if(ptr.id!==null&&G.hold){ptr.t+=dt;if(ptr.touch)ptr.off+=((ptr.t>.16?74:0)-ptr.off)*Math.min(1,dt*11)}
 G.from=cam?cam.at(0,cam.a<.8?-.68:-.70,5.4):[0,1.5,10.6];const hw=cam?(cam.eye[2]-4.6)*cam.th*cam.a:2;G.gap=cam&&cam.a>.8?2.7:1.62;G.friendAt=[-Math.min(3.6,hw*.80),1.1,4.6];
 G.step(dt);const g=dt*Math.max(.35,G.slow);music();
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t+=g;if(p.t>p.T){parts[i]=parts[parts.length-1];parts.pop();continue}const k=1/(1+p.d*g);p.vx*=k;p.vy=(p.vy-p.g*g)*k;p.vz*=k;p.x+=p.vx*g;p.y+=p.vy*g;p.z+=p.vz*g;p.r+=p.w*g;if(p.y<.04&&p.vy<0){p.y=.04;p.vy*=-.35;p.vx*=.7;p.vz*=.7}}
 age(rings,g,2);age(blasts,g,.5);age(bolts,dt,.28);age(splats,dt,3.2);for(const p of pulses){const x=p.t;p.k=x<0?0:p.k0*sstep(0,.22,x)*Math.exp(-x*1.7)}age(pulses,dt,2.6);if(rings.length>8)rings.splice(0,rings.length-8);if(pulses.length>8)pulses.splice(0,pulses.length-8);
 shake*=Math.exp(-dt*6.5);kick*=Math.exp(-dt*8);flare*=Math.exp(-dt*5);flash+=(flare-flash)*Math.min(1,dt*9);hurt*=Math.exp(-dt*4);friendK+=dt;
 const hot=G.drama||G.mode==='fever'&&G.mt<1.0;if(G.drama){const b=G.items.find(b=>b.tag==='lamp'&&!b.down);if(b)focus=[clamp(b.x,-2.6,2.6),b.y,b.z]}zoom+=((hot?.8:0)-zoom)*Math.min(1,dt*(hot?6:3.2));orbit+=(orbitTo-orbit)*Math.min(1,dt*1.2);const mt=moodAt(G.mode==='title'?0:G.tower);mood+=clamp(mt-mood,-dt*.5,dt*.5);
 for(const b of G.W.bodies)if(b.tag==='ball'&&rnd()<(b.size>2?.9:.55)){const c=b.size===5&&G.up('comet')?[2.6,1.3,.4]:[.8,1.2,1.8];glow(mix(b.px,b.x,.5)+(rnd()-.5)*b.r,b.y+(rnd()-.5)*b.r,b.z+(rnd()-.5)*b.r,c,{T:.35+rnd()*.3,s:.08+b.r*.18,g:1,k:b.size>3?0:2,w:5})}
 if(score!==G.score){score+=Math.ceil((G.score-score)*Math.min(1,dt*9));show($('#score'),score.toLocaleString('en-US'))}say();
 /* hints, once each, only while they are needed */const first=G.mode==='play'&&G.tower===1;tip(G.mode==='pick'&&!G.chosen&&G.tower===1&&G.mt>.5?'pick':first&&G.thrown===0&&G.t>1.2&&!G.hold?'throw':first&&G.thrown===1&&!G.hold&&G.quiet>.3?'hold':G.mode==='play'&&G.tower===3&&G.inc.length?'elf':'',G.mode==='pick'?'Throw at the present you want':G.thrown===0?'Knock the glowing presents onto the ice':G.tower===3?'Hit their snowball in the air!':'Hold longer for a bigger snowball');
 for(let i=0;i<3;i++){const l=$('#p'+i),q=G.mode==='pick'&&!G.chosen&&G.picks&&G.picks[i];if(q&&G.mt>.35&&cam){const s=cam.px([q.x,TOP+1.62,q.z]),e=cam.px([q.x+G.gap/2,TOP,q.z])[0]-cam.px([q.x-G.gap/2,TOP,q.z])[0];l.style.transform=`translate(-50%,-100%) translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;l.style.width=Math.min(210,e-6)+'px';show(l.firstChild,UPS[q.pick].name);show(l.lastChild,UPS[q.pick].text);l.className='pk on'}else l.className='pk'}}
/* ---------- draw one picture ---------- */
const GA={x:-.38,y:.40};
function frame(){if(dirty)fit();cam=camera();R.begin();const L=look(),lamps=[],al=G.alpha||0;
 for(const b of blasts)lamps.push({p:b.p,r:7,c:mul([9,5,2],b.k*Math.exp(-b.t*8))});
 for(const b of bolts)lamps.push({p:b.b,r:5,c:mul([2,4,8],Math.exp(-b.t*9))});
 const lit=G.items.filter(b=>(b.tag==='lamp'&&!b.down||b.tag==='pick')&&!b.dead);
 G.items.forEach((b,i)=>{if(b.dead)return;let s=1,dy=0;if(b.fade)s=Math.max(.01,1-b.fade);const d=b.tag==='pick'?b.i*.12:.10+b.p.y*.055+(b.i%5)*.03;if(intro<2.2){const k=clamp((intro-d)/.34);if(k<=0)return;const e=1-(1-k)**3;dy=(1-e)*5.5;s*=.55+.45*e;if(k>=1&&!b.set){b.set=true;b.sq=0}}const m=art.pose(b,al,s);m[7]+=dy;art.item(b,m,t)});
 /* the brightest lights near things light them up: pick a spread of the lit presents */
 const room=Math.max(0,8-lamps.length),st=Math.max(1,lit.length/room);for(let i=0;i<lit.length&&lamps.length<8;i+=st){const b=lit[i|0];lamps.push({p:[b.x,b.y,b.z+.1],r:3.4,c:mul(b.tag==='pick'?PICKC[b.i]:[1,.52,.13],1.7*clamp(intro-.6))})}
 const pr=G.total?1-G.lamps/G.total:0;for(const s of G.stands)art.stand(s,al,G.mode==='pick'?.4:pr);
 for(const b of G.W.bodies)if(b.tag==='ball')art.ball(mix(b.px,b.x,al),mix(b.py,b.y,al),mix(b.pz,b.z,al),b.r,b.life*7,b.size===5&&G.up('comet')?.5:0);
 for(const q of G.inc){art.ball(q.x,q.y,q.z,.26,q.t*8);R.spr(q.x,q.y,q.z,.62,1.6,.25,.15,.8,3)}
 for(const b of G.items)if(b.tag==='elf'&&b.st==='wind'&&!b.down){const k=1-b.et/.95;R.spr(b.x,b.y+.25,b.z+.5,1.5-.7*k,1.8,.3,.2,.4+.6*k,3)}
 if(G.up('friend')&&G.mode!=='over'&&cam.a>0)art.snowman(G.friendAt[0],G.friendAt[2],clamp(1-friendK*2.4)*.9,t);
 /* the snowball in your hands */if(G.mode!=='over'&&G.mode!=='fever'&&!(G.mode==='play'&&G.snow<1&&!G.hold)){const h=G.hold,r0=h?mix(SIZE_R[h.size],SIZE_R[Math.min(5,h.size+1)],h.size<5?(h.p||0)*.35:0):SIZE_R[1],r=r0*.78*(h?1+.18*Math.exp(-(h.step||0)*16):1),sh=h&&h.size===5?Math.sin(t*61)*.012:0,p=G.from;art.ball(p[0]+sh,p[1]-kick*.5,p[2],r,h?h.t*3.2:t*.3);if(h)for(let i=0;i<9;i++){const a=t*7+i*.7,k=fract(t*1.6+i/9),q=r+(1-k)*.62;R.spr(p[0]+Math.cos(a)*q,p[1]+Math.sin(a)*q*.8,p[2]+.05,.035+.03*h.size/5,1.4,1.8,2.4,k*(1-k)*3.2,0)}
  if(h){/* where it will go */const a=target(),T=a.p,S=27-h.size*1.1,D=len(sub(T,p)),tt=D/S,v=[(T[0]-p[0])/tt,(T[1]-p[1])/tt+7.5*tt,(T[2]-p[2])/tt];for(let i=1;i<9;i++){const k=i/9*tt;R.spr(p[0]+v[0]*k,p[1]+v[1]*k-7.5*k*k,p[2]+v[2]*k,.045+.012*h.size,1.5,1.7,2,.30+.55*i/9,0)}const c=a.inc?[2.4,.5,.3]:h.size===5?[2.6,1.7,.5]:[1.7,1.9,2.2],z=norm(sub(cam.eye,T)),q=add(T,mul(z,.35)),s=SIZE_R[h.size]*1.15+.10;R.spr(q[0],q[1],q[2],s*1.2,...c,1,3);R.spr(q[0],q[1],q[2],.09,...c,1,0)}}
 for(const p of parts){const k=p.t/p.T,a=p.a*(1-k)*Math.min(1,p.t*30),s=p.s*(1+p.e*k);R.spr(p.x,p.y,p.z,s,p.c[0],p.c[1],p.c[2],a,p.k,p.r)}
 for(const z of bolts){let a=z.a;for(let i=1;i<=9;i++){const k=i/9,j=i<9?.35:0,q=[mix(z.a[0],z.b[0],k)+Math.sin(z.s+i*9+Math.floor(t*30)*3)*j,mix(z.a[1],z.b[1],k)+Math.cos(z.s+i*7+Math.floor(t*30)*5)*j,mix(z.a[2],z.b[2],k)];for(let u=0;u<4;u++){const m=mix3(a,q,u/4);R.spr(m[0],m[1],m[2],.13,1.6,2.4,4,1-z.t/.28,0)}a=q}}
 for(const b of G.items)if(b.tag==='gold'&&!b.down)R.spr(b.x+.25,b.y+.3,b.z+.4,.35+.12*Math.sin(t*4+b.i),2.4,1.7,.6,.9,2,t*.8);
 art.town(t,G.mode==='title'?0:G.tower-1+(G.mode==='pick'||G.mode==='fever'?1:0),flash);
 const sp=new Float32Array(12);splats.slice(-3).forEach((s,i)=>sp.set([s.x,s.y,s.s*(s.t<.08?s.t/.08:1),s.t],i*4));
 const amb=pulses.reduce((a,p)=>add(a,mul(p.c,p.k*.05)),[0,0,0]);
 R.render(cam,{...L,as:add(L.as,amb),fd:.0125,t,st:t,lamps,rings,pulses,moon:[-.175,.235,-1],flakes:calm?90:phone?260:420,splats:sp,dim:0,flash:calm?0:flash});}
/* ---------- loop: never more than two pictures in the queue, and sharpness only ever steps down ---------- */
const pace=(gl,max=2)=>{const q=[];return{full(t){while(q.length&&(gl.clientWaitSync(q[0].f,0,0)!==gl.TIMEOUT_EXPIRED||t-q[0].t>1000))gl.deleteSync(q.shift().f);return q.length>=max},add(t){q.push({f:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),t});gl.flush()}}};const stats={n:0,ft:0};
layout();G.peek();intro=9;body.dataset.s='title';step(0);frame();document.fonts&&document.fonts.ready.then(()=>body.classList.add('ready'));
if(!REC){let last=0,nt=0;const times=[],P=pace(R.gl);const loop=ts=>{requestAnimationFrame(loop);if(ts<nt-1.5)return;nt=Math.max(nt+1000/60,ts-20);if(!dirty&&P.full(ts))return;const ms=last?ts-last:16;last=ts;if(!paused){step(Math.min(.05,ms/1000))}frame();P.add(ts);if(ms<500&&!paused)times.push(ms);if(times.length>59){const ft=times.sort((a,b)=>a-b).slice(0,54).reduce((a,b)=>a+b)/54;times.length=0;stats.ft=ft;stats.n++;if(!qs.has('scale')&&ft>20&&scale>.5){scale*=.86;dirty=true}}};requestAnimationFrame(loop)}
window.__jb={G,R,step,frame,stats,on,get cam(){return cam},get scale(){return scale},set scale(s){scale=s;dirty=true},set snd(s){snd=s},get snd(){return snd},begin,get rt(){return rt},set mood(m){mood=m??moodAt(G.tower);orbit=orbitTo},ready:true,set intro(x){intro=x},ptr,cheer,get t(){return t}};
})();
