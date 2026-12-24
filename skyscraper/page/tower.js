'use strict';
/* The tower: every beam, slab, wall and pane, each with the day it goes in. Sizes in metres. */
let TWH;const TOWER=(()=>{
const F=73,yF=f=>f<=0?f*5.67:f<3?f*6.5:19.5+(f-3)*4.3,ROOF=yF(F),TOP=400;
const ZONE=[[0,23,21.6],[22,20,18.7],[45,17.2,15.8],[62,14.2,13.3],[999]];
const half=f=>{f=clamp(f,0,F);let i=0;while(f>=ZONE[i+1][0])i++;const z=ZONE[i],e=Math.min(ZONE[i+1][0],F);return mix(z[1],z[2],(f-z[0])/(e-z[0]))};
const N=3,core=f=>f>=62?6.6:8.6;
/* the schedule, in days from groundbreaking */
const D={steel:f=>f<0?200+(f+3)*26:290+8*f,deck:f=>D.steel(f)+14,slab:f=>D.steel(f)+24,core:f=>D.steel(f)+(f<0?12:80),fire:f=>D.steel(f)+66,skin:f=>D.steel(f)+158};
const S=Batch(),G=Batch();/* S: the tower. G: cranes, site and everything around it */
let steelLog=[],concLog=[];const R=rng(77);const LB=.000746;/* lb per ft to short tons per metre is 1/2000*3.28 */
const beam=(p,q,w,h,day,f,lb,kind=1,col=[.44,.15,.075])=>{S.add('ibeam',p,q,w,h,{kind,birth:day,dur:3.2,col:col.map(c=>c*(.85+R()*.3)),mat:1,floor:f,extra:f<0?1e5:D.fire(f)});steelLog.push([day,len(sub(q,p))*lb*3.281/2000])};
const conc=(p,q,w,h,day,f,mat=2,dur=4,o={})=>{S.add('box',p,q,w,h,{kind:2,birth:day,dur,col:[.50,.485,.46],mat,floor:f,...o});concLog.push([day,len(sub(q,p))*w*h*1.308])};
const ringPts=(a,n)=>[[-(a-n),a],[a-n,a],[a-n,a-n],[a,a-n],[a,-(a-n)],[a-n,-(a-n)],[a-n,-a],[-(a-n),-a],[-(a-n),-(a-n)],[-a,-(a-n)],[-a,a-n],[-(a-n),a-n]];
const colsAt=f=>{const a=half(f)-.9,b=half(f)-N-.6,o=[];for(const u of[-1,-.5,0,.5,1]){o.push([u*b,a],[a,-u*b],[-u*b,-a],[-a,u*b])}return o};
const LV=[];for(let f=-3;f<F;f++)LV.push(f);
for(const f of LV){const d=D.steel(f),y=yF(f),y1=yF(f+1),a=half(f),k=core(f),big=1-clamp(f/F);
 /* columns come two floors long */
 if(f<0||f%2===0||f===F-1){const f2=f<0?f+1:Math.min(f+2,F),same=f2>=F||half(f2-.01)>half(f2)+.5?f2-.01:f2,A=colsAt(f),B=colsAt(same);A.forEach((c,i)=>{const s=mix(.38,.86,big);beam(V(c[0],y,c[1]),V(B[i][0],yF(f2),B[i][1]),s,s,d+(i%20)*.16,f,mix(180,980,big))});
  const kk=k-.9;[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]].forEach((c,i)=>beam(V(c[0]*kk,y,c[1]*kk),V(c[0]*kk,yF(f2),c[1]*kk),.55,.55,d+i*.2,f,mix(150,700,big)))}
 if(f===-3)continue;
 /* floor framing */
 const h=.62,yb=y-.5-h/2,a1=a-.9,b1=a-N-.6;let i=0,dd=()=>d+1.5+(i++%46)*.12;
 for(const s of[1,-1]){const u=[-1,-.5,0,.5,1];for(let j=0;j<4;j++){beam(V(u[j]*b1,yb,s*a1),V(u[j+1]*b1,yb,s*a1),.30,h,dd(),f,100);beam(V(s*a1,yb,u[j]*b1),V(s*a1,yb,u[j+1]*b1),.30,h,dd(),f,100)}
  for(const t of[1,-1]){beam(V(t*b1,yb,s*a1),V(t*b1,yb,s*b1),.25,h,dd(),f,70);beam(V(t*a1,yb,s*b1),V(t*b1,yb,s*b1),.25,h,dd(),f,70)}}
 const kk=k-.9;for(const s of[1,-1]){beam(V(-kk,yb,s*kk),V(kk,yb,s*kk),.3,h,dd(),f,120);beam(V(s*kk,yb,-kk),V(s*kk,yb,kk),.3,h,dd(),f,120);beam(V(s*kk,yb,kk),V(s*a1,yb,kk),.34,h,dd(),f,130);beam(V(s*kk,yb,-kk),V(s*a1,yb,-kk),.34,h,dd(),f,130);
  const n=Math.round(2*b1/3.1);for(let j=0;j<=n;j++){const x=-b1+2*b1*j/n;beam(V(x,yb+.06,s*(Math.abs(x)<=kk?kk:kk)),V(x,yb+.06,s*a1),.19,.48,dd(),f,45)}
  const m=5;for(let j=1;j<m;j++){const z=-kk+2*kk*j/m;beam(V(s*kk,yb+.06,z),V(s*a1,yb+.06,z),.19,.48,dd(),f,45)}}
 /* cross bracing in the core, giant trusses at the setbacks */
 if(f>=0)for(const s of[1,-1]){const q=s*kk;beam(V(f%2?-kk:0,y,q),V(f%2?0:-kk,y1,q),.28,.28,d+5,f,90);beam(V(q,y,f%2?kk:0),V(q,y1,f%2?0:kk),.28,.28,d+5.4,f,90)}
 if(f===21||f===44||f===61){const A=colsAt(f+.99*(f<72?0:0));for(const s of[1,-1]){const u=[-1,-.5,0,.5,1];for(let j=0;j<4;j++){const p=j%2?[y1-.8,y]:[y,y1-.8];beam(V(u[j]*b1,p[0],s*a1),V(u[j+1]*b1,p[1],s*a1),.6,.6,d+6,f,500);beam(V(s*a1,p[0],u[j]*b1),V(s*a1,p[1],u[j+1]*b1),.6,.6,d+6.3,f,500)}for(const t of[-1,0,1]){beam(V(t*kk,y,s*kk),V(t*b1*.5,y1-.8,s*a1),.6,.6,d+6.6,f,500);beam(V(s*kk,y,t*kk),V(s*a1,y1-.8,t*b1*.5),.6,.6,d+6.6,f,500)}}}
}
/* floors: ribbed steel deck, then concrete on top */
const strips=(a,n,k)=>[[-(a-n),a-n,-a,-(a-n)],[-(a-n),a-n,a-n,a],[-a,a,-(a-n),-k],[-a,a,k,a-n],[k,a,-k,k],[-a,-k,-k,k]];
for(let f=1;f<=F;f++){const a=f===F?half(F):Math.max(half(f),half(f-1)),k=f===F?0.01:core(f)-.2,y=yF(f);strips(a-.25,N,k).forEach((r,i)=>{if(r[3]-r[2]<.1||r[1]-r[0]<.1)return;const z=(r[2]+r[3])/2,w=r[3]-r[2];S.add('box',V(r[0],y-.2,z),V(r[1],y-.2,z),w,.07,{kind:1,birth:D.deck(f)+i*1.1,dur:3,col:[.5,.5,.5],mat:3,floor:f});conc(V(r[0],y-.08,z),V(r[1],y-.08,z),w,.16,D.slab(f)+i*1.1,f,2,2)})}
/* basement: foundation walls, slabs */
const fw=(p,q,w,d)=>conc(p,q,w,20,d,-1,2,16);fw(V(-34,-10,27.6),V(34,-10,27.6),.8,206);fw(V(-34,-10,-27.6),V(34,-10,-27.6),.8,212);fw(V(33.6,-10,-27.2),V(33.6,-10,27.2),.8,218);fw(V(-33.6,-10,-27.2),V(-33.6,-10,27.2),.8,224);
for(const f of[-2,-1,0]){const y=yF(f)-.12,k=8.4;[[-33.2,33.2,-27.2,-k],[-33.2,33.2,k,27.2],[k,33.2,-k,k],[-33.2,-k,-k,k]].forEach((r,i)=>conc(V(r[0],y,(r[2]+r[3])/2),V(r[1],y,(r[2]+r[3])/2),r[3]-r[2],.3,D.steel(f)+16+i*3,f,2,3));
 for(const x of[-29,-14.5,0,14.5,29])for(const z of[-24.8,24.8])beam(V(x,yF(f-1),z),V(x,y-.2,z),.4,.4,D.steel(f)-18,f,200)}
/* elevator core: concrete walls, poured inside climbing forms */
for(let f=-3;f<F;f++){const y=yF(f),y1=yF(f+1),h=y1-y,m=(y+y1)/2,k=core(Math.min(f,F-1)),t=mix(.75,.45,clamp(f/F)),d=D.core(f);const W=[[-k,k,k-t/2,0],[-k,k,-k+t/2,0],[-k+t,k-t,k*.36,1],[-k+t,k-t,-k*.36,1]];
 W.forEach((w,i)=>conc(V(w[0],m,w[2]),V(w[1],m,w[2]),w[3]?.3:t,h,d+i*.7,f));for(const x of[-k+t/2,k-t/2])conc(V(x,m,-k+t),V(x,m,k-t),t,h,d+2.4,f);for(const x of[-k*.34,k*.34])for(const z of[-1,1])conc(V(x,m,z*k*.36),V(x,m,z*(k-t)),.3,h,d+3,f);
 if(f>=0){const o={kind:0,birth:d-7,death:d+7,mat:8,col:[.62,.36,.06],floor:f};for(const s of[1,-1]){S.add('box',V(-k-.3,m+.4,s*(k+.25)),V(k+.3,m+.4,s*(k+.25)),.22,h,o);S.add('box',V(s*(k+.25),m+.4,-k),V(s*(k+.25),m+.4,k),.22,h,o);S.add('box',V(-k-1.4,y1+.6,s*(k+1)),V(k+1.4,y1+.6,s*(k+1)),1.4,.12,{...o,col:[.10,.18,.34],mat:0})}
  if(f%2)S.add('box',V(-k,y1+.7,0),V(k,y1+.7,0),2*k,.15,{...o,col:[.10,.18,.34],mat:0})}
 if(f>=0&&f<F){for(let q=0;q<2;q++)S.add('box',V(-k*.3,y+1.1,(q?1:-1)*k*.36*.96),V(k*.3,y+1.1,(q?1:-1)*k*.36*.96),.36,2.2,{birth:1175+f*1.5,kind:0,col:[.45,.40,.33],mat:0,floor:f})}}
/* glass: 1.5 m wide panels, hung from the edge of each floor */
const HOIST=[.22,.40];/* strip of the east face left open for the outside elevator */
const COLS=[[.36,.215,.125],[.33,.20,.12],[.39,.235,.14]];
const face=(p,q,y,h,f,day,o={})=>{const L=len(sub(q,p)),n=Math.max(1,Math.round(L/1.5)),dir=mul(sub(q,p),1/L),w=L/n;for(let i=0;i<n;i++){const u=(i+.5)/n;let b=day+u*o.sp+R()*1.2;if(o.gap&&u>HOIST[0]&&u<HOIST[1])b=1168+f*.55;const s=add(p,mul(dir,i*w));S.add('panel',[s[0],y+h/2,s[2]],[s[0]+dir[0]*w,y+h/2,s[2]+dir[2]*w],.15,h-.02,{kind:3,birth:b,dur:3,col:COLS[(R()*3)|0],mat:4,floor:o.fl??f,extra:i+o.off,seed:R()})}};
for(let f=0;f<F;f++){const a=half(f+.5),P=ringPts(a,N),y=yF(f),h=yF(f+1)-y,d=D.skin(f);for(let i=0;i<12;i++){const p=P[i],q=P[(i+1)%12];face(V(p[0],0,p[1]),V(q[0],0,q[1]),y,h,f,d+(i/12)*7,{sp:i%3===0?1.6:.3,off:i*40,gap:i===3})}}
/* crown: four glass blades of different heights around a steel cage */
{const a=half(F),b=a-.0,H=[3,6,8,5];const cd=[930,945,960,975];const P=[[V(-a+1.5,0,a),V(a-1.5,0,a)],[V(a,0,a-1.5),V(a,0,-a+1.5)],[V(a-1.5,0,-a),V(-a+1.5,0,-a)],[V(-a,0,-a+1.5),V(-a,0,a-1.5)]];
 H.forEach((n,s)=>{const[p,q]=P[s],out=norm(cross(sub(q,p),V(0,1,0)));for(let r=0;r<n;r++){const y=ROOF+r*4.3;face(p,q,y,4.3,F,cd[s]+r*9+20,{sp:5,off:0,fl:201});const inn=mul(out,-.7);const m=7;for(let i=0;i<=m;i++){const c=add(mix3(p,q,i/m),inn);if(r%2===0)beam(V(c[0],y,c[2]),V(c[0],y+4.3*Math.min(2,n-r),c[2]),.3,.3,886+r*7+s*2+i*.2,F,120);if(i<m){const e=add(mix3(p,q,(i+1)/m),inn);beam(V(c[0],y+4.2,c[2]),V(e[0],y+4.2,e[2]),.2,.3,888+r*7+s*2+i*.2,F,50);if((i+r)%2)beam(V(c[0],y,c[2]),V(e[0],y+4.2,e[2]),.16,.16,889+r*7+s*2,F,30)}}}});
 /* light lines up the notched corners */for(const[f0,f1]of[[3,22],[22,45],[45,62],[62,73]]){const A=half(f0+.5)+.05,B=half(f1-.5)+.05;for(const s of[1,-1])for(const t of[1,-1])for(let f=f0;f<f1;f++){const u=(f+.5-f0-.5)/(f1-f0),v=(f+1-f0-.5)/(f1-f0),a=mix(A,B,u)-N+.12,b=mix(A,B,v)-N+.12;S.add('box',V(s*a,yF(f)+.1,t*a),V(s*b,yF(f+1)-.05,t*b),.16,.16,{birth:1345+f*.6,mat:5,col:[1,.72,.40],extra:2.6,floor:300})}}
 /* spire */
 const r=h=>mix(2.3,.18,Math.pow(clamp((h-ROOF-14)/(TOP-ROOF-14)),.8));for(let y=ROOF,i=0;y<TOP-1;i++){const s=mix(5.4,2.2,clamp((y-ROOF)/(TOP-ROOF))),y1=Math.min(TOP,y+s),a=r(y),b=r(y1),d=900+i*3;for(let c=0;c<4;c++){const u=[1,-1,-1,1],w=[1,1,-1,-1],e=(c+1)%4;const p=V(u[c]*a,y,w[c]*a),q=V(u[c]*b,y1,w[c]*b),q2=V(u[e]*b,y1,w[e]*b);const o={kind:1,birth:d,dur:3,col:[.62,.60,.56],mat:0,floor:F};const t=mix(.34,.10,clamp((y-ROOF)/(TOP-ROOF)));S.add('cyl',p,q,t,t,o);S.add('cyl',p,q2,t*.55,t*.55,o);S.add('cyl',q,q2,t*.55,t*.55,o);steelLog.push([d,.5])}if(i%2===0)S.add('box',V(-.12,y,0),V(.12,y,0),.22,.4,{birth:1340,mat:5,col:[1,.80,.55],extra:9,floor:F});y=y1}
 S.add('ball',V(-.5,TOP+.4,0),V(.5,TOP+.4,0),1,1,{birth:962,mat:5,col:[1,.10,.05],extra:14,floor:F});
 /* the damper: a 500 ton weight on cables, high in the crown */
 const g={group:7,floor:F,birth:930,kind:1,dur:6};const Y=ROOF+5.2;for(let i=0;i<9;i++){const q=1-Math.pow((i-4)/5,2)*.55;S.add('cyl',V(0,Y-2.6+i*.58,-6.2),V(0,Y-2.05+i*.58,-6.2),6.2*q,6.2*q,{...g,birth:930+i*2,col:i%2?[.70,.45,.10]:[.60,.37,.07],mat:0})}
 for(const x of[-2.6,2.6])for(const z of[-8.8,-3.6])S.add('cyl',V(x*.75,Y-.6,-6.2+(z+6.2)*.75),V(x*.75,ROOF+13,-6.2+(z+6.2)*.75),.13,.13,{...g,birth:950,col:[.5,.5,.5]});for(const s of[-1,1]){beam(V(-6,ROOF+13.2,-6.2+s*2),V(6,ROOF+13.2,-6.2+s*2),.4,.6,925,F,200);for(const x of[-6,6])beam(V(x,ROOF,-6.2+s*2),V(x,ROOF+13.2,-6.2+s*2),.4,.4,922,F,200)}}
/* light strings, nets, rails on open floors */
for(let f=0;f<F;f++){const y=yF(f+1)-1.15,a=half(f),b=D.deck(f+1)+3,e=D.skin(f)+100;for(let i=0;i<4;i++)for(let s=-1;s<=1;s+=2){const u=(i-1.5)/2*(a-4),z=(a+core(f))/2;for(const p of[[u,s*z],[s*z,u]])S.add('box',V(p[0]-.1,y+.1,p[1]),V(p[0]+.1,y+.1,p[1]),.2,.24,{birth:b,death:e+i*3,col:[1,.66,.34],mat:5,extra:7,floor:f})}
 const yy=yF(f+1),A=half(f)+.15,nb=D.steel(f)+18,ne=nb+26;if(f>1)for(const s of[1,-1]){S.add('box',V(-A,y-1,s*A),V(A,y-1,s*A),.03,yy-yF(f),{birth:nb,death:ne,col:[.62,.20,.04],mat:6,floor:f});S.add('box',V(s*A,y-1,-A),V(s*A,y-1,A),.03,yy-yF(f),{birth:nb,death:ne,col:[.62,.20,.04],mat:6,floor:f})}
 for(const s of[1,-1])for(const h of[.55,1.1]){const o={birth:D.slab(f)+4,death:D.skin(f),col:[.55,.45,.05],mat:0,floor:f},q=yF(f)+h;S.add('box',V(-A+3,q,s*(A-.3)),V(A-3,q,s*(A-.3)),.04,.04,o);S.add('box',V(s*(A-.3),q,-A+3),V(s*(A-.3),q,A-3),.04,.04,o)}
 /* pallets, then desks and people, for when you slice it open */
 for(let i=0;i<5;i++){const x=(R()*2-1)*(a-3),z=-core(f)-1.5-R()*(a-core(f)-4);const sx=1+R()*1.6;S.add('box',V(x,yF(f)+.5,z),V(x+sx,yF(f)+.5,z),1.2,.6+R()*.8,{birth:D.slab(f)+6+R()*20,death:1170+f*1.5,col:[[.45,.33,.2],[.5,.5,.48],[.62,.5,.2],[.2,.3,.4]][R()*4|0],mat:0,floor:f})}
 if(f>2){for(let x=-a+3;x<a-3.5;x+=2.6)for(const z of[-core(f)-3.2,-core(f)-6.4]){if(-z>a-2.5||R()<.12)continue;const b=1185+f*2+R()*8;S.add('box',V(x,yF(f)+.72,z),V(x+1.7,yF(f)+.72,z),.8,.07,{birth:b,col:[.42,.30,.20],mat:0,floor:f});S.add('box',V(x+.4,yF(f)+1.1,z-.15),V(x+1.2,yF(f)+1.1,z-.15),.04,.5,{birth:b+3,col:[.5,.75,1],mat:5,extra:1.6,floor:f});if(R()<.5)S.at('walker',V(x+.8,yF(f)-.35,z+.7),1.57,{birth:1370+R()*30,col:[[.5,.1,.1],[.1,.2,.45],[.6,.6,.6],[.12,.12,.14],[.2,.4,.3]][R()*5|0],mat:0,floor:f})}
  for(let x=-a+4;x<a-3;x+=3.2)S.add('box',V(x,yF(f+1)-.95,-core(f)-4.6),V(x+1.6,yF(f+1)-.95,-core(f)-4.6),.35,.08,{birth:1190+f*2.1,col:[1,.86,.66],mat:5,extra:6,floor:f})}}
/* terraces */for(const z of[22,45,62]){const a=half(z-1)-1.1,y=yF(z);for(let i=-3;i<=3;i++)for(const s of[1,-1]){if(R()<.8)S.at('tree',V(i*a/3.6,y-.4,s*a),R()*6,{birth:1300+R()*30,mat:13,col:[.09,.14,.04],floor:200,extra:1})}}
/* ---------- the site ---------- */
const g0={floor:-1};for(let x=-33.6;x<=33.7;x+=2.4)for(const s of[1,-1]){G.add('ibeam',V(x,-9.4,s*28.05),V(x,.4,s*28.05),.35,.35,{birth:4+(x+34)*.09,col:[.30,.17,.10],mat:1,extra:1e6})}for(let z=-26.4;z<=26.5;z+=2.4)for(const s of[1,-1])G.add('ibeam',V(s*34.05,-9.4,z),V(s*34.05,.4,z),.35,.35,{birth:7+(z+27)*.09,col:[.30,.17,.10],mat:1,extra:1e6});
for(let j=0;j<10;j++)for(const s of[1,-1]){G.add('box',V(-34,-.6-j*.92,s*28.22),V(34,-.6-j*.92,s*28.22),.12,.86,{birth:3,col:[.40,.27,.15].map(c=>c*(.8+R()*.4)),mat:8});G.add('box',V(s*34.22,-.6-j*.92,-28),V(s*34.22,-.6-j*.92,28),.12,.86,{birth:3,col:[.40,.27,.15].map(c=>c*(.8+R()*.4)),mat:8})}
for(const s of[1,-1]){G.add('box',V(-34,-15,s*28.6),V(34,-15,s*28.6),1,12,{birth:3,col:[.27,.27,.27],mat:2});G.add('box',V(s*34.6,-15,-28),V(s*34.6,-15,28),1,12,{birth:3,col:[.27,.27,.27],mat:2})}
for(const y of[-3.2,-8.6,-13.4])for(const s of[1,-1]){if(y>-12){const b=y>-5?60:92;G.add('ibeam',V(-34,y,s*27.75),V(34,y,s*27.75),.5,.4,{birth:b,death:212,col:[.34,.19,.10],mat:1,extra:1e6});G.add('ibeam',V(s*33.7,y,-27.5),V(s*33.7,y,27.5),.5,.4,{birth:b+4,death:218,col:[.34,.19,.10],mat:1,extra:1e6})}
 for(let i=-6;i<=6;i++){const b=(y>-5?62:y>-10?95:128)+R()*8;G.add('cyl',V(i*5,y,s*27.95),V(i*5,y-.25,s*27.2),.42,.42,{birth:b,death:212,col:[.55,.55,.52],mat:0});if(i>-6&&i<6)G.add('cyl',V(s*33.95,y,i*4.6),V(s*33.2,y-.25,i*4.6),.42,.42,{birth:b,death:218,col:[.55,.55,.52],mat:0})}}
/* anchors and the steel mat */
for(let x=-30;x<=30;x+=4)for(let z=-24;z<=24;z+=4)G.add('cyl',V(x,-20.3,z),V(x,-17.9,z),.14,.14,{birth:150+(x+30)*.2+R()*2,col:[.42,.40,.37],mat:7,kind:1,dur:2});
const bar=[.36,.17,.09];for(const[y,b]of[[-19.6,163],[-17.45,176]]){for(let x=-32.4,i=0;x<=32.5;x+=.9,i++)G.add('box',V(x,y,-26.6),V(x,y,26.6),.09,.09,{kind:4,birth:b+(x+32)*.09,dur:2,col:bar,mat:7});for(let z=-26.4;z<=26.5;z+=.9)G.add('box',V(-32.6,y+.1,z),V(32.6,y+.1,z),.09,.09,{kind:4,birth:b+5+(z+26)*.1,dur:2,col:bar,mat:7})}
for(let x=-31;x<=31;x+=3.6)for(let z=-25.5;z<=25.6;z+=3.6)G.add('box',V(x,-19.6,z),V(x,-17.4,z),.08,.08,{birth:173+R()*3,col:bar,mat:7});
/* column bases stick out of the mat */for(const c of colsAt(-3).concat([[-7.7,-7.7],[7.7,-7.7],[7.7,7.7],[-7.7,7.7]]))G.add('box',V(c[0],-17.2,c[1]),V(c[0],-16.6,c[1]),1.5,1.5,{birth:186+R()*3,col:[.35,.33,.31],mat:7,kind:1,dur:2});
/* fence, gate, lights, sidewalk shed, office */
const fen=(p,q)=>{const L=len(sub(q,p)),n=Math.round(L/2.44),d=mul(sub(q,p),1/n);for(let i=0;i<n;i++)G.add('box',add(p,mul(d,i)),add(p,mul(d,i+.985)),.08,2.5,{birth:-1e3,death:1262+i*.2,col:[.035,.14,.085].map(c=>c*(.85+R()*.3)),mat:8})};fen(V(-37,1.25,30.4),V(37,1.25,30.4));fen(V(-37,1.25,-30.4),V(37,1.25,-30.4));fen(V(37,1.25,-30.4),V(37,1.25,16));fen(V(37,1.25,27.6),V(37,1.25,30.4));
for(let x=-36;x<=36;x+=4)for(const z of[31,34.4])G.add('cyl',V(x,0,z),V(x,3.4,z),.12,.12,{birth:300,death:1255,col:[.2,.2,.2],mat:0});G.add('box',V(-37,3.5,32.7),V(37,3.5,32.7),4,.25,{birth:302,death:1254,col:[.05,.16,.10],mat:8});G.add('box',V(-37,4.1,34.6),V(37,4.1,34.6),.08,1.1,{birth:304,death:1254,col:[.05,.18,.11],mat:8});for(let x=-34;x<=34;x+=4)G.add('box',V(x-.4,3.3,32.7),V(x+.4,3.3,32.7),.2,.1,{birth:306,death:1250,col:[1,.85,.6],mat:5,extra:5});
for(const[x,z]of[[-33,-27],[33,-27],[-33,27],[32,12]]){G.add('box',V(x,0,z),V(x,11,z),.25,.25,{birth:120,death:318,col:[.75,.55,.05],mat:0});for(let i=-1;i<=1;i++)G.add('box',V(x+i*.8-.35,11.2,z),V(x+i*.8+.35,11.2,z),.3,.6,{birth:120,death:318,col:[1,.94,.82],mat:5,extra:26})}
/* what was on the lot: painted parking spaces, a shed, weeds */
for(let i=-8;i<=8;i++)for(const z of[-20,2])G.add('box',V(i*3.4,.0,z),V(i*3.4+.12,.0,z),7,.03,{birth:-1e3,death:9+R()*4,col:[.5,.5,.48],mat:0});G.add('box',V(-33,1.4,-24),V(-27,1.4,-24),3,2.8,{birth:-1e3,death:8,col:[.42,.40,.36],mat:0});G.add('box',V(-33.3,2.9,-24),V(-26.7,2.9,-24),3.6,.2,{birth:-1e3,death:8,col:[.2,.2,.2],mat:0});for(let i=0;i<11;i++)G.at(i%5===4?'bus':'car',V(-26+i*5.1,.03,(i&1?-20:2)+R()),1.57+(i%3===0?3.14:0),{birth:-1e3,death:1+i*.35,mat:11,col:[[.5,.5,.5],[.03,.03,.03],[.6,.6,.58],[.06,.1,.22],[.35,.04,.03]][i%5]});
G.add('box',V(27.5,3.3,-28.6),V(36.3,3.3,-28.6),2.6,2.7,{birth:310,death:1240,col:[.55,.55,.52],mat:0});G.add('box',V(27.5,.9,-28.6),V(36.3,.9,-28.6),2.6,1.6,{birth:310,death:1240,col:[.12,.22,.38],mat:0});
/* stacks of steel and glass waiting on the ground */
for(let i=0;i<10;i++){const b=300+i*13;for(let j=0;j<4;j++)G.add('ibeam',V(24.8+j*.7,.6+(i%3)*.55,-14+(i%2)*10),V(24.8+j*.7,.6+(i%3)*.55,-5+(i%2)*10),.4,.45,{birth:b,death:870+i*2,col:[.44,.15,.075],mat:1,extra:1e6})}for(let i=0;i<6;i++)G.add('box',V(-31+i*1.3,1.6,16),V(-31+i*1.3,1.6,20),.25,2.6,{birth:460+i*9,death:1050+i*4,col:[.35,.48,.52],mat:11});
/* plaza at the end */
for(let x=-32;x<34;x+=4)for(const s of[1,-1]){G.add('box',V(x,.06,s*25.8),V(x+3.94,.06,s*25.8),4.4,.12,{birth:1262+(x+34)*.5,kind:1,dur:2,col:[.46,.44,.41].map(c=>c*(.9+R()*.2)),mat:0})}for(const s of[1,-1])for(let z=-21;z<22;z+=4)G.add('box',V(s*28.8-4.9,.06,z+2),V(s*28.8+4.9,.06,z+2),3.94,.12,{birth:1270+(z+22)*.6,kind:1,dur:2,col:[.46,.44,.41].map(c=>c*(.9+R()*.2)),mat:0});
for(let i=0;i<8;i++)for(const s of[1,-1]){if(s>0&&(i===3||i===4))continue;G.at('tree',V(-30+i*8.6,.1,s*26.4),R()*6,{birth:1300+i*4+R()*9,kind:1,dur:3,mat:13,col:[.10,.155,.045],extra:1});G.add('box',V(-31+i*8.6,.35,s*26.4),V(-29+i*8.6,.35,s*26.4),2,.5,{birth:1296+i*4,col:[.3,.29,.28],mat:0});G.add('box',V(-30.1+i*8.6+3,.35,s*26.4),V(-29.9+i*8.6+3,.35,s*26.4),.2,.6,{birth:1330,col:[1,.78,.5],mat:5,extra:10})}
G.add('box',V(-7,5.4,24.6),V(7,5.4,24.6),4.6,.3,{birth:1210,col:[.50,.27,.15],mat:0});G.add('box',V(-6.6,5.2,24.6),V(6.6,5.2,24.6),4,.08,{birth:1330,col:[1,.80,.55],mat:5,extra:5});
/* outside elevator on the east face */
{const z=half(0)-N-(HOIST[0]+HOIST[1])/2*2*(half(0)-N);const x=25.4;TWH={x,z};const o={col:[.62,.42,.06],mat:0,group:6};for(let y=0;y<330;y+=3){const f=(y-19.5)/4.3+3,b=312+Math.max(0,f)*8+44,e=1165-Math.max(0,f)*.9;for(const s of[-.8,.8])for(const q of[-.8,.8])G.add('box',V(x+s,y,z+q),V(x+s,y+3,z+q),.14,.14,{...o,birth:b,death:e});G.add('box',V(x-.8,y,z-.8),V(x+.8,y+3,z-.8),.08,.08,{...o,birth:b,death:e});G.add('box',V(x+.8,y,z-.8),V(x+.8,y+3,z+.8),.08,.08,{...o,birth:b,death:e});if(y%12===0)G.add('box',V(half(clamp(f,0,72))-.5,y,z),V(x-.8,y,z),.18,.18,{...o,birth:b+2,death:e})}}
/* ---------- two climbing cranes ---------- */
const steelTop=d=>d<250?0:clamp((d-290)/8+2,0,F);
const CR=[{x:-27.6,z:3,off:0,down:[1062,1128]},{x:6,z:-27.6,off:1.5,down:[1084,1158]}];
const craneTop=(c,d)=>{if(d<238+c.off*6)return-1;const q=(steelTop(d)+c.off)/3,s=Math.floor(q),r=sstep(.72,1,q-s);let y=Math.max(34*sstep(238+c.off*6,256+c.off*6,d),Math.min(yF(Math.min(F,(s+r)*3))+27,ROOF+33));const k=sstep(c.down[0],c.down[1],d);y=mix(y,8,k);return y};
CR.forEach((c,ci)=>{const col=[.70,.40,.02],o={mat:0,col,group:6};c.last=c.down[1]+4;
 const H=ROOF+33,n=Math.ceil(H/3),hits=new Array(n+1).fill(null);for(let d=236;d<c.down[1]+6;d+=.5){const y=craneTop(c,d);for(let i=0;i<=n;i++){if(y>=i*3+1&&hits[i]===null)hits[i]=[d,1e6];else if(hits[i]&&d>c.down[0]&&y<i*3+1&&hits[i][1]===1e6)hits[i][1]=d}}
 for(let i=0;i<=n;i++)if(hits[i]){if(hits[i][1]===1e6)hits[i][1]=c.last;const[b,e]=hits[i],y=i*3,w=1.15,q={...o,birth:b,death:e};for(const[u,v]of[[1,1],[1,-1],[-1,-1],[-1,1]]){G.add('box',V(c.x+u*w,y,c.z+v*w),V(c.x+u*w,y+3,c.z+v*w),.22,.22,q);const u2=-v,v2=u;G.add('box',V(c.x+u*w,y,c.z+v*w),V(c.x+u2*w,y+3,c.z+v2*w),.10,.10,q);G.add('box',V(c.x+u*w,y+3,c.z+v*w),V(c.x+u2*w,y+3,c.z+v2*w),.10,.10,q)}
  if(i>4&&i%13===5&&y<ROOF){const f=clamp((y-19.5)/4.3+3,0,72),a=half(f);const fr=Math.max(b,D.slab(Math.ceil(f)));for(const s of[-1,1]){if(ci===0)G.add('box',V(-a+.5,y,c.z+s*5),V(c.x+1.2,y,c.z+s*1.2),.3,.3,{...q,birth:fr});else G.add('box',V(c.x+s*5,y,-a+.5),V(c.x+s*1.2,y,c.z+1.2),.3,.3,{...q,birth:fr})}G.add('box',V(c.x-1.6,y,c.z),V(c.x+1.6,y,c.z),3.2,.35,{...q,birth:fr})}}
 const g=1+ci*2,t={mat:0,group:g,birth:240+c.off*6,death:c.last},wh=[.72,.70,.66];
 G.add('box',V(-7.5,1.2,0),V(3.2,1.2,0),2.8,.7,{...t,col});G.add('box',V(-9.5,2.4,0),V(-5.4,2.4,0),3.2,2.6,{...t,col:[.30,.30,.30]});G.add('box',V(-5,2.2,0),V(-1.5,2.2,0),2.4,1.6,{...t,col:wh});G.add('cyl',V(0,-.6,0),V(0,.9,0),2.9,2.9,{...t,col:[.25,.25,.25]});
 G.add('box',V(.6,2.4,2.1),V(2.9,2.4,2.1),1.5,2.2,{...t,col:wh});G.add('box',V(1.6,2.6,2.1),V(3.0,2.6,2.1),1.55,1.3,{...t,col:[.02,.03,.04],mat:11});
 for(const s of[-1,1]){G.add('box',V(1.6,1.5,s),V(-3.6,11.5,s*.4),.28,.28,{...t,col});G.add('box',V(-7,1.5,s),V(-3.6,11.5,s*.4),.2,.2,{...t,col})}
 const j={mat:0,group:g+1,birth:244+c.off*6,death:c.last,col},JL=50;for(let i=0;i<20;i++){const x0=i/20*JL,x1=(i+1)/20*JL,w=x=>.95*Math.min(1,.35+x/6,(JL-x)/8+.3);for(const[u,v]of[[1,1],[1,-1],[-1,-1],[-1,1]]){G.add('box',V(x0,u*w(x0),v*w(x0)),V(x1,u*w(x1),v*w(x1)),.17,.17,j);G.add('box',V(x0,u*w(x0),v*w(x0)),V(x1,-v*w(x1),u*w(x1)),.075,.075,j)}}
 G.add('box',V(JL-.5,-.4,0),V(JL+.6,-.4,0),.7,.9,j);G.add('ball',V(JL-.3,1.1,0),V(JL+.3,1.1,0),.6,.6,{...j,mat:5,col:[1,.06,.03],extra:18});for(const x of[.33,.66])G.add('box',V(JL*x,1.2,0),V(JL*x+.5,1.2,0),.5,.4,{...j,mat:5,col:[1,.92,.75],extra:12})});
concLog.push([191,66*54*2.9*1.308]);steelLog.sort((a,b)=>a[0]-b[0]);concLog.sort((a,b)=>a[0]-b[0]);const cum=l=>{let s=0;const o=l.map(e=>[e[0],s+=e[1]]);return d=>{let a=0,b=o.length;while(a<b){const m=a+b>>1;if(o[m][0]<=d)a=m+1;else b=m}return a?o[a-1][1]:0}};
return{F,yF,half,core,D,ROOF,TOP,S,G,CR,craneTop,steelTop,colsAt,HO:TWH,steel:cum(steelLog),conc:cum(concLog)}})();
