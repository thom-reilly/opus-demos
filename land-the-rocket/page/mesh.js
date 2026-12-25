'use strict';
/* Shapes, as lists of triangles: position, the way it faces, a colour and a material number (see FS_OBJ). */
function Mesh(){const v=[];let C=[1,1,1],K=0;const S={v,col(c,k=0){C=c;K=k;return S},tri(a,b,c,n){const L=[a,b,c];for(let i=0;i<3;i++)v.push(...L[i],...(Array.isArray(n[0])?n[i]:n),...C,K);return S},quad(a,b,c,d,n){n=n||norm(cross(sub(b,a),sub(d,a)));S.tri(a,b,c,Array.isArray(n[0])?[n[0],n[1],n[2]]:n);S.tri(a,c,d,Array.isArray(n[0])?[n[0],n[2],n[3]]:n);return S},
 box(x0,x1,y0,y1,z0,z1){const lo=[x0,y0,z0],hi=[x1,y1,z1];for(let ax=0;ax<3;ax++)for(const s of[0,1]){const u=(ax+1)%3,w=(ax+2)%3,n=[0,0,0];n[ax]=s?1:-1;const P=(i,j)=>{const p=[0,0,0];p[ax]=s?hi[ax]:lo[ax];p[u]=i?hi[u]:lo[u];p[w]=j?hi[w]:lo[w];return p};const a=P(0,0),b=P(1,0),c=P(1,1),d=P(0,1);s?S.quad(a,b,c,d,n):S.quad(a,d,c,b,n)}return S},
 /* a bar between two points */
 bar(a,b,r,n=6){const d=norm(sub(b,a)),u=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),w=cross(d,u);const o=i=>{const t=i/n*6.28318;return add(mul(u,Math.cos(t)),mul(w,Math.sin(t)))};for(let i=0;i<n;i++){const p=o(i),q=o(i+1);S.quad(add(a,mul(p,r)),add(a,mul(q,r)),add(b,mul(q,r)),add(b,mul(p,r)),[p,q,q,p])}return S},
 /* turned on a lathe around the y axis: list of [radius, height] */
 lathe(P,n=40,c=[0,0]){for(let j=0;j<P.length-1;j++){const[r0,y0]=P[j],[r1,y1]=P[j+1],m=norm([y1-y0,r0-r1,0]);for(let i=0;i<n;i++){const a=i/n*6.28318,b=(i+1)/n*6.28318,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);const na=[ca*m[0],m[1],sa*m[0]],nb=[cb*m[0],m[1],sb*m[0]];S.quad([c[0]+ca*r0,y0,c[1]+sa*r0],[c[0]+ca*r1,y1,c[1]+sa*r1],[c[0]+cb*r1,y1,c[1]+sb*r1],[c[0]+cb*r0,y0,c[1]+sb*r0],[na,na,nb,nb])}}return S},
 disc(r,y,n=40,up=1,c=[0,0]){for(let i=0;i<n;i++){const a=i/n*6.28318,b=(i+1)/n*6.28318;S.tri([c[0],y,c[1]],[c[0]+Math.cos(a)*r,y,c[1]+Math.sin(a)*r],[c[0]+Math.cos(b)*r,y,c[1]+Math.sin(b)*r],[0,up,0])}return S},
 ball(c,r,la=8,lo=12){const P=(i,j)=>{const a=i/la*Math.PI,b=(j%lo)/lo*6.28318,d=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];return[add(c,mul(d,r)),d]};for(let i=0;i<la;i++)for(let j=0;j<lo;j++){const a=P(i,j),b=P(i,j+1),e=P(i+1,j+1),d=P(i+1,j);S.quad(a[0],b[0],e[0],d[0],[a[1],b[1],e[1],d[1]])}return S}};return S}
