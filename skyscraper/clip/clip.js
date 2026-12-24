// Shots for the X clip. __set(name) picks one and returns its frame count; __f(k) draws the next frame.
(()=>{const K=window.__sky,st=document.createElement('style');st.textContent='nav,#act,#rule{display:none!important}#sx{display:none}main{padding:120px 64px 40px!important}header{left:64px!important;top:48px!important}h1{display:none}dl{margin:0!important;gap:44px!important}dt{font-size:30px!important}dd{font-size:70px!important}#sn{font-size:34px!important}#say h2{font-size:104px!important}#say{max-width:1400px!important}#sl::-webkit-slider-runnable-track{height:12px}#sl::-webkit-slider-thumb{width:38px;height:38px;margin-top:-13px}';document.head.append(st);
const io=(a,b,t)=>{t=Math.max(0,Math.min(1,t));return a+(b-a)*t*t*(3-2*t)},li=(a,b,t)=>a+(b-a)*Math.min(1,t);
/* name: seconds, frame function (0..1) -> options */
const SH={
a:[3.6,u=>({s:u<.16?12:io(12,.02,(u-.16)/.80),T:30+u*3,yaw:.0})],
b:[3.4,u=>({s:li(.75,1.93,u),T:40+u*3.4})],
c:[2.6,u=>({s:li(2.05,2.80,u),T:50+u*2.6})],
d:[2.6,u=>({s:li(3.12,3.72,u),T:60+u*2.6,yaw:u*.12})],
e:[3.6,u=>({s:li(4.7,6.05,u),T:70+u*3.6})],
f:[3.4,u=>({s:6.16+u*.06,T:80+u*3.4,view:'deck',yaw:io(-.10,.30,u),pit:io(.04,-.05,u)})],
g:[3.6,u=>({s:li(6.96,7.42,u),T:90+u*3.6,yaw:-.15+u*.2})],
h:[2.8,u=>({s:li(7.55,7.8,u),T:103+u*2.8,view:'crane',yaw:io(-.05,.08,u)})],
i:[3.6,u=>({s:li(8.70,8.965,u),T:120+u*3.6})],
j:[3.4,u=>({s:li(9.62,9.88,u),T:130+u*3.4,slice:true,yaw:u*.25,zoom:io(.62,.50,u)})],
k:[6.4,u=>({s:u<.86?li(10.7,12,u/.86):12,T:140+u*6.4,yaw:0,zoom:io(1.05,.92,u)})]};
let c,i,ev;window.__set=n=>{c=SH[n];i=0;ev=[];const N=Math.round(c[0]*60);const o=c[1](0);for(let k=0;k<8;k++)go(o);return N};
const go=o=>K.at(o.s,o.T,{view:o.view||'auto',slice:!!o.slice,q:2,off:{yaw:o.yaw||0,pit:o.pit||0,zoom:o.zoom||1}});
window.__f=k=>{const N=Math.round(c[0]*60),o=c[1](i/(N-1));go(o);const f=K.info();ev.push([i/60,f.day,f.tod,f.eye[1],o.s]);i+=k};window.__ev=()=>JSON.stringify(ev);window.__shots=Object.fromEntries(Object.entries(SH).map(([k,v])=>[k,v[0]]))})();
