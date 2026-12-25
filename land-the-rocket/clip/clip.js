// Shots for the X clip. __set(name) picks one and returns its frame count; __f(k) draws the next frame.
(()=>{const K=window.__rk,$=s=>document.querySelector(s),st=document.createElement('style');st.textContent=`nav,#tag,#keys,#pads,header,#jobs,#res,#film{display:none!important}body::before,body::after{display:none!important}body.ui::before{display:block!important}body:not(.ui) #hud,body:not(.ui) #gauge,body:not(.ui) #cue{display:none!important}body.ui #hud{zoom:1.5;left:36px;bottom:34px}body.ui #gauge{height:34px}body.ui #cue{font-size:170px;left:61%;top:21%}body.ui #cue small{font-size:38px}#cap{position:fixed;left:64px;bottom:56px;font:900 128px/.92 "Big Shoulders Stencil",Impact,sans-serif;color:#f1ecdc;text-shadow:0 3px 40px #000b,0 1px 8px #0008;pointer-events:none;white-space:nowrap}`;document.head.append(st);
const cap=document.createElement('div');cap.id='cap';document.body.append(cap);let last='',at=0;const say=(h,t)=>{if(h!==last){cap.innerHTML=h;last=h;at=t}const k=Math.min(1,(t-at)/.18+(at===0?1:0));cap.style.opacity=k;cap.style.transform=`translateY(${(1-k*(2-k))*26}px)`};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),io=(a,b,t)=>{t=cl(t);return a+(b-a)*t*t*(3-2*t)};
let ev=[],U=0,i=0,c;const Q={on:()=>true,toggle(){}};for(const n of['light','cut','legs','thump','boom','splash','thunder','beep','good','update'])Q[n]=(...a)=>ev.push([U,n,...a]);
const S=()=>K.S,M=k=>MISSIONS.find(m=>m.key===k),ui=v=>document.body.classList.toggle('ui',v);
/* the computer flies; stop `back` seconds before it touches down (or before it lights the engine) */
const cue=(k,back,what='touch')=>{const go=()=>K.start(M(k),{auto:true});go();let n=0;while(what==='touch'?!S().touch:S().lit===null){K.spin(1/60);n++}go();for(let j=0;j<n-Math.round(back*60)-90;j++)K.spin(1/60);for(let j=0;j<90;j++)K.tick(1/60)};
const cam=K.cam,C=(eye,at,fov)=>{cam.eye=eye;cam.at=at;cam.up=[0,1,0];cam.fov=fov};let u=0;
const deck=l=>add(S().deck.p,qrot(S().deck.q,l));
const V={
 hit:()=>C([mix(60,68,u),mix(17,22,u),mix(74,86,u)],[0,mix(33,22,cl(u*4)),0],mix(.92,.80,cl(u*4))),
 fall:()=>K.chase({az:.55+.16*u,el:.70,d:62,drop:-.01,sx:-.20,fov:.92}),
 off:()=>C(add(S().p,[58,38,74]),add(S().p,[0,14,0]),.8),
 low:()=>{const p=S().at([0,15,0]);C([64-6*u,4.5+S().sea(64,66),66],[p[0]*.8,mix(S().deck.p[1]+16,p[1],cl((p[1]-30)/40)),p[2]],.80)},
 near:()=>{const p=S().at([0,14,0]);C([-46+10*u,7.5+S().sea(-46,60),60],[p[0]*.8,Math.max(17,p[1]-5),p[2]],.86)},
 storm:()=>{const p=S().at([0,14,0]);C([58,6.5+S().sea(58,74),74],[p[0]*.7,mix(16,p[1]-4,cl((p[1]-24)/40)),0],.80)},
 edge:()=>C([26+6*u,8,86],[49,mix(17,13,u),0],.82),
 end:()=>C([-60+14*u,5+S().sea(-60,70)*.6,74-4*u],[-2,18,0],.82)};Object.assign(K.CINE,V);
/* seconds, set up, frame(t) -> how fast time runs */
const SH={
a:[3.9,()=>{K.start(M('calm'));S().p[0]=0;S().v[0]=0;while(S().height()>62)K.spin(1/240);K.cine('hit')},t=>{say(t<.9?'':'Do nothing, and this happens.',t);return t<.75?.32:io(.5,.9,(t-.75)/1.5)}],
b:[4.0,()=>{K.start(M('calm'),{auto:true});for(let j=0;j<60;j++)K.tick(1/60);K.cine('fall')},t=>{say(t<2.1?'500 miles an hour.':'13 seconds of fuel.',t);return .9}],
c:[6.6,()=>{cue('calm',3.3,'lit');K.guide=true;ui(true)},()=>1],
d:[3.6,()=>{cue('calm',3.9);K.cine('rocket')},t=>1],
e:[4.0,()=>{cue('three',3.5);K.cine('low')},t=>{say(t<.25?'':'It can’t hover. One try.',t);return 1}],
f:[4.2,()=>{cue('night',3.7);K.cine('near')},t=>{say(t<.25?'':'Do it at night.',t);return 1}],
g:[4.4,()=>{cue('storm',3.6);K.cine('storm')},t=>{say(t<.25?'':'Do it in a storm.',t);return 1}],
h:[5.2,()=>{K.start(M('wind'));const s=S();s.p=[41,23,0];s.v=[2,-3,0];s.q=qaxis([0,0,1],0);s.w=[0,0,-.12];s.legs=1;s.legs=1;s.t=20;K.cine('edge')},t=>{S().legs=1;say(t<1.5?'':'So close.',t);return 1.08}],
i:[3.5,()=>{K.setFlights(5);cue('three',.7);K.cine('end')},t=>{say(t<.3?'':'Could you land it?',t);return .9}]};
window.__set=n=>{ev=[];i=0;U=0;const[sec,init,fn]=SH[n];K.clip=true;K.fit();c={sec,fn};K.sound(null);last='';cap.innerHTML='';K.guide=false;ui(false);init();u=0;K.cut();K.exp();for(let k=0;k<2;k++){fn(0);K.frame(1/60)}ev=[];K.sound(Q);return Math.round(sec*60)};
const one=draw=>{U=i/60;u=U/c.sec;const v=c.fn(U);K.rate(v);K.tick(1/60);K.frame(1/60,!draw);if(document.body.classList.contains('ui')){K.hud();K.coach()}const s=S();Q.update(Math.min(1.25,s.on)*(s.done==='boom'?0:1),len(s.v)*(s.done?0:1),s.height(),K.M().storm?1:0,s.done==='boom'?K.F.burn:0,v);i++};
window.__f=k=>{for(let j=1;j<k;j++){one(false);if(j%6===5)K.gl.finish()}one(true)};window.__ev=()=>JSON.stringify(ev);window.__shots=Object.fromEntries(Object.entries(SH).map(([k,v])=>[k,v[0]]))})();
