'use strict';
/* Shapes. Everything is made here: balls from a grid, the astronaut and the bus from distance fields, your words from their outline.
   A shape is {q: rest positions, nb: four neighbors of every point (for shading once it's stretched), ix: triangles, ring: where a loose part starts, dust(rng): a random bit of its inside with a color}. */
const TW=1024;
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h)};
const sCap=(x,y,z,a,b,r1,r2)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],t=clamp((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz));return Math.hypot(px-dx*t,py-dy*t,pz-dz*t)-(r1+(r2-r1)*t)};
const sBox=(x,y,z,cx,cy,cz,a,b,c,r)=>{const u=Math.abs(x-cx)-a+r,v=Math.abs(y-cy)-b+r,w=Math.abs(z-cz)-c+r;return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r};
/* smooth skin around a distance field (surface nets) */
function skin(f,lo,hi,h){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[X,Y,Z]=n,F=new Float32Array(X*Y*Z),id=(i,j,k)=>i+X*(j+Y*k);
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)F[id(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const V=new Int32Array(X*Y*Z).fill(-1),q=[],ix=[];
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let m=0,sx=0,sy=0,sz=0,c=0;const v=[];for(let a=0;a<8;a++){const g=F[id(i+(a&1),j+(a>>1&1),k+(a>>2))];v.push(g);if(g<0)m|=1<<a}if(m===0||m===255)continue;
  for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)){const e=a|b;if((v[a]<0)!==(v[e]<0)){const t=v[a]/(v[a]-v[e]);sx+=(a&1)+(b===1?t:0);sy+=(a>>1&1)+(b===2?t:0);sz+=(a>>2)+(b===4?t:0);c++}}V[id(i,j,k)]=q.length/3;q.push(lo[0]+(i+sx/c)*h,lo[1]+(j+sy/c)*h,lo[2]+(k+sz/c)*h)}
 const quad=(a,b,c,d,fl)=>{if(Math.min(a,b,c,d)<0)return;if(fl)ix.push(a,b,c,a,c,d);else ix.push(a,c,b,a,d,c)};
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const s=F[id(i,j,k)]<0;if(s!==(F[id(i+1,j,k)]<0))quad(V[id(i,j-1,k-1)],V[id(i,j,k-1)],V[id(i,j,k)],V[id(i,j-1,k)],s);if(s!==(F[id(i,j+1,k)]<0))quad(V[id(i-1,j,k-1)],V[id(i-1,j,k)],V[id(i,j,k)],V[id(i,j,k-1)],s);if(s!==(F[id(i,j,k+1)]<0))quad(V[id(i-1,j-1,k)],V[id(i,j-1,k)],V[id(i,j,k)],V[id(i-1,j,k)],s)}
 return{q:new Float32Array(q),ix:new Uint32Array(ix),nb:around(q,ix)}}
/* four neighbors of every point, in order around it */
function around(q,ix){const n=q.length/3,next=Array.from({length:n},()=>new Map());for(let i=0;i<ix.length;i+=3){const[a,b,c]=[ix[i],ix[i+1],ix[i+2]];next[a].set(b,c);next[b].set(c,a);next[c].set(a,b)}const nb=new Uint16Array(n*4);for(let v=0;v<n;v++){const m=next[v],r=[];let s=m.keys().next().value;if(s===undefined){nb.fill(v,v*4,v*4+4);continue}const s0=s;do{r.push(s);s=m.get(s)}while(s!==undefined&&s!==s0&&r.length<16);for(let k=0;k<4;k++)nb[v*4+k]=r[Math.floor(k*r.length/4)]}return nb}
function ball(rx,ry,rz,nu,nv){const q=[],nb=[],ix=[],W=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu*2*Math.PI,b=(.002+.996*j/nv)*Math.PI;q.push(rx*Math.sin(b)*Math.cos(a),ry*Math.cos(b),-rz*Math.sin(b)*Math.sin(a));const I=i===nu?0:i,at=(x,y)=>y*W+((x%nu)+nu)%nu;nb.push(at(I,Math.min(nv,j+1)),at(I+1,j),at(I,Math.max(0,j-1)),at(I-1,j));if(i<nu&&j<nv){const s=j*W+i;ix.push(s,s+W,s+W+1,s,s+W+1,s+1)}}return{q:new Float32Array(q),nb:new Uint16Array(nb),ix:new Uint32Array(ix)}}
const inBall=(s,pal)=>R=>{let q;do q=[R()*2-1,R()*2-1,R()*2-1];while(dot(q,q)>1);const r=len(q);return[q[0]*s[0],q[1]*s[1],q[2]*s[2],pal(r,R())]};
const pick=(...c)=>(r,u)=>c[Math.min(c.length-1,Math.floor(u*c.length))];
const inField=(f,lo,hi,pal)=>R=>{for(let i=0;i<400;i++){const p=[0,1,2].map(k=>mix(lo[k],hi[k],R()));if(f(...p)<-.01)return[...p,pal(0,R(),p)]}return[0,0,0,[1,1,1]]};
const astro=(x,y,z)=>{const X=Math.abs(x);
 let d=sBox(x,y,z,0,.30,0,.33,.40,.22,.17);d=smin(d,sBox(x,y,z,0,-.10,0,.29,.18,.20,.14),.10);
 d=Math.min(d,Math.max(Math.hypot(x,(y-.98)*.96,z*.96)-.335,-9));d=smin(d,sBox(x,y,z,0,.66,0,.22,.07,.2,.06),.05);
 d=Math.min(d,sBox(x,y,z,0,.36,-.36,.30,.42,.15,.07));d=Math.min(d,sBox(x,y,z,0,.36,.235,.17,.12,.06,.03));
 const L=x<0;const sh=[L?-.36:.36,.55,0],el=L?[-.76,.36,.10]:[.74,.74,.10],ha=L?[-.98,-.02,.32]:[.98,1.14,.26];
 let a=smin(sCap(x,y,z,sh,el,.155,.13),sCap(x,y,z,el,ha,.13,.11),.05);a=smin(a,Math.hypot(x-ha[0]*1.06,y-ha[1]-(L?-.08:.09),z-ha[2]-.03)-.125,.03);
 const hi=[L?-.17:.17,-.2,0],kn=L?[-.27,-.76,.22]:[.24,-.80,.04],an=L?[-.31,-1.18,-.10]:[.30,-1.26,-.16];let l=smin(sCap(x,y,z,hi,kn,.185,.155),sCap(x,y,z,kn,an,.155,.135),.05);l=smin(l,sBox(x,y,z,an[0],an[1]-.10,an[2]+.08,.12,.10,.21,.08),.03);
 return smin(d,smin(a,l,.02),.06)};
