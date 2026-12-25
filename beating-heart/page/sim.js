'use strict';
/* The heart itself. Three things run together:
   1. Electricity: a spark spreads from cell to cell through the walls, on a 2.4 mm grid, at measured speeds. A cell that just fired can't fire again for a while.
   2. Pressure and flow: each chamber squeezes as its own cells fire. Valves only open when pressure pushes them. Blood goes round a closed loop.
   3. Nerves: they read the blood pressure and set the pace, the strength and how tight the vessels are.
   Times are seconds, pressures mmHg, volumes ml. */
function Heart(m){
const[ex,ey,ez]=m.en,NN=ex*ey*ez,map=new Int32Array(NN).fill(-1),cells=[];for(let q=0;q<NN;q++)if(m.cls[q]){map[q]=cells.length;cells.push(q)}
const N=cells.length,cls=new Uint8Array(N),side=new Uint8Array(N),dep=new Float32Array(N),px=new Float32Array(N*3);for(let i=0;i<N;i++){const q=cells[i];cls[i]=m.cls[q];side[i]=m.side[q];dep[i]=m.cdep[q]/255;const x=q%ex,y=(q/ex|0)%ey,z=q/(ex*ey)|0;px[i*3]=m.o[0]+x*m.eh;px[i*3+1]=m.o[1]+y*m.eh;px[i*3+2]=m.o[2]+z*m.eh}
const SPEED={at:85,wall:58,fast:230};
/* neighbors: 18 around each cell, with how long the spark takes to get there */
const NB=18,nb=new Int32Array(N*NB).fill(-1),nd=new Float32Array(N*NB);{const of=[];for(let z=-1;z<2;z++)for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const k=x*x+y*y+z*z;if(k===1||k===2)of.push([x,y,z,Math.sqrt(k)*m.eh])}for(let i=0;i<N;i++){const q=cells[i],x=q%ex,y=(q/ex|0)%ey,z=q/(ex*ey)|0;let c=0;for(const[a,b,e,d]of of){const X=x+a,Y=y+b,Z=z+e;if(X<0||Y<0||Z<0||X>=ex||Y>=ey||Z>=ez)continue;const j=map[(Z*ey+Y)*ex+X];if(j<0||(cls[i]===1)!==(cls[j]===1))continue;nb[i*NB+c]=j;nd[i*NB+c]=d/(cls[i]===1?SPEED.at:cls[i]===3&&cls[j]===3?SPEED.fast:SPEED.wall);c++}}}
const pairs=[[],[],[]];for(let i=0;i<N;i++){const q=cells[i],x=q%ex;for(const[k,o]of[[0,1],[1,ex],[2,ex*ey]]){if(k===0&&x===ex-1)continue;const j=q+o<NN?map[q+o]:-1;if(j>=0&&(cls[i]===1)===(cls[j]===1))pairs[k].push(i,j)}}const PR=pairs.map(p=>Int32Array.from(p));
const nearest=(p,ok)=>{let b=-1,d=1e9;for(let i=0;i<N;i++){if(ok&&!ok(i))continue;const e=(px[i*3]-p[0])**2+(px[i*3+1]-p[1])**2+(px[i*3+2]-p[2])**2;if(e<d){d=e;b=i}}return b};
const L=(u,w,s)=>[0,1,2].map(i=>m.U[i]*u+m.W[i]*w+m.A[i]*s);
const SA=nearest(add(m.CRA,[.2,2.4,.3]),i=>cls[i]===1),AVN=nearest(add(add(m.TV,mul(m.A,-.7)),mul(norm(sub(m.MV,m.TV)),1.7)),i=>cls[i]===1);
/* where the wiring first touches muscle: three spots on the left, one on the right */
const EXIT=[[L(2.2,0,2.8),.020],[L(-.6,-2.1,3.6),.024],[L(-.4,2.2,3.8),.026],[L(5.0,.3,3.9),.030]].map(([p,t])=>[nearest(p,i=>cls[i]===3),t]);
const HIS=N,last=new Float64Array(N).fill(-9),apd=new Float32Array(N).fill(.2);
/* events in time order */
const ht=[],hc=[];const push=(t,c)=>{let i=ht.length;ht.push(t);hc.push(c);while(i){const p=i-1>>1;if(ht[p]<=t)break;ht[i]=ht[p];hc[i]=hc[p];i=p}ht[i]=t;hc[i]=c},pop=()=>{const t=ht[0],c=hc[0],T=ht.pop(),C=hc.pop(),n=ht.length;if(n){let i=0;for(;;){let k=2*i+1;if(k>=n)break;if(k+1<n&&ht[k+1]<ht[k])k++;if(ht[k]>=T)break;ht[i]=ht[k];hc[i]=hc[k];i=k}ht[i]=T;hc[i]=C}return[t,c]};
const S={t:0,rr:.92,hr:65,ev:[],fired:0};let sa=.35,lastAV=-9,lastV=-9,hisT=-9,rate=65/60,nCount=0,beatT=[];
/* nerves and what the visitor does */
const G={vag:.80,sym:.08,adr:0,ex:0,exT:0,caf:0,cafT:0,fright:0,res:1};
const fire=(t,i)=>{const di=t-last[i]-apd[i];if(di<.012)return false;const b=S.rr,q=cls[i]===1?.17*Math.pow(b/.92,.25):.262*Math.pow(b/.92,.42)*(1+.17*dep[i]);last[i]=t;apd[i]=q*(1-.35*Math.exp(-Math.max(0,di)/.10));return true};
const run=t1=>{while(ht.length&&ht[0]<=t1){const[t,i]=pop();if(i>=HIS){if(i===HIS){for(const[c,d]of EXIT)push(t+d,c);S.ev.push(['his',t])}continue}if(!fire(t,i))continue;if(i===SA)sa=0;if(i===AVN&&t-lastAV>.21+.09*(1-Math.min(1,G.sym*1.4))){lastAV=t;push(t+.062+.045*G.vag,HIS);hisT=t}if(cls[i]!==1){nCount++;if(t-lastV>.17){if(nCount>40){if(t-hisT>.24&&t-lastAV>.25){lastAV=t+.16;push(t+.16,AVN)}const rr=t-lastV;S.ev.push(['beat',t,rr]);lastV=t;nCount=0;beatT.push(t);if(beatT.length>7)beatT.shift();S.fired++;if(rr<2.5)S.rr+=(clamp(rr,.28,1.4)-S.rr)*.5}}}
  const o=i*NB;for(let k=0;k<NB;k++){const j=nb[o+k];if(j<0)break;const T=t+nd[o+k];if(T-last[j]>apd[j])push(T,j)}}};
