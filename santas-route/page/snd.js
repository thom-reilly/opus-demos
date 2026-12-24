'use strict';
/* All sound is made here: Carol of the Bells (Leontovych, 1916) on a music box, sleigh bells, wind and chimes. */
function Sound(offline,clock){const A=offline||new(window.AudioContext||window.webkitAudioContext)(),now=clock||(()=>A.currentTime),out=A.createGain();out.gain.value=0;const cmp=A.createDynamicsCompressor();cmp.threshold.value=-16;out.connect(cmp).connect(A.destination);
/* a small hall */
const ir=A.createBuffer(2,A.sampleRate*2.6,A.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.6)*Math.exp(-i/A.sampleRate*1.6)}const rv=A.createConvolver();rv.buffer=ir;const rg=A.createGain();rg.gain.value=.34;rv.connect(rg).connect(out);const mus=A.createGain();mus.gain.value=.8;mus.connect(out);mus.connect(rv);
const nb=A.createBuffer(1,A.sampleRate*3,A.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;const ns=A.createBufferSource();ns.buffer=nb;ns.loop=true;const wf=A.createBiquadFilter();wf.type='bandpass';wf.frequency.value=420;wf.Q.value=.6;const wg=A.createGain();wg.gain.value=0;ns.connect(wf).connect(wg).connect(out);ns.start();
const hz=m=>440*Math.pow(2,(m-69)/12);
const bell=(m,t,v,l=1.5)=>{const f=hz(m);for(const[k,a,d]of[[1,1,1],[2.0,.32,.6],[3.01,.18,.34],[5.4,.09,.16]]){const o=A.createOscillator(),g=A.createGain();o.frequency.value=f*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.003);g.gain.exponentialRampToValueAtTime(1e-4,t+l*d);o.connect(g).connect(mus);o.start(t);o.stop(t+l*d+.05)}};
const str=(m,t,d,v)=>{for(const e of[-5,4]){const o=A.createOscillator(),g=A.createGain(),f=A.createBiquadFilter();o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=e;f.type='lowpass';f.frequency.value=900;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.12);g.gain.setValueAtTime(v,t+d*.8);g.gain.linearRampToValueAtTime(0,t+d+.12);o.connect(f).connect(g).connect(mus);o.start(t);o.stop(t+d+.2)}};
const jing=(t,v)=>{const s=A.createBufferSource();s.buffer=nb;const f=A.createBiquadFilter(),g=A.createGain();f.type='highpass';f.frequency.value=6800;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(1e-4,t+.11);s.connect(f).connect(g).connect(out);s.start(t,Math.random()*2);s.stop(t+.13);for(let i=0;i<3;i++){const o=A.createOscillator(),q=A.createGain();o.frequency.value=5200+i*1270+Math.random()*260;q.gain.setValueAtTime(v*.24,t);q.gain.exponentialRampToValueAtTime(1e-4,t+.16);o.connect(q).connect(out);o.start(t);o.stop(t+.18)}};
/* bars of three beats: [start beat, note] */
const O=[[0,82],[1,81],[1.5,82],[2,79]],up=(o,k)=>o.map(([b,n])=>[b,n+k]),run=a=>a.map((n,i)=>[i*.5,n]);
const H=[[55],[55],[55],[55]],D=[[55,67],[53,65],[51,63],[50,62]],E=[[43,55,62],[41,53,60],[39,51,58],[38,50,57]];
const bars=[];const sec=(m,h,v)=>m.forEach((x,i)=>bars.push({m:x,h:h[i%h.length],v}));
sec([O,O,O,O],[[],[],[],[]],.13);sec([O,O,O,O],D,.14);sec([O,O,O,O],E,.16);
const hi=[[0,86],[1,86],[1.5,86],[2,86]],hj=[[0,86],[.5,84],[1,82],[1.5,81],[2,79]];sec([up(O,3),up(O,3),up(O,3),up(O,3)],[[43,55,62],[41,53,62],[39,51,60],[38,50,60]],.16);
sec([run([79,79,79,82,81,79]),run([86,86,86,86,84,82]),run([81,81,81,81,82,81]),[[0,79],[1,79],[2,74]]],[[43,55,58],[46,53,62],[50,54,57],[43,55,58]],.15);sec([run([79,79,79,82,81,79]),hj,run([74,76,78,79,81,82]),run([84,82,81,79,78,76])],[[43,55,58],[48,55,60],[50,54,57],[50,54,57]],.16);
sec([O,O,O,O],E,.18);sec([O,O,O,O],D,.13);
const BEAT=.355;let on=false,nb0=0,bar=0,nj=0,jk=0,lastC=0;
return{A,toggle(){on=!on;if(A.resume&&!offline)A.resume();out.gain.linearRampToValueAtTime(on?.8:0,now()+.5);nb0=0;return on},skip(n){bar=n},
chime(r){const t=now();if(!on||t-lastC<.13)return;lastC=t;const s=[91,94,96,98,101,103];bell(s[Math.floor(r*s.length)],t,.035,.7)},
update(S){if(!on)return;const t=now();if(!nb0||nb0<t-.5)nb0=t+.1;while(nb0<t+.35){const b=bars[bar%bars.length];for(const[q,n]of b.m)bell(n,nb0+q*BEAT,b.v*(q===0?1.1:.85));for(const n of b.h)str(n,nb0,BEAT*3,.028);nb0+=BEAT*3;bar++}
wg.gain.setTargetAtTime(S.run?.05+.10*S.fast:0,t,.4);wf.frequency.setTargetAtTime(380+420*S.fast+120*Math.sin(t*.8),t,.4);if(S.run){if(!nj||nj<t-.5)nj=t+.05;while(nj<t+.3){jing(nj,jk%2?.022:.045);nj+=BEAT/ (S.fast>.5?3:2);jk++}}else nj=0}}}