const MESH={},WHITE=[.80,.80,.79],COAL=[.035,.036,.04],STEEL=[.46,.45,.43],LEG={hinge:[1.86,.95],len:7.99,fold:1.60};
(()=>{const R=ROCKET.R;
/* the booster, standing on y=0 at the bottom of its engine bay */
{const m=MESH.body=Mesh();m.col(COAL,2).lathe([[R*.97,0],[R*1.02,.25],[R*1.02,1.35],[R,1.55]],56).col(STEEL,3).disc(R*.97,0,56,-1);
 m.col(WHITE,1).lathe([[R,1.55],[R,15],[R,16.2],[R,34.4]],56);m.col([.045,.046,.05],7).lathe([[R,34.4],[R,41.2],[R-.09,41.2],[R-.09,37.2]],56).disc(R-.1,37.2,40);
 m.col([.60,.60,.60],7).lathe([[R+.025,34.3],[R+.025,34.62]],56);
 /* pipes and cables down the sides */
 for(const[a,w,y0,y1,d]of[[0,.24,1.4,34.2,.13],[Math.PI,.14,1.4,34.2,.09],[1.571,.10,1.4,18,.06]]){const c=Math.cos(a),s=Math.sin(a),P=(o,t,y)=>[c*(R+o)-s*t,y,s*(R+o)+c*t];m.col(WHITE,1);m.quad(P(d,-w*.7,y0),P(d,w*.7,y0),P(d,w*.7,y1),P(d,-w*.7,y1),[c,0,s]);for(const q of[-1,1])m.quad(P(-.02,q*w,y0),P(d,q*w*.7,y0),P(d,q*w*.7,y1),P(-.02,q*w,y1),[-s*q,0,c*q])}
 /* thruster pods near the top */
 for(const a of[0,Math.PI]){const c=Math.cos(a),s=Math.sin(a);m.col([.5,.5,.5],3);const o=[c*(R+.02),39.9,s*(R+.02)];m.ball(o,.26,6,8)}
 /* the outer eight engines */
 for(let i=0;i<8;i++){const a=(i+.5)/8*6.28318,c=[Math.cos(a)*1.26,Math.sin(a)*1.26];m.col([.17,.155,.145],3).lathe([[.17,0],[.15,-.12],[.26,-.45],[.40,-.95],[.455,-1.35]],18,c).col([.05,.04,.04],2).lathe([[.40,-1.33],[.10,-.5]],18,c)}
 m.col([.10,.10,.10],2);for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;m.bar([Math.cos(a)*1.75,.95,Math.sin(a)*1.75],[Math.cos(a)*2.05,.95,Math.sin(a)*2.05],.22,8)}}
MESH.bell=Mesh().col([.17,.155,.145],3).lathe([[.17,0],[.15,-.12],[.26,-.45],[.40,-.95],[.455,-1.35]],22).col([.05,.04,.04],2).lathe([[.40,-1.33],[.10,-.5]],22);
/* a leg, lying along +x from its hinge; flat outside, hollow inside */
{const m=MESH.leg=Mesh().col([.055,.056,.06],2),n=10,L=LEG.len+.25,w=t=>mix(.92,.36,Math.pow(t,.8)),h=t=>mix(.20,.15,t);let p=null;for(let i=0;i<=n;i++){const t=i/n,x=-.2+t*L,W=w(t),H=h(t),q=[[x,-H,-W*.55],[x,.06,-W],[x,.16,-W*.82],[x,.20,0],[x,.16,W*.82],[x,.06,W],[x,-H,W*.55]];if(p)for(let j=0;j<q.length;j++){const k=(j+1)%q.length;m.quad(p[j],q[j],q[k],p[k])}else for(let j=1;j<q.length-1;j++)m.tri(q[0],q[j],q[j+1],[-1,0,0]);p=q}for(let j=1;j<p.length-1;j++)m.tri(p[0],p[j+1],p[j],[1,0,0]);
 m.col([.20,.20,.20],3).lathe([[.05,-.42],[.44,-.40],[.46,-.28],[.20,-.10]],14,[LEG.len,0]).col([.75,.75,.74],0).box(.4,1.3,.195,.215,-.18,.18)}
MESH.strut=Mesh().col([.62,.62,.62],3).lathe([[.17,0],[.17,.45],[.12,.46],[.12,.8],[.085,.81],[.085,1]],10);
/* grid fin: a waffle iron, reaching out along +x */
{const m=MESH.fin=Mesh().col([.30,.28,.27],3),X0=.35,X1=2.25,Z=.78,H=.12,t=.022;m.bar([-.05,0,0],[X0,0,0],.16,8);m.box(X0,X0+.06,-H,H,-Z,Z).box(X1-.05,X1,-H*.8,H*.8,-Z,Z).box(X0,X1,-H,H,-Z,-Z+.05).box(X0,X1,-H,H,Z-.05,Z);const N=6,M=7;for(let i=1;i<M;i++){const x=mix(X0,X1,i/M);m.box(x-t,x+t,-H*.8,H*.8,-Z,Z)}for(let i=1;i<N;i++){const z=mix(-Z,Z,i/N);m.box(X0,X1,-H*.8,H*.8,z-t,z+t)}}
/* the ship; y=0 is the deck */
{const m=MESH.ship=Mesh(),X=45.5,Z=26,HZ=15,HULL=[.055,.075,.10],D=[.10,.10,.105];
 m.col(D,4).quad([-X,0,Z],[X,0,Z],[X,0,-Z],[-X,0,-Z],[0,1,0]);
 m.col(HULL,6);for(const s of[1,-1]){m.quad([-X,-9,s*HZ],[X,-9,s*HZ],[X,-1,s*HZ],[-X,-1,s*HZ],[0,0,s]);m.quad([s*X,-9,-HZ],[s*X,-9,HZ],[s*X,-.0,HZ],[s*X,-.0,-HZ],[s,0,0]);/* wings */m.col([.13,.13,.13],6).quad([-X,-1.3,s*Z],[X,-1.3,s*Z],[X,0,s*Z],[-X,0,s*Z],[0,0,s]).quad([-X,-1.3,s*HZ],[X,-1.3,s*HZ],[X,-1.3,s*Z],[-X,-1.3,s*Z],[0,-1,0]);for(const e of[1,-1])m.quad([e*X,-1.3,s*HZ],[e*X,-1.3,s*Z],[e*X,0,s*Z],[e*X,0,s*HZ],[e,0,0]);
  for(let x=-42;x<=42;x+=7){m.bar([x,-6.2,s*HZ],[x,-1.3,s*(Z-1.2)],.24,6);m.bar([x,-1.4,s*HZ],[x,-1.4,s*(Z-.6)],.18,5)}m.col(HULL,6)}
 m.col([.62,.55,.08],9);for(const s of[1,-1]){m.box(-X,X,0,.16,s*Z-.12,s*Z+.12).box(s*X-.12,s*X+.12,0,.16,-Z,Z)}
 /* blast walls, boxes of machinery and the four big outboard engines */
 for(const e of[1,-1]){m.col([.30,.32,.34],6).box(Math.min(e*39.4,e*39.8),Math.max(e*39.4,e*39.8),0,3.3,-11,11);for(let z=-10;z<=10;z+=4)m.bar([e*39.8,3.1,z],[e*41.6,0,z],.12,5);
  const bx=(a,b,h,z0,z1,c,k=9)=>m.col(c,k).box(Math.min(e*a,e*b),Math.max(e*a,e*b),0,h,z0,z1);bx(41.8,44.8,2.7,-11.2,-5.1,[.09,.20,.34]);bx(41.8,44.8,2.7,-4.2,1.9,e>0?[.62,.60,.55]:[.44,.10,.05]);bx(41.9,44.5,2.2,3.6,8.2,[.52,.42,.07]);bx(42.2,44.4,1.5,9.0,11.0,[.25,.26,.27]);bx(42.6,43.8,4.6,-13.4,-12.4,[.55,.55,.55]);
  for(const s of[1,-1]){m.col([.60,.42,.05],9).box(e*X-2.0,e*X+2.0,-1.2,3.0,s*18-2.0,s*18+2.0);m.col([.12,.12,.12],3).bar([e*X,3.0,s*18],[e*X,4.6,s*18],.55,10).bar([e*(X+1.4),-1,s*18],[e*(X+1.4),-10,s*18],.7,10)}
  /* masts with lamps */
  for(const s of[1,-1]){m.col([.7,.7,.7],3).bar([e*44.6,0,s*24.6],[e*44.6,11.5,s*24.6],.13,6).bar([e*44.6,11.3,s*24.6-.9],[e*44.6,11.3,s*24.6+.9],.09,5);m.col([1,.95,.84],5).box(e*44.6-.12-e*.2,e*44.6+.12-e*.2,11.0,11.5,s*24.6-.8,s*24.6+.8)}}
 m.col([.78,.78,.76],0).ball([43.2,3.7,-8.2],.95,8,12).ball([-43.2,3.5,-1.2],.75,8,12);m.col([1,.03,.01],5).ball([-43.2,4.75,-12.9],.13,4,6).ball([43.2,4.75,-12.9],.13,4,6);
 m.col([.9,.55,.05],9);for(let z=-20;z<=20;z+=10)for(const e of[1,-1])m.bar([e*37.6,0,z],[e*37.6,.55,z],.16,6)}
MESH.beacon=Mesh().col([1,.95,.85],5).ball([0,0,0],.12,4,6);
/* pieces, for when it goes wrong */
{const R=rng(4);for(let k=0;k<4;k++){const m=MESH['bit'+k]=Mesh(),n=24,a0=0,a1=[6.283,4.2,2.6,1.7][k],h=[2.4,2.0,2.6,1.6][k];const e=i=>.7+.75*hash(i*3.7+k*11),f=i=>-(.7+.75*hash(i*5.1+k*7));const N=Math.round(n*a1/6.283);for(let i=0;i<N;i++){const a=a0+a1*i/N,b=a0+a1*(i+1)/N,q=k===0&&i===N-1?0:i+1;const P=(t,y,r)=>[Math.cos(t)*r,y,Math.sin(t)*r],na=[Math.cos(a),0,Math.sin(a)],nb=[Math.cos(b),0,Math.sin(b)];for(const r of[ROCKET.R,ROCKET.R-.06])m.col(r===ROCKET.R?[.55,.55,.54]:[.20,.20,.20],8).quad(P(a,h*f(i),r),P(b,h*f(q),r),P(b,h*e(q),r),P(a,h*e(i),r),[na,nb,nb,na])}}
 const m=MESH.bit4=Mesh().col([.2,.18,.17],8);for(let i=0;i<5;i++){const c=[(R()-.5)*1.4,(R()-.5)*1.4,(R()-.5)*1.4];m.ball(c,.3+.4*R(),4,6)}m.bar([-1.2,0,0],[1.2,.5,.3],.12).bar([0,-1,.4],[.4,1.1,-.3],.1)}
})();
/* where the four legs are right now: [hinge matrix, strut from, strut to] ; out: 0 folded, 1 down */
const legPose=(i,out,crush)=>{const a=Math.PI/4+i*Math.PI/2,down=-Math.asin(clamp((LEG.hinge[1]-ROCKET.fy-crush)/LEG.len,-1,1)),t=mix(LEG.fold,down,out*out*(3-2*out)),c=Math.cos(a),s=Math.sin(a),ct=Math.cos(t),st=Math.sin(t);
 const x=[c*ct,st,s*ct],y=[-c*st,ct,-s*st],z=[-s,0,c],o=[c*LEG.hinge[0],LEG.hinge[1],s*LEG.hinge[0]];return{m:new Float32Array([...x,0,...y,0,...z,0,...o,1]),a:[c*1.75,7.2,s*1.75],b:add(add(o,mul(x,LEG.len*.72)),mul(y,.02))}};
