'use strict';
/* Hands the car, the dummy and the airbag to the compiled physics and gets back one packed picture per half millisecond. */
const WALLS=['wall','half','pole','cushion','car'],STEP=.0005,SHELL=new Map();
/* the airbag: two round sheets in rings, folded small behind the hub cover */
const BAG_=()=>{const J=9,K=34,R=.36,o=[],id=[[],[]],e1=norm(cross(COL,[0,0,1])),e2=cross(COL,e1),r=rng(3);for(let s=0;s<2;s++)for(let j=0;j<=J;j++){id[s][j]=[];if(j===J&&s){id[1][j]=id[0][j];continue}const n=j?K:1;for(let k=0;k<n;k++){const a=k/K*6.28318+(j&1)*.5*6.28318/K,q=j/J*R,f=Math.abs((q/.085)%2-1),pr=.022+.055*(j<3?j/3:f*.6+.4*r()),h=s?.006+.022*j/J:.052-.022*j/J+.006*r();o.push({f:[Math.cos(a)*q,Math.sin(a)*q],p:add(add(mul(e1,Math.cos(a)*(j?(s&&j<3?q*.95:pr):0)),mul(e2,Math.sin(a)*(j?(s&&j<3?q*.95:pr):0))),mul(COL,s&&j<3?.006:h)),j,s});id[s][j][k]=o.length-1}}
 const T=[];for(let s=0;s<2;s++)for(let j=0;j<J;j++)for(let k=0;k<K;k++){const A=id[s][j],B=id[s][j+1],g=(a,k)=>a[k%a.length];let t;if(!j)t=[[A[0],g(B,k),g(B,k+1)]];else if(j&1)t=[[g(A,k),g(B,k+1),g(A,k+1)],[g(A,k),g(B,k),g(B,k+1)]];else t=[[g(A,k),g(B,k),g(A,k+1)],[g(A,k+1),g(B,k),g(B,k+1)]];for(const q of t)T.push(s?[q[0],q[2],q[1]]:q)}
 const S=new Set(),E=[];for(const t of T)for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],k=a<b?a*9999+b:b*9999+a;if(!S.has(k)){S.add(k);E.push([a,b,Math.hypot(o[a].f[0]-o[b].f[0],o[a].f[1]-o[b].f[1])])}}return{o,T,E}};
