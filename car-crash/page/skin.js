'use strict';
/* The drawn car: every sheet of the physics is cut finer, and each fine corner remembers which four masses it hangs on. */
const MATS={paint:0,nose:1,tail:2,glass:3,pillar:4,bone:5,post:12,dark:12,sill:7,floor:8,radiator:9,cowl:10};
const NOSKIRT=new Set(['radiator','tie','floor','firewall']),ONBODY=/^(hood|nose|fender|door|rdoor|quarter|tail|trunk)/,ONCAB=/^(win|rwin|screen|back|roof|cpil)/;
function Skin(C,q=1){const nn=nodeNormals(C,C.X.flat()),X=C.X,I4=[],F=[],ix=[],groups=[];
const vert=(ids,fu,fv,flat,R,N,back)=>{const[a,b,c,d]=ids.map(i=>X[i]),n4=ids.map(i=>[nn[i*3],nn[i*3+1],nn[i*3+2]]),w=[(1-fu)*(1-fv),fu*(1-fv),(1-fu)*fv,fu*fv];const sum=A=>[0,1,2].map(k=>A[0][k]*w[0]+A[1][k]*w[1]+A[2][k]*w[2]+A[3][k]*w[3]);let p=sum([a,b,c,d]),n=norm(add(sum(n4),[1e-6,1e-6,1e-6]));
 let off=[0,0,0],m=[0,0,1];if(!flat){let s=[0,0,0];[a,b,c,d].forEach((P,k)=>{s=add(s,mul(n4[k],-dot(sub(p,P),n4[k])*w[k]*.7))});const l=len(s),lim=len(sub(b,c))*.12;s=mul(s,Math.min(1,lim/Math.max(l,1e-5)));p=add(p,s);let t=norm(add(sub(add(b,d),add(a,c)),[1e-6,1e-6,1e-6]));t=norm(sub(t,mul(n,dot(t,n))));const e=cross(n,t);const q=sub(back?add(R,mul(N,-back)):R,p);off=[dot(q,t),dot(q,e),dot(q,n)];const N2=back===undefined?N:(back?N:N);m=[dot(N2,t),dot(N2,e),dot(N2,n)]}
 I4.push(...ids);F.push(fu,fv,flat?1:0,0,...R,...off,...m);return I4.length/4-1};
for(const p of C.parts){const s=p.mat==='bone'||p.mat==='floor'||p.mat==='dark'?1:Math.max(1,Math.round(p.sub*q)),flat=MATS[p.mat]===5||MATS[p.mat]===8||MATS[p.mat]===12,cu=p.nu-1,cv=p.closed?p.nv:p.nv-1,i0=ix.length;const f=ONBODY.test(p.name)?body:ONCAB.test(p.name)?cabin:null;
 const at=(u,v)=>p.pos(u,v);const nrm=(R,u,v,vm)=>{const g=f||(p.mat==='pillar'&&v<=2/6+1e-6&&vm<2/6?cabin:p.mat==='sill'&&v<=2/6+1e-6&&vm<2/6?body:null);if(g)return norm(grad(g,R));const e=1e-3,du=sub(at(Math.min(1,u+e),v),at(Math.max(0,u-e),v)),z=clamp(v,vm-.5/cv+2e-3,vm+.5/cv-2e-3),dv=sub(at(u,z+1e-3),at(u,z-1e-3));return norm(cross(dv,du))};
 const put=(i,j,a,b)=>{const u=clamp((i+a)/cu),v=(j+b)/cv;const R=at(u,p.closed?v%1:clamp(v)),vm=(j+.5)/cv;let N=nrm(R,u,p.closed&&j===cv-1&&b===1?1:v,vm);return[R,N,[p.id(i,j),p.id(i+1,j),p.id(i,j+1),p.id(i+1,j+1)]]};
 /* which way is out: compare with the triangles */
 let flip=1;{const[R,N,ids]=put(cu>>1,p.closed?0:cv>>1,.5,.5);if(p.closed&&!f){const c=at(.5,0),d=at(.5,.5),m=mix3(c,d,.5);const r2=put(cu>>1,0,0,.5);flip=dot(r2[1],sub(r2[0],mix3(at((cu>>1)/cu,.5/cv),at((cu>>1)/cu,.5/cv+.5),.5)))<0?-1:1;p.fl=flip}}
 const rows=p.closed?cv:1;/* tubes: each side is its own strip so its corners stay sharp */
 for(let r=0;r<rows;r++){const j0=p.closed?r:0,nj=p.closed?1:cv,W=nj*s+1,base=I4.length/4;const G=[];
  for(let a=0;a<=cu*s;a++)for(let b=0;b<W;b++){const i=Math.min(cu-1,Math.floor(a/s)),j=Math.min(j0+nj-1,j0+Math.floor(b/s));let[R,N,ids]=put(i,j,a/s-i,(b/s)-(j-j0));if(!f&&!(p.mat==='pillar'&&r<2)&&!(p.mat==='sill'&&r<2))N=mul(N,flip);G.push([ids,a/s-i,b/s-(j-j0),R,N]);vert(ids,a/s-i,b/s-(j-j0),flat,R,N)}
  for(let a=0;a<cu*s;a++)for(let b=0;b<W-1;b++){const k=base+a*W+b;(a+b)&1?ix.push(k,k+W,k+W+1,k,k+W+1,k+1):ix.push(k,k+W,k+1,k+W,k+W+1,k+1)}
  /* a hem along the edge gives the sheet a thickness and the gaps between panels some depth */
  if(!p.closed&&!flat&&!NOSKIRT.has(p.name)){const T=p.glass?.004:.013,n=cu*s,m=W-1;const run=(list,inn)=>{let prev=null;list.forEach((k,q)=>{const g=G[k],h=G[inn(k)],o=norm(sub(g[3],h[3]));const n1=norm(add(mul(g[4],.55),o)),A=vert(g[0],g[1],g[2],0,g[3],n1),B=vert(g[0],g[1],g[2],0,add(add(g[3],mul(g[4],-T)),mul(o,-T*.15)),o);if(prev)ix.push(prev[0],prev[1],A,prev[1],B,A);prev=[A,B]})};
   const idx=(a,b)=>a*W+b;run([...Array(n+1)].map((_,a)=>idx(a,0)),k=>k+1);run([...Array(n+1)].map((_,a)=>idx(a,m)),k=>k-1);run([...Array(m+1)].map((_,b)=>idx(0,b)),k=>k+W);run([...Array(m+1)].map((_,b)=>idx(n,b)),k=>k-W)}}
 groups.push({name:p.name,mat:p.zone&&MATS[p.mat]===5?11:MATS[p.mat],i0,n:ix.length-i0,glass:!!p.glass,skin:MATS[p.mat]<=2})}
return{I4:new Uint16Array(I4),F:new Float32Array(F),ix:new Uint32Array(ix),groups,n:I4.length/4}}
/* normals of the masses, from the triangles around them */
function nodeNormals(C,p,out){const N=C.N,o=out||new Float32Array(N*3),T=C.Tf||(C.Tf=new Uint16Array(C.T.flatMap(t=>[t[0],t[1],t[2]])));o.fill(0);for(let k=0;k<T.length;k+=3){const a=T[k]*3,b=T[k+1]*3,c=T[k+2]*3,x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2],i=y*w-z*v,j=z*u-x*w,l=x*v-y*u;o[a]+=i;o[a+1]+=j;o[a+2]+=l;o[b]+=i;o[b+1]+=j;o[b+2]+=l;o[c]+=i;o[c+1]+=j;o[c+2]+=l}for(let i=0;i<N*3;i+=3){const q=1/(Math.hypot(o[i],o[i+1],o[i+2])||1);o[i]*=q;o[i+1]*=q;o[i+2]*=q}return o}