/* one cell's voltage, 0 resting to 1 fired */
const SG=new Float32Array(257);for(let i=0;i<257;i++)SG[i]=1/(1+Math.exp((i-128)/16));const volt=(i,t)=>{const x=t-last[i],a=apd[i];if(x<0||x>a+.17)return 0;const e=(x-a)/(cls[i]===1?.014:.026)*16+128;return(x<.006?x/.006:1)*(1-.12*Math.min(1,x/a))*(e<0?1:e>256?0:SG[e|0])};
const Vm=new Float32Array(N),lead=norm([.45,-.88,.12]);let ecg=0;
const heartVector=t=>{for(let i=0;i<N;i++)Vm[i]=volt(i,t);let o=0;for(let k=0;k<3;k++){const p=PR[k];let s=0;for(let i=0;i<p.length;i+=2)s+=Vm[p[i]]-Vm[p[i+1]];o+=s*lead[k]}return o};
/* squeeze of a chamber = average over its cells of a twitch that starts when each one fired */
const samp=[[],[],[],[]];for(let i=0;i<N;i++)if(i%5===0){const s=side[i];samp[s===1?0:s===2?1:s===3?2:3].push(i)}
const act=(k,t)=>{const a=samp[k],at=k>1,q=Math.pow(S.rr/.92,.30),T=(at?.115:.325)*q*(1-.20*G.sym),D=(at?.09:.135)*q*(1-.42*G.sym);let s=0;for(let n=0;n<a.length;n++){const x=t-last[a[n]]-.022;if(x<=0||x>T+D)continue;s+=x<T?Math.sin(1.5708*Math.pow(x/T,.85))**2:.5+.5*Math.cos(3.14159*(x-T)/D)}return s/a.length};
/* the loop of blood */
const H={LV:125,RV:128,LA:62,RA:62,Ao:0,SV:0,Pa:0,Pv:0,p:[0,0,0,0],pAo:80,pPa:14,q:[0,0,0,0],o:[0,0,0,0],shut:[0,0,0,0],cum:[0,0,0,0,0,0]};const C={Ao:1.35,SV:85,Pa:4.6,Pv:9};H.Ao=85*C.Ao;H.SV=5.9*C.SV;H.Pa=15*C.Pa;H.Pv=9*C.Pv;
const E=[0,0,0,0];const VALVE=[.0045,.0065,.0035,.0045];/* mitral, aortic, tricuspid, pulmonary */
let press=[],svIn=0,stat={sys:120,dia:78,sv:72,co:5,ef:60,map:92,edv:125,esv:52},lo=1e9,hi=0,vlo=1e9,vhi=0,mapF=92,sumP=0,nP=0;
const hemo=dt=>{const S_=clamp(G.sym+.55*G.adr,0,1.15),con=1+1.25*S_,x=G.ex;
 const pas=(V,a,b,V0)=>a*(Math.exp(b*(V-V0))-1);
 const pl=E[0]*2.7*con*(H.LV-12)+(1-E[0])*pas(H.LV,1.7,.0165,18),pr=E[1]*.62*con*(H.RV-16)+(1-E[1])*pas(H.RV,1.0,.0140,18),pla=pas(H.LA,2.2,.0185,8)+E[2]*.24*(1+.8*S_)*(H.LA-8),pra=pas(H.RA,1.3,.0165,8)+E[3]*.17*(1+.8*S_)*(H.RA-8);
 const pAo=H.Ao/C.Ao,pPa=H.Pa/C.Pa,pSV=H.SV/C.SV+19*x+1.3*S_,pPv=H.Pv/C.Pv;const grad=[pla-pl,pl-pAo,pra-pr,pr-pPa];const R=VALVE;
 for(let k=0;k<4;k++){const w=H.o[k],open=grad[k]>0;H.o[k]=clamp(w+dt*(open?70:-85)*(k&1?1.1:1),0,1);if(w>0&&H.o[k]===0){S.ev.push(['shut',S.t,k,H.dp[k]])}const g=H.o[k];H.q[k]=g>0?(open?grad[k]/R[k]*g:grad[k]/R[k]*g*.10):0;const cap=k===1||k===3?950:900;H.q[k]=clamp(H.q[k],-60,cap)}
 H.dp=[Math.abs(E[0]-H.e0)/dt,20,Math.abs(E[1]-H.e1)/dt,10];H.e0=E[0];H.e1=E[1];
 const Rs=1.02*(1+.38*(G.res-1)+.35*G.adr*.6+.055*G.caf)*(1+.55*Math.max(0,G.sym-.08)*(1-x))/(1+1.12*x),qs=(pAo-pSV)/Rs,qv=clamp((pSV-pra)/.030/1.0,-20,900),qp=(pPa-pPv)/(.105/(1+1.8*x)),qpv=clamp((pPv-pla)/.022,-60,900);
 H.Ao+=dt*(H.q[1]-qs);H.SV+=dt*(qs-qv);H.RA+=dt*(qv-H.q[2]);H.RV+=dt*(H.q[2]-H.q[3]);H.Pa+=dt*(H.q[3]-qp);H.Pv+=dt*(qp-qpv);H.LA+=dt*(qpv-H.q[0]);H.LV+=dt*(H.q[0]-H.q[1]);
 const cu=H.cum;cu[0]+=dt*qpv;cu[1]+=dt*H.q[0];cu[2]+=dt*H.q[1];cu[3]+=dt*qv;cu[4]+=dt*H.q[2];cu[5]+=dt*H.q[3];
 H.p=[pl,pr,pla,pra];H.pAo=pAo;H.pPa=pPa;H.qv=qv;H.qpv=qpv;lo=Math.min(lo,pAo);hi=Math.max(hi,pAo);vlo=Math.min(vlo,H.LV);vhi=Math.max(vhi,H.LV);sumP+=pAo;nP++};
