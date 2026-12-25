'use strict';
/* The flight: one stiff body with mass, spin, air, a swiveling engine, crushable legs and a deck that moves. No drawing in here. Metres, kilograms, seconds. */
const ROCKET={L:41.2,R:1.83,dry:24000,T:845e3,low:.40,isp:282,foot:9,fy:-2.6,comDry:14,comFuel:6,CdA:13.5,gim:.087,crush:480e3,travel:1.15},DECK={X:45.5,Z:26,top:0},G0=9.81;
const rho=y=>1.225*Math.exp(-Math.max(0,y)/8500);
/* turning: quaternions as [x,y,z,w] */
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot=(q,v)=>{const u=[q[0],q[1],q[2]],t=mul(cross(u,v),2);return add(add(v,mul(t,q[3])),cross(u,t))},qinv=q=>[-q[0],-q[1],-q[2],q[3]],qnorm=q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l)},qaxis=(a,t)=>{const s=Math.sin(t/2);return[a[0]*s,a[1]*s,a[2]*s,Math.cos(t/2)]};
const qspin=(q,w,dt)=>qnorm(add4(q,qmul([w[0],w[1],w[2],0],q),dt*.5)),add4=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k,a[3]+b[3]*k];
/* waves: a few hundred ripples would look the same to a ship this big, so it rides only the long ones. list of [kx,kz,height,phase,speed] */
const OUT=42,FREE=4.6;/* how high the deck stands over flat water */
function shipAt(W,t){let y=0,rx=0,rz=0;const L=44,B=25,sc=x=>Math.abs(x)<1e-3?1:Math.sin(x)/x;for(const w of W){const f=sc(w[0]*L)*sc(w[1]*B),a=w[2]*f,th=-w[4]*t+w[3];y+=a*Math.cos(th);const s=Math.sin(th);rz+=-a*w[0]*s*.9;rx+=a*w[1]*s*.9}return{p:[0,FREE+y,0],q:qmul(qaxis([0,0,1],rz),qaxis([1,0,0],rx))}}
/* gusts: smooth, repeatable */
const gust=(t,s)=>Math.sin(t*.53+s)*.5+Math.sin(t*1.17+s*2.3)*.3+Math.sin(t*2.63+s*4.1)*.2;
const FEET=[0,1,2,3].map(i=>{const a=Math.PI/4+i*Math.PI/2;return[Math.cos(a)*ROCKET.foot,ROCKET.fy,Math.sin(a)*ROCKET.foot]});
const SKIN=[];for(const y of[0,8,16,24,32,41.2])for(let i=0;i<4;i++){const a=i*Math.PI/2;SKIN.push([Math.cos(a)*ROCKET.R,y,Math.sin(a)*ROCKET.R])}
/* how fast it may go sideways: only what it can still get rid of before the deck */
const side=S=>clamp(2.2+2.3*(1.5*S.height()/Math.max(8,-S.v[1])-1),2.2,28);
/* M: the mission: {h,v,x,vx,fuel,wind,gust,waves,engines,seed,wet} */
function Flight(M){const S={M,t:0,p:[M.x,M.h,M.z||0],v:[M.vx||0,-M.v,0],q:qmul(qaxis([0,0,1],M.lean||0),qaxis([0,1,0],0)),w:[0,0,0],fuel:M.fuel,eng:'off',spool:0,wait:0,lights:3,hold:false,steer:0,legs:0,legGo:false,crush:[0,0,0,0],broken:[false,false,false,false],anchor:[null,null,null,null],load:[0,0,0,0],lean:[0,0],gim:[0,0],fin:[0,0],gas:[0,0],on:0,done:null,why:'',ev:[],wet:0,touch:null,still:0,topG:0,used:0,lit:null,peak:0,air:0,rose:false,acc:[0,0,0],outer:(M.engines||1)>1};
S.deck=shipAt(M.waves,0);S.deckV=[0,0,0];S.deckW=[0,0,0];
S.mass=()=>ROCKET.dry+S.fuel;S.com=()=>(ROCKET.dry*ROCKET.comDry+S.fuel*ROCKET.comFuel)/S.mass();
S.up=()=>qrot(S.q,[0,1,0]);S.at=l=>add(S.p,qrot(S.q,[l[0],l[1]-S.com(),l[2]]));S.vat=l=>add(S.v,cross(S.w,qrot(S.q,[l[0],l[1]-S.com(),l[2]])));
S.wind=y=>{const k=Math.pow(clamp(y/300,.05,8),.16),g=M.gust*gust(S.t,M.seed);return[M.wind*k+g,0,M.gust*.5*gust(S.t+40,M.seed*3)]};
S.full=()=>ROCKET.T*(M.engines||1);
/* height of the feet over the deck */
S.height=()=>S.at([0,ROCKET.fy,0])[1]-S.deck.p[1];
/* fire button: first press lights it */
S.light=()=>{if(S.done||S.eng!=='off'||S.lights<1||S.fuel<=0)return false;S.eng='start';S.wait=.30;S.lights--;S.ev.push(['light']);if(S.lit===null)S.lit=S.height();return true};
S.cut=()=>{if(S.eng==='off')return;S.eng='off';S.ev.push(['cut'])};
/* air on a body falling at speed u past it, leaning by b */
const air=(u,b,y,burn)=>{const ua=dot(u,b),un=sub(u,mul(b,ua)),r=rho(y),sh=1-.75*burn;return{ax:mul(b,.5*r*ROCKET.CdA*Math.abs(ua)*ua*sh),n:mul(un,(r*10.5*Math.abs(ua)+.5*r*1.1*150*len(un))*sh)}};S.airOn=air;
const inDeck=p=>qrot(qinv(S.deck.q),sub(p,S.deck.p));
S.inDeck=inDeck;const boom=why=>{if(S.done)return;S.done='boom';S.why=why;S.eng='off';S.ev.push(['boom',why])};S.boom=boom;
S.step=dt=>{S.t+=dt;const m=S.mass(),com=S.com(),d1=shipAt(M.waves,S.t),d0=S.deck;S.deckV=mul(sub(d1.p,d0.p),1/dt);{const dq=qmul(d1.q,qinv(d0.q));S.deckW=mul([dq[0],dq[1],dq[2]],2/dt*Math.sign(dq[3]||1))}S.deck=d1;
 const b=S.up(),wd=S.wind(S.p[1]),u=sub(wd,S.v),h=S.height(),up=b[1];
 /* engine */
 let want=0;if(S.eng==='start'){S.wait-=dt;if(S.wait<=0){S.eng='on';S.ev.push(['on'])}}if(S.eng==='on')want=S.hold||S.auto!==undefined&&S.auto>0?(S.auto!==undefined?S.auto:1):0;
 /* with three engines, the outer two shut off once most of the speed is gone */if(M.engines>1&&S.outer&&S.eng==='on'&&-S.v[1]<OUT){S.outer=false;S.ev.push(['outer'])}const hi=S.outer?1:1/(M.engines||1),lo=ROCKET.low/(M.engines||1);let tgt=S.eng==='on'?(S.auto!==undefined?clamp(S.auto,lo,hi):S.hold?hi:lo):0;S.spool+=(tgt-S.spool)*(1-Math.exp(-dt/(tgt>S.spool?.20:S.eng==='on'?.16:.10)));if(S.eng==='off'&&S.spool<.01)S.spool=0;
 let T=S.spool*S.full();const flow=T/(ROCKET.isp*G0);if(S.fuel<=0){if(S.eng!=='off'){S.eng='off';S.ev.push(['dry']);S.ran=true}T=S.eng==='off'&&S.spool>0?T*.0:0;S.spool*=.8}else{const f=Math.min(S.fuel,flow*dt);S.fuel-=f;S.used+=f}S.on=T/ROCKET.T;
 const burn=clamp(T/ROCKET.T),A=air(u,b,S.p[1],burn),q=.5*rho(S.p[1])*dot(u,u);
 /* the flight computer: you say which way to go, it picks the lean */
 const vmax=side(S),lim=mix(.08,S.spool<.05?.36:.26,clamp((h-3)/45)),free=!S.done&&!S.contact;
 if(free){const goal=[S.steer*vmax,S.auto!==undefined||true?clamp(-S.p[2]*.22,-9,9):0];for(const k of[0,1]){const ax=k*2,ac=clamp((goal[k]-S.v[ax]-S.acc[ax]*.55)*.85,-6,6);let best=1e9,pick=0;for(let i=-8;i<=8;i++){const a=i/8*lim,bb=k?norm([S.lean[0],1,a]):norm([a,1,S.lean[1]]),f=air(u,bb,S.p[1],burn),g=(T*bb[ax]+f.n[ax]+f.ax[ax])/m,c=Math.abs(g-ac)+Math.abs(a)*.9+Math.abs(a-S.lean[k])*2;if(c<best){best=c;pick=a}}const r=.45*dt;S.lean[k]+=clamp(pick-S.lean[k],-r,r)}}else if(S.contact)S.lean=[0,0];
 const I=m*ROCKET.L*ROCKET.L/12*.85,dir=norm([S.lean[0],1,S.lean[1]]),e=cross(b,dir);let ta=cross(mul(b,18-com),A.n);let tq=sub(mul(sub(mul(e,4),mul(S.w,3.4)),I),ta);const ws=dot(S.w,b);tq=sub(tq,mul(b,dot(tq,b)));if(S.done||S.contact&&S.eng==='off')tq=[0,0,0];
 const cE=T*ROCKET.gim*com,cF=S.done?0:q*4.2*(38-com)*clamp(dot(u,b)/40),cG=S.done?0:14e3*(39-com);let left=tq,l=len(tq);const take=c=>{if(l<1||c<=0)return[0,0,0];const k=Math.min(1,c/l),g=mul(tq,k*l/len(tq));l-=k*l;return g};const tE=take(cE),tF=take(cF),tG=l>I*.02?take(cG):[0,0,0];
 /* thrust swings by a small angle to turn it: the push sideways comes with it */
 const gx=T>1?mul(cross(tE,b),1/(T*com)):[0,0,0];const push=norm(add(b,mul(gx,-1)));S.gimW=mul(gx,-1);S.finT=len(tF)/(cF+1);S.finV=tF;S.gasV=tG;
 let F=add(add(mul(push,T),add(A.ax,A.n)),[0,-m*G0,0]),TQ=add(add(ta,tE),add(tF,tG));S.air=len(add(A.ax,A.n));
 /* legs swing out by themselves near the end */
 if(!S.legGo&&h<Math.max(160,-S.v[1]*2.6)&&h<900&&!S.done&&(S.on>0||h<340)){S.legGo=true;S.ev.push(['legs'])}if(S.legGo)S.legs=Math.min(1,S.legs+dt/1.7);
 /* touching the deck */
 let hit=0;S.load=[0,0,0,0];const dn=qrot(S.deck.q,[0,1,0]);const deckVat=p=>add(S.deckV,cross(S.deckW,sub(p,S.deck.p)));
 const press=(pt,fv)=>{F=add(F,fv);TQ=add(TQ,cross(sub(pt,S.p),fv))};
 for(let i=0;i<4;i++){if(S.broken[i]||S.legs<.93)continue;const w=S.at([FEET[i][0],FEET[i][1]+S.crush[i],FEET[i][2]]),l=inDeck(w);if(l[1]<0&&l[1]>-3&&Math.abs(l[0])<DECK.X+.4&&Math.abs(l[2])<DECK.Z+.4){const rv=sub(S.vat(FEET[i]),deckVat(w)),vn=dot(rv,dn),k=6e6;let f=-l[1]*k-vn*1.7e5;if(f>ROCKET.crush){const dc=(f-ROCKET.crush)/k;S.crush[i]+=Math.min(dc,Math.max(0,-vn*dt*1.2));f=ROCKET.crush*1.05;if(S.crush[i]>ROCKET.travel){S.broken[i]=true;S.ev.push(['snap',i]);continue}}f=Math.max(0,f);hit++;S.load[i]=f;
   let a=S.anchor[i];if(!a){a=S.anchor[i]=l.slice();if(!S.touch){const rb=sub(S.v,S.deckV);S.touch={v:-vn,vy:-rb[1],vx:Math.hypot(rb[0],rb[2]),tilt:Math.acos(clamp(b[1],-1,1)),x:0,fuel:S.fuel,t:S.t};S.ev.push(['touch',-vn])}}
   let s=[a[0]-l[0],0,a[2]-l[2]],sv=sub(rv,mul(dn,vn));let ff=sub(mul(qrot(S.deck.q,s),2.4e6),mul(sv,6e4));const mx=(M.wet?.42:.62)*f,fl=len(ff);if(fl>mx){ff=mul(ff,mx/fl);const kk=mx/2.4e6;const sl=Math.hypot(s[0],s[2])||1;S.anchor[i]=[l[0]+s[0]/sl*kk,0,l[2]+s[2]/sl*kk]}press(w,add(mul(dn,f),ff))}else S.anchor[i]=null}
 S.contact=hit>0||S.contact&&S.eng==='off';S.hit=hit;
 if(hit>=2&&S.eng!=='off'&&S.v[1]-S.deckV[1]>-3.2)S.cut();if(hit>=1&&S.eng==='on'&&!S.tc)S.tc=S.t;if(S.tc&&S.t-S.tc>.5&&S.eng!=='off')S.cut();
 /* the skin: anything harder than a bump tears a tank */
 const sea=S.sea?S.sea(S.p[0],S.p[2]):0;let under=0;
 for(const s of SKIN){const w=S.at(s);if(w[1]>sea+9&&w[1]>S.deck.p[1]+3)continue;const l=inDeck(w);if(l[1]<0&&l[1]>-4&&Math.abs(l[0])<DECK.X&&Math.abs(l[2])<DECK.Z){const rv=sub(S.vat(s),deckVat(w)),vn=dot(rv,dn);if(vn<(s[1]<1&&S.broken.filter(x=>x).length<2?-6:-2.6)){boom(S.broken.some(x=>x)?'legs':S.touch?'tip':S.ran?'dry':'fast');S.hitV=-vn;break}press(w,sub(mul(dn,Math.max(0,-l[1]*4e6-vn*2e5)),mul(sub(rv,mul(dn,vn)),4e4)))}
  else if(l[1]<0&&w[1]<S.deck.p[1]&&Math.abs(l[0])<DECK.X+1&&Math.abs(l[2])<DECK.Z+1&&w[1]>-3){boom('edge');break}
  else if(w[1]<sea){const v=S.vat(s),d=Math.min(4,sea-w[1]);if(s[1]===0&&v[1]<-10||v[1]<-38){boom(S.ran?'dry':'sea');S.hitV=-v[1];break}if(!S.wet){S.wet=S.t;S.ev.push(['splash',-v[1]]);S.wetV=len(v);S.cut()}under++;press(w,sub([0,d*52e3,0],mul(v,(9e3*len(v)+2.2e4)*(s[1]===0?1.4:1))))}}
 if(S.done==='boom')return;
 S.topG=Math.max(S.topG,len(add(F,[0,m*G0,0]))/m/G0);
 S.acc=mix3(S.acc,mul(F,1/m),1-Math.exp(-dt/.12));S.v=add(S.v,mul(F,dt/m));{const wa=mul(b,ws),wp=sub(S.w,wa),Ia=m*3;S.w=add(add(wp,mul(sub(TQ,mul(b,dot(TQ,b))),dt/I)),mul(add(wa,mul(b,dot(TQ,b)*dt/Ia)),Math.exp(-dt*(hit?.8:.6))))}
 S.p=add(S.p,mul(S.v,dt));S.q=qspin(S.q,S.w,dt);
 S.peak=Math.max(S.peak,-S.v[1]);if(S.v[1]>1&&!S.contact&&!S.wet)S.rose=true;
 if(!S.done){const rel=sub(S.v,S.deckV);if(hit>=3&&S.eng==='off'&&len(rel)<.6&&b[1]>.985)S.still+=dt;else S.still=Math.max(0,S.still-dt*2);if(S.still>1.3){S.done='landed';const l=inDeck(S.at([0,ROCKET.fy,0]));S.off=Math.hypot(l[0],l[2]);S.ev.push(['landed'])}else if(S.wet&&S.t-S.wet>7){S.done='float';S.ev.push(['float'])}else if(S.touch&&S.t-S.touch.t>14){S.done=b[1]>.9?'landed':'boom';const l=inDeck(S.at([0,ROCKET.fy,0]));S.off=Math.hypot(l[0],l[2]);if(S.done==='boom')S.why='tip';S.ev.push([S.done,S.why])}}};
/* where it would stop if you held full power from this moment: the ring */
S.ring=()=>{let y=S.at([0,ROCKET.fy,0])[1],x=S.p[0],z=S.p[2],vy=S.v[1],vx=S.v[0],vz=S.v[2],f=S.fuel,sp=S.spool,wait=S.eng==='on'?0:S.eng==='start'?S.wait:.30,t=0,ou=S.outer;const dt=.05,one=1/(S.M.engines||1);if(!ou&&one===1)ou=true;if(vy>=0)return{y,x,z,t:0,up:true,ok:true};while(vy<0&&y>-400){if(wait>0)wait-=dt;else{if(ou&&-vy<OUT)ou=false;const g=ou?1:one;sp+=((S.M.cushion||1)*g-sp)*(1-Math.exp(-dt/(g<sp?.12:.2)))}let T=f>0?sp*S.full():0;f-=T/(ROCKET.isp*G0)*dt;const m=ROCKET.dry+Math.max(0,f),r=rho(y),D=.5*r*ROCKET.CdA*vy*vy*(1-.75*clamp(T/ROCKET.T));vy+=((T+D)/m-G0)*dt;y+=vy*dt;x+=vx*dt*.8;z+=vz*dt*.5;t+=dt;if(f<=0&&T===0&&sp>.5&&t>30)break}return{y,x,z,t,ok:vy>=0,fuel:f}};
/* seconds of fuel at full power */
S.secs=()=>S.fuel/(S.full()/(ROCKET.isp*G0));
return S}
/* The computer's own landing: wait, light once, then ride the throttle down so the speed runs out at the deck. */
function Pilot(S){return dt=>{if(S.done)return;const r=S.ring(),dk=S.deck.p[1],h=S.height(),tx=(S.aimX||0)-S.p[0]-S.v[0]*.3;const vw=Math.sign(tx)*Math.min(Math.sqrt(2*1.9*Math.abs(tx)),Math.abs(tx)*.6);const vm=side(S);S.steer=clamp(vw/vm,-1,1);
 const v=-(S.v[1]-S.deckV[1]);if(S.eng==='off'&&!S.contact&&r.y<dk+(S.lit===null?14:3))S.light();
 if(S.eng==='on'){const m=S.mass(),two=S.outer&&S.M.engines>1&&v>OUT,vt=two?OUT:1.3,hh=Math.max(.05,h-(two?72:.5)),a=(v*v-vt*vt)/(2*hh),D=.5*rho(S.p[1])*ROCKET.CdA*v*v*.25/m;S.auto=clamp((Math.max(-2,a)+G0-D*.8)*m/S.full(),0,1);if(!S.contact&&(v<.9&&h<5||v<-1)){S.cut();S.auto=undefined}}else S.auto=undefined}}
