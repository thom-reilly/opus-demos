'use strict';
/* All sound is made here, from noise and a few tones. The tune belongs to the player: every hit plays the carol's next note. */
const CH={C:[48,52,55,60],F:[41,57,60,65],G:[43,55,59,62],Bb:[46,58,62,65],A:[45,57,61,64],Dm:[38,57,62,65],Gm:[43,55,58,62],Eb:[39,55,58,63],D:[38,54,57,62],Cm:[36,55,60,63]};
function Sound(offline,clock){const A=offline||new(window.AudioContext||window.webkitAudioContext)(),now=clock||(()=>A.currentTime),out=A.createGain();out.gain.value=0;const cmp=A.createDynamicsCompressor();cmp.threshold.value=-14;cmp.ratio.value=4;cmp.attack.value=.004;cmp.release.value=.2;out.connect(cmp).connect(A.destination);const sr=A.sampleRate;let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},hz=m=>440*Math.pow(2,(m-69)/12);
const mk=(s,f)=>{const b=A.createBuffer(1,sr*s|0,sr);f(b.getChannelData(0));return b},white=mk(2,d=>{for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}),brown=mk(3,d=>{let b=0;for(let i=0;i<d.length;i++){b=b*.98+(rnd()*2-1)*.16;d[i]=b}});
const hall=A.createConvolver();hall.buffer=mk(2.6,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/sr;l+=((rnd()*2-1)-l)*(.6*Math.exp(-t*1.6)+.05);d[i]=l*Math.exp(-t*2.1)*.55}});const hg=A.createGain();hg.gain.value=.42;hall.connect(hg).connect(out);const mus=A.createGain();mus.gain.value=.9;mus.connect(out);const mw=A.createGain();mw.gain.value=.55;mus.connect(mw).connect(hall);
const env=(t,g,at,dur)=>{const v=A.createGain();v.gain.setValueAtTime(1e-4,t);v.gain.exponentialRampToValueAtTime(g,t+at);v.gain.exponentialRampToValueAtTime(1e-4,t+dur);return v};
const tone=(t,f0,f1,g,at,dur,type='sine',to=mus)=>{const o=A.createOscillator(),v=env(t,g,at,dur);o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);o.connect(v).connect(to);o.start(t);o.stop(t+dur+.05);return o};
const burst=(b,t,type,f0,f1,g,at,dur,q=.7,wet=.3)=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;const fl=A.createBiquadFilter();fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+dur);const v=env(t,g,at,dur),w=A.createGain();w.gain.value=wet;s.connect(fl).connect(v);v.connect(out);v.connect(w).connect(hall);s.start(t,rnd()*1.5);s.stop(t+dur+.1)};
/* a glockenspiel, a music-box pluck, a choir "ah", sleigh bells, a bass */
const glock=(t,m,g=1)=>{const f=hz(m);tone(t,f,f,.20*g,.003,1.5);tone(t,f*2,f*2,.07*g,.003,.8);tone(t,f*2.76,f*2.76,.07*g,.002,.35);tone(t,f*5.4,f*5.4,.035*g,.001,.14)};
const pluck=(t,m,g=1)=>{const f=hz(m);tone(t,f,f,.10*g,.004,.8,'triangle');tone(t,f*3,f*3,.02*g,.002,.2)};
const choir=(t,m,g=1,d=1.1)=>{const f=hz(m);for(const[F,q,k]of[[720,6,1],[1180,8,.6],[2700,9,.22]]){const b=A.createBiquadFilter();b.type='bandpass';b.frequency.value=F;b.Q.value=q;const v=env(t,.42*g*k,.07,d);b.connect(v).connect(mus);for(const e of[-6,5]){const o=A.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=e;o.connect(b);o.start(t);o.stop(t+d+.05)}}};
const bass=(t,m,g=1)=>{const f=hz(m);tone(t,f,f,.30*g,.01,.7,'triangle');tone(t,f,f,.22*g,.01,.5)};
const jing=(t,g=1)=>{for(const f of[5200,6700,8300])burst(white,t,'bandpass',f,f*.98,.10*g,.004,.16,14,.2)};
/* k layers: the better the streak, the bigger the band */
const word=(t,x,k,g=1)=>{const c=CH[x.c]||CH.C;glock(t,x.m,1.1*g);jing(t,.7*g);if(k>=2){pluck(t+.01,c[1]+12,g);pluck(t+.05,c[2]+12,g);pluck(t+.09,c[3]+12,g)}if(k>=5)bass(t,c[0],g);if(k>=10){choir(t,x.m-12,.42*g,.9+x.b*.2);choir(t,c[2],.22*g,.9)}if(k>=15){glock(t+.0,x.m+12,.35*g);glock(t+.07,c[3]+24,.25*g);jing(t+.12,.5*g)}};
const vowel=(t,f0,f1,d,g,F0,F1)=>{const o=A.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);const v=env(t,g,.012,d);for(const k of[1,2.6]){const b=A.createBiquadFilter();b.type='bandpass';b.Q.value=5;b.frequency.setValueAtTime(F0*k,t);b.frequency.exponentialRampToValueAtTime(F1*k,t+d);o.connect(b);b.connect(v)}const w=A.createGain();w.gain.value=.25;v.connect(out);v.connect(w).connect(hall);o.start(t);o.stop(t+d+.05)};
let on=false;const T=()=>now()+.002,ok=()=>on;
return{ctx:A,on:()=>on,set(v){on=v;if(A.resume&&!offline)A.resume();out.gain.cancelScheduledValues(now());out.gain.setTargetAtTime(on?.95:0,now(),.05);return on},
 now:()=>A.currentTime,
 /* one note of the carol at an exact time; k is how long the chain is */
 note(at,x,k){if(!ok())return;const t=Math.max(at,T()),c=CH[x.c]||CH.C;glock(t,x.m,.95);if(k>2)glock(t,x.m+12,.22);jing(t,.28);if(k>=5)pluck(t,c[1+(k%3)]+12,.9);if(k>=9)choir(t,x.m-12,.26,.5);if(k>=16)glock(t+.05,c[3]+24,.22)},
 /* the band underneath, one beat at a time */
 beat(at,n,c0,k){if(!ok())return;const t=Math.max(at,T()),c=CH[c0]||CH.C;if(n%4===0)bass(t,c[0],.42+Math.min(.5,k*.03));else if(n%4===2)bass(t,c[0]+7,.24+Math.min(.3,k*.02));jing(t,n%2?.42:.22);if(k>=4)pluck(t+.0,c[1+n%3],.55);if(k>=12&&n%4===0)burst(brown,t,'lowpass',260,60,.7,.003,.18)},
 knock(v,big){if(!ok())return;const t=T(),g=clamp(v/9,.05,1);burst(brown,t,'lowpass',big?420:760,120,.55*g,.002,.10,.6,.15);burst(white,t,'bandpass',1400+rnd()*900,700,.10*g,.001,.04,1.5,.1)},
 pack(n){if(!ok())return;const t=T();burst(white,t,'bandpass',900+n*180,1700,.34,.01,.09,1,.1);tone(t,hz(60+[0,0,4,7,12,16][n]),hz(60+[0,0,4,7,12,16][n]),.12,.004,.22,'triangle',out);if(n===5){glock(t,84,.5);glock(t+.06,88,.4)}},
 bang(b){if(!ok())return;const t=T(),k=b?1:.6;burst(brown,t,'lowpass',900,45,2.6*k,.002,.55,.5);burst(white,t,'bandpass',2600,300,1.0*k,.001,.22,.6);tone(t,150,38,.7*k,.002,.38,'sine',out)},
 glass(){if(!ok())return;const t=T();for(let i=0;i<7;i++){const f=2200+rnd()*4200;tone(t+rnd()*.12,f,f*.98,.06,.001,.14+rnd()*.25,'sine',out)}burst(white,t,'highpass',3000,6000,.5,.001,.16)},
 zap(){if(!ok())return;const t=T();burst(white,t,'bandpass',4200,900,.4,.001,.16,3);tone(t,1800,240,.10,.001,.14,'square',out)},
 roll(d){if(!ok())return;const t=T();for(let i=0;i<d*22;i++)burst(brown,t+i/22,'lowpass',500,140,.12+.30*i/(d*22),.002,.06,.6,.2)},
 boomer(){if(!ok())return;const t=T();[36,48,55,60,64,67,72,76,79,84].forEach((m,i)=>{pluck(t+i*.03,m,1.1);if(i>3)glock(t+i*.05,m+12,.6)});choir(t,67,.6,2.6);choir(t,60,.5,2.6);choir(t,64,.5,2.6);burst(brown,t,'lowpass',700,40,2.4,.003,.9);burst(white,t+.05,'highpass',2500,7000,.35,.25,1.2,.4)},
 word(x,k){if(ok())word(T(),x,k)},
 cell(m,k,x){if(!ok())return;const t=T(),c=CH[x.c]||CH.Gm;[0,.17,.255,.34].forEach((d,i)=>{glock(t+d,m[i],.9);if(k>=5)glock(t+d,m[i]-12,.4)});jing(t);jing(t+.34,.6);bass(t,c[0],1.1);if(k>=5)bass(t+.34,c[0]+12,.6);if(k>=8)choir(t,c[3],.45,.9),choir(t,c[1],.35,.9)},
 /* a whole line in time */
 line(xs,bpm,k=12,d=.0){if(!ok())return;let t=T()+d;for(const x of xs){word(t,x,k,.9);t+=x.b*60/bpm}},
 finish(bossy){if(!ok())return;const t=T();const c=bossy?[43,55,59,62,67,71,74,79]:[48,60,64,67,72,76,79,84];c.forEach((m,i)=>{glock(t+i*.06,m+12,.7);pluck(t+i*.06,m,1.2)});bass(t,c[0]-0,1.4);choir(t,c[4],.7,2.2);choir(t,c[2],.6,2.2);choir(t,c[3],.6,2.2);for(let i=0;i<8;i++)jing(t+i*.11,.8)},
 toss(big){if(!ok())return;const t=T();burst(white,t,'bandpass',big?500:900,big?1500:2600,big?.40:.24,.05,big?.34:.20,1.1,.1)},
 splat(k=1,big){if(!ok())return;const t=T();burst(white,t,'lowpass',5200,500,.55*k,.002,.14,.5);burst(brown,t,'lowpass',900,120,.9*k*(big?1.8:1),.003,big?.4:.16);burst(white,t+.03,'highpass',3000,5000,.10*k,.01,.20)},
 thud(){if(!ok())return;const t=T();burst(brown,t,'lowpass',500,80,1.1,.003,.22);tone(t,110,60,.25,.004,.16,'sine',out)},
 yelp(p=1){if(!ok())return;const t=T(),b=430*p;const k=rnd();if(k<.4)vowel(t,b*1.1,b*1.9,.16,.5,500,900);else if(k<.7)vowel(t,b*1.9,b*.9,.24,.5,900,420);else{vowel(t,b*1.5,b*1.7,.08,.45,700,600);vowel(t+.10,b*1.9,b*1.1,.17,.45,900,420)}},
 giggle(p=1){if(!ok())return;const t=T();for(let i=0;i<4;i++)vowel(t+i*.085,440*p*(1.5-i*.10),440*p*(1.35-i*.1),.06,.22,700,800)},
 huh(p=1){if(!ok())return;vowel(T(),380*p,560*p,.13,.25,450,700)},
 clang(){if(!ok())return;const t=T();for(const[f,g,d]of[[523,.22,1.1],[1190,.16,.8],[1980,.12,.5],[3110,.09,.35]])tone(t,f,f*.995,g,.002,d,'sine',out);burst(white,t,'highpass',2500,4000,.25,.001,.06)},
 crack(){if(!ok())return;const t=T();burst(white,t,'bandpass',2600,500,.9,.002,.16,1);burst(brown,t,'lowpass',300,60,1.6,.004,.5);for(let i=0;i<4;i++)burst(white,t+.05+rnd()*.25,'bandpass',900+rnd()*2500,500,.18,.002,.06,2)},
 wind(p=1){if(!ok())return;tone(T(),300*p,620*p,.05,.2,.5,'triangle',out)},
 lob(){if(!ok())return;burst(white,T(),'bandpass',1500,500,.16,.04,.3,1)},
 ouch(k){if(!ok())return;const t=T();burst(white,t,'lowpass',6000,300,1.1,.002,.35,.5);burst(brown,t,'lowpass',500,60,1.8,.003,.4);for(const[m,d]of[[61,0],[60,.0],[55,.09]])tone(t+d,hz(m),hz(m)*.9,.10,.004,.45,'sawtooth',out)},
 sour(){if(!ok())return;const t=T();tone(t,hz(63),hz(60),.10,.01,.30,'triangle',out);tone(t,hz(64),hz(61),.10,.01,.30,'triangle',out)},
 pop(){if(!ok())return;tone(T(),260,520,.07,.004,.07,'sine',out)},
 dry(){if(!ok())return;burst(white,T(),'bandpass',1800,900,.10,.003,.05,2)},
 sleigh(){if(!ok())return;const t=T();for(let i=0;i<26;i++)jing(t+i*.27,.55*Math.sin(Math.PI*(i+.5)/26))},
 power(){if(!ok())return;const t=T();[72,76,79,84,88].forEach((m,i)=>glock(t+i*.055,m,.8));jing(t);jing(t+.2)},
 santa(){if(!ok())return;const t=T();for(let i=0;i<3;i++)vowel(t+i*.26,150-i*14,112-i*12,.2,.85,430,360);tone(t+.8,hz(50),hz(44),.16,.02,.6,'sawtooth',out)},
 granny(){if(!ok())return;const t=T();vowel(t,520,820,.12,.6,700,1000);vowel(t+.14,840,480,.4,.6,1000,600)},
 hop(){if(!ok())return;burst(brown,T(),'lowpass',300,70,.5,.005,.18)},
 roar(){if(!ok())return;const t=T();vowel(t,95,60,1.3,1.2,380,230);vowel(t+.05,99,58,1.3,1.0,500,260);burst(brown,t,'lowpass',240,60,1.6,.2,1.7);[43,46,50].forEach(m=>tone(t,hz(m),hz(m),.10,.1,1.8,'sawtooth',mus))},
 fall(){if(!ok())return;const t=T();for(let i=0;i<7;i++)burst(brown,t+i*.16+rnd()*.05,'lowpass',420,50,1.7,.005,.6);burst(white,t+.2,'lowpass',2600,200,.7,.2,1.8,.4)},
 over(){if(!ok())return;const t=T();[67,65,63,60].forEach((m,i)=>{glock(t+i*.24,m,.8);pluck(t+i*.24,m-12,1.3)})},
 star(i){if(!ok())return;const t=T();glock(t,72+[0,4,7][i],1);glock(t+.05,84+[0,4,7][i],.6);jing(t)}}}
