'use strict';
/* The jobs: every column, beam, slab, wall and window as a box with a weight, and the joints that hold them together.
   Metres, kilograms, newtons. y is up, the street runs along x in front (z > 0). */
var GLASS=1,LOAD=2,FIX=4,LIGHT=8;
/* material numbers used by the picture */
var MT={conc:0,slab:1,face:2,brick:3,wall:4,stone:5,roof:6,sign:7,car:8,steel:9,wood:10,stack:11,wine:12};
function brng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function World(job){
 const W={job,B:[],J:[],cols:[],groups:[],floors:[]},R=brng(77+job.length);
 const E=3e9,FC=28e6; /* concrete: strength is the textbook figure, stiffness is a tenth of it so it can run live */
 const body=(x,y,z,hx,hy,hz,m,o={})=>{W.B.push({p:[x,y,z],q:o.q||[0,0,0,1],h:[hx,hy,hz],m,fl:o.fl||0,g:o.g||0,mesh:o.mesh||'box',mat:o.mat||0,col:o.col||[.5,.49,.46],seed:R(),ex:o.ex||0,fr:o.fr||0});return W.B.length-1};
 const rotY=a=>[0,Math.sin(a/2),0,Math.cos(a/2)],rotX=a=>[Math.sin(a/2),0,0,Math.cos(a/2)],rotZ=a=>[0,0,Math.sin(a/2),Math.cos(a/2)];
 /* joint of a concrete section b wide, d deep, l long along axis ax. re = how much steel, 1 = normal */
 const conc=(a,b,p,ax,w,d,l,re=1,tie=.5)=>{const A=w*d,kn=Math.min(E*A/l,ax===Y?6e8:5e7),i=w*d*Math.min(d,w*4)**2/12;W.J.push([a,b,p,ax,kn,kn*(ax===Y?.4:.8),(ax===Y?3:2)*E*i/l,FC*A,6e6*A*re,3.5e6*A*(.4+.6*re),.11*FC*w*d*d*re,tie*3e6*A*re])};
 const soft=(a,b,p,ax,k,cap,m=0,tie=0)=>W.J.push([a,b,p,ax,k,k,k*.25,cap*4,cap,cap*1.5,m||cap*.6,tie,1]);
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
 /* ---------- concrete frame tower */
 function frame(o){const{nx,nz,bay,h0,h,N,x0,z0,g}=o,cx=i=>x0+(i-nx/2)*bay,cz=k=>z0+(k-nz/2)*bay,top=f=>f===0?0:h0+(f-1)*h;const C=[],BX=[],BZ=[],S=[];
  const cw=f=>f<N*.36?.56:f<N*.7?.48:.40,D=.58,sl=.2,first=W.B.length;
  for(let f=0;f<N;f++){C.push([]);const a=top(f),b=top(f+1),w=cw(f)/2;for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++){const id=body(cx(i),(a+b)/2,cz(k),w,(b-a)/2-.02,w,(b-a)*w*w*4*2450,{fl:LOAD,g,mat:MT.conc,col:[.52,.50,.46],ex:1,fr:f});C[f].push(id);W.cols.push({id,f,i,k,x:cx(i),z:cz(k),y:(a+b)/2,w:w*2,hh:b-a})}}
  const c=(f,i,k)=>C[f][i*(nz+1)+k];
  for(let f=0;f<N;f++)for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++){if(f)conc(c(f-1,i,k),c(f,i,k),[cx(i),top(f),cz(k)],Y,cw(f),cw(f),h,1);else{const b=body(cx(i),-.5,cz(k),.8,.48,.8,8e3,{fl:FIX,g,mat:MT.conc,fr:-1});conc(b,c(0,i,k),[cx(i),0,cz(k)],Y,cw(0),cw(0),h0,1)}}
  /* beams, each in two halves so it can break in the middle as well as at the ends */
  for(let f=1;f<=N;f++){const y=top(f)-sl-D/2+.0,up=f<N?f:f-1,L=bay/2,bw=.36;BX.push([]);BZ.push([]);const col=(i,k)=>c(up,i,k);const m=L*bw*D*2450+1000;
   for(let k=0;k<=nz;k++)for(let i=0;i<nx;i++){const a=body(cx(i)+L/2+.12,y,cz(k),L/2-.13,D/2,bw/2,m,{g,mat:MT.conc,ex:1,fr:f}),b=body(cx(i+1)-L/2-.12,y,cz(k),L/2-.13,D/2,bw/2,m,{g,mat:MT.conc,ex:1,fr:f});BX[f-1].push([a,b]);conc(col(i,k),a,[cx(i)+.3,y,cz(k)],X,bw,D,L);conc(b,col(i+1,k),[cx(i+1)-.3,y,cz(k)],X,bw,D,L);conc(a,b,[cx(i)+L,y,cz(k)],X,bw,D,L)}
   for(let i=0;i<=nx;i++)for(let k=0;k<nz;k++){const a=body(cx(i),y,cz(k)+L/2+.12,bw/2,D/2,L/2-.13,m,{g,mat:MT.conc,ex:1,fr:f}),b=body(cx(i),y,cz(k+1)-L/2-.12,bw/2,D/2,L/2-.13,m,{g,mat:MT.conc,ex:1,fr:f});BZ[f-1].push([a,b]);conc(col(i,k),a,[cx(i),y,cz(k)+.3],Z,bw,D,L);conc(b,col(i,k+1),[cx(i),y,cz(k+1)-.3],Z,bw,D,L);conc(a,b,[cx(i),y,cz(k)+L],Z,bw,D,L)}
   /* floor, four pieces to a bay */
   const ys=top(f)-sl/2,q=L/2;for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const s=[];for(let u=0;u<2;u++)for(let v=0;v<2;v++){const id=body(cx(i)+q+u*L,ys,cz(k)+q+v*L,q-.01,sl/2,q-.01,L*L*(f===N?520:590),{g,mat:MT.slab,col:[.50,.48,.45],ex:f===N?2:1+(R()*3|0)*.1,fr:f});s.push(id);
     const bx=BX[f-1][(k+v)*nx+i][u],bz=BZ[f-1][(i+u)*nz+k][v];conc(bx,id,[cx(i)+q+u*L,ys-.1,cz(k)+v*bay],Z,L,sl,q,.7,.6);conc(bz,id,[cx(i)+u*bay,ys-.1,cz(k)+q+v*L],X,L,sl,q,.7,.6)}
     conc(s[0],s[2],[cx(i)+L,ys,cz(k)+q],X,L,sl,L,.6);conc(s[1],s[3],[cx(i)+L,ys,cz(k)+q+L],X,L,sl,L,.6);conc(s[0],s[1],[cx(i)+q,ys,cz(k)+L],Z,L,sl,L,.6);conc(s[2],s[3],[cx(i)+q+L,ys,cz(k)+L],Z,L,sl,L,.6);S.push(s)}
   /* outside walls hang off the edge of the floor */
   if(f>=2||o.shop){const f0=f-1,yb=top(f0),hh=top(f)-yb,ym=yb+hh/2;const pane=(x,z,yaw,bm,bt,ax,e)=>{const id=body(x,ym,z,L/2-.015,hh/2-.02,.09,L*hh*(f0?165:120),{q:rotY(yaw),fl:GLASS|LIGHT,g,mat:MT.face,col:o.skin(f0,e,R),ex:f0===0?3:e,fr:f0,mesh:'pane'});const kk=2.5e7;if(bm>=0)soft(bm,id,[x,yb-.1,z],ax,kk,7.5e4);soft(bt,id,[x,yb+hh-.4,z],ax,kk,6e4)};
    for(let i=0;i<nx;i++)for(let u=0;u<2;u++){const x=cx(i)+q+u*L;for(const s of[0,1]){const z=cz(s*nz)+(s?1:-1)*.5,row=s*nz*nx+i;pane(x,z,s?0:Math.PI,f0?BX[f0-1][row][u]:-1,BX[f-1][row][u],Z,(i*2+u)%4===1&&s?2:1)}}
    for(let k=0;k<nz;k++)for(let v=0;v<2;v++){const z=cz(k)+q+v*L;for(const s of[0,1]){const x=cx(s*nx)+(s?1:-1)*.5,row=s*nx*nz+k;pane(x,z,s?Math.PI/2:-Math.PI/2,f0?BZ[f0-1][row][v]:-1,BZ[f-1][row][v],X,1)}}}
   /* a few painted room walls inside */
   if(f<N)for(let i=1;i<nx;i++)for(let k=0;k<nz;k++)if(R()<.42){const bm=BZ[f-1][i*nz+k],hh=h-sl-D-.06,z=cz(k)+L,x=cx(i);const id=body(x,top(f)+hh/2+.02,z,.06,hh/2,L-.5,2*L*hh*110,{fl:LIGHT,g,mat:MT.wall,col:[[.62,.36,.26],[.30,.45,.44],[.70,.58,.32],[.55,.52,.46],[.42,.30,.42],[.66,.62,.52]][R()*6|0],fr:f});soft(bm[0],id,[x,top(f),z-L/2],Y,2e7,5e4);soft(bm[1],id,[x,top(f),z+L/2],Y,2e7,5e4)}}
  W.main={g,first,last:W.B.length,x0:cx(0),x1:cx(nx),z0:cz(0),z1:cz(nz),H:top(N),top,nx,nz,N};return{c,cx,cz,top,BX,BZ,S,C}}
 /* ---------- old brick house: walls carry the floors */
 function brick(o){const{x,z,w,d,N,h,g,col,ex}=o,nx=Math.round(w/3.5),nz=Math.round(d/3.4),px=w/nx,pz=d/nz,t=.17;let prev=null;const mats={mat:o.mat||MT.brick,col};
  const lay=(a,b,p,ax,L)=>W.J.push([a,b,p,ax,6e8,2.4e8,2.5e7,5e6*L*.35,1.6e5*L,4e5*L,6e4*L,0]);
  for(let f=0;f<N;f++){const y0=f*h,ym=y0+h/2-.1,H=(h-.2)/2-.01,ring=[],hold=[];
   const wall=(xx,zz,L,yaw,e,k)=>{const id=body(xx,ym,zz,L/2-.01,H,t,L*h*560,{q:rotY(yaw),fl:GLASS,g,...mats,ex:e,fr:f,mesh:'bwall'});ring.push(id);if(f){lay(prev.f[k],id,[xx,y0,zz],Y,L)}else{const b=body(xx,-.5,zz,L/2,.46,.3,9e3,{q:rotY(yaw),fl:FIX,g,mat:MT.conc,fr:-1});lay(b,id,[xx,0,zz],Y,L)}return id};
   const fr=[],bk=[],lf=[],rt=[];const at={};let k=0;const fl=prev?prev.at:null;
   /* floors first in name only: each wall stands on the floor piece at its edge */
   const P=prev;prev={f:P?P.f2:null};
   for(let i=0;i<nx;i++){fr.push(wall(x-w/2+px*(i+.5),z+d/2-t,px,0,f===0&&o.shop?2:1,'f'+i));bk.push(wall(x-w/2+px*(i+.5),z-d/2+t,px,Math.PI,1,'b'+i))}
   for(let i=0;i<nz;i++){lf.push(wall(x-w/2+t,z-d/2+pz*(i+.5),pz-.36*(i===0||i===nz-1?1:0),-Math.PI/2,o.blind?0:1,'l'+i));rt.push(wall(x+w/2-t,z-d/2+pz*(i+.5),pz-.36*(i===0||i===nz-1?1:0),Math.PI/2,o.blind?0:1,'r'+i))}
   const tie=(a,b,p)=>lay(a,b,p,Y,.5);for(let i=1;i<nx;i++){lay(fr[i-1],fr[i],[x-w/2+px*i,ym,z+d/2-t],X,h);lay(bk[i-1],bk[i],[x-w/2+px*i,ym,z-d/2+t],X,h)}for(let i=1;i<nz;i++){lay(lf[i-1],lf[i],[x-w/2+t,ym,z-d/2+pz*i],Z,h);lay(rt[i-1],rt[i],[x+w/2-t,ym,z-d/2+pz*i],Z,h)}
   lay(fr[0],lf[nz-1],[x-w/2+t,ym,z+d/2-2*t],Z,h);lay(fr[nx-1],rt[nz-1],[x+w/2-t,ym,z+d/2-2*t],Z,h);lay(bk[0],lf[0],[x-w/2+t,ym,z-d/2+2*t],Z,h);lay(bk[nx-1],rt[0],[x+w/2-t,ym,z-d/2+2*t],Z,h);
   /* a wall down the middle and floors on top */
   const mid=[];for(let i=0;i<nz;i++){const zz=z-d/2+pz*(i+.5),id=body(x,ym,zz,.12,H,pz/2-.2,pz*h*380,{g,mat:MT.wall,col:[[.62,.56,.42],[.40,.50,.46],[.64,.42,.34]][R()*3|0],fr:f});mid.push(id);if(P)lay(P.f2['m'+i],id,[x,y0,zz],Y,pz);else{const b=body(x,-.5,zz,.3,.46,pz/2,9e3,{fl:FIX,g,mat:MT.conc,fr:-1});lay(b,id,[x,0,zz],Y,pz)}if(i)lay(mid[i-1],id,[x,ym,z-d/2+pz*i],Z,h)}
   const f2={},ys=(f+1)*h-.1,A=[],Bf=[];for(let i=0;i<nz;i++){const zz=z-d/2+pz*(i+.5),ro=f===N-1,mk=s=>body(x+s*w/4,ys,zz,w/4-.01,.1,pz/2-.01,w/2*pz*190,{g,mat:ro?MT.roof:MT.wood,col:ro?[.13,.125,.12]:[.30,.19,.11],fr:f+1});const a=mk(-1),b=mk(1);A.push(a);Bf.push(b);const wj=(p,q,pt,ax)=>W.J.push([p,q,pt,ax,1.2e8,5e7,6e6,2e6,1.6e5,3.4e5,9e4,7e4]);
     wj(lf[i],a,[x-w/2+t,ys-.1,zz],Y);wj(mid[i],a,[x-.06,ys-.1,zz],Y);wj(mid[i],b,[x+.06,ys-.1,zz],Y);wj(rt[i],b,[x+w/2-t,ys-.1,zz],Y);if(i){wj(A[i-1],a,[x-w/4,ys,z-d/2+pz*i],Z);wj(Bf[i-1],b,[x+w/4,ys,z-d/2+pz*i],Z)}f2['l'+i]=a;f2['r'+i]=b;f2['m'+i]=a}
   for(let i=0;i<nx;i++){const s=i<nx/2?A:Bf,xx=x-w/2+px*(i+.5);lay(fr[i],s[nz-1],[xx,ys-.1,z+d/2-t],Y,px*.6);lay(bk[i],s[0],[xx,ys-.1,z-d/2+t],Y,px*.6);f2['f'+i]=s[nz-1];f2['b'+i]=s[0]}
   prev={f:f2,f2};
   if(f===N-1){const ph=.5,yy=(f+1)*h+ph;const par=(xx,zz,L,yaw,on)=>{const id=body(xx,yy,zz,L/2-.01,ph-.01,t,L*1*500,{q:rotY(yaw),g,...mats,ex:0,fr:f+1,mesh:'box'});lay(on,id,[xx,(f+1)*h,zz],Y,L)};for(let i=0;i<nx;i++){par(x-w/2+px*(i+.5),z+d/2-t,px,0,f2['f'+i]);par(x-w/2+px*(i+.5),z-d/2+t,px,Math.PI,f2['b'+i])}for(let i=0;i<nz;i++){par(x-w/2+t,z-d/2+pz*(i+.5),pz-.36,-Math.PI/2,f2['l'+i]);par(x+w/2-t,z-d/2+pz*(i+.5),pz-.36,Math.PI/2,f2['r'+i])}
    if(o.tank){const id=body(x+w*.2,(f+1)*h+2.6,z-d*.2,1.3,2.5,1.3,5200,{g,mat:MT.wood,mesh:'tank',col:[.30,.20,.12],fr:f+1});soft(f2.r1,id,[x+w*.2,(f+1)*h,z-d*.2],Y,6e7,1.2e5,1.6e5)}}}
  W.groups[g]={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,H:N*h}}
 /* ---------- stone church, steeple by the street */
 function church(o){const{x,z,g}=o,w=11,L=20,h=7.5,t=.3,S=[.50,.46,.39];const lay=(a,b,p,ax,l,s=1)=>W.J.push([a,b,p,ax,9e8,4e8,4e7,9e6*l*.5,2.2e5*l*s,6e5*l*s,1.0e5*l*s,0]);
  const foot=(id,xx,zz,hx,hz,ax,l)=>{const b=body(xx,-.5,zz,hx,.46,hz,2e4,{fl:FIX,g,mat:MT.conc,fr:-1});lay(b,id,[xx,0,zz],ax,l)};
  const n=6,p=L/n,zb=z-L/2;const Lw=[],Rw=[];
  for(let i=0;i<n;i++)for(const s of[-1,1]){const xx=x+s*w/2,zz=zb+p*(i+.5);const lo=body(xx,h/2,zz,p/2-.01,h/2-.01,t,p*h*820,{q:rotY(s*Math.PI/2),fl:GLASS,g,mat:MT.stone,col:S,ex:1,mesh:'arch'});foot(lo,xx,zz,.5,p/2,Y,p);const A=s<0?Lw:Rw;if(i)lay(A[i-1],lo,[xx,h/2,zb+p*i],Z,h);A.push(lo);
    const bt=body(xx+s*.75,h*.36,zb+p*i+.0,.42,h*.36-.01,.3,h*.72*.84*.6*2200,{g,mat:MT.stone,col:S});foot(bt,xx+s*.75,zb+p*i,.5,.4,Y,1);lay(lo,bt,[xx+s*.35,h*.4,zb+p*i+.1],X,2)}
  const an=.92,rl=(w/2+.7)/Math.cos(an);const ro=[[],[]];for(let i=0;i<n;i++){const zz=zb+p*(i+.5);[-1,1].forEach((s,q)=>{const mx=x+s*(w/2+.7)/2,my=h+Math.tan(an)*(w/2)/2+.02;const id=body(mx,my+.05,zz,rl/2-.12,.09,p/2-.01,rl*p*95,{q:rotZ(-s*an),g,mat:MT.roof,col:[.17,.19,.22],ex:1});ro[q].push(id);const e=s<0?Lw:Rw;W.J.push([e[i],id,[x+s*w/2,h,zz],Y,1.5e8,8e7,9e6,3e6,1.4e5,4e5,1.6e5,3e4]);if(i)W.J.push([ro[q][i-1],id,[mx,my,zb+p*i],Z,1.5e8,8e7,4e6,2e6,1.2e5,2e5,4e4,0])});W.J.push([ro[0][i],ro[1][i],[x,h+Math.tan(an)*w/2+.05,zz],X,1.5e8,8e7,3e6,3e6,1.6e5,3e5,5e4,0])}
  for(const s of[0]){const zz=zb+s*L;for(const q of[-1,1]){const id=body(x+q*w/4,h/2,zz-.02,w/4-.32,h/2-.01,t,w/2*h*900,{q:rotY(Math.PI),fl:GLASS,g,mat:MT.stone,col:S,ex:1,mesh:'arch'});foot(id,x+q*w/4,zz,w/4,.5,Y,w/2);lay(q<0?Lw[0]:Rw[0],id,[x+q*w/2,h/2,zz],Z,h)}}
  /* steeple */const tz=zb+L+2.4,tw=2.5,fh=4.4,fl=5;let pr=null;for(let f=0;f<fl;f++){const y=fh*(f+.5),q=[];[[0,1,0],[1,0,Math.PI/2],[0,-1,Math.PI],[-1,0,-Math.PI/2]].forEach(([a,b,yw],i)=>{const hw=a?tw-.62:tw;const id=body(x+a*(tw-.3),y,tz+b*(tw-.3),hw-.01,fh/2-.01,.3,hw*2*fh*1150,{q:rotY(yw),fl:GLASS,g,mat:MT.stone,col:S,ex:f===fl-1?2:f===0&&b>0?3:f%2?1:0,mesh:'arch'});q.push(id);if(pr)lay(pr[i],id,[x+a*(tw-.3),fh*f,tz+b*(tw-.3)],Y,hw*2);else foot(id,x+a*(tw-.3),tz+b*(tw-.3),a?.5:2.5,a?2:.5,Y,hw*2)});for(let i=0;i<4;i++){const a=[[1,1],[1,-1],[-1,-1],[-1,1]][i];lay(q[i],q[(i+1)%4],[x+a[0]*(tw-.3),y,tz+a[1]*(tw-.3)],Y,2.2)}
    if(f<2){lay(q[2],f?ro[0][n-1]:Lw[n-1],[x-tw+.3,y,tz-tw+.2],Z,1.2);lay(q[2],f?ro[1][n-1]:Rw[n-1],[x+tw-.3,y,tz-tw+.2],Z,1.2)}pr=q}
  const sp=body(x,fh*fl+4.6,tz,1.5,4.55,1.5,9000,{g,mesh:'spire',mat:MT.roof,col:[.20,.33,.29],ex:1});for(let i=0;i<4;i++)lay(pr[i],sp,[x+[0,1,0,-1][i]*2,fh*fl,tz+[1,0,-1,0][i]*2],Y,2,.5);
  W.groups[g]={x0:x-w/2,x1:x+w/2,z0:zb,z1:tz+tw,H:fh*fl+9}}
 const car=(x,z,yaw,c,g)=>body(x,.74,z,2.15,.72,.88,1350,{q:rotY(yaw),fl:GLASS,g,mesh:'car',mat:MT.car,col:c});
 const CC=[[.55,.06,.04],[.62,.60,.56],[.05,.16,.28],[.75,.52,.08],[.10,.20,.14],[.30,.31,.33],[.70,.68,.63]];
 if(job==='hotel'){
  const skin=(f,e,R)=>f===0?[.20,.15,.12]:e===2?[.80,.36,.16]:[.70,.66,.57].map(v=>v*(.92+R()*.12));
  const F=frame({nx:5,nz:3,bay:6,h0:4.6,h:3.2,N:14,x0:0,z0:0,g:0,skin,shop:1});const H=W.main.H;
  /* roof: sign, lift room, tank */
  'HOTEL'.split('').forEach((ch,i)=>{const x=(i-2)*5.4,id=body(x,H+3.3,8.7,1.9,2.6,.22,620,{g:0,mesh:'L'+ch,mat:MT.sign,col:[1,.23,.10],fr:14});for(const s of[-1,1]){const lg=body(x+s*1.3,H+.36,8.7,.07,.34,.07,60,{g:0,mat:MT.steel,col:[.2,.2,.21]});soft(F.BX[13][3*5+Math.min(4,i)][s<0?0:1],lg,[x+s*1.3,H,8.7],Y,2e7,6e4,6e4);soft(lg,id,[x+s*1.3,H+.7,8.7],Y,2e7,5e4,6e4)}});
  {const sl=F.S.slice(-15);const u=(i,k,q)=>sl[i*3+k][q];const wl=[];[[0,1.4,2.9,.1,0],[0,-1.4,2.9,.1,0],[2.8,0,.1,1.28,1],[-2.8,0,.1,1.28,1]].forEach(([a,b,hx,hz],i)=>{const id=body(a,H+1.7,b-0,hx,1.68,hz,2600,{g:0,mat:MT.wall,col:[.55,.53,.49],fr:14});const s=u(2,1,i===0?3:i===1?2:i===2?3:1);W.J.push([s,id,[a,H,b],Y,1e8,6e7,8e6,2e6,8e4,2e5,8e4,0]);wl.push(id)});const rf=body(0,H+3.5,0,3.1,.1,1.7,4200,{g:0,mat:MT.roof,col:[.2,.2,.2],fr:14});for(const w of wl){const p=W.B[w].p;W.J.push([w,rf,[p[0],H+3.4,p[2]],Y,1e8,6e7,8e6,2e6,8e4,2e5,8e4,0])}
   const tk=body(-11,H+2.6,-4.5,1.6,2.5,1.6,7500,{g:0,mat:MT.wood,mesh:'tank',col:[.33,.22,.13],fr:14});soft(u(0,0,1),tk,[-11,H,-4.5],Y,8e7,2.4e5,4e5)}
  brick({x:-32,z:1.2,w:14,d:17,N:5,h:3.3,g:1,col:[.42,.16,.10],shop:1,tank:1});W.groups[1].name='the old apartments';
  church({x:29.5,z:-5.6,g:2});W.groups[2].name='the church';
  brick({x:-6,z:-30,w:21,d:13.6,N:4,h:3.4,g:3,col:[.55,.42,.27]});W.groups[3].name='the school';
  [[-24,15.6],[-17.6,15.7],[-5,15.6],[1.2,15.8],[8.2,15.6],[20.5,15.7],[27,15.6]].forEach(([x,z],i)=>car(x,z,i%3?0:Math.PI,CC[i],4));
 }
 return W}