/* pictures drawn on a hidden canvas: the deck, and the writing on the tank */
const CREAM='#d9d6cb';
function deckPaint(big){const c=document.createElement('canvas');c.width=big?2048:1024;c.height=c.width*52/91|0;const g=c.getContext('2d'),k=c.width/91;g.scale(k,k);g.fillStyle='#26282b';g.fillRect(0,0,91,52);const R=rng(12);for(let i=0;i<900;i++){g.fillStyle=`rgba(${R()<.5?'10,11,12':'70,72,74'},${R()*.10})`;const w=1+R()*9;g.fillRect(R()*91,R()*52,w,.3+R()*1.6)}g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=.05;for(let x=0;x<=91;x+=6.5){g.beginPath();g.moveTo(x,0);g.lineTo(x,52);g.stroke()}for(let y=0;y<=52;y+=6.5){g.beginPath();g.moveTo(0,y);g.lineTo(91,y);g.stroke()}
 g.translate(45.5,26);g.strokeStyle=CREAM;g.lineWidth=1.15;g.beginPath();g.arc(0,0,20.6,0,7);g.stroke();g.strokeStyle='#e0a417';g.lineWidth=.7;g.beginPath();g.arc(0,0,12.2,0,7);g.stroke();g.strokeStyle=CREAM;g.lineWidth=1.5;for(const s of[1,-1]){g.beginPath();g.moveTo(-6,-6*s);g.lineTo(6,6*s);g.stroke()}g.lineWidth=.4;for(const a of[0,1,2,3]){g.save();g.rotate(a*Math.PI/2);g.beginPath();g.moveTo(14.4,0);g.lineTo(18.6,0);g.stroke();g.restore()}
 g.fillStyle=CREAM;g.textAlign='center';g.textBaseline='middle';const F='"Big Shoulders Stencil","Big Shoulders Stencil Text",Impact,sans-serif';for(const s of[1,-1]){g.save();g.translate(s*30.2,0);g.rotate(s*Math.PI/2);g.font='900 7.4px '+F;g.fillText(s>0?'HOLD':'PLEASE',0,-3.6);g.fillText(s>0?'STILL':'HOLD STILL',0,4.2,34);g.restore()}
 g.strokeStyle='#e0a417';g.lineWidth=.35;g.strokeRect(-37.4,-24.6,74.8,49.2);g.save();g.globalCompositeOperation='destination-out';for(let i=0;i<2600;i++){g.fillStyle=`rgba(0,0,0,${R()*.55})`;const x=(R()-.5)*91,y=(R()-.5)*52;g.fillRect(x,y,R()*R()*2.2,.05+R()*.18)}g.restore();g.globalCompositeOperation='destination-over';g.fillStyle='#1d1f22';g.fillRect(-46,-27,92,54);return c}
