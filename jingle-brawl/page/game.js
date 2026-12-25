'use strict';
/* The rules. No drawing and no sound in here, so a test can play it thousands of times. */
const SIZE_R=[0,.21,.31,.42,.54,.68],SIZE_M=[0,.45,2.0,5.2,10,19],COST=[0,1,2,4,6,9],CAP=24;
const UPS={
 bang:{name:'Cracker balls',text:'Snowballs go bang when they hit',max:3},
 triple:{name:'Triple throw',text:'Bigger throws bring two small ones along',max:2},
 heavy:{name:'Iron core',text:'Every ball hits much harder',max:3},
 quick:{name:'Warm mittens',text:'Pack a big one twice as fast',max:2},
 fresh:{name:'Fresh powder',text:'+6 snow now, +1 after every tower',max:3},
 slick:{name:'Black ice',text:'Presents slide off far more easily',max:2},
 friend:{name:'Snowman friend',text:'Throws one too, every few seconds',max:3},
 zap:{name:'Loose wiring',text:'A light that lands shocks the next one',max:3},
 burst:{name:'Snow burst',text:'Balls break into five little ones',max:2},
 comet:{name:'Comet',text:'The biggest ball goes straight through',max:1},
 tips:{name:'Gift receipts',text:'+1 snow for every 15 presents down',max:2}};
