'use strict';
/* All sound is made in code. A heart makes almost no sound of its own: what you hear is the valves slamming shut, and blood pushing past them. */
function Sound(offline,clock){const A=offline||new(window.AudioContext||window.webkitAudioContext)(),now=clock||(()=>A.currentTime),out=A.createGain();out.gain.value=0;const cmp=A.createDynamicsCompressor();cmp.threshold.value=-16;cmp.ratio.value=4;cmp.release.value=.25;out.connect(cmp).connect(A.destination);const sr=A.sampleRate;
let sd=5;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const mk=(s,f)=>{const b=A.createBuffer(1,Math.max(1,sr*s|0),sr);f(b.getChannelData(0));return b};
const white=mk(3,d=>{for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}),brown=mk(5,d=>{let b=0;for(let i=0;i<d.length;i++){b=b*.985+(rnd()*2-1)*.14;d[i]=b*2.2}for(let i=0;i<3000;i++){const k=i/3000;d[i]=d[i]*k+d[d.length-3000+i]*(1-k)}});
/* a small room: skin and ribs around you */
const body=A.createConvolver();body.buffer=mk(.6,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/sr;l+=((rnd()*2-1)-l)*.42;d[i]=l*Math.exp(-t*16)*.9}});const bg=A.createGain();bg.gain.value=.5;body.connect(bg).connect(out);
const loop=(b,type,f,q,g=0)=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;const fl=A.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const v=A.createGain();v.gain.value=g;s.connect(fl).connect(v).connect(out);s.start();return{fl,v}};
const flow=loop(brown,'bandpass',150,.8),hiss=loop(white,'bandpass',900,.6);
let on=false;
const hit=(t,f0,f1,g,dur,q,noise)=>{const o=A.createOscillator(),v=A.createGain(),w=A.createGain();w.gain.value=.5;o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(1e-4,t);v.gain.exponentialRampToValueAtTime(g,t+.006);v.gain.exponentialRampToValueAtTime(1e-4,t+dur);o.connect(v);v.connect(out);v.connect(w).connect(body);o.start(t);o.stop(t+dur+.02);
 const s=A.createBufferSource();s.buffer=brown;s.loop=true;const fl=A.createBiquadFilter();fl.type='bandpass';fl.frequency.setValueAtTime(f0*2.1,t);fl.frequency.exponentialRampToValueAtTime(f1*1.6,t+dur*.7);fl.Q.value=q;const n=A.createGain();n.gain.setValueAtTime(1e-4,t);n.gain.exponentialRampToValueAtTime(noise,t+.008);n.gain.exponentialRampToValueAtTime(1e-4,t+dur*.8);s.connect(fl).connect(n);n.connect(out);n.connect(w);s.start(t,rnd()*2);s.stop(t+dur+.05)};
return{on:()=>on,toggle(){on=!on;if(A.resume&&!offline)A.resume();out.gain.cancelScheduledValues(now());out.gain.setTargetAtTime(on?.9:0,now(),.1);return on},
 /* k: 0 mitral, 1 aortic, 2 tricuspid, 3 pulmonary. The first two make the "lub", the last two the "dub". */
 shut(k,hard=1,rate=1){if(!on)return;const t=now(),h=clamp(hard/60,.25,1.6);if(k===0||k===2)hit(t+(k?.012:0),52,26,.95*h,.145/Math.max(.7,rate),2.2,.33*h);else hit(t+(k===3?.014:0),72,38,.55*h,.105/Math.max(.7,rate),2.8,.26*h)},
 thrill(v){if(!on)return;const t=now();const s=A.createBufferSource();s.buffer=white;const fl=A.createBiquadFilter();fl.type='bandpass';fl.frequency.value=380;fl.Q.value=.9;const g=A.createGain();g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(.3*clamp(v),t+.05);g.gain.exponentialRampToValueAtTime(1e-4,t+.3);s.connect(fl).connect(g).connect(out);s.start(t);s.stop(t+.35)},
 update(q=0,hr=65,ex=0,play=true){if(!on)return;const t=now(),S=(p,x)=>p.setTargetAtTime(x,t,.15),e=play?1:.3;S(flow.v.gain,(.015+.075*clamp(q/450)+.10*ex)*e);S(flow.fl.frequency,120+120*ex+60*clamp(q/450));S(hiss.v.gain,(.004+.030*ex)*e);S(hiss.fl.frequency,700+700*ex)}}}
