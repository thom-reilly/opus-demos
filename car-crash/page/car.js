'use strict';
/* The car: an invented one. Its skin is cut out of a smooth mathematical shape, its bones are box tubes, and every sheet is a grid of
   small masses that the physics can bend, fold and tear loose. x runs forward (nose at 0), y up, z to the car's right. */
const spl=(P)=>{P=[...P].sort((a,b)=>a[0]-b[0]);const n=P.length,x=P.map(p=>p[0]),y=P.map(p=>p[1]),m=Array(n).fill(0),u=Array(n).fill(0);for(let i=1;i<n-1;i++){const s=(x[i]-x[i-1])/(x[i+1]-x[i-1]),p=s*m[i-1]+2;m[i]=(s-1)/p;u[i]=((6*((y[i+1]-y[i])/(x[i+1]-x[i])-(y[i]-y[i-1])/(x[i]-x[i-1])))/(x[i+1]-x[i-1])-s*u[i-1])/p}for(let i=n-2;i>=0;i--)m[i]=m[i]*m[i+1]+u[i];
 return t=>{if(t<=x[0])return y[0]+(t-x[0])*((y[1]-y[0])/(x[1]-x[0]));if(t>=x[n-1])return y[n-1]+(t-x[n-1])*((y[n-1]-y[n-2])/(x[n-1]-x[n-2]));let i=0;while(t>x[i+1])i++;const h=x[i+1]-x[i],a=(x[i+1]-t)/h,b=1-a;return a*y[i]+b*y[i+1]+((a*a*a-a)*m[i]+(b*b*b-b)*m[i+1])*h*h/6}};
const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*h*k/6};
const WF=-.86,WR=-3.51,WY=.325,RA=.378,LEN=4.45;/* wheel centres, arch radius, length */
const yTop=spl([[-4.6,.96],[-4.3,1.055],[-3.9,1.075],[-3.3,1.045],[-2.4,1.0],[-1.4,.968],[-1.0,.928],[-.6,.862],[-.3,.782],[-.12,.70],[0,.60]]);
const plan=spl([[-4.5,.66],[-4.2,.79],[-3.6,.878],[-2.6,.90],[-1.6,.90],[-.95,.882],[-.5,.825],[-.22,.745],[0,.62]]);
const g_=(x,c,s)=>{x=(x-c)/s;return Math.exp(-x*x)};
const hw=(x,y)=>plan(x)-.10*Math.max(0,(.52-y)/.32)**2-.10*Math.max(0,(y-.74)/.3)**2+.010*g_(y,.79,.03)*sstep(-.2,-.9,x)-.014*g_(y,.42,.09)*sstep(-1.25,-1.5,x)*sstep(-3.2,-2.9,x)+.024*(g_(x,WF,.40)+g_(x,WR,.42))*g_(y,.64,.24);
const nose=(y,z)=>-.012-.17*Math.pow(Math.abs(z)/.8,2.4)-.9*Math.max(0,y-.52)**2-.25*Math.max(0,.36-y)**1.5;
const tail=(y,z)=>-LEN+.02+.13*Math.pow(Math.abs(z)/.8,2.6)+.28*Math.max(0,.62-y)**1.4+.10*Math.max(0,y-.9);
const body=(x,y,z)=>{const a=Math.abs(z);let f=smax(y-yTop(x)+.055*(z/.72)**2-.012*g_(a,.40,.13)*sstep(-.15,-.6,x)*sstep(-1.5,-1.2,x),a-hw(x,y),.17);f=smax(f,x-nose(y,z),.16);f=smax(f,tail(y,z)-x,.14);return smax(f,.17+.10*sstep(-.5,0,x)+.12*sstep(-3.9,-4.4,x)-y,.05)};
const yRoof=spl([[-1.0,.80],[-1.2,.93],[-1.6,1.182],[-2.0,1.368],[-2.35,1.438],[-2.75,1.455],[-3.15,1.42],[-3.5,1.318],[-3.85,1.168],[-4.1,1.045],[-4.3,.94]]);
const hg=(x,y)=>.815-.36*(y-.95)-.10*((x+2.55)/1.4)**2-.06*Math.max(0,(-3.3-x)/.8)**2;
const cabin=(x,y,z)=>{const q=x+.15*Math.tanh((x+2.75)/.7)*(z/.7)**2;return smax((y-yRoof(q)+.03*(z/.6)**2)*.86,Math.abs(z)-hg(x,y),.13)};
const grad=(f,p)=>{const e=1e-4;return[(f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]))/(2*e),(f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]))/(2*e),(f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e))/(2*e)]};
const onto=(f,p)=>{for(let i=0;i<7;i++){const d=f(...p);if(Math.abs(d)<2e-6)break;const g=grad(f,p),k=d/dot(g,g);p=sub(p,mul(g,clamp(k,-.12,.12)))}return p};
/* walk out from a point inside until the skin */
const ray=(f,o,d)=>{let a=0,b=2.2;for(let i=0;i<26;i++){const m=(a+b)/2;f(o[0]+d[0]*m,o[1]+d[1]*m,o[2]+d[2]*m)<0?a=m:b=m}return add(o,mul(d,a))};
/* even spacing along a line of points */
const even=(P)=>{const n=P.length,L=[0];for(let i=1;i<n;i++)L.push(L[i-1]+len(sub(P[i],P[i-1])));return t=>{const s=clamp(t)*L[n-1];let i=0;while(i<n-2&&L[i+1]<s)i++;return mix3(P[i],P[i+1],(s-L[i])/((L[i+1]-L[i])||1))}};
const path=(pts)=>{const s=[0];for(let i=1;i<pts.length;i++)s.push(s[i-1]+len(sub(pts[i],pts[i-1])));const f=[0,1,2].map(k=>spl(pts.map((p,i)=>[s[i]/s[s.length-1],p[k]])));return t=>f.map(q=>q(t))};