const WT=[.15,.02],PAY=[5,5,4,3,2,1,0];
const GIFTS={gift:.62,lamp:.55,ice:1.6,cane:.8,bang:.5,gold:1.2,orn:.7,elf:.9};
const CHAINS=[[8,'Jolly!',0],[14,'Merry!',1],[24,'Blizzard!',1],[36,'Avalanche!',2]];
function Game({emit=()=>{},seed=1}={}){
 const W=World();let R=rng(seed);const G={W,mode:'title',tower:0,snow:0,score:0,chain:0,best:0,lamps:0,total:0,ups:{},hold:null,throws:0,down:0,items:[],stands:[],inc:[],t:0,mt:0,slow:1,from:[0,1.5,10.6],picks:null,gap:1.62,name:'',last:0,quiet:0,perfect:0,tips:0};
 let ct=0,friend=0,over=0;const up=k=>G.ups[k]||0;
 function start(sd){if(sd!==undefined)R=rng(sd);Object.assign(G,{tower:0,snow:14,score:0,chain:0,best:0,ups:{},down:0,perfect:0,tips:0,thrown:0});next()}
 function clear(){W.clear();G.items=[];G.stands=[];G.inc=[];G.picks=null;G.hold=null}
 function next(peek){clear();if(!peek)G.tower++;const d=Towers.make(Math.max(1,G.tower),R);G.name=d.name;G.big=d.big;G.key=d.key;
  for(const s of d.stands){const b=W.add({x:s.x,y:TOP/2,z:s.z,hx:s.hx,hy:TOP/2,hz:s.hz,fr:.38,move:!!(s.spin||s.sway),tag:'stand'});b.s=s;b.x0=s.x;G.stands.push(b)}
  /* later towers weigh more, so power-ups never make it a walk */const n=Math.max(0,G.tower-2);G.wt=1+n*WT[0]+n*n*WT[1];const fr=.55*Math.pow(.55,up('slick'));
  d.pieces.forEach((p,i)=>{const b=W.add({kind:p.ball?BALL:BOX,x:p.x,y:p.y,z:p.z,hx:p.hx,hy:p.hy,hz:p.hz,r:p.hx,mass:(GIFTS[p.kind]*8*p.hx*p.hy*p.hz*1.5+.08)*G.wt,fr:p.kind==='ice'?.22:p.kind==='orn'?.4:fr,re:p.kind==='orn'?.35:.06,asleep:true,ad:p.kind==='orn'?6:.35,yaw:0,tag:p.kind});b.p=p;b.i=i;b.age=0;b.seed=R();if(p.kind==='elf')Object.assign(b,{st:'idle',et:2.2+R()*3,face:0});if(p.kind==='lamp')b.on=1;G.items.push(b)});
  G.total=G.lamps=G.items.filter(b=>b.tag==='lamp').length;G.throws=0;if(G.chain)emit('chainEnd',G.chain);G.chain=0;G.slow=1;G.quiet=0;G.t=0;ct=0;friend=3;over=0;G.helped=false;set(peek?'title':'play');emit('tower',d)}
 const set=m=>{G.mode=m;G.mt=0;emit('mode',m)};
 /* what a line of sight hits first */
 function look(o,d,only){let bt=1e9,bb=null;for(const b of W.bodies){if(b===W.ICE||b.tag==='ball'||b.dead||only&&!only(b))continue;const t=ray(b,o,d);if(t>0&&t<bt){bt=t;bb=b}}return bb?{b:bb,t:bt,p:[o[0]+d[0]*bt,o[1]+d[1]*bt,o[2]+d[2]*bt]}:null}
 function ray(b,o,d){const x=o[0]-b.x,y=o[1]-b.y,z=o[2]-b.z;if(b.kind===BALL){const B=x*d[0]+y*d[1]+z*d[2],C=x*x+y*y+z*z-b.r*b.r,D=B*B-C;return D<0?-1:-B-Math.sqrt(D)}const Q=b.R,h=[b.hx,b.hy,b.hz];let a=-1e9,c=1e9;for(let i=0;i<3;i++){const p=x*Q[i]+y*Q[3+i]+z*Q[6+i],v=d[0]*Q[i]+d[1]*Q[3+i]+d[2]*Q[6+i];if(Math.abs(v)<1e-9){if(Math.abs(p)>h[i])return -1;continue}let t1=(-h[i]-p)/v,t2=(h[i]-p)/v;if(t1>t2)[t1,t2]=[t2,t1];if(t1>a)a=t1;if(t2<c)c=t2;if(a>c)return -1}return a>0?a:-1}
 function aim(o,d){/* a thrown snowball first, then whatever is under the finger, then the plane of the tower */
  for(const q of G.inc){const x=q.x-o[0],y=q.y-o[1],z=q.z-o[2],k=x*d[0]+y*d[1]+z*d[2];if(k>1&&Math.hypot(x-d[0]*k,y-d[1]*k,z-d[2]*k)<.55)return{p:[q.x,q.y,q.z-1.2],inc:q}}
  const h=look(o,d);if(h)return h;let t=d[2]<-1e-3?(-o[2])/d[2]:20;if(d[1]<-1e-3)t=Math.min(t,-o[1]/d[1]);t=Math.min(Math.max(t,2),30);return{p:[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t]}}
 const free=()=>G.mode==='pick'||G.mode==='title';
 function press(){if(G.mode==='over'||G.hold||G.mode==='fever'||!free()&&G.snow<1)return false;G.hold={t:0,size:1,step:0};emit('pack',1);return true}
 function release(p){const h=G.hold;G.hold=null;if(!h)return null;const size=h.size;if(!free()){G.snow-=COST[size];G.throws++;G.thrown++}G.quiet=0;const b=toss(p,size,G.from);if(up('triple')&&size>1&&G.mode==='play')for(let i=0;i<up('triple')*2;i++){const s=i%2?-1:1,k=1+(i>>1);toss([p[0]+s*.75*k,p[1]+.25,p[2]],Math.max(1,size-2),[G.from[0]+s*.3*k,G.from[1],G.from[2]])}emit('throw',{size,b});return b}
 const cancel=()=>{G.hold=null};
 function toss(p,size,o,who){const S=27-size*1.1,dx=p[0]-o[0],dy=p[1]-o[1],dz=p[2]-o[2],t=Math.max(.12,Math.hypot(dx,dy,dz)/S);const b=W.add({kind:BALL,r:SIZE_R[size],mass:SIZE_M[size]*(1+.8*up('heavy')),x:o[0],y:o[1],z:o[2],fr:.5,re:.1,ld:0,ad:.1,ghost:true,tag:'ball'});b.vx=dx/t;b.vy=dy/t+7.5*t;b.vz=dz/t;b.size=size;b.life=0;b.hit=0;b.v0=[b.vx,b.vy,b.vz];b.who=who||'you';b.wx=-6;return b}
 W.skip=(a,b)=>(a.tag==='ball'&&b.tag==='ball');
 const gone=(b,why)=>{if(b.dead)return;W.kill(b);emit('puff',{x:b.x,y:b.y,z:b.z,r:b.r||.4,why,vx:b.vx,vy:b.vy,vz:b.vz})};
 function struck(b,o,h){if(!b.hit){b.hit=1;b.ht=0;emit('hit',{x:h.x,y:h.y,z:h.z,size:b.size,b,on:o.tag});if(G.mode==='pick'&&o.pick){choose(o);return}
   if(up('bang')&&G.mode==='play'){const r=.3+(.29+.14*up('bang'))*b.size,v=(1.15+.4*up('bang'))*b.size/Math.sqrt(G.wt);W.blast(h.x,h.y,h.z,r,v,.45,b);emit('bang',{x:h.x,y:h.y,z:h.z,r,small:1})}
   if(up('burst')&&b.size>1&&G.mode==='play')for(let i=0;i<5;i++){const a=i/5*6.283+R(),n=W.add({kind:BALL,r:.2,mass:1.1*(1+.8*up('heavy'))*up('burst'),x:h.x+Math.cos(a)*.3,y:h.y+Math.sin(a)*.3,z:h.z+.35,ghost:true,ld:0,tag:'ball'});n.vx=Math.cos(a)*7+b.vx*.4;n.vy=Math.sin(a)*7+4;n.vz=-9;n.size=1;n.life=0;n.hit=1;n.ht=0;n.kid=1;n.who='you'}}
  if(o.tag==='elf'&&o.st!=='gone'&&!o.bonk){o.bonk=1;emit('bonk',o)}}
 function boom(b){if(b.blown)return;b.blown=true;b.fuse=.10+R()*.08}
 function land(b){b.down=true;b.dt=0;if(b.tag==='elf'){b.st='gone';if(G.mode!=='play')return;/* snow only counts while you still need it */G.snow++;score(50);emit('elf',b);return}
  G.down++;G.chain++;ct=1.5;if(G.chain>G.best)G.best=G.chain;const lit=b.tag==='lamp'&&G.mode==='play';if(lit){G.lamps--;b.on=0}const pts=(b.tag==='lamp'?25:b.tag==='gold'?100:10)*Math.min(G.chain,50);score(pts);emit('land',{b,pts,chain:G.chain,lamp:b.tag==='lamp'});
  if(b.tag==='gold'&&(G.mode==='play'||lit)){G.snow+=3;emit('gain',{n:3,x:b.x,y:b.y,z:b.z,why:'gold'})}
  if(up('tips')&&G.mode==='play'){G.tips+=up('tips');if(G.tips>=15){G.tips-=15;G.snow++;emit('gain',{n:1,x:b.x,y:b.y,z:b.z,why:'tips'})}}
  for(const[n,w,s]of CHAINS)if(G.chain===n){if(G.mode==='play'){G.snow+=s;emit('chain',{n,w,s})}else emit('chain',{n,w,s:0})}
  if(lit){if(up('zap')&&G.lamps){const near=G.items.filter(q=>q.tag==='lamp'&&!q.down&&!q.dead).sort((p,q)=>(p.x-b.x)**2+(p.y-b.y)**2-(q.x-b.x)**2-(q.y-b.y)**2).slice(0,up('zap'));for(const q of near){W.wake(q);W.blast(q.x-Math.sign(q.x||1)*.2,q.y-.35,q.z-.5,1.0,7/Math.sqrt(G.wt),.5);emit('zap',{a:[b.x,b.y,b.z],b:[q.x,q.y,q.z]})}}
   if(G.lamps===0)fever()}}
 const score=n=>{G.score+=Math.round(n)};
 function fever(){G.slow=.12;G.fv=0;const one=G.throws<=1;if(one){G.perfect++;G.snow+=2}const bonus=G.snow*20;score(bonus);set('fever');emit('clear',{one,left:G.items.filter(b=>!b.down&&!b.dead).length,bonus})}
 function offer(){clear();const b=W.add({x:0,y:TOP/2,z:0,hx:2.5+(G.gap-1.62)*1.1,hy:TOP/2,hz:1.1,fr:.6,tag:'stand'});b.s={hx:b.hx,hz:1.1};G.stands.push(b);const have=Object.keys(UPS).filter(k=>up(k)<UPS[k].max);const first=G.tower===1?['bang','triple','friend']:null;const pick=[];while(pick.length<Math.min(3,first?3:have.length)){const k=first?first[pick.length]:have[R()*have.length|0];if(!pick.includes(k))pick.push(k)}G.picks=pick.map((k,i)=>{const q=W.add({x:(i-1)*G.gap,y:TOP+.56,z:.2,hx:.56,hy:.56,hz:.56,mass:1.2,asleep:true,tag:'pick'});q.pick=k;q.i=i;q.p={kind:'pick',c:i,pat:0};q.seed=i*.3+.1;G.items.push(q);return q});set('pick')}
 function choose(o){if(G.chosen)return;G.chosen=o.pick;G.ups[o.pick]=up(o.pick)+1;if(o.pick==='fresh')G.snow+=6;W.blast(o.x,o.y-.8,o.z,4,7,1);emit('pick',{k:o.pick,x:o.x,y:o.y,z:o.z,n:G.ups[o.pick]});G.mt=0}
 /* elves: wind up, throw, get hit */
 function elf(b,dt){if(b.st==='gone')return;const up1=b.R[4],mv=Math.hypot(b.vx,b.vy,b.vz);b.face=mv>1.2||up1<.8?2:0;if(b.y<TOP+.2&&up1<.3&&b.asleep){}if(up1<.75||mv>1.5){b.st='idle';b.et=Math.max(b.et,1.2);return}if(G.mode!=='play'||G.tower<3||G.t<2.5||!G.thrown)return;b.et-=dt;if(b.st==='idle'&&b.et<=0){b.st='wind';b.et=.95;emit('wind',b)}else if(b.st==='wind'&&b.et<=0){b.st='idle';b.et=Math.max(2.6,6.2-G.tower*.22)*(.8+R()*.6);const q={x:b.x,y:b.y+.4,z:b.z+.4,a:[b.x,b.y+.4,b.z+.4],t:0,T:1.15,to:[(R()-.5)*1.6,3.2+R()*.6,11.2]};G.inc.push(q);emit('elfthrow',q)}}
 function smack(q){if(G.hold){G.hold.size=Math.max(1,G.hold.size-2);G.hold.step=0;emit('smack',{q,hold:true})}else{const n=G.snow>0?1:0;G.snow-=n;emit('smack',{q,n})}}
 let acc=0;
 function step(real){const drama=G.mode==='play'&&G.lamps===1&&G.items.some(b=>b.tag==='lamp'&&!b.down&&b.vy<-2.2&&b.y>.8&&b.y<TOP+3.5&&Math.abs(b.x)<5&&Math.abs(b.z)<5);if(drama&&!G.drama)emit('drama');G.drama=drama;
  let want=1;if(G.mode==='fever'){G.fv+=real;want=G.fv<1.0?.12:1;if(G.fv>=1.0&&!G.boomed){G.boomed=true;for(const s of G.stands)for(const b of G.items){if(b.down||b.dead)continue;W.wake(b);if(Math.abs(b.x-s.x)<s.hx+.6){b.vy+=7+R()*5;b.vx+=(b.x-s.x)*2.2+(R()-.5)*4;b.vz+=(b.z-s.z)*2+1.5+(R()-.5)*4;b.wx+=(R()-.5)*9;b.wz+=(R()-.5)*9}}emit('fever')}}else{G.boomed=false;if(drama)want=.22}
  G.slow+=(want-G.slow)*Math.min(1,real*(want<G.slow?30:7));
  const dt=real*G.slow;G.t+=dt;G.mt+=real;
  if(G.hold){const h=G.hold;h.t+=real;h.step+=real*(G.slow<.6?1.6:1);const need=.27*Math.pow(.52,up('quick')),cap=free()?1:5;if(h.step>=need&&h.size<cap){if(G.snow>=COST[h.size+1]||free()){h.step=0;h.size++;emit('pack',h.size)}else if(!h.dry){h.dry=true;emit('dry')}}h.p=Math.min(1,h.step/need)}
  for(let i=G.inc.length-1;i>=0;i--){const q=G.inc[i];q.t+=dt/q.T;const k=q.t;q.x=q.a[0]+(q.to[0]-q.a[0])*k;q.y=q.a[1]+(q.to[1]-q.a[1])*k+Math.sin(k*Math.PI)*1.1;q.z=q.a[2]+(q.to[2]-q.a[2])*k;let hit=false;for(const b of W.bodies)if(b.tag==='ball'&&b.who==='you'&&Math.hypot(b.x-q.x,b.y-q.y,b.z-q.z)<b.r+.75){hit=true;break}if(hit){G.inc.splice(i,1);score(75);G.snow++;emit('block',q)}else if(k>=1){G.inc.splice(i,1);smack(q)}}
  for(const s of G.stands){if(s.s.spin){s.wy=s.s.spin}if(s.s.sway){s.vx=Math.cos(G.t*s.s.rate)*s.s.sway*s.s.rate}}
  acc+=dt;let n=0;while(acc>=W.DT&&n<8){acc-=W.DT;n++;W.hits.length=0;W.step();G.steps=(G.steps||0)+1;events()}if(n===8)acc=0;G.alpha=acc/W.DT;
  for(const b of G.items){if(b.dead)continue;if(b.fuse!==undefined){b.fuse-=dt;if(b.fuse<=0){const x=b.x,y=b.y,z=b.z,was=b.down;if(!was)land(b);W.kill(b);W.blast(x,y,z,2.6,15,.45);emit('bang',{x,y,z,r:2.5});for(const q of G.items)if(q.tag==='bang'&&q!==b&&!q.dead&&Math.hypot(q.x-x,q.y-y,q.z-z)<2.1)boom(q);continue}}
   if(b.tag==='elf')elf(b,dt);
   if(b.down){b.dt+=dt;if(b.dt>(b.tag==='elf'?2.4:1.5)){b.fade=(b.fade||0)+dt*3;if(b.fade>=1){W.kill(b);emit('fade',b)}}}else if(b.y-b.ay<.12||b.y<-1)land(b);else if(Math.abs(b.x)>14||b.z<-30||b.z>14)land(b)}
  for(const b of W.bodies){if(b.tag!=='ball')continue;b.life+=dt;if(b.hit)b.ht+=dt;const v=Math.hypot(b.vx,b.vy,b.vz);if(b.hit&&b.size===5&&up('comet')&&b.z>-3&&!b.kid){b.vx=b.v0[0]*.8;b.vz=b.v0[2]*.8;b.vy=Math.max(b.vy,-1)}if(b.hit&&(b.size<3&&b.ht>.07||v<3.2||b.ht>1.1)||b.life>3||b.z<-34)gone(b,b.hit?'hit':'miss')}
  G.items=G.items.filter(b=>!b.dead);
  if(ct>0){ct-=dt;if(ct<=0&&G.chain){emit('chainEnd',G.chain);G.chain=0}}
  const balls=W.bodies.some(b=>b.tag==='ball');
  if(G.mode==='play'){G.quiet=balls||G.hold?0:G.quiet+dt;
   if(up('friend')&&G.thrown&&G.lamps){friend-=dt;if(friend<=0&&(G.snow>0||!G.helped)){if(G.snow<=0)G.helped=true;friend=6.5/up('friend');const c=G.items.filter(b=>b.tag==='lamp'&&!b.down),q=c[R()*c.length|0];if(q){const b=toss([q.x,q.y,q.z],2,G.friendAt||[-2.7,1.1,5.6],'friend');b.v0=0;emit('friend',b)}}}
   const still=!W.bodies.some(b=>b.im&&!b.asleep&&b.tag!=='ball');if(G.snow<=0&&!balls&&!G.hold&&!G.inc.length&&(still&&G.quiet>.7||G.quiet>3.2)&&G.lamps>0){if(up('friend')&&!G.helped)friend=Math.min(friend,.3);else{set('over');emit('over',{left:G.lamps,total:G.total})}}}
  else if(G.mode==='fever'&&G.mt>1.0&&(G.mt>4.6||G.mt>2.2&&!G.items.some(b=>!b.down))){G.snow=Math.min(CAP,G.snow+PAY[Math.min(PAY.length,G.tower)-1]+(G.big?2:0)+up('fresh'));if(G.tower===12)emit('morning');G.chosen=null;offer()}
  else if(G.mode==='pick'&&G.chosen&&G.mt>1.25){G.chosen=null;next()}}
 function events(){for(const h of W.hits){const a=h.a,b=h.b;if(a.tag==='ball')struck(a,b,h);if(b.tag==='ball')struck(b,a,h);if(a.tag==='bang'&&(h.v>3.4||b.tag==='ball'))boom(a);if(b.tag==='bang'&&(h.v>3.4||a.tag==='ball'))boom(b);
   for(const q of[a,b])if(q.tag==='ice'&&!q.dead&&(h.v>8.5||(a.tag==='ball'||b.tag==='ball')&&(a.size||b.size||0)>1)&&!q.down){q.smash=true}
   if(h.v>1.6&&a.tag!=='ball'&&b.tag!=='ball')emit('knock',h)}
  for(const b of G.items)if(b.smash&&!b.dead){b.smash=false;land(b);W.kill(b);emit('shatter',b)}}
 return Object.assign(G,{start,next,press,release,cancel,aim,look,step,up,offer,choose,toss,peek(){R=rng(3);G.ups={};G.tower=1;next(true)}})}
if(typeof module!=='undefined')module.exports={Game,UPS,COST,SIZE_R};