H.dp=[0,0,0,0];H.e0=0;H.e1=0;
const beatDone=rr=>{if(nP<50)return;stat.sys+=(hi-stat.sys)*.6;stat.dia+=(lo-stat.dia)*.6;stat.map=sumP/nP;stat.sv+=((vhi-vlo)-stat.sv)*.6;stat.edv+=(vhi-stat.edv)*.6;stat.esv+=(vlo-stat.esv)*.6;stat.ef=100*(1-stat.esv/stat.edv);if(beatT.length>2){const n=Math.min(beatT.length-1,5);const h=60*n/(beatT[beatT.length-1]-beatT[beatT.length-1-n]);S.hr=h}stat.co=stat.sv*S.hr/1000;lo=1e9;hi=0;vlo=1e9;vhi=0;sumP=0;nP=0};
/* nerves. The body's slower changes run about three times faster than life, so you don't have to wait. */
const QUICK=3;const nerves=dt=>{const q=dt*QUICK;mapF+=(H.pAo-mapF)*Math.min(1,q/2.2);G.ex+=(G.exT-G.ex)*Math.min(1,q/(G.exT>G.ex?9:14));G.caf+=(G.cafT-G.caf)*Math.min(1,q/8);if(G.fright>0)G.fright=Math.max(0,G.fright-dt);const f=G.fright>0;G.adr+=((f?1:0)-G.adr)*Math.min(1,q/(f?5:26));
 const set=91+34*G.ex+2.6*G.caf+14*G.adr,err=(mapF-set)/22,go=G.exT>0?Math.max(G.ex,.35):G.ex;
 const vt=clamp(.80+.55*err-1.5*go-(f?.48:0)-.42*G.adr,0,1),st=clamp(.08-.45*err+.88*G.ex+(f?.36:0)+.22*G.adr,0,1);G.vag+=(vt-G.vag)*Math.min(1,q/(vt<G.vag?1.6:4.5));G.sym+=(st-G.sym)*Math.min(1,q/(st>G.sym?6:11));G.res+=((1-.9*err)-G.res)*Math.min(1,q/7);
 const breath=.045*G.vag*Math.sin(S.t*2*Math.PI/4.3);rate=(100*(1-.440*G.vag)*(1+.86*clamp(G.sym+.42*G.adr,0,1.08))*(1+breath))/60};
