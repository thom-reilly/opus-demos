// Shots for the X clip. __set(name) works out the crash, picks a shot and returns its frame count; __f(k) draws the next frame.
(()=>{const K=window.__rc,$=s=>document.querySelector(s),st=document.createElement('style');st.textContent='nav{display:none!important}html.film header,html.film main,html.film #res,html.film #hud{visibility:hidden}html.film body::before{display:none}#hud #cap{display:none}#fcap{position:fixed;left:64px;bottom:58px;font:850 92px/1.0 Archivo,Arial,sans-serif;font-stretch:125%;letter-spacing:-.02em;color:#eceeea;text-shadow:0 3px 30px #000c,0 2px 6px #0008;pointer-events:none;white-space:nowrap}#fclk{position:fixed;left:64px;top:44px;font:850 150px/1 Archivo,Arial,sans-serif;font-stretch:125%;letter-spacing:-.03em;color:#ffd21f;text-shadow:0 3px 30px #000a;font-variant-numeric:tabular-nums;white-space:nowrap}#fclk i{display:block;font:650 38px/1.2 Archivo,Arial,sans-serif;font-style:normal;letter-spacing:0;color:#eceeea}#dot{position:fixed;width:38px;height:38px;margin:-19px;border-radius:50%;background:#fff;border:6px solid #14171a;box-shadow:0 4px 18px #0009;display:none;z-index:9}html.ui header{left:64px;top:50px;max-width:1500px}html.ui h1{font-size:112px;white-space:nowrap}html.ui body::before{height:420px}html.ui #tip{font-size:38px;margin-top:20px}html.ui main{zoom:1.42}';document.head.append(st);
const mk=id=>{const e=document.createElement('div');e.id=id;document.body.append(e);return e},cap=mk('fcap'),clk=mk('fclk'),dot=mk('dot');let last='',at=0;
const say=(h,t)=>{if(h!==last){cap.innerHTML=h.split('<br>').map(x=>`<div style="transform-origin:0 70%">${x}</div>`).join('');last=h;at=t}const q=cap.lastChild,k=Math.min(1,(t-at)/.16+(at===0?1:0));if(q){q.style.transform=`scale(${1.2-.2*k*(2-k)})`;q.style.opacity=k}};
const clock=ms=>{clk.style.display=ms===null?'none':'block';if(ms!==null)clk.innerHTML=`${(ms/1000).toFixed(3)}<i>seconds</i>`};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),io=(a,b,t)=>{t=cl(t);return a+(b-a)*t*t*(3-2*t)},li=(a,b,t)=>a+(b-a)*cl(t),mx=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
let ev=[],U=0,i=0,c;const rec=n=>(...a)=>ev.push([U,n,...a]),S={on:()=>true,toggle(){},beep:rec('beep'),bang:rec('bang'),slow:rec('slow'),update:rec('update')};
const run=async o=>{K.prepare({mph:35,wall:0,belt:1,bag:1,crumple:1,...o});while(K.run.f.length<K.run.n)await new Promise(r=>setTimeout(r,40));await new Promise(r=>setTimeout(r,60))};
const film=(v,ui)=>{document.documentElement.classList.toggle('film',v);document.documentElement.classList.toggle('ui',!!ui)};
const roll=(ph='slow')=>{K.go();K.set({mode:'play',phase:ph,playing:false,cut:0});film(true)};
/* seconds, set up, frame(u 0..1, s seconds) -> t in ms after touch, and how slow */
const SH={
/* mid-crash, then everything flies back */
a:[6.7,async()=>{await run({mph:70,wall:2});roll();K.cam.shot=(t,T,d)=>{const k=cl((U+.7)/5.6),b=io(0,1,(U-5)/1.5);return{eye:mx([1.75-1.55*k,.92+.12*k,-3.35-.35*k],[.2,1.15,-5.8],b),at:mx([-.42-.18*k,.68,-.05],[-1.8,.75,0],b),fov:li(42,38,b),dof:0}}},(u,q)=>{const s=q+.7;say(s<5.6?'A car crash lasts<br>a tenth of a second.':'',q);const t=s<5.5?13+s*13.2:13+5.5*13.2-(s-5.5)*(s-5.5)*160;clock(s<5.6?t:null);return{t,rate:s<5.5?.0132:-1}}],
/* real speed */
b:[3.0,async()=>{await run({});roll('real');K.cam.shake=1;K.cam.shot=()=>({eye:[.2,1.15,-5.8],at:[-1.8,.75,0],fov:38})},(u,s)=>{say(s<.2?'':'The US crash test:<br>35 mph.',s);clock(null);const t=-1250+s*1000;return{t:t<90?t:90+59*(1-Math.exp(-(t-90)*.0016)),rate:t<90?1:.03}}],
/* the race */
c:[9.9,async()=>{await run({});roll();K.cam.shot=(t,T,d)=>{const k=io(0,1,U/9.5);return{eye:mx([-2.62+d,1.30,-2.15],[-1.98+d,1.18,-1.66],k),at:mx([-2.02+d,1.0,-.33],[-2.06+d,1.02,-.33],k),fov:36,in:1,dof:.5}}},(u,s)=>{const r=K.run,A=[[0,9],[1.3,r.fire-1],[5.2,r.full],[7.8,r.touch],[9.9,r.touch+17]];let t=9;for(let j=1;j<A.length;j++)if(s>=A[j-1][0])t=li(A[j-1][1],A[j][1],(s-A[j-1][0])/(A[j][0]-A[j-1][0]));say(s<1.5?'':s<5.2?'The airbag has a deadline.':s<7.8?'Full.':`It beat the head by<br>${Math.round(r.touch-r.full)/1000} seconds.`,s);clock(t);return{t,rate:.006}}],
/* nothing to help */
d:[4.6,async()=>{await run({belt:0,bag:0});roll();K.cam.shot=(t,T,d)=>({eye:[-2.45+d+.2*U/4.6,1.30,-2.2],at:[-1.95+d,1.0,-.33],fov:38,in:1,dof:.5})},(u,s)=>{say('No seat belt. No airbag.',s);const t=30+s*15;clock(t);return{t,rate:.013}}],
/* faster */
e:[3.9,async()=>{await run({mph:80});roll();K.cam.shot=(t,T,d)=>({eye:[-.2-.9*U/4,1.2,-4.9],at:[-.95,.72,0],fov:41})},(u,s)=>{say('At 80 mph,<br>nothing helps.',s);const t=-1+s*17.5;clock(Math.max(0,t));return{t,rate:.0175}}],
/* two of them */
f:[4.0,async()=>{await run({mph:45,wall:4});roll();K.cam.shot=(t,T,d)=>({eye:[-1.2+2.0*U/4,3.3-.5*U/4,-5.2],at:[0,.55,0],fov:43})},(u,s)=>{say('Head-on, 45 mph each.',s);const t=-2+s*17;clock(Math.max(0,t));return{t,rate:.017}}],
/* the page itself */
g:[5.9,async()=>{await run({});K.home();K.cam.shot=null;film(false,1);dot.style.display='block'},async(u,s)=>{
 if(s>=3.45){if(!c.go){c.go=1;await run({mph:70,wall:2});dot.style.display='none';roll('real');K.cam.shake=1;K.cam.shot=()=>({eye:[-.1,1.5,-5.4],at:[-1.15,.72,0],fov:41})}say(s<4.6?'':'Your turn.',s);const w=s-3.45;const q=w<1.03?(w<.95?-1000+w*1052:w*1000-950):80+69*(1-Math.exp(-(w-1.03)*1.6));return{t:q,rate:w<1.03?1:.03}}
 say('',s);clock(null);const R=q=>$(q).getBoundingClientRect(),m=$('#mph'),b=R('#mph'),x=v=>b.left+11+(b.width-22)*(v-5)/95,y=b.top+b.height/2,v=Math.round(io(35,70,(s-.7)/1.1)),g=R('#go'),w=R('[data-w="2"]'),W=[w.left+w.width/2,w.top+w.height*.5],G=[g.left+g.width*.5,g.top+g.height*.72];let p;
 if(s<.7)p=mx([x(35)+60,y-160],[x(35),y],io(0,1,s/.6));else if(s<1.9)p=[x(v),y];else if(s<2.7)p=mx([x(70),y],W,io(0,1,(s-1.9)/.5));else p=mx(W,G,io(0,1,(s-2.7)/.55));
 if(s>=.7&&v!==K.SET.mph)K.prepare({mph:v});if(s>2.5&&K.SET.wall!==2)K.prepare({wall:2});
 dot.style.left=p[0]+'px';dot.style.top=p[1]+'px';dot.style.transform=`scale(${s>2.45&&s<2.65||s>3.3?.75:1})`;return{ui:1}}]};
window.__set=async n=>{ev=[];i=0;U=0;const[sec,init,fn]=SH[n];c={sec,fn};K.cam.shake=0;K.sound(null);last='';cap.innerHTML='';dot.style.display='none';await init();c.t=null;K.set({T:30});K.snap();return Math.round(sec*60)};
window.__f=async k=>{for(let j=0;j<k;j++){U=i/60;const o=await c.fn(i/(c.sec*60-1),U);K.sound(S);if(!o.ui){const a=c.t===null?o.t-(o.rate||0)*16:c.t;K.set({t:o.t,T:30+U});if(o.rate<0)S.update(0,.25+.5*cl((o.t+50)/120),0);else K.noise(a,o.t,o.rate);c.t=o.t}else{K.set({T:30+U});S.update(0,0,0)}K.sound(null);if(j===k-1)K.frame(1/60);i++}};
window.__ev=()=>JSON.stringify(ev);window.__shots=Object.fromEntries(Object.entries(SH).map(([k,v])=>[k,v[0]]))})();
