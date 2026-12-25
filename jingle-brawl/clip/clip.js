// Shots for the X clip. __set(name) picks one and returns its frame count; __f(k) draws the next k frames; __ev() lists the sounds it made.
(()=>{const J=window.__jb,G=J.G,$=s=>document.querySelector(s),st=document.createElement('style');st.textContent=`#tip,#pause,#num,header,#menu0,#over,#paused{display:none!important}#cap{position:fixed;left:0;right:0;bottom:5%;text-align:center;font:400 47px/1.02 "Bagel Fat One",sans-serif;color:#fff;filter:drop-shadow(0 0 14px #050a1c) drop-shadow(0 2px 6px #050a1c);white-space:pre-line;pointer-events:none}#cap small{display:block;font:600 27px/1.2 Fredoka;margin-top:10px}#fing{position:fixed;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;background:#ffffff55;border:3px solid #fff;pointer-events:none;opacity:0}body.nohud :is(#hud,#snow){display:none!important}body.cap #snow{display:none!important}body.end :is(#cheer,#pops){display:none!important}body.end #cap{bottom:auto;top:9%;font-size:118px;line-height:.82}body.end #cap b{font-weight:400;color:#ffc24a;display:block}`;document.head.append(st);
const cap=document.createElement('div');cap.id='cap';document.body.append(cap);const fing=document.createElement('div');fing.id='fing';document.body.append(fing);
let ev=[],T=0,t0=0,cur=null;const TIMED={note:1,beat:1};const rec=new Proxy({},{get:(_,n)=>n==='on'?()=>true:n==='ctx'?{state:'film'}:(...a)=>{let e=T;if(TIMED[n]){e=Math.max(T,T+(a[0]-J.rt));a[0]=0}ev.push([+e.toFixed(4),n,...a])}});J.snd=rec;
let timers=[];window.setTimeout=(f,ms)=>{timers.push([T+ms/1000,f]);return 0};const born=new WeakMap();const anims=()=>{for(const a of document.getAnimations()){if(!born.has(a)){born.set(a,T);a.pause()}try{a.currentTime=(T-born.get(a))*1000;const e=a.effect.getComputedTiming().endTime;if(a.constructor.name==='CSSTransition'&&a.currentTime>=e)a.finish()}catch(e){}}};
const at=(t,f)=>{let d=false;return()=>{if(!d&&T>=t-1e-6){d=true;f()}}},cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),io=t=>{t=cl(t);return t*t*(3-2*t)};
let fg=null;/* hold a finger on point p from time t until the ball is size s, then let go */
const hold=(t,s,pf)=>{let st=0,h0=0,p;return()=>{if(st===0&&T>=t){p=pf();if(!p)return;st=1;h0=T;G.snow=Math.max(G.snow,20);G.press();J.ptr.id=1;J.ptr.touch=false;J.ptr.off=0}if(st===1){const q=J.cam.px(p);J.ptr.x=q[0];J.ptr.y=q[1];fg={x:q[0],y:q[1]+(s>1?70:0),t:T};if(G.hold&&G.hold.size>=s&&T-h0>.1){st=2;J.ptr.id=null;G.release(p)}}}};
const go=(n,ups={},sd=7)=>{G.start(sd);G.tower=n-1;G.ups={...ups};G.snow=20;G.next();G.thrown=1;J.intro=9;J.mood=null;for(let i=0;i<150;i++){J.step(1/60);if(i%10===0)J.frame()}$('#cheer').className='';$('#pops').innerHTML='';document.body.className='';timers=[];ev=[]};
const lamp=k=>()=>{const q=G.items.filter(b=>b.tag==='lamp'&&!b.down);const b=k==='low'?q.sort((a,b)=>a.y-b.y)[0]:k==='any'?q[0]:q[k];return b&&[b.x,b.y,b.z+b.hz]},pt=(x,y,z=.4)=>()=>[x,y,z],bang=()=>{const b=G.items.find(b=>b.tag==='bang'&&!b.down);return b?[b.x,b.y,b.z+b.hz]:lamp('any')()};
window.__shots={at,hold,go,lamp,pt,bang,J,G};
const settle=n=>{for(let i=0;i<n;i++)J.step(1/60)};
const V=window.__V={
 /* one full-size ball into the biggest tower */
 a:{secs:3.8,init(){go(12,{},3);document.body.classList.add('nohud');G.press();G.hold.size=4;this.tl=[hold(0,5,pt(-.5,3.6))]},caps:[[0,'One snowball.'],[1.15,'']]},
 /* small ones, and each present that lands is a note */
 b:{secs:6.2,init(){go(4,{},5);this.tl=[hold(.15,3,pt(-1.3,6.2)),hold(1.75,3,pt(1.2,5.4)),hold(3.3,4,pt(0,3.4))]},caps:[[0,'Every one that lands\nplays a note.'],[2.9,'']]},
 /* boxes that go bang */
 c:{secs:4.4,init(){go(4,{},12);this.tl=[hold(.1,3,()=>{const b=G.items.filter(b=>b.tag==='bang'&&!b.down).sort((a,b)=>b.y-a.y)[1];return b&&[b.x,b.y,b.z+b.hz]}),hold(2.6,3,bang)]},caps:[[0,'Some of them\ngo bang.'],[1.6,'']]},
 /* they throw back */
 d:{secs:4.6,init(){go(3,{},6);const e=G.items.find(b=>b.tag==='elf');e.st='wind';e.et=.35;G.t=3;let q=null,done=0;this.tl=[()=>{const z=G.inc[0];if(z&&!q){q=z;q.to=[.9,3.7,11.2]}if(z&&!done&&z.t>.36){done=1;G.press();G.release([z.x+(z.to[0]-z.a[0])*.22,z.y+.1,z.z+2.2]);const s=J.cam.px([z.x,z.y,z.z]);fg={x:s[0],y:s[1],t:T}}},hold(1.35,5,()=>{const e=G.items.find(b=>b.tag==='elf'&&!b.down);return e?[e.x,e.y-.5,e.z+.2]:[0,4.5,0]})]},caps:[[0,'The elves\nthrow back.'],[2.1,'']]},
 /* the last light falls in slow motion */
 e:{secs:5.4,init(){go(5,{},8);const L=G.items.filter(b=>b.tag==='lamp').sort((a,b)=>b.y-a.y);for(const b of L.slice(1)){b.tag='gift';b.p={...b.p,kind:'gift'}}G.lamps=G.total=1;J.on.tower&&J.on.tower({name:G.name,big:G.big,key:G.key});$('#cheer').className='';J.intro=9;G.throws=2;this.l=L[0];this.tl=[hold(.1,3,()=>[this.l.x,this.l.y,this.l.z+.4])]},caps:[[0,'One light left…'],[1.5,'']]},
 /* pick a present */
 f:{secs:3.0,init(){go(1,{},9);G.offer();for(let i=0;i<50;i++)J.step(1/60);this.tl=[hold(1.5,1,()=>{const q=G.picks[1];return[q.x,q.y,q.z+.5]})]},caps:[[0,'Pick a power-up.'],[1.7,'']]},
 /* late in a run, with everything on */
 g:{secs:5.2,init(){go(11,{triple:2,bang:2,burst:1,zap:2,friend:1},10);this.tl=[hold(.1,4,pt(-.3,5.4)),hold(1.35,4,pt(.5,3.6)),hold(2.6,5,pt(0,2.8))]},caps:[[0,'Then stack them.'],[1.6,'']]},
 /* Christmas morning */
 h:{secs:4.7,init(){go(12,{},3);G.tower=13;J.mood=3;document.body.classList.add('nohud');document.body.classList.add('end');this.tl=[hold(.9,5,pt(.6,3.2))]},caps:[[0,'<span>Jingle</span><b>Brawl</b><small>Play it on your phone. Link below.</small>']]}};
window.__set=n=>{T=0;cur=V[n];cap.innerHTML='';cap.dataset.s='';fg=null;ev=[];timers=[];cur.init();T=0;ev=[];J.frame();return Math.round(cur.secs*60)};
const one=()=>{for(const f of cur.tl||[])f();timers=timers.filter(q=>{if(T>=q[0]){q[1]();return false}return true});J.step(1/60);T+=1/60};
window.__f=k=>{for(let i=0;i<k;i++)one();const u=fg?T-fg.t:9;fing.style.opacity=u<.22?1-u/.22:0;if(fg)fing.style.transform=`translate(${fg.x}px,${fg.y}px) scale(${1+u*2})`;let c='',tc=0;for(const[t,s]of cur.caps||[])if(T>=t){c=s;tc=t}if(c!==cap.dataset.s){cap.innerHTML=c;cap.dataset.s=c}document.body.classList.toggle('cap',!!c&&!document.body.classList.contains('nohud'));const q=tc===0?1:cl((T-tc)/.16);cap.style.transform=`scale(${.75+.25*q+.06*Math.sin(q*Math.PI)})`;cap.style.opacity=q;anims();J.frame();return 1};
window.__ev=()=>JSON.stringify(ev);document.body.classList.add('rec')})();