const bus=(x,y,z)=>{let d=sBox(x,y,z,-.22,.14,0,1.50,.50,.50,.10);d=Math.min(d,sBox(x,y,z,1.45,-.10,0,.34,.25,.44,.08));d=Math.min(d,sBox(x,y,z,0,-.33,0,1.80,.06,.515,.03));
 const w=c=>Math.max(Math.hypot(x-c,y+.42)-.235,Math.abs(Math.abs(z)-.42)-.10);const arch=c=>Math.max(Math.hypot(x-c,y+.42)-.275,.30-Math.abs(z));d=Math.max(d,-Math.min(arch(1.12),arch(-1.02)));d=Math.min(d,w(1.12),w(-1.02));
 d=Math.min(d,sBox(x,y,z,1.80,-.36,0,.04,.06,.5,.03),sBox(x,y,z,-1.74,-.36,0,.04,.06,.5,.03));d=Math.min(d,sBox(x,y,z,1.0,.70,0,.05,.05,.30,.03));d=Math.min(d,sBox(x,y,z,1.52,.22,.62*Math.sign(z||1),.04,.09,.06,.02));return d};
const RIB=(r,u)=>[[.93,.92,.88],[.93,.92,.88],[.75,.76,.78],[.95,.55,.2]][Math.floor(u*4)];
const SHAPES={
 earth:()=>{const s=ball(1.45,1.45,1.45,176,96);s.dust=inBall([1.44,1.44,1.44],(r,u)=>r>.93?(u<.6?[.12,.28,.55]:u<.8?[.24,.36,.14]:[.75,.75,.75]):r>.55?[1,.36+.2*u,.12]:[1,.72,.34]);return s},
 saturn:()=>{const s=ball(1.25,1.14,1.25,150,80),n0=s.q.length/3,start=Math.ceil(n0/TW)*TW,q=[...s.q],nb=[...s.nb],ix=[...s.ix];while(q.length/3<start){q.push(0,0,0);nb.push(0,0,0,0)}const nr=26,na=260,W=na+1;for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){const a=i/na*2*Math.PI,r=1.57+(2.75-1.57)*j/nr;q.push(r*Math.cos(a),0,-r*Math.sin(a));const I=i===na?0:i,at=(x,y)=>start+y*W+((x%na)+na)%na;nb.push(at(I,Math.min(nr,j+1)),at(I+1,j),at(I,Math.max(0,j-1)),at(I-1,j));if(i<na&&j<nr){const v=start+j*W+i;ix.push(v,v+W,v+W+1,v,v+W+1,v+1)}}return{q:new Float32Array(q),nb:new Uint16Array(nb),ix:new Uint32Array(ix),ring:start,dust:inBall([1.23,1.12,1.23],pick([.95,.78,.5],[.85,.62,.36],[1,.9,.7])),ringDust:R=>{const a=R()*6.2832,r=Math.sqrt(mix(1.57*1.57,2.75*2.75,R()));return[r*Math.cos(a),(R()-.5)*.02,r*Math.sin(a),[.92,.86,.74]]}}},
 sun:()=>{const s=ball(1.75,1.75,1.75,176,96);s.dust=inBall([1.7,1.7,1.7],pick([1,.75,.4],[1,.86,.6],[1,.6,.25]));return s},
 person:()=>{const lo=[-1.3,-1.6,-.65],hi=[1.3,1.45,.62],s=skin(astro,lo,hi,.034);s.dust=inField(astro,lo,hi,RIB);return s},
 bus:()=>{const lo=[-1.92,-.75,-.78],hi=[1.95,.85,.78],s=skin(bus,lo,hi,.04);s.dust=inField(bus,lo,hi,pick([1,.68,.05],[1,.72,.08],[.12,.12,.13],[.5,.52,.55]));return s},
 words:t=>wordShape(t)
};
/* your words: draw them, take the outline, give it thickness. The picture also colors it, so emoji keep their colors. */
let wordPic=null;
function wordShape(t){t=(t||'').trim()||'Mondays';const c=document.createElement('canvas');let x=c.getContext('2d',{willReadFrequently:true});const F=s=>`800 ${s}px "Anybody","Arial Black",system-ui,sans-serif`;
 /* two lines if it's long */const ws=t.split(/\s+/);let L=[t];if(t.length>9&&ws.length>1){let b=0,best=1e9;for(let i=1;i<ws.length;i++){const m=Math.max(ws.slice(0,i).join(' ').length,ws.slice(i).join(' ').length);if(m<best){best=m;b=i}}L=[ws.slice(0,b).join(' '),ws.slice(b).join(' ')]}
 x.font=F(200);const wd=Math.max(...L.map(l=>x.measureText(l).width)),fs=200,lh=196,W=Math.ceil(wd+80),H=lh*L.length+70;const k=Math.min(1,1500/W);c.width=Math.ceil(W*k);c.height=Math.ceil(H*k);x=c.getContext('2d',{willReadFrequently:true});const put=()=>{x.setTransform(k,0,0,k,0,0);x.font=F(fs);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';L.forEach((l,i)=>x.fillText(l,W/2,35+lh*(i+.5)+8))};put();
 const im=x.getImageData(0,0,c.width,c.height).data;let asp=W/H;let hw=Math.min(2.9,1.05*L.length*asp*.62),hh=hw/asp;if(hh>1.9){hh=1.9;hw=hh*asp}
 const thick=Math.min(.24,hh/L.length*.34),h=Math.max(.036,Math.max(hw/118,hh/70)),px=2*hw/c.width;
 /* a rough distance to the edge: blurred coverage */const gw=Math.ceil(2*hw/h)+5,gh=Math.ceil(2*hh/h)+5,G=new Float32Array(gw*gh),cell=h/px;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const cx=((i-2)*h)/px,cy=c.height-((j-2)*h)/px;let s=0,n=0;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const X=Math.round(cx+a*cell*.27),Y=Math.round(cy+b*cell*.27);n++;if(X>=0&&Y>=0&&X<c.width&&Y<c.height)s+=im[(Y*c.width+X)*4+3]}G[j*gw+i]=(.5-s/(n*255))*h*1.7}
 const f=(X,Y,Z)=>{const u=(X+hw)/h+2,v=(Y+hh)/h+2,i=clamp(Math.floor(u+1e-4),0,gw-2),j=clamp(Math.floor(v+1e-4),0,gh-2),a=clamp(u-i),b=clamp(v-j),d=(G[j*gw+i]*(1-a)+G[j*gw+i+1]*a)*(1-b)+(G[(j+1)*gw+i]*(1-a)+G[(j+1)*gw+i+1]*a)*b,e=Math.abs(Z)-thick;return Math.max(d,e)},lo=[-hw-2*h,-hh-2*h,-thick-2*h],hi=[hw+2*h,hh+2*h,thick+2*h];
 const s=skin(f,lo,hi,h);/* spread the colors past the edge so the sides are colored too */
 x.setTransform(1,0,0,1,0,0);const b=document.createElement('canvas');b.width=c.width;b.height=c.height;const y=b.getContext('2d');y.drawImage(c,0,0);const col='#35dcc3';/* plain letters come out white; give those the letter color */const id=x.getImageData(0,0,c.width,c.height),dd=id.data;let gray=true;for(let i=0;i<dd.length;i+=64)if(dd[i+3]>200&&(Math.abs(dd[i]-dd[i+1])>12||Math.abs(dd[i]-dd[i+2])>12||dd[i]<200)){gray=false;break}
 const o=document.createElement('canvas');o.width=o.height=0;o.width=c.width;o.height=c.height;const z=o.getContext('2d');z.fillStyle=gray?col:'#c9b18a';z.fillRect(0,0,o.width,o.height);if(!gray){for(let r=14;r>0;r-=3)for(let a=0;a<12;a++)z.drawImage(b,Math.cos(a*.5236)*r*k,Math.sin(a*.5236)*r*k);z.drawImage(b,0,0)}
 const od=z.getImageData(0,0,o.width,o.height).data;s.pic=o;s.half=[hw,hh];s.size=[hw*.9,hh*.8,thick];s.dust=inField(f,lo,hi,(r,u,p)=>{const X=clamp(Math.round((p[0]+hw)/px),0,c.width-1),Y=clamp(Math.round(c.height-(p[1]+hh)/px),0,c.height-1),i=(Y*c.width+X)*4;return[od[i]/255,od[i+1]/255,od[i+2]/255]});return s}
