// Shots for the X clip. __set(name) picks one and returns its frame count; __f(k) draws the next frame.
(()=>{const K=window.__bd,$=s=>document.querySelector(s),st=document.createElement('style');window.__hold=1;st.textContent='#res p{text-wrap:balance}nav,header,#tl,#res .row,#p-idle p,#p-idle .alt,#key{display:none!important}main{padding:200px 72px 64px!important}h2{font-size:92px!important;white-space:nowrap}#res p{font-size:36px!important;max-width:1250px!important}dt{font-size:24px!important}dd{font-size:46px!important}dl{gap:20px 60px!important}.go{font-size:46px!important;padding:32px 54px 26px!important}#count{font-size:460px!important}#p-plan{grid-template-columns:auto 1fr!important}#wire,#fire{display:none!important}#tower{zoom:1.75}body.quiet main{visibility:hidden}';document.head.append(st);
const io=(a,b,t)=>{t=Math.max(0,Math.min(1,t));return a+(b-a)*t*t*(3-2*t)},li=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));let ev=[],i=0,c,U=0;
const rec=n=>(...a)=>{if(n!=='toggle')ev.push([U,n,...a])};const S={on:()=>true,toggle(){},blast:rec('blast'),beep:rec('beep'),bang:rec('bang'),glass:rec('glass'),update:rec('update')};
const mix3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),mix=(a,b,k)=>a+(b-a)*k,T=document.createElement('div');T.style.cssText='position:fixed;inset:auto 0 0;padding:9vw 3.7vw 2.6vw;font:900 6.6vw/1.02 Overpass,sans-serif;letter-spacing:-.03em;color:#fff;background:linear-gradient(transparent,rgba(8,10,16,.78) 55%);white-space:nowrap;pointer-events:none;display:none';document.body.append(T);let last='';
/* the newest line slams in, the ones before it stay put */
const say=(h,t)=>{T.style.display=h?'':'none';if(h!==last){T.innerHTML=h.split('<br>').map(x=>'<div style="transform-origin:0 60%">'+x+'</div>').join('');last=h}const q=T.lastChild,k=Math.min(1,t/.16);if(q){q.style.transform=`scale(${1.3-.3*k*(2-k)})`;q.style.opacity=k}};
const quiet=v=>document.body.classList.toggle('quiet',v);
/* seconds, plan, start time, frame function (u 0..1, t seconds) -> {t: show clock, view, off, rate} */
const SH={
/* the hook: it lands on the church, then everything runs backward and the challenge appears */
a:[5,W=>pick(W,c=>c.f>=2&&c.f<=3&&c.i>=3?5-c.i:-1),3.1,(u,t)=>{quiet(true);const X=3.25,Y=4.2,k=io(0,1,(t-X)/(Y-X)),e=Math.min(1,t/X),R=1.45,E=3.1+X*R;K.set({view:'hook'});
 K.view('hook',[mix(34-2*e,37,k),mix(9,17,Math.min(1,k*2.2)),mix(50-5*e,70,k)],mix3([14+3*e,17.5-5.5*e,0],[13,17,0],k),1);
 say(t<1.5?'Drop this hotel.':'Drop this hotel.<br>Don’t hit the church.',t<1.5?t+.16:t-1.5);
 return{t:t>X?undefined:3.1+t*R,rate:R,seek:t>X?E+(.3-E)*k:undefined,view:'hook',keep:1}}],
b:[9.6,'bad',.35,(u,t)=>{quiet(t<7.6);if(t>=7.6&&!c.b){c.b=1;K.finish();K.verdict()}return{t:.35+t,view:'drone',off:{yaw:-.12+u*.22,zoom:io(.93,.98,u),pit:io(0,.05,u)}}}],
c:[3.6,'plan',0,(u,t)=>{const all=c.all,n=Math.floor(li(0,all.length,(t-.45)/2.4));if(n!==c.n){c.n=n;const q=all.slice(0,n);K.set({plan:q,floor:n?K.W.cols[q[n-1][0]].f:0});K.set({mode:'plan'});if(n%4===1)S.beep(false)}return{off:{yaw:io(-.3,.15,u),zoom:io(1.02,.94,u)}}}],
d:[4.8,'straight',.5,(u,t)=>{quiet(true);return{t:.5+t,view:'street',off:{pit:io(0,.10,u)}}}],
e:[5.2,'bad',.45,(u,t)=>{quiet(true);return{t:.45+t*.42,rate:.42,view:'drone',xray:true,off:{yaw:io(-.55,-.30,u),zoom:io(.66,.78,u),pit:-.06}}}],
f:[3.6,'bad',1.7,(u,t)=>{quiet(true);return{t:1.7+t,view:'roof',off:{yaw:io(.05,-.1,u)}}}],
g:[6.4,'straight',3.0,(u,t)=>{quiet(t<2.9);if(t>=2.9&&!c.b){c.b=1;K.finish();K.verdict()}return{t:3+t,view:'drone',off:{yaw:io(.25,.02,u),zoom:io(.98,.9,u)}}}]};
const go=(o,sn)=>{if(!o.keep&&last)say('',9);K.set({view:o.view,snd:null,rate:o.rate||1,xray:!!o.xray});if(!o.keep)K.off(o.off);if(o.seek!==undefined)K.seek(o.seek);if(o.t!==undefined){K.set({snd:S});K.go(o.t)}K.tick(1/60);K.pic(1/60,sn||!!o.keep)};
window.__set=n=>{ev=[];i=0;U=0;const[sec,plan,t0,fn]=SH[n];c={sec,fn,rate:1};K.set({hq:true});if(plan==='plan'){K.set({plan:[],floor:0,mode:'plan'});c.all=[];const W=K.W;for(const f of[0,1,5])W.cols.forEach((q,k)=>{if(q.f===f)c.all.push([k,Math.min(2,Math.floor(Math.abs(q.i-2.5)))+(f===5?1:0)])})}else if(!plan)K.set({mode:'idle'});else{K.sync(typeof plan==='function'?plan(K.W):plan);K.set({snd:null});K.go(t0)}ev=[];const o=fn(0,0);for(let k=0;k<4;k++)go(o,true);ev=[];c.n=undefined;return Math.round(sec*60)};
window.__f=k=>{U=i/60;const N=Math.round(c.sec*60),o=c.fn(i/(N-1),U);go(o,false);const L=K.lv(),r=o.rate||1;S.update(o.t===undefined?0:L[0],o.t===undefined?0:L[1],o.t===undefined?0:Math.min(1,o.t/8)*.6,r);i+=k};window.__ev=()=>JSON.stringify(ev);window.__shots=Object.fromEntries(Object.entries(SH).map(([k,v])=>[k,v[0]]))})();