function SimCore(){let I;const init=()=>{if(I)return;const s=atob(SIM_WASM),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);I=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports};
let n=0,job;const inp=()=>new Float32Array(I.memory.buffer,I.inp(),64);
/* job: v m/s, wall 0-4, belt, bag, crumple, H */
const load=j=>{init();job=j;const C=SHELL.get(j.H)||Car(j.H);SHELL.set(j.H,C);const b=api.bag=api.bag||BAG_();api.C=C;I.clear();
 for(let i=0;i<C.N;i++)I.node(C.X[i][0],C.X[i][1],C.X[i][2],C.m[i],C.rad[i],C.node[i][0],C.node[i][1],C.node[i][2]);
 const P=C.parts,st=p=>!j.crumple&&P[p].zone?3:1,E2=p=>P[p].glass?7e10:P[p].sy<30?2.2e9:2e11;
 for(const e of C.E)I.edge(e[0],e[1],e[3]*st(e[4]),E2(e[4])*P[e[4]].t*1e-3*.9,.8,1);for(const f of C.F)I.fold(f[0],f[1],f[2],f[3],f[4]*st(f[6]),f[5]*st(f[6])*(st(f[6])>1?2:1));for(const w of C.W)I.weld(w[0],w[1],w[3]*(st(w[4])>1?3:1),w[4],w[5]);
 for(let i=0;i<C.N;i++){const x=C.X[i][0],p=P[C.node[i][0]];if(x>-1.78)I.list(0,i);if(x>-(j.wall===2?2.6:2.1))I.list(1,i);if((p.name==='screen'||p.name==='cowl'||p.name==='roof'||p.name==='railL'||p.name==='winL'||p.name==='postL')&&C.X[i][2]<.35&&x>-2.9&&C.X[i][1]>.9)I.list(2,i);if((p.name.startsWith('sill')||p.name==='floor')&&x<-1.75&&x>-3.1)I.list(3,i)}
 I.carEnd();I.setStiff(j.crumple?0:1);
 const near=(q,names,k,r=9)=>{const o=[];for(const n of names){const p=C.by[n];for(let i=p.n0;i<p.n1;i++){const d=len(sub(C.X[i],q));if(d<r)o.push([d,i])}}return o.sort((a,b)=>a[0]-b[0]).slice(0,k).map(a=>a[1])};
 /* engine and wheels */
 const f=(a)=>inp().set(a);f([...ENGINE,0,0,0,1,188,9,12,10]);I.body();for(const[x,z]of[[WF,-.775],[WF,.775],[WR,-.775],[WR,.775]]){f([x,.325,z,0,0,0,1,22,.75,.75,1.25]);I.body()}
 for(const S of[-1,1])for(const x of[-1.02,-.62])for(const i of near([x,.47,.47*S],[S<0?'crushL':'crushR'],6))I.mount(0,i,9e4,9e4,2300,0);for(const i of near([-1.24,.45,0],['firewall'],5))I.mount(0,i,6e4,6e4,1500,0);
 for(let k=0;k<4;k++){const S=k&1?1:-1,q=S<0?'L':'R',fr=k<2;const L=fr?[...near([WF,.47,.5*S],['crush'+q],10),...near([WF,.66,.55*S],['apron'+q],8),...near([-1.2,.42,.47*S],['under'+q],6)]:near([WR,.42,.5*S],['rear'+q,'floor'],16);for(const i of L)I.mount(1+k,i,2.4e5,2.6e4/L.length,(fr?5.5e4:8e4)/L.length,(fr?3900:3000)/2.6e4)}
 for(const b of DUMMY.B){f([...b.x,...b.q,b.m,...b.I]);I.body()}for(const c of DUMMY.C){f(c[2]);I.capsule(5+c[0],c[1])}for(const j of DUMMY.J){f(j[2]);I.joint(5+j[0],5+j[1])}
 const at=(fr,k,q,names,c)=>{for(const i of near(q,names,c))I.attach(fr,k,i)};
 at(0,0,[-1.95,.215,-.40],['floor'],16);at(0,1,[-2.75,.215,-.40],['floor'],16);at(0,2,[-2.35,.215,.30],['floor'],16);at(1,0,[-1.47,.835,-.60],['dash'],22);at(1,1,[-1.47,.835,.45],['dash'],22);at(1,2,[-1.29,.45,-.8],['hingeL'],11);at(1,2,[-1.29,.45,.8],['hingeR'],11);at(2,0,[-1.46,.26,-.36],['firewall'],14);at(2,1,[-1.25,.42,-.58],['firewall'],14);at(2,2,[-1.25,.42,-.14],['firewall'],14);at(3,0,[-2.67,1.08,-.72],['postL'],14);at(3,1,[-2.35,1.40,-.6],['railL'],12);at(3,2,[-3.1,1.36,-.58],['railL'],12);
 for(const q of b.o){f(q.p);I.bagNode(.34/b.o.length)}for(const t of b.T)I.bagTri(...t);b.o.forEach((q,i)=>{if(q.s&&q.j<3)I.bagFix(i)});for(const e of b.E)I.edgeL(C.N+e[0],C.N+e[1],e[2],1e9,9e4,0,.03);
 f(DUMMY.belt.flat());I.ready(j.v,j.wall,+j.belt,+j.bag,j.dt||2.5e-5);n=C.N+b.o.length;return api};
const frame=()=>{I.frame(Math.round(STEP/(job.dt||2.5e-5)));const k=I.evn(),m=I.memory.buffer;return{p:new Int16Array(m,I.outp(),n*4).slice(),f:new Float32Array(m,I.foutp(),job.wall===3?940:400).slice(),e:new Float32Array(m,I.evp(),k*8).slice()}};
const api={load,frame,I:()=>I,n:()=>n};return api}
/* the numbers that go with each picture */
const TEL='t v g x wall head chest rib kneeL kneeR belt lap gas litres fire touch stroke bagHead broke pre pairs grip headHit mol sens'.split(' ');const tel=f=>Object.fromEntries(TEL.map((k,i)=>[k,f[280+i]]));