function Car(H=1){/* H scales the size of the squares: 1 is fine, 1.5 is for slower machines */
const parts=[],by={};
/* o: sheet thickness mm, yield MPa, size of squares, kind; pos(u,v) */
const part=(name,o)=>{const p={name,t:.8,sy:220,rho:1,mat:'paint',sub:1,...o,i:parts.length};p.nu=Math.max(2,Math.round(o.lu/(o.h*(o.fix?1:H)))+1);p.nv=o.ring||Math.max(2,Math.round(o.lv/((o.hv||o.h)*(o.fix?1:H)))+1);parts.push(p);by[name]=p;return p};
const zh=spl([[-1.3,.705],[-.95,.69],[-.55,.645],[-.32,.585],[-.1,.52]]),hf=a=>-.085-.235*Math.pow(a,3.2);/* the edge of the hood */
const cow=z=>-1.195-.13*(z/.7)**2;
/* hood */
const hoodP=(u,v,g=.0025)=>{const w=v*2-1,a=Math.abs(w);let x=mix(hf(a)-g,cow(w*.705)+g+.012,u);x=mix(x,x,1);const z=w*(zh(x)-g);return ray(body,[x,.45,z],[0,1,0])};
part('hood',{lu:1.12,lv:1.32,h:.038,t:.75,sy:170,pos:hoodP,sub:4,rho:1.6});
/* front end: one skin wrapped from arch to arch */
const YE=.55,archX=(c,y,s)=>c+s*Math.sqrt(Math.max(RA*RA-(y-WY)**2,0)),xE=archX(WF,YE,1),xE2=archX(WR,YE,-1);
const fronts=[];{const n=120;for(let i=0;i<=n;i++){const th=(i/n*2-1)*Math.PI/2,c=Math.cos(th),s=Math.sin(th);/* hood edge in this direction */let a=.02,b=1.2;for(let k=0;k<30;k++){const m=(a+b)/2,x=xE+c*m,z=Math.abs(s*m);const ins=z<zh(x)&&x<hf(Math.min(1,z/zh(x)));ins?a=m:b=m}const hx=xE+c*a,hz=s*a,yT=ray(body,[hx,.45,hz],[0,1,0])[1];const L=[],m=44;for(let j=0;j<=m;j++){const y=mix(.215,yT-.0025,j/m);L.push(ray(body,[y<YE?archX(WF,y,1):xE,y,0],[c,0,s]))}fronts.push(even(L))}}
const grid2=(A)=>(u,v)=>{const n=A.length-1,s=clamp(u)*n,i=Math.min(n-1,Math.floor(s));return mix3(A[i](v),A[i+1](v),s-i)};
{const top=even(fronts.map(f=>f(.45))),cum=[0];for(let i=1;i<fronts.length;i++)cum.push(cum[i-1]+len(sub(fronts[i](.45),fronts[i-1](.45))));const G=grid2(fronts),N=cum.length-1;part('nose',{lu:2.05,lv:.60,h:.040,t:2.6,sy:22,rho:.17,mat:'nose',sub:4,pos:(u,v)=>{const s=clamp(u,.0015,.9985)*cum[N];let i=0;while(i<N-1&&cum[i+1]<s)i++;return onto(body,G((i+(s-cum[i])/(cum[i+1]-cum[i]))/N,v))}})}
/* side panels: a column runs from a top edge to a bottom edge, round the shoulder */
const side=(T,B,S)=>{const n=60,cols=[];for(let i=0;i<=n;i++){const a=T(i/n),b=B(i/n),yc=.58,zc=.40,L=[],m=30;const fa=Math.atan2(a[1]-yc,a[2]-zc);const zb=ray(body,[b[0],b[1],0],[0,0,1])[2],fb=Math.atan2(b[1]-yc,zb-zc);for(let j=0;j<=m;j++){const f=mix(fa,fb,j/m);L.push(ray(body,[mix(a[0],b[0],j/m),yc,zc],[0,Math.sin(f),Math.cos(f)]))}cols.push(even(L))}const G=grid2(cols);return(u,v)=>{const p=onto(body,G(u,v));return[p[0],p[1],p[2]*S]}};
const lineP=P=>even(P.map(p=>[p[0],p[1],0]));
const SD=-1.305;/* where the front door starts */
for(const S of[-1,1]){const q=S<0?'L':'R';
 const hoodE=x=>{const z=zh(x)+.0025;return ray(body,[x,.45,z],[0,1,0])};
 {const A=[];for(let i=0;i<=40;i++){const f=mix(Math.asin((YE-WY)/RA),Math.PI+.28,i/40);A.push([WF+RA*Math.cos(f),WY+RA*Math.sin(f)])}A.push([-1.25,.205],[SD+.004,.205]);const B=lineP(A);
 part('fender'+q,{lu:.76,lv:.42,h:.040,t:.75,sy:180,rho:1.5,sub:4,pos:side(u=>hoodE(mix(xE-.003,SD+.004,u)),u=>B(u),S)})}
 const belt=x=>[x,yTop(x)-.062,ray(body,[x,yTop(x)-.062,0],[0,0,1])[2]];
 part('door'+q,{lu:1.29,lv:.66,h:.075,t:.8,sy:200,rho:2.2,sub:7,pos:side(u=>belt(mix(SD-.002,-2.618,u)),u=>[mix(SD-.002,-2.618,u),.30],S)});
 part('rdoor'+q,{lu:.5,lv:.66,h:.09,t:.8,sy:200,rho:2.2,sub:7,pos:side(u=>belt(mix(-2.624,-3.125,u)),u=>[mix(-2.624,-3.125,u),.30],S)});
 {const A=[[-3.131,.21]];for(let i=0;i<=40;i++){const f=mix(-.05,Math.PI-Math.asin((YE-WY)/RA),i/40);A.push([WR+RA*Math.cos(f),WY+RA*Math.sin(f)])}const B=lineP(A);
 part('quarter'+q,{lu:.8,lv:.5,h:.09,t:.8,sy:200,rho:1.5,sub:7,pos:side(u=>belt(mix(-3.131,xE2+.003,u)),u=>B(u),S)})}
}
/* tail: the same trick as the nose, backward */
{const A=[],n=90;for(let i=0;i<=n;i++){const th=(i/n*2-1)*Math.PI/2,c=-Math.cos(th),s=Math.sin(th),L=[],yT=th=>{const z=Math.abs(s)*.8;return yTop(mix(xE2,-LEN+.16,Math.cos(th)))-.062};const top=yT(th);for(let j=0;j<=40;j++){const y=mix(.27,top,j/40);L.push(ray(body,[y<YE?archX(WR,y,-1):xE2,y,0],[c,0,s]))}A.push(even(L))}const G=grid2(A);part('tail',{lu:2.0,lv:.75,h:.10,t:1.2,sy:120,rho:1,mat:'tail',sub:8,pos:(u,v)=>onto(body,G(clamp(u,.002,.998),v))});
 const e=A.map(f=>f(1));part('trunk',{lu:.5,lv:1.45,h:.10,t:.8,sy:200,rho:1.5,sub:6,pos:(u,v)=>{const w=v*2-1,zb=(.80)*w;/* from the rear window to the tail edge */const r=e[Math.round(clamp(.5+Math.asin(clamp(w*.985,-1,1))/Math.PI)*(e.length-1))];const p=mix3([-3.80-.12*(1-w*w),1,zb],r,u);return ray(body,[p[0],.6,p[2]],[0,1,0])}})}
/* cabin frame: pillar, roof rail and rear pillar are one tube on each side */
const edge=(x,f)=>{const y=yRoof(x+.15*Math.tanh((x+2.75)/.7))-.30,z=hg(x,yRoof(x)-.1)-.27;return ray(cabin,[x,y,z],[0,Math.sin(f),Math.cos(f)])};const FI=.80,DF=.105;
const tube=(name,o)=>part(name,{t:1.6,sy:420,mat:'frame',sub:1,closed:true,...o});
const inward=(f,p,d)=>sub(p,mul(norm(grad(f,p)),d));
const railX=u=>mix(-1.255,-4.02,u);
for(const S of[-1,1]){const q=S<0?'L':'R',fl=p=>[p[0],p[1],p[2]*S];
 tube('rail'+q,{lu:3.1,ring:6,h:.075,t:1.7,sy:520,mat:'pillar',sub:3,pos:(u,v)=>{const x=railX(u),k=v*6;const o=[0,1,2].map(i=>edge(x,FI+(i-1)*DF*(1+.9*sstep(-3.3,-3.8,x)))),n=[...o,inward(cabin,o[2],.06),inward(cabin,o[1],.075),inward(cabin,o[0],.06)];const i=Math.floor(k)%6;return fl(mix3(n[i],n[(i+1)%6],k-Math.floor(k)))}});
 const box=(P,w,h)=>{const C=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];return(u,v)=>{const c=P(u),d=norm(sub(P(Math.min(1,u+.01)),P(Math.max(0,u-.01)))),r=norm(cross(d,[0,1,0])),y=cross(r,d);const k=v*8,i=Math.floor(k)%8,a=C[i],b=C[(i+1)%8],f=k-Math.floor(k),s=mix(a[0],b[0],f)*w/2,t=mix(a[1],b[1],f)*h/2;return add(c,add(mul(r,s),mul(y,t)))}};
 const box6=(P,w,h)=>{const C=[[-1,-1],[1,-1],[1,0],[1,1],[-1,1],[-1,0]];return(u,v)=>{const c=P(u),d=norm(sub(P(Math.min(1,u+.01)),P(Math.max(0,u-.01)))),r=norm(cross(d,Math.abs(d[1])>.8?[1,0,0]:[0,1,0])),y=cross(r,d);const k=v*6,i=Math.floor(k)%6,a=C[i],b=C[(i+1)%6],f=k-Math.floor(k),s=mix(a[0],b[0],f)*w/2,t=mix(a[1],b[1],f)*h/2;return add(c,add(mul(r,s),mul(y,t)))}};
 /* front rails: the crumple zone. Shallow beads every second ring tell them where to fold */
 {const P=path([[-.165,.455,.475*S],[-.55,.455,.475*S],[-1.10,.45,.47*S]]),bx=box(P,.072,.105);tube('crush'+q,{lu:.94,ring:8,h:.0345,fix:H<1.2,t:2.15,sy:330,mat:'bone',pos:bx,bead:.0022,soft:u=>mix(.6,1.5,Math.pow(u,.8)),zone:1})}
 {const P=path([[-1.10,.45,.47*S],[-1.28,.41,.465*S],[-1.52,.265,.45*S],[-2.0,.235,.44*S],[-2.6,.235,.46*S]]);tube('under'+q,{lu:1.6,ring:8,h:.07,t:3.0,sy:620,rib:2,mat:'bone',pos:box(P,.072,.095)})}
 {const P=path([[-.40,.715,.675*S],[-.75,.79,.725*S],[-1.27,.86,.765*S]]);tube('upper'+q,{lu:.89,ring:6,h:.045,t:1.1,sy:300,mat:'bone',pos:box6(P,.055,.07),zone:1})}
 tube('sill'+q,{lu:1.86,ring:6,h:.075,t:1.7,sy:560,mat:'sill',sub:3,pos:(u,v)=>{const x=mix(-1.27,-3.13,u),y=[.298,.245,.20];const o=y.map(a=>{const p=ray(body,[x,a,0],[0,0,1]);return[x,a,p[2]-.004]}),n=[...o,[x,.20,o[2][2]-.13],[x,.25,o[1][2]-.15],[x,.30,o[0][2]-.12]],k=v*6,i=Math.floor(k)%6;return fl(mix3(n[i],n[(i+1)%6],k-Math.floor(k)))}});
 {const P=path([[-1.285,.26,.80*S],[-1.29,.6,.815*S],[-1.29,.915,.752*S]]);tube('hinge'+q,{lu:.7,ring:6,h:.07,t:1.8,sy:480,mat:'dark',pos:box6(P,.10,.07)})}
 {const e=edge(-2.72,FI-DF);const P=path([[-2.62,.27,.80*S],[-2.63,.62,.83*S],[-2.655,.96,(hg(-2.65,.96)-.035)*S],[-2.72,e[1]-.01,(e[2]-.03)*S]]);tube('post'+q,{lu:1.1,ring:6,h:.08,t:1.8,sy:620,mat:'post',sub:2,pos:box6(P,.055,.12)})}
 {const P=path([[-2.95,.30,.52*S],[-3.5,.46,.50*S],[-4.28,.42,.50*S]]);tube('rear'+q,{lu:1.35,ring:6,h:.10,t:2.2,sy:480,rib:2,mat:'bone',pos:box6(P,.07,.09)})}
 /* inner wing between the rail and the upper tube, with a tower for the spring */
 part('apron'+q,{lu:.82,lv:.36,h:.042,t:1.0,sy:210,mat:'bone',zone:1,pos:(u,v)=>{const x=mix(-.42,-1.24,u),a=[x,.51,.485*S],b=[x,mix(.70,.84,u),mix(.64,.72,u)*S],b2=g_(x,WF,.13);const p=mix3(a,b,v);return[p[0],p[1]+.05*b2*Math.sin(v*3.1416),p[2]-S*.07*b2*Math.sin(v*3.1416)]}});
 /* side windows */
 const win=(x0,x1)=>(u,v)=>{const x=mix(x0,x1,u),t=edge(x,FI-DF)[1]-.004,b=yTop(x)-.05,y=mix(b,t,v);return fl(ray(cabin,[x,y,0],[0,0,1]))};
 part('win'+q,{lu:1.05,lv:.36,h:.085,t:3.6,sy:60,rho:.33,mat:'glass',sub:5,glass:1,pos:win(-1.66,-2.675)});part('cpil'+q,{lu:.55,lv:.34,h:.10,t:1.0,sy:260,mat:'paint',sub:5,pos:win(-3.385,-3.845)});part('rwin'+q,{lu:.62,lv:.36,h:.10,t:3.6,sy:60,rho:.33,mat:'glass',sub:5,glass:1,pos:win(-2.735,-3.38)});
}
part('beam',{lu:1.24,ring:6,h:.05,t:2.0,sy:620,mat:'bone',closed:true,sub:1,zone:1,pos:(u,v)=>{const z=mix(-.62,.62,u),x=-.075-.075*(z/.62)**2,C=[[0,-.055],[0,0],[0,.055],[-.05,.055],[-.05,0],[-.05,-.055]],k=v*6,i=Math.floor(k)%6,a=C[i],b=C[(i+1)%6],f=k-Math.floor(k);return[x+mix(a[0],b[0],f),.455+mix(a[1],b[1],f),z]}});
part('radiator',{lu:.86,lv:.42,h:.048,t:1.3,sy:90,rho:3.2,mat:'radiator',zone:1,pos:(u,v)=>[-.262,mix(.275,.70,v),mix(-.43,.43,u)]});
part('tie',{lu:1.24,lv:.06,h:.05,hv:.06,t:1.6,sy:260,mat:'bone',zone:1,pos:(u,v)=>{const z=mix(-.62,.62,u);return[-.235-.06*v-.10*(z/.62)**2,.712-.008*v,z]}});
/* cowl under the windshield and the beam that holds the steering */
part('cowl',{lu:1.46,ring:6,h:.055,t:1.2,sy:380,mat:'cowl',closed:true,sub:2,pos:(u,v)=>{const z=mix(-.73,.73,u),x=cow(z)-.004,y=ray(body,[Math.max(x,-1.3),.45,z],[0,1,0])[1]-.012,C=[[0,0],[-.045,.004],[-.09,.0],[-.10,-.06],[-.05,-.075],[0,-.065]],k=v*6,i=Math.floor(k)%6,a=C[i],b=C[(i+1)%6],f=k-Math.floor(k);return[x+mix(a[0],b[0],f),y+mix(a[1],b[1],f),z]}});
part('dash',{lu:1.5,ring:6,h:.075,t:1.8,sy:420,mat:'bone',closed:true,pos:(u,v)=>{const z=mix(-.755,.755,u),a=v*6.2832;return[-1.47+.035*Math.cos(a),.835+.035*Math.sin(a),z]}});
part('firewall',{lu:1.46,lv:.80,h:.055,t:1.25,sy:330,rib:3,mat:'bone',pos:(u,v)=>{const z=mix(-.73,.73,u);const p=v<.42?mix3([-1.52,.215,z],[-1.235,.42,z],v/.42):mix3([-1.235,.42,z],[-1.245,.86,z],(v-.42)/.58);p[0]-=.05*(z/.73)**2;return p}});
part('floor',{lu:2.75,lv:1.46,h:.09,t:1.1,sy:300,mat:'floor',rib:8,pos:(u,v)=>{const x=mix(-1.52,-4.25,u),z=mix(-.70,.70,v);return[x,.215+.12*Math.exp(-((z/.11)**2))*sstep(-3.2,-2.9,x)+.17*sstep(-2.85,-3.2,x),z*(1-.12*sstep(-2.8,-3.1,x))]}});
const roofE=x=>edge(x,FI+DF)[2]-.002;
part('roof',{lu:1.35,lv:1.1,h:.095,t:.75,sy:200,rho:1.6,sub:6,pos:(u,v)=>{const w=v*2-1,x=mix(-1.985-.10*w*w*0,-3.36,u),x2=x-(1-u)*.05*(1-w*w)*0;return ray(cabin,[x2,1,w*roofE(x2)],[0,1,0])}});
part('screen',{lu:.84,lv:1.35,h:.062,t:4.8,sy:22,rho:.33,mat:'glass',glass:1,sub:4,pos:(u,v)=>{const w=v*2-1,x0=cow(w*.72)-.085,x1=-1.978;const x=mix(x0,x1,u);return ray(cabin,[x,.85,w*roofE(x)],[0,1,0])}});
part('back',{lu:.6,lv:1.2,h:.10,t:3.6,sy:40,rho:.33,mat:'glass',glass:1,sub:5,pos:(u,v)=>{const w=v*2-1,x=mix(-3.368,-3.79-.115*(1-w*w),u);return ray(cabin,[x,.8,w*roofE(x)],[0,1,0])}});

