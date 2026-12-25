'use strict';
/* Loose things: broken glass, paint chips, plastic, coolant, dust and airbag powder. They are born where the physics says the metal tore or
   the glass gave way, with the speed that spot had, and then fly freely. Decoration only: they don't push back on anything. */
function Fx(C,bag,job){const N=C.N,R=rng(11),B=[],D=[],gone={},hit=new Uint8Array(N),smearT=new Float32Array(bag.o.length).fill(1e9);let nb=0,np=0,dirty=1,firstWall=0,fired=0;
 const lim=job.wall===2||job.wall===3?9:WX-.004,cap=job.lo?1400:4200,g3=()=>[R()*2-1,R()*2-1,R()*2-1];
 const bit=(p,t,v,s,k,lx=lim)=>{if(nb>=cap)return;nb++;if(p[0]>lx)p[0]=lx-.01;const h=Math.max(.01,p[1]),tf=(v[1]+Math.sqrt(v[1]*v[1]+19.6*h))/9.8;B.push(...p,t,...v,s,k,R(),tf,lx)};
 const puff=(p,t,v,s,k,life)=>{np++;D.push(...p,t,...v,s,k,R()*7,life,k?9:lim)};
 const at=(F,i)=>[F.p[i*4]/4096-1,F.p[i*4+1]/4096,F.p[i*4+2]/4096],st=(F,i)=>F.p[i*4+3]/32000;
 const O={gone,smearT,add(a,b,i){const t=(i+1)/2,V0=job.v,vel=n=>a?mul(sub(at(b,n),at(a,n)),2000):[V0,0,0];
  for(const p of C.parts){if(p.glass&&!(p.name in gone)&&p.name!=='screen'){let s=0,k=0;for(let n=p.n0;n<p.n1;n++){const q=st(b,n);if(q>.045)k++;s=Math.max(s,q)}
    if(k>=3||s>.16){gone[p.name]=t;dirty=1;const S=/L$/.test(p.name)?-1:/R$/.test(p.name)?1:0,cnt=job.lo?130:420;for(let c=0;c<cnt;c++){const u=R()*(p.nu-1),v=R()*(p.nv-1),x=u|0,y=v|0,q=mix3(mix3(at(b,p.id(x,y)),at(b,p.id(x+1,y)),u-x),mix3(at(b,p.id(x,y+1)),at(b,p.id(x+1,y+1)),u-x),v-y),w=vel(p.id(x,y)),r=g3();bit(q,t+R()*1.5,[w[0]*.9+r[0]*1.2,w[1]*.6+r[1]*1.1,w[2]*.6+(S?S*(.3+1.6*R()):r[2])+r[2]*.4],.005+.007*R(),0)}}}
   else if(p.name==='screen'||p.mat==='paint'||p.mat==='nose'){const G=p.name==='screen',Z=p.mat==='nose';for(let n=p.n0;n<p.n1;n++){if(hit[n])continue;const s=st(b,n);if(s<(G?.11:Z?.22:.30))continue;hit[n]=1;dirty=1;const q=at(b,n),w=vel(n),x0=C.X[n],lamp=Z&&x0[1]>.58&&Math.abs(x0[2])>.38;const c=G?2:lamp?7:Z?3:2;for(let j=0;j<c;j++){const r=g3();bit(add(q,mul(r,.012)),t+R(),[w[0]*.35-1.6*R()+r[0]*1.4,w[1]*.3+1.6*R()+r[1]*1.2,w[2]*.5+Math.sign(q[2]||1)*1.3*R()+r[2]*1.2],G?.003+.003*R():lamp?.008+.012*R():.006+.011*R()*R(),G||lamp?0:Z&&R()<.45?2:1)}}}
   else if(p.name==='radiator'&&!hit[p.n0]){let k=0;for(let n=p.n0;n<p.n1;n++)if(st(b,n)>.10)k++;if(k>8){hit[p.n0]=1;for(let c=0;c<(job.lo?120:420);c++){const n=p.n0+(R()*(p.n1-p.n0)|0),q=at(b,n),r=g3();bit(add(q,mul(r,.03)),t+R()*30,[-1.2*R()+r[0]*2.2,1.8+3.2*R(),r[2]*3.4],.005+.010*R()*R(),3)}}}}
  /* dust off the block */
  const f=b.f;if(!firstWall&&f[284]>2e4&&(job.wall<2||job.wall===4)){firstWall=1;for(let c=0;c<(job.lo?14:34);c++){const z=(R()*2-1)*.85,y=.15+R()*.75;puff([lim-.05,y,job.wall===1?-Math.abs(z)-.2:z],t+R()*26,[-1.5-3*R(),1.2*R()+(y>.6?2:-.3),z*3.5],.10+.13*R(),0,.45+.4*R());dirty=1}}
  if(job.bag&&!fired&&f[294]>=0){fired=1;const h=[f[338]-f[310],f[339],f[340]];for(let c=0;c<(job.lo?8:20);c++){const r=g3();puff(add(h,mul(r,.05)),t+4+R()*34,[r[0]*2-1.5,1.5+2.5*R(),r[2]*3.6],.05+.08*R(),1,.5+.4*R());dirty=1}}
  /* the dummy's painted face leaves a mark on the cloth */
  const c=[f[35],f[36],f[37]],q=[f[38],f[39],f[40],f[41]],hc=add(c,qrot(q,[.045,-.01,0]));for(let k=0;k<bag.o.length;k++)if(smearT[k]>1e8){const p=at(b,N+k);if(len(sub(p,hc))<.088)smearT[k]=t}},
 flush(R2){if(!dirty)return;dirty=0;R2.bits.set(new Float32Array(B));R2.puffs.set(new Float32Array(D))},
 smear(P,t){for(let i=0;i<smearT.length;i++)P.smear[i]=t>=smearT[i]?1:0},goneAt(t){const s=new Set();for(const k in gone)if(t>=gone[k])s.add(k);return s},count:()=>[nb,np]};return O}