function bodyPaint(flights){const c=document.createElement('canvas');c.width=1024;c.height=2048;const g=c.getContext('2d');g.fillStyle='rgba(28,30,34,0)';g.clearRect(0,0,1024,2048);const kx=1024/(2*Math.PI*ROCKET.R),ky=2048/41.2;/* seen from the +z side: turn .75 */
 const F='"Big Shoulders Stencil","Big Shoulders Stencil Text",Impact,sans-serif';for(const u of[.75,.25]){g.save();g.scale(kx,ky);g.translate(u*2*Math.PI*ROCKET.R,41.2-21.6);g.rotate(-Math.PI/2);g.scale(1,-1);g.scale(-1,1);g.rotate(Math.PI);g.scale(-1,1);g.fillStyle='#1b2a3f';g.textAlign='center';g.textBaseline='middle';g.font='900 2.5px '+F;g.fillText('SECOND CHANCE',0,.1);g.restore();
  /* one mark for every time it has flown */g.save();g.scale(kx,ky);g.translate(u*2*Math.PI*ROCKET.R,41.2-10.6);g.fillStyle='#c8501e';for(let i=0;i<Math.min(flights,24);i++){const x=((i%6)-2.5)*.42,y=-(Math.floor(i/6))*.95;g.beginPath();g.moveTo(x-.09,y);g.lineTo(x-.09,y-.52);g.lineTo(x,y-.72);g.lineTo(x+.09,y-.52);g.lineTo(x+.09,y);g.lineTo(x+.17,y+.10);g.lineTo(x-.17,y+.10);g.fill()}g.restore()}return c}
