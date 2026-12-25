// Shots for the X clip. __set(name) picks one and returns its frame count; __f(k) draws the next frame.
(()=>{const K=window.__heart,$=s=>document.querySelector(s),st=document.createElement('style');
st.textContent=`body.film header,body.film nav,body.film #cutbar,body.film main,body.film #load,body.film #about{visibility:hidden!important}
#dash{right:56px!important;top:46px!important;bottom:auto!important;left:auto!important;width:580px!important;gap:6px!important;padding:0!important;background:none!important;backdrop-filter:none!important}
#dash .big b{font-size:66px!important}#dash .big span{font-size:22px!important}#dash #note{display:none}
#dash .big{justify-content:flex-end!important;gap:10px!important}
#ecg{width:480px!important;height:112px!important;margin-left:auto!important}
#cap{position:fixed;left:64px;bottom:62px;font:800 78px/1.05 "Inter Tight",Arial,sans-serif;letter-spacing:-.02em;color:#fff4ee;text-shadow:0 0 46px #000c,0 0 15px #000a;white-space:pre-line;pointer-events:none;max-width:12em}`;
document.head.append(st);
const cap=document.createElement('div');cap.id='cap';document.body.append(cap);
let last='',at=0;const say=(h,t)=>{if(h!==last){cap.textContent=h;last=h;at=t}const k=Math.min(1,(t-at)/.20+(at===0?1:0));cap.style.opacity=h?k:0;cap.style.transform=`translateY(${(1-k*(2-k))*24}px)`};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),io=(a,b,t)=>{t=cl(t);return a+(b-a)*t*t*(3-2*t)};
let ev=[],U=0,i=0,c;const rec=n=>(...a)=>ev.push([U,n,...a]),Q={on:()=>true,toggle(){}};for(const n of['shut','thrill','update'])Q[n]=rec(n);
const S=K.S,film=v=>document.body.classList.toggle('film',v);
const run=(s,dt=1/60)=>{const n=Math.round(s/dt);for(let j=0;j<n;j++)K.step(dt);K.frame()};
const deep=v=>{const e=$('#depth');e.value=v*100;e.dispatchEvent(new Event('input'))};
/* back to a resting heart, nothing switched on */
const reset=()=>{film(true);K.sound(null);K.setRun(false);K.setCaf(false);K.setCut(false);K.hold();S.cutA=0;S.spin=0;S.slow=1;S.play=true;S.blood=true;S.volt=true;S.fov=.80;S.ox=0;S.oy=.3;say('',0);
 run(26);/* let the nerves settle: the model runs the body three times as fast as life */};
const cam=(a,b,t,d)=>{for(const k in a)S[k]=io(a[k],b[k],t/d)};
/* wait for the next ventricular beat, so a shot can open on one */
const toBeat=()=>{const H=K.H,n=H.S.fired;for(let k=0;k<900;k++){K.step(1/240);if(H.S.fired!==n)return}};
/* seconds, set up, frame(t) -> how fast time runs */
const SH={
a:[6.6,()=>{reset();S.cutA=Math.PI;S.r=21.2;S.el=.12;deep(0);K.setCut(true);run(1.6);S.r=19.6;S.oy=.30},
   t=>{deep(.58*Math.pow(Math.min(1,t/5.6),.78));cam({r:19.6,oy:.30,el:.12},{r:17.4,oy:.36,el:.05},t,6.6);say('Cut it open\nwhile it runs.',t);return 1}],
b:[6.4,()=>{reset();S.cutA=Math.PI;K.setCut(true);deep(.62);run(2.2);S.r=16.4;S.oy=.36;S.el=.06;toBeat();for(let k=0;k<26;k++)K.step(1/240)},
   t=>{cam({r:16.4,oy:.36,el:.06},{r:18.2,oy:.30,el:.13},t,6.4);say('Every beat starts\nas a spark.',t);return t<3.6?.14:.5}],
c:[5.2,()=>{reset();S.r=23.0;S.az=.42;S.el=.10;S.oy=.34;toBeat()},
   t=>{cam({r:23.0,az:.42,el:.10,oy:.34},{r:21.2,az:.92,el:.16,oy:.38},t,5.2);say('Then the muscle\nfollows it.',t);return 1}],
d:[6.6,()=>{reset();S.r=22.5;S.az=1.5;S.el=.14;S.oy=.36;toBeat();K.setRun(true)},
   t=>{cam({r:22.5,az:1.5,el:.14,oy:.36},{r:20.8,az:1.95,el:.10,oy:.31},t,6.6);say('Make it run\nfor the bus.',t);return 1}],
e:[4.8,()=>{reset();S.r=21.5;S.az=.3;S.el=.08;S.oy=.38;run(1.0);K.scare()},
   t=>{cam({r:21.5,az:.3,oy:.38},{r:20.0,az:.62,oy:.34},t,4.8);say('Scare it.',t);return 1}],
f:[6.0,()=>{reset();S.r=21.5;S.az=2.4;S.el=.16;S.oy=.37;K.setCaf(true);run(24)},
   t=>{cam({r:21.5,az:2.4,el:.16,oy:.37},{r:19.8,az:2.05,el:.10,oy:.32},t,6.0);say(t<2.7?'Give it three coffees.':'Eight points on top.\nThe pulse never moved.',t);return 1}],
g:[5.4,()=>{reset();S.cutA=Math.PI;K.setCut(true);deep(.59);run(2.0);S.r=17.4;S.oy=.36;toBeat();run(.35);K.poke([1.2,-2.4,2.6])},
   t=>{cam({r:17.4,oy:.36,el:.10},{r:19.6,oy:.30,el:.14},t,5.4);say(t<2.8?'Poke it, and it skips.':'What would you\ndo to it?',t);return 1}]};
window.__set=n=>{ev=[];i=0;U=0;const[sec,init,fn]=SH[n];c={sec,fn};K.sound(null);last='';cap.textContent='';init();for(let k=0;k<2;k++){fn(0);K.frame()}ev=[];K.sound(Q);return Math.round(sec*60)};
const one=draw=>{U=i/60;const v=c.fn(U);K.step(v/60);if(draw)K.frame();i++};
window.__f=k=>{for(let j=1;j<k;j++)one(false);one(true)};
window.__ev=()=>JSON.stringify(ev);
window.__shots=Object.fromEntries(Object.entries(SH).map(([k,v])=>[k,v[0]]))})();