/* ---- turn the parts into masses, edges and folds */
const X=[],node=[],T=[];let nT=0;/* node: part, u, v */
for(const p of parts){p.n0=X.length;const cu=p.nu,cv=p.nv;for(let i=0;i<cu;i++)for(let j=0;j<cv;j++){const u=i/(cu-1),v=p.closed?j/cv:j/(cv-1);let q=p.pos(u,v);if(p.bead&&i>0&&i<cu-1){const c=p.pos(u,0),d=p.pos(u,.5),m=mix3(c,d,.5);q=add(q,mul(norm(sub(q,m)),p.bead*(i%2?1:-1)*(j%4<2?1:-1)))}X.push(q);node.push([p.i,i,j])}
 p.n1=X.length;p.id=(i,j)=>p.n0+i*cv+(p.closed?(j+cv)%cv:j);p.t0=T.length;for(let i=0;i<cu-1;i++)for(let j=0;j<(p.closed?cv:cv-1);j++){const a=p.id(i,j),b=p.id(i+1,j),c=p.id(i+1,j+1),d=p.id(i,j+1);if((i+j)&1)T.push([a,b,c,p.i],[a,c,d,p.i]);else T.push([a,b,d,p.i],[b,c,d,p.i])}p.t1=T.length}
const N=X.length,m=new Float64Array(N),rad=new Float32Array(N).fill(0),E=[],F=[];
const area=(a,b,c)=>len(cross(sub(X[b],X[a]),sub(X[c],X[a])))/2;const map=new Map();
T.forEach((t,k)=>{const p=parts[t[3]],A=area(t[0],t[1],t[2]);for(let i=0;i<3;i++){m[t[i]]+=A/3*p.t*1e-3*7850*p.rho;const a=t[i],b=t[(i+1)%3],c=t[(i+2)%3],key=a<b?a*N+b:b*N+a;let e=map.get(key);if(!e){e={a,b,A:0,o:[],p};map.set(key,e)}e.A+=A;e.o.push(c)}});
for(const e of map.values()){const p=e.p,L=len(sub(X[e.a],X[e.b])),u=(node[e.a][1]+node[e.b][1])/2/(p.nu-1),s=p.sy*1e6*(p.soft?p.soft(u):1),t=p.t*1e-3;E.push([e.a,e.b,L,s*t*e.A/L*1.05,p.i,0]);for(const n of[e.a,e.b])rad[n]=Math.max(rad[n],L*.42);if(e.o.length===2)F.push([e.a,e.b,e.o[0],e.o[1],(p.glass?6e10:p.sy<30?2e9:2e11)*t*t*t/12*3*L*L/e.A*(p.rib||1),s*t*t/4*L*(p.closed?1.25:1)*(p.rib||1),p.i])}
/* welds, bolts, clips and glue: each holds with its own strength, then lets go. sel picks nodes of the first part */
const W=[];const near=(q,B,k,r)=>{const o=[];for(let n=B.n0;n<B.n1;n++){const d=len(sub(X[n],q));if(d<r)o.push([d,n])}return o.sort((a,b)=>a[0]-b[0]).slice(0,k)};const lone=[];
const weld=(a,sel,bs,force,r=.12,k=3)=>{const A=by[a];let c=0;for(let n=A.n0;n<A.n1;n++){const[,i,j]=node[n];if(!sel(i,j,A.nu-1,A.nv-1,n))continue;let o=[];for(const b of[].concat(bs))o=o.concat(near(X[n],by[b],k,r));o.sort((a,b)=>a[0]-b[0]);o=o.slice(0,k);for(const[d,q]of o){W.push([n,q,d,force/o.length*1.6,A.i,by[[].concat(bs)[0]].i]);c++}}if(!c)lone.push(a+' to '+bs)};
const all=()=>1,I0=i=>i===0,I1=(i,j,a)=>i===a,J0=(i,j)=>j===0,J1=(i,j,a,b)=>j===b,rim=(i,j,a,b)=>i===0||j===0||i===a||j===b;
const mid=(i,j,a,b)=>Math.abs(j-b/2)<b*.06;
weld('hood',(i,j,a,b)=>i===a&&(j<b*.12||j>b*.88),['cowl','hingeL','hingeR'],9e3,.16);weld('hood',(i,j,a,b)=>i<=1&&mid(i,j,a,b),'tie',7e3,.2);
weld('nose',(i,j,a,b)=>(i<=1||i>=a-1)&&j>b*.35,['fenderL','fenderR'],260,.1);weld('nose',(i,j,a,b)=>j===b&&i%4===0,'tie',220,.25);weld('nose',(i,j,a,b)=>i%5===2&&j===(b*.45|0),'beam',250,.25);
weld('beam',(i,j,a,b)=>i<=a*.24||i>=a*.76,['crushL','crushR'],6e4,.12);weld('radiator',(i,j,a,b)=>(i===0||i===a)&&j%2===0,['crushL','crushR'],2500,.16);weld('radiator',(i,j,a,b)=>j===b,'tie',2500,.1);weld('tie',(i,j,a)=>i<3||i>a-3,['upperL','upperR','crushL','crushR'],9e3,.35);
for(const q of['L','R']){
 weld('crush'+q,I1,['under'+q],2e5,.09,4);weld('crush'+q,(i,j,a)=>i===a,['firewall'],5e4,.2,2);weld('under'+q,(i,j,a)=>j>=3&&j<=5,['floor','firewall'],4e4,.12);weld('firewall',(i,j,a,b)=>rim(i,j,a,b),['under'+q],3e4,.09);
 weld('apron'+q,J0,'crush'+q,2e4,.12);weld('apron'+q,J1,'upper'+q,2e4,.1);weld('apron'+q,I1,['firewall','hinge'+q],2e4,.14);weld('upper'+q,(i,j,a)=>i>=a-1,['hinge'+q,'rail'+q],6e4,.12);
 weld('fender'+q,(i,j,a,b)=>j===0&&i%2===0,['upper'+q,'cowl'],2600,.14);weld('fender'+q,(i,j,a,b)=>i===a&&j%2===0,['hinge'+q,'sill'+q],3000,.14);
 weld('hinge'+q,(i,j,a)=>i<=1,'sill'+q,1.2e5,.12,4);weld('hinge'+q,(i,j,a)=>i>=a-1,['rail'+q,'cowl','dash'],1.2e5,.14,4);weld('rail'+q,(i)=>i<=1,['hinge'+q,'cowl'],1.2e5,.16,4);
 weld('firewall',(i,j,a,b)=>(q==='L'?i===0:i===a),['hinge'+q,'sill'+q],4e4,.16);weld('dash',(i,j,a)=>q==='L'?i<=1:i>=a-1,['hinge'+q,'rail'+q],1.2e5,.16,4);
 weld('floor',(i,j,a,b)=>q==='L'?j===0:j===b,['sill'+q,'rear'+q],3e4,.2);weld('post'+q,(i)=>i<=1,'sill'+q,1.5e5,.14,4);weld('post'+q,(i,j,a)=>i>=a-1,'rail'+q,1.2e5,.12,4);
 weld('door'+q,(i,j,a,b)=>i===0&&j>b*.2,'hinge'+q,1.6e4,.12);weld('door'+q,(i,j,a,b)=>i===a&&j>b*.2,'post'+q,1.4e4,.12);weld('rdoor'+q,I0,'post'+q,1.4e4,.14);weld('rdoor'+q,(i,j,a,b)=>i===a&&j%2===0,['quarter'+q],1.2e4,.1);
 weld('door'+q,(i,j,a,b)=>j===0&&i%3===1,'win'+q,900,.1,2);
 weld('win'+q,(i,j,a,b)=>j===b||i===0,'rail'+q,900,.14,2);weld('win'+q,I1,'post'+q,900,.12,2);weld('win'+q,J0,'door'+q,900,.12,2);weld('rwin'+q,(i,j,a,b)=>j===b||i===a,'rail'+q,900,.16,2);weld('rwin'+q,J0,['rdoor'+q,'quarter'+q],900,.16,2);weld('rwin'+q,I0,'post'+q,900,.14,2);
 weld('cpil'+q,(i,j,a,b)=>j===b||i===a,'rail'+q,9e3,.16);weld('cpil'+q,(i,j,a,b)=>j===0,'quarter'+q,9e3,.16);
 weld('quarter'+q,(i,j)=>j===0,['rail'+q,'trunk'],2e4,.24);weld('quarter'+q,(i,j,a)=>i===0,['sill'+q,'rdoor'+q],1e4,.16);weld('quarter'+q,(i,j,a,b)=>i===a||j===b,['rear'+q,'floor','tail'],1e4,.4);weld('rear'+q,(i,j)=>j>=3,'floor',4e4,.14);weld('sill'+q,(i,j,a)=>i>=a-1,['rear'+q],6e4,.42,4);
 weld('rail'+q,(i,j,a)=>i>=a-1,['trunk','quarter'+q],2e4,.24);weld('roof',(i,j,a,b)=>q==='L'?j===0:j===b,'rail'+q,1.2e4,.12);weld('screen',(i,j,a,b)=>q==='L'?j===0:j===b,'rail'+q,3500,.12);weld('back',(i,j,a,b)=>q==='L'?j===0:j===b,'rail'+q,2500,.14);
 weld('tail',(i,j,a,b)=>q==='L'?i<=1:i>=a-1,['quarter'+q],4e3,.2);weld('tail',(i,j,a,b)=>j===(b*.4|0),['rear'+q],4e3,.25);
}
weld('screen',J0,'railL',1,.001,0);weld('screen',I1,'roof',6e3,.09);weld('screen',I0,'cowl',3500,.12);weld('back',I0,'roof',4e3,.12);weld('back',I1,'trunk',3e3,.14);weld('firewall',J1,'cowl',2.5e4,.2);weld('firewall',J0,'floor',4e4,.12);weld('trunk',I1,'tail',8e3,.12);weld('trunk',(i,j,a,b)=>rim(i,j,a,b),['tail','railL','railR'],8e3,.2);weld('cowl',(i)=>i%4===0,'dash',8e3,.3,2);
const L=lone.filter(s=>!s.startsWith('screen to railL'));
/* the heavy things that aren't modelled one by one: seats, tank, battery, trim, suspension */
const lump=(a,sel,kg)=>{const A=by[a],s=[];for(let n=A.n0;n<A.n1;n++){const[,i,j]=node[n];if(sel(X[n],i,j,A.nu-1,A.nv-1))s.push(n)}for(const n of s)m[n]+=kg/s.length};let sheet=0;for(const a of m)sheet+=a;
lump('floor',x=>x[0]>-2.9,150);lump('floor',x=>x[0]<=-2.9,215);lump('firewall',x=>x[1]>.4,28);lump('dash',()=>1,42);for(const q of['L','R']){lump('under'+q,()=>1,22);lump('sill'+q,()=>1,16);lump('rail'+q,()=>1,10);lump('rear'+q,()=>1,38);lump('crush'+q,(x,i)=>1,9);lump('hinge'+q,()=>1,12)}lump('roof',()=>1,14);lump('tail',()=>1,8);
return{H,parts,by,X,node,T,E,F,W,m,rad,N,sheet,lone:L}}
if(typeof module!=='undefined')module.exports={Car};
