'use strict';
/* Trees, houses, cars, boats and the bridge. Each stands still until the water is strong enough, then floats, spins, breaks up and settles. */
function Things(G,T,D){const P=[],lamps=[],R=rng(9);const W_=()=>A.water;const yg=(x,z)=>G.y(x,z);
 const add_=(k,o)=>{o.k=k;o.s=o.s||[1,1,1];o.gone=false;P.push(o);return o};
 for(const t of T.T)add_(t.k?'leaf':'pine',{t:1,x:t.x,z:t.z,y:t.y,a:t.a,h:t.s,s:t.k?[t.s*1.15,t.s,t.s*1.15]:[t.s*1.12,t.s,t.s*1.12],c:t.k?(t.h<.45?mix3([.07,.12,.028],[.11,.14,.035],t.h*2):t.h<.8?[.25,.155,.03]:[.27,.085,.028]):mix3([.030,.062,.024],[.055,.085,.030],t.h),m:0,r:t.s*.2,need:50+R()*260});
 const kinds={house:[1,'house'],shop:[2,'shop'],school:[2,'shop'],plant:[0,'shop'],church:[0,'church'],barn:[3,'barn']};
 for(const h of T.H){let y=1e9;for(const a of[-.5,.5])for(const b of[-.5,.5])y=Math.min(y,yg(h.x+Math.cos(h.a)*a*h.w+Math.sin(h.a)*b*h.d,h.z-Math.sin(h.a)*a*h.w+Math.cos(h.a)*b*h.d));const[m,me]=kinds[h.k];const H=h.k==='church'?20:h.h;add_(me,{b:1,kind:h.k,x:h.x,z:h.z,y:y+.25,a:h.a,s:[h.w,h.k==='house'?h.h/.62:H,h.d],h:H,w:h.w,d:h.d,c:h.c,m:m+R()*.98,r:Math.hypot(h.w,h.d)*.42,need:(h.k==='church'?10:7)*(.8+R()*.4)})}
 for(const c of T.cars)add_(c.k,{v:1,x:c.x,z:c.z,y:yg(c.x,c.z)+.05,a:c.a,c:c.c,m:R(),r:c.k==='car'?2.3:4,h:1.4,float:c.k==='car'?.35:.7});
 const boats=[];for(const b of T.boats)boats.push(add_('boat',{v:2,x:b.x,z:b.z,y:0,a:b.a,c:b.c,m:R(),r:3,h:1.5,float:.3,ship:1}));
 {const b=T.bridge,y=yg(b.x0-4,b.z)+1.0,n=Math.round((b.x1-b.x0)/8);T.bridgeY=y;for(let i=0;i<n;i++)add_('span',{v:3,x:b.x0+4+i*8,z:b.z,y,a:0,c:[.30,.10,.075],m:0,r:4.5,h:4,span:1,float:9})}
 const lampAt=[];for(let c=2;c<D.cols;c+=3)lampAt.push(c);const gates=[14,18,27,31];/* gatehouses and lamps stand on the wall and ride on its blocks */
 const still={},where=new Map();let L={};
 const mat=o=>place([o.x,o.y,o.z],o.a,o.p||0,o.q||0,o.s,o.c,o.m);
 let loose=[],stats;
 const A={P,water:null,boats,get loose(){return loose},get stats(){return stats},onhit:null,
  reset(level){loose=[];L={};for(const o of P){o.gone=false;o.p=o.q=0;if(o.x0===undefined){o.x0=o.x;o.z0=o.z;o.y0=o.y;o.a0=o.a}o.x=o.x0;o.z=o.z0;o.y=o.y0;o.a=o.a0;o.vx=o.vz=o.vy=o.wa=0;o.age=0;o.rest=0;if(o.ship){o.y=level;const g=yg(o.x,o.z);o.hide=g>level-1.2}if(o.lost)o.lost=false;if(o.under){o.gone=true;continue}if(o.ship){if(!o.hide)loose.push(o);o.gone=true;continue}(L[o.k]||(L[o.k]=[])).push(o)}
   for(const k in L){const a=new Float32Array(L[k].length*16);L[k].forEach((o,i)=>{o.i=i;a.set(mat(o),i*16)});still[k]=a;A.gl.still.set(k,a)}stats={homes:P.filter(o=>o.b&&o.kind!=='plant').length,lost:P.filter(o=>o.b&&o.under).length,trees:0,cars:0,first:0,deep:0,fast:0}},
  /* buildings are lumps on the ground until they go */
  footprint(o,f){const c=Math.cos(o.a),s=Math.sin(o.a),e=Math.hypot(o.w,o.d)/2+G.C;for(let k=G.iz(o.z0-e);k<=G.iz(o.z0+e);k++)for(let i=G.ix(o.x0-e);i<=G.ix(o.x0+e);i++){const x=G.X0+(i+.5)*G.C-o.x0,z=G.Z0+(k+.5)*G.C-o.z0,u=x*c-z*s,v=x*s+z*c;if(Math.abs(u)<o.w/2&&Math.abs(v)<o.d/2)f(k*G.nx+i)}},
  /* trees and cars under a new wall of earth go away, and buildings do too */
  bury(a,b,r){const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;for(const o of P){if(o.ship||o.span||o.gone)continue;const t=clamp(((o.x-a[0])*(b[0]-a[0])+(o.z-a[1])*(b[1]-a[1]))/(L*L)),d=Math.hypot(o.x-mix(a[0],b[0],t),o.z-mix(a[1],b[1],t));if(d<r+(o.b?o.r*.6:0)){o.gone=true;o.under=true;A.gl.still.kill(o.k,o.i)}}},
  unbury(){for(const o of P)o.under=false},
  free(o){if(o.gone)return;o.gone=true;A.gl.still.kill(o.k,o.i);loose.push(o);o.vx=o.vz=o.vy=0;o.age=0;o.wa=(R()-.5)*.8},
  burst(o){/* a building comes apart into roof, walls and planks */const c=Math.cos(o.a),s=Math.sin(o.a),W=o.s[0],Hh=o.h,Dd=o.s[2],put=(k,u,y,v,p,q,a,sz,cc,m)=>{if(loose.length>A.cap)return;const n={k,x:o.x+u*c+v*s,y:o.y+y,z:o.z-u*s+v*c,a:o.a+a,p,q,s:sz,c:cc,m,vx:o.vx+(R()-.5)*3,vz:o.vz+(R()-.5)*3,vy:1.5*R(),wa:(R()-.5)*1.5,r:Math.max(sz[0],sz[2])*.4,h:.6,float:.15,flat:1,age:0,rest:0,w_:1};loose.push(n)};
   const flat=o.k==='shop',H=Hh*(flat?.94:.62),y=flat?Hh*.47:Hh*.35;if(flat)for(const v of[-1,1])put('wall',0,Hh*.96,v*Dd*.26,v*.03,0,0,[W*1.04,.35,Dd*.52],[.66,.65,.62],0);
   else for(const v of[-1,1])put('roof',0,Hh*.8,v*Dd*.26,v*.5,0,0,[W*1.04,.22,Dd*.56],[.1,.1,.1],fract(o.m));
   for(const v of[-1,1]){put('wall',0,y,v*Dd*.45,flat?1.52:1.4,0,0,[W*.95,.2,H],o.c,10);put('wall',v*W*.45,y,0,0,flat?1.52:1.4,0,[H*.97,.2,Dd*.9],o.c,11)}for(let i=0;i<7;i++)put('plank',(R()-.5)*W,Hh*R()*.7,(R()-.5)*Dd,R(),R(),R()*6,[2.5+R()*3.5,.12,.3+R()*.5],mix3([.30,.22,.13],o.c,R()*.6),9);o.lost=true},
  /* check what still stands against the water, a slice at a time */
  scan(t,part,parts){const W=A.water,F=W.field;for(let i=part;i<P.length;i+=parts){const o=P[i];if(o.gone)continue;const q=W.at(o.x,o.z);let h=F[q],u=F[q+1],w=F[q+2];if(o.b){/* the strongest water touching its sides */for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const e=W.at(o.x+a*(o.r+3),o.z+b*(o.r+3));if(F[e]*Math.hypot(F[e+1],F[e+2])>h*Math.hypot(u,w)){h=F[e];u=F[e+1];w=F[e+2]}}}if(h<.12)continue;const v=Math.hypot(u,w);if(o.b){if(!stats.first&&h>.25&&o.z>760&&o.kind!=='plant')stats.first=t;if(o.kind!=='plant'){stats.deep=Math.max(stats.deep,h)}}
    if(o.t){if(h*v*v>o.need&&v>3||h>o.h*1.1){A.free(o);stats.trees++;o.p=0}}else if(o.b){if(h*v>o.need&&v>2){A.free(o);if(o.kind!=='plant')stats.lost++;o.tough=1.2+R()*7;const tch=[1e9,1e9,-1,-1];A.footprint(o,c=>{W.bed[c]=G.ground[c];const x=c%G.nx,z=c/G.nx|0;tch[0]=Math.min(tch[0],x);tch[1]=Math.min(tch[1],z);tch[2]=Math.max(tch[2],x);tch[3]=Math.max(tch[3],z)});if(tch[2]>=0)W.bedRect(tch[0],tch[1],tch[2]-tch[0]+1,tch[3]-tch[1]+1);if(A.onhit)A.onhit(o,h,v)}}
    else if(o.span){const z=F[q+3];if(z>o.y-.9&&v>3){for(const p of P)if(p.span&&!p.gone&&Math.abs(p.x-o.x)<9){A.free(p);p.float=.5;p.sink=1}}}
    else if(o.v&&h>o.float){A.free(o);stats.cars++}}},
  step(dt,T0){const W=A.water,F=W.field;if(!F)return;const cell=new Map();let nw=0;for(let i=0;i<loose.length;i++){const o=loose[i];if(o.lost)continue;o.age+=dt;const q=W.at(o.x,o.z),h=F[q],z=F[q+3];let u=F[q+1],w=F[q+2];const g=yg(o.x,o.z);
    if(o.rest>2&&h<.3)continue;
    const dr=o.b?1.1:o.t?.35:o.float||.3,fl=h>dr*.8;/* afloat? */const wob=.5+.5*Math.sin(o.age*1.9+o.i*1.7||0);
    if(fl){const k=Math.min(1,dt*(o.b?.9:o.ship&&!D.isOpen?.05:o.sink?.5:1.8));o.vx+=(u-o.vx)*k;o.vz+=(w-o.vz)*k;const e=W.at(o.x+7,o.z),e2=W.at(o.x,o.z+7);const sx=F[e]>.1?clamp((F[e+3]-z)/7,-.6,.6):0,sz=F[e2]>.1?clamp((F[e2+3]-z)/7,-.6,.6):0;const sp=Math.hypot(u,w);
      const cu=((F[e2+1]-u)-(F[e+2]-w))/7;o.wa+=(clamp(cu*1.2,-1.6,1.6)+Math.sin(o.age*.7+(o.i||i))*.12*Math.min(1,sp*.2)-o.wa)*Math.min(1,dt*.8);const y=z-dr+(o.t?.25:0)+Math.sin(o.age*2.3+(o.i||i)*2)*Math.min(.5,sp*.035)*(o.sink?0:1);o.vy+=((y-(o.sink?dr+3:0)-o.y)*7-o.vy*3.2)*dt;
      const ca=Math.cos(o.a),sa=Math.sin(o.a),am=Math.min(1,sp*.06);const tp=-(sx*sa+sz*ca)*.9+Math.sin(o.age*1.7+(o.i||i))*.16*am,tq=(sx*ca-sz*sa)*.9+Math.sin(o.age*1.3+(o.i||i)*3)*.18*am;const lay=o.t?1.45:0;o.p=(o.p||0)+(tp+lay-(o.p||0))*Math.min(1,dt*(o.t?1.6:1.2));o.q=(o.q||0)+(tq-(o.q||0))*Math.min(1,dt*1.2);o.rest=0;
      if(o.b){o.tough-=dt*(.4+sp*.07);if(o.tough<0){A.burst(o);continue}}}
    else{const f=Math.exp(-dt*(o.w_?2.2:1.6));if(h>.15){o.vx+=(u-o.vx)*dt*.5;o.vz+=(w-o.vz)*dt*.5}o.vx*=f;o.vz*=f;o.wa*=f;o.vy-=9.8*dt;if(Math.hypot(o.vx,o.vz)<.15)o.rest+=dt;if(o.t&&!o.p)o.p=.1;if(o.t)o.p+=(1.45-o.p)*Math.min(1,dt*1.5);else{o.p=(o.p||0)*(1-dt*.6);o.q=(o.q||0)*(1-dt*.6)}}
    /* the land pushes back */const gx=yg(o.x+3,o.z)-yg(o.x-3,o.z),gz=yg(o.x,o.z+3)-yg(o.x,o.z-3);if(o.y<g+(o.t?.3:0)){o.y=g+(o.t?.3:0);if(o.vy<0)o.vy=0}const st=Math.hypot(gx,gz)/6;if(st>.35&&h<2.5&&o.y<g+1.5){o.vx-=gx*dt*1.2;o.vz-=gz*dt*1.2}
    o.x+=o.vx*dt;o.z+=o.vz*dt;o.y+=o.vy*dt;o.a+=o.wa*dt;if(o.z>G.Z0+G.L-12||Math.abs(o.x)>470)o.lost=true;
    /* keep big ones from sitting inside each other */if(o.r>1.8&&!o.ship){const c=(Math.floor(o.x/14)*4096+Math.floor(o.z/14))|0,l=cell.get(c);if(l){for(const p of l){const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)||.1,m=(o.r+p.r)*.8;if(d<m&&Math.abs(o.y-p.y)<4){const k=(m-d)/d*Math.min(1,dt*4);o.x+=dx*k*.5;o.z+=dz*k*.5;p.x-=dx*k*.5;p.z-=dz*k*.5}}if(l.length<8)l.push(o)}else cell.set(c,[o])}}
   if(loose.length>A.cap*.9)loose=loose.filter(o=>!o.lost)},
  draw(pose){const by={};const push=(k,m)=>{let b=by[k];if(!b)b=by[k]={a:A.bufs[k]||(A.bufs[k]=new Float32Array(64*16)),n:0};if((b.n+1)*16>b.a.length){const c=new Float32Array(b.a.length*2);c.set(b.a);b.a=A.bufs[k]=c}b.a.set(m,b.n++*16)};for(const o of loose)if(!o.lost)push(o.k,mat(o));
   const onBlock=(c,k,s,col,m,off,yaw)=>{const i=D.at(c,D.rows-1);if(i<0)return;const b=D.B[i],o=i*12,q=[pose[o+4],pose[o+5],pose[o+6],pose[o+7]];const rot=v=>{const t=mul(cross(q,v),2);return add(add(v,mul(t,q[3])),cross(q,t))};const ax=rot([1,0,0]),ay=rot([0,1,0]),az=rot([0,0,1]),p=add([pose[o],pose[o+1],pose[o+2]],rot([off[0],D.rh/2+off[1],off[2]]));const X=mul(ax,s[0]),Y=mul(ay,s[1]),Z=mul(az,s[2]);push(k,[X[0],Y[0],Z[0],p[0],X[1],Y[1],Z[1],p[1],X[2],Y[2],Z[2],p[2],...col,m])};
   for(const c of lampAt)onBlock(c,'lamp',[1,1,1],[.3,.3,.3],0,[0,0,2.4]);for(const c of gates)onBlock(c,'tower',[5.2,8.5,4.6],[.50,.485,.45],0,[0,0,-3.6]);
   for(const k of A.names)A.gl.loose.set(k,by[k]?by[k].a:A.empty,by[k]?by[k].n:0);A.nLoose=loose.length},
  bufs:{},names:['pine','leaf','house','shop','church','barn','car','truck','boat','span','roof','wall','plank','lamp','tower'],empty:new Float32Array(16),cap:3200};return A}
