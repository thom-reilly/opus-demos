'use strict';
/* The wall: a curved concrete dam cut into about 500 blocks. Shapes and joints are made here; sim.cpp works out the forces. */
function Dam(G){const D=DAM,{R,zc,th,cols,rows,rh}=D,Y0=D.H-rows*rh,dth=2*th/cols,RHO=2400,E=2e10,FT=2e6;
 const s=atob(SIM_WASM),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const I=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports,mem=I.memory.buffer,inp=new Float32Array(mem,I.inp(),32);
 const pos=(t,y,d)=>{const r=R-d;return[r*Math.sin(t),y,zc-r*Math.cos(t)]};/* angle, height, metres in from the lake side */
 /* corners and edges, a little crooked, shared by the blocks on both sides */
 const J=(i,j,k)=>hash(i*31.7+j*7.13+k*91.1)-.5,cor=(i,j)=>[-th+(i+(i>0&&i<cols?J(i,j,1)*.5:0))*dth,Y0+(j+(j>0&&j<rows?J(i,j,2)*.5:0))*rh],NE=5;
 const edge=(i,j,v)=>{const a=cor(i,j),b=v?cor(i,j+1):cor(i+1,j),o=[];for(let k=0;k<=NE;k++){const t=k/NE,q=k&&k<NE?J(i*3+k,j*5+(v?50:0),4)*(v?i>0&&i<cols:j>0&&j<rows):0;o.push([mix(a[0],b[0],t)+(v?q*.34*dth:0),mix(a[1],b[1],t)+(v?0:q*.36*rh)])}return o};
 const B=[],id=new Int16Array(cols*rows).fill(-1);
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const t=-th+(c+.5)*dth,y=Y0+(r+.5)*rh,T=D.T(y);const p=pos(t,y,T/2);let g=1e9;for(const a of[-.5,.5])for(const e of[0,T+2]){const q=pos(t+a*dth,y,e);g=Math.min(g,G.y(q[0],q[2]))}if(g>y+rh*.5-.3)continue;id[r*cols+c]=B.length;B.push({c,r,t,y,T,p,q:[0,Math.sin(-t/2),0,Math.cos(t/2)],w:(R-T/2)*dth})}
 const at=(c,r)=>c<0||c>=cols||r<0||r>=rows?-1:id[r*cols+c];
 function build(){I.clear();for(const b of B){const m=b.w*rh*b.T*RHO;inp.set([...b.p,...b.q,b.w/2,rh/2,b.T/2,m,0,0,b.w*rh]);I.add()}
  const rock=B.length;inp.set([0,-400,0,0,0,0,1,1,1,1,1e9,4,1,0]);I.add();
  const jn=(a,b,p,ax,A,L,T,sa,sb,k=1)=>{const kn=E*A/L;inp.set([...p,...ax,kn,kn*.4,kn*T*T/12,35e6*A,FT*A*k,3.2e6*A*k,FT*A*T/6*k,T,sa,sb]);I.join(a,b)};
  B.forEach((b,i)=>{const tx=[Math.cos(b.t),0,Math.sin(b.t)],R1=at(b.c+1,b.r),U=at(b.c,b.r+1),L0=at(b.c-1,b.r),D0=at(b.c,b.r-1);
   if(R1>=0){const t=b.t+dth/2;jn(i,R1,pos(t,b.y,b.T/2),[Math.cos(t),0,Math.sin(t)],rh*b.T,b.w,b.T,1,0)}else jn(i,rock,add(b.p,mul(tx,b.w/2)),tx,rh*b.T,b.w/2,b.T,1,9,6);
   if(L0<0)jn(i,rock,add(b.p,mul(tx,-b.w/2)),mul(tx,-1),rh*b.T,b.w/2,b.T,0,9,6);
   if(U>=0){const T=Math.min(b.T,B[U].T);jn(i,U,pos(b.t,b.y+rh/2,T/2),[0,1,0],b.w*T,rh,T,3,2)}
   if(D0<0)jn(i,rock,add(b.p,[0,-rh/2,0]),[0,-1,0],b.w*b.T,rh/2,b.T,2,9,6)});I.ready();return I}
 const n=B.length,ter=new Float32Array(mem,I.terp(),G.n);let wn=0,wc=0;const HL=2;/* water field handed over at half detail */
 const fields=()=>{ter.set(G.ground);I.fields(G.nx,G.nz,G.C,G.nx/HL|0,G.nz/HL|0,G.C*HL,G.X0,G.Z0)};
 const wat=new Float32Array(mem,I.watp(),(G.nx/HL|0)*(G.nz/HL|0)*4);
 /* drawing: position, normal, [block, kind+side, distance to edge, depth], [along, up]. kind: 0 lake side, 8 valley side, 16 broken inside, 24 road, 32 rail */
 const mesh=(()=>{const v=[];B.forEach((b,i)=>{const ct=Math.cos(b.t),st=Math.sin(b.t);const loc=p=>{const d=sub(p,b.p);return[d[0]*ct+d[2]*st,d[1],-d[0]*st+d[2]*ct]};
   const e=[edge(b.c,b.r,1),edge(b.c+1,b.r,1),edge(b.c,b.r,0),edge(b.c,b.r+1,0)];const ring=[];/* side, a, b going round */const run=(k,rev)=>{const q=rev?[...e[k]].reverse():e[k];for(let i=0;i<NE;i++)ring.push([k,q[i],q[i+1]])};run(2,0);run(1,0);run(3,1);run(0,1);
   const ce=[b.t,b.y],sl=(D.T(b.y+1)-D.T(b.y-1))/2;const put=(p,n,k,ed,dp,q)=>v.push(...loc(p),...(()=>{return[n[0]*ct+n[2]*st,n[1],-n[0]*st+n[2]*ct]})(),i,k,ed,dp,q[0]*R,q[1]);
   for(const f of[0,1]){const P=q=>pos(q[0],q[1],f?D.T(q[1]):0),N=q=>f?norm([-Math.sin(q[0]),-sl,Math.cos(q[0])]):[Math.sin(q[0]),0,-Math.cos(q[0])];for(const[s,a,c]of ring){const T=f?[ce,a,c]:[ce,c,a];T.forEach((q,m)=>put(P(q),N(q),f*8+s,m?0:1,f,q))}}
   for(const[s,a,c]of ring){const M=6,top=s===3&&b.r===rows-1;for(let k=0;k<M;k++){const F=(q,h)=>{const dd=D.T(q[1])*h,j=top||h===0||h===1?0:(hash(q[0]*977+q[1]*13.1+h*57)-.5);const w=[...q];if(s<2)w[0]+=j*.16*dth;else w[1]+=j*.8;return pos(w[0],w[1],dd)};const h0=k/M,h1=(k+1)/M;const p=[F(a,h0),F(c,h0),F(c,h1),F(a,h1)];let nn=norm(cross(sub(p[2],p[0]),sub(p[1],p[0])));const out=sub(p[0],b.p);if(dot(nn,out)<0)nn=mul(nn,-1);
     [0,1,2,0,2,3].forEach(m=>put(p[m],nn,(top?24:16)+s,1,m===0||m===1?h0:h1,m===0||m===3?a:c))}
    if(top)for(const side of[0,1]){const T=D.T(D.H),d0=side?T-.45:-.25,d1=side?T+.25:.45,hh=1.15;const c8=[];for(const q of[a,c])for(const dd of[d0,d1])for(const y of[-.6,hh])c8.push(pos(q[0],D.H+y,dd));const fc=[[0,1,5,4],[2,6,7,3],[1,3,7,5]];for(const f of fc){const p=f.map(k=>c8[k]);let nn=norm(cross(sub(p[1],p[0]),sub(p[2],p[0])));const mid=mul(add(add(c8[0],c8[3]),add(c8[4],c8[7])),.25);if(dot(nn,sub(p[0],mid))<0)nn=mul(nn,-1);[0,1,2,0,2,3].forEach(m=>put(p[m],nn,32+s,1,.5,m<2?a:c))}}}
  });return new Float32Array(v)})();
 const out=()=>new Float32Array(mem,I.outp(),n*12);
 /* the wall sags a little under its load; that is taken off the picture so a sound wall shows no gaps */
 const off=new Float32Array(n*7),drawn=new Float32Array(n*12),qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const rest=()=>{const o=out();B.forEach((b,i)=>{const k=i*12,q=qm([-o[k+4],-o[k+5],-o[k+6],o[k+7]],b.q);off.set([o[k]-b.p[0],o[k+1]-b.p[1],o[k+2]-b.p[2],...q],i*7)})};
 const pic=()=>{const o=out();drawn.set(o);for(let i=0;i<n;i++){const k=i*12,m=i*7,q=qm([o[k+4],o[k+5],o[k+6],o[k+7]],off.subarray(m+3,m+7));drawn[k]-=off[m];drawn[k+1]-=off[m+1];drawn[k+2]-=off[m+2];drawn.set(q,k+4)}return drawn};
 const top=new Float32Array(cols),open=new Uint8Array(cols*rows);const holes=[];let acc=0;
 const A={n,B,mesh,out,pic,rest,wat,HL,I,id,at,pos,top,open,holes,dth,cols,rows,Y0,rh,th,level:80,live:false,broke:0,act:0,isOpen:false,events:[],
  colOf:(x,z)=>{const t=Math.atan2(x,zc-z);return Math.floor((t+th)/dth)},rOf:(x,z)=>Math.hypot(x,z-zc),
  reset(level){build();fields();A.level=level;I.level(level);A.live=false;acc=0;A.settle(700);rest();A.scan();A.broke=0;A.act=0;A.events=[]},
  settle(k){I.rest(0);I.run(k);I.rest(1)},
  setLevel(y){A.level=y;I.level(y);if(!A.live){A.settle(110);rest()}},
  scan(){holes.length=0;let any=false;const o=out();for(let c=0;c<cols;c++){let t=null,lowest=null;for(let r=rows-1;r>=0;r--){const i=id[r*cols+c];if(i<0)break;const b=B[i],d=Math.hypot(o[i*12]-b.p[0],o[i*12+1]-b.p[1],o[i*12+2]-b.p[2]),op=d>1.1;open[r*cols+c]=op?1:0;if(op)any=true;if(!op&&t===null)t=b.y+rh/2;if(op&&t!==null)holes.push(i);lowest=b.y-rh/2}top[c]=t===null?(lowest??999)-3:t}A.isOpen=any;return any},
  crack(p,r=15,pw=.6,knock=1){if(!A.live){I.go();A.live=true}return I.crack(...p,r,pw,knock)},
  step(dt,lvl){if(!A.live)return;I.level(A.level=lvl);acc+=dt*660;const k=Math.min(60,Math.floor(acc));acc=Math.min(60,acc-k);if(k<1)return;A.act=I.run(k);const ne=I.evn();if(ne){const e=new Float32Array(mem,I.evp(),ne*8);for(let i=0;i<ne;i++)A.events.push(Array.from(e.subarray(i*8,i*8+8)))}A.broke=I.stat(0);A.scan()},
  /* where a line of sight first meets the wall */
  hit(o,d){let best=null;for(const dd of[0,6]){for(let t=2;t<6000;t+=0){const p=add(o,mul(d,t)),r=Math.hypot(p[0],p[2]-zc),T=clamp(p[1],0,D.H)===p[1]?D.T(p[1]):6;const s=Math.max(r-R,R-T-r);if(p[1]>D.H+2&&d[1]>=0)break;const an=Math.atan2(p[0],zc-p[2]);if(s<.15&&p[1]<=D.H+1.2&&p[1]>-6&&Math.abs(an)<th){best={p,t,th:an};break}t+=Math.max(.15,Math.min(Math.abs(s),40)*.5)}break}return best}};
 A.reset(80);return A}