let nc=0;const DT=.0005;
const step=dt=>{let left=dt;while(left>1e-9){const h=Math.min(DT,left);S.t+=h;left-=h;sa+=h*rate;if(sa>=1){sa-=1;push(S.t,SA)}run(S.t);if(nc%4===0){for(let k=0;k<4;k++)E[k]=act(k,S.t)}if(nc%20===0)nerves(h*20);hemo(h);if(nc%10===0){ecg=heartVector(S.t);S.trace&&S.trace(S.t,ecg)}nc++;for(let k=S.ev.length-1;k>=0&&S.ev[k][0]==='beat'&&!S.ev[k].d;k--){S.ev[k].d=1;beatDone(S.ev[k][2])}}};
/* spark for drawing: how fresh the front is, and whether the cell is still switched on */
const glow=(out,tail=.020)=>{for(let i=0;i<N;i++){const x=S.t-last[i],q=cells[i]*2;out[q]=x<0||x>.2?0:255*Math.exp(-x/tail);out[q+1]=255*volt(i,S.t)}};
return{S,G,H,E,stat,step,glow,cells:N,SA,AVN,at:i=>[px[i*3],px[i*3+1],px[i*3+2]],cls,last,ecg:()=>ecg,
 poke(p){const i=nearest(p);if(i<0)return null;const ready=S.t-last[i]>apd[i]+.012;if(ready){push(S.t+1e-6,i);for(let k=0;k<NB;k++){const j=nb[i*NB+k];if(j>=0)push(S.t+.001,j)}}return{cell:i,ready,top:cls[i]===1}},
 sprint(on){G.exT=on?1:0},scare(){G.fright=1.6;G.sym=Math.max(G.sym,.2);G.vag*=.62},coffee(n){G.cafT=n}}}
if(typeof module!=='undefined')module.exports={Heart};
