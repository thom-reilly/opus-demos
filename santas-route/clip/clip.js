// Shots for the X clip. __set(name) picks one and returns its frame count; __f(k) draws the next frame.
(()=>{const K=window.__santa,st=document.createElement('style');st.textContent='#top,#ctl,#tip{display:none!important}#nums{zoom:1.75}#where{zoom:1.75;left:auto!important;right:26px;transform:none!important;align-items:flex-end!important}#mapbox{width:640px!important}#left{font-size:22px!important}#start{zoom:1.42;width:400px!important}#start .town{width:400px}#end{zoom:1.5;width:400px!important}#end .go{display:none}#ttl{position:fixed;left:0;right:0;top:86px;text-align:center;font:400 104px/1.05 Molle,cursive;text-shadow:0 4px 40px #000a;z-index:5}';document.head.append(st);const ttl=document.createElement('div');ttl.id='ttl';document.body.append(ttl);
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=t=>{t=cl(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nm=a=>{const l=Math.hypot(...a);return[a[0]/l,a[1]/l,a[2]/l]};
const moonCam=(P,S)=>{const u=T/3.6,m=K.sky(K.utc(K.p)).moon,s=S.scl,b=[P.p[0]*S.alt,P.p[1]*S.alt,P.p[2]*S.alt],c=add(add(b,P.h,mix(1.0,7.6,u)*s),P.p,1.7*s),d=mix(40,34,sm(u)),p=add(c,m,-d*s),f=nm(add(add(m,P.p,.085),P.h,.0));S.moonK=2.1;return{p,f,u:P.p,tan:.31}};
const spin=()=>{const u=T/6.6,lo=mix(140,-88,sm(u)*.5+u*.5)*Math.PI/180,la=.30,d=2.75;const p=[Math.cos(la)*Math.cos(lo)*d,Math.cos(la)*Math.sin(lo)*d,Math.sin(la)*d];return{p,f:nm([-p[0],-p[1],-p[2]]),u:[0,0,1],tan:.42}};
let T=0;const SH={
a:{s:3.6,o:{mode:'watch',p:61.8},t:'Santa has to hit<br>8,170 homes a second',ui:'none',cam:moonCam,k:.3},
b:{s:5.2,o:{mode:'watch',p:40.3}},
c:{s:3.2,o:{mode:'watch',p:46.2,view:'front'}},
d:{s:3.6,css:'#nums>:nth-last-child(-n+2){display:none}',o:{mode:'watch',p:107.9,view:'side',yaw:0}},
e:{s:6.6,o:{mode:'watch',p:16,view:'globe'},cam:spin,k:14.8},
f:{s:4.6,o:{mode:'home',p:102},type:'Chicago'},
g:{s:3.6,o:{mode:'watch',p:169.6}}};
let c,i,ev;window.__set=n=>{c=SH[n];i=0;T=0;ev=[];ttl.innerHTML=c.t||'';if(c.css)st.textContent+=c.css;K.S.camFn=null;K.S.moonK=1;K.K=1;K.shot({n:window.__n||90,...c.o,ui:c.ui||c.o.mode});if(c.cam)K.S.camFn=c.cam;if(n==='g')for(let k=0;k<230;k++){K.step(1/60);if(k>200)K.frame(1/60);else K.warm(1/60)}for(let k=0;k<20;k++)K.hud();return Math.round(c.s*60)};
window.__f=k=>{for(let q=0;q<k;q++){if(k>1&&q===k-5)K.frame(0);T=i/60;if(c.k)K.K=typeof c.k==='function'?c.k():c.k;if(c.type){const e=document.querySelector('#q'),n=Math.floor((T-.5)/.11);if(n>=0&&n<=c.type.length&&e.value.length<n&&!c.done){e.value=c.type.slice(0,n);e.oninput()}if(T>2.0&&!c.done){c.done=1;document.querySelector('#res button').click()}}K.step(1/60);if(q>k-5)K.frame(1/60);i++}for(let q=0;q<k&&q<20;q++)K.hud();ev.push([i/60,K.mode,K.stats().homes])};window.__ev=()=>JSON.stringify(ev)})();
