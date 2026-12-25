'use strict';
/* The valley, worked out from formulas: ground height, river, roads, fields, town, trees. Nothing here is a real place. */
const Noise=(()=>{const R=rng(77),n=256,g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=R();
 const v=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let s=x-i,t=y-j;s=s*s*(3-2*s);t=t*t*(3-2*t);const a=i&255,b=(i+1)&255,c=(j&255)*256,d=((j+1)&255)*256;const p=g[c+a],q=g[d+a];return p+(g[c+b]-p)*s+((q+(g[d+b]-q)*s)-(p+(g[c+b]-p)*s))*t};
 const fbm=(x,y,o)=>{let a=.5,s=0,w=0;for(let i=0;i<o;i++){s+=a*v(x,y);w+=a;a*=.5;const q=x*1.62-y*1.18+17.3;y=x*1.18+y*1.62+9.1;x=q}return s/w};
 const ridge=(x,y,o)=>{let a=.5,s=0,w=0,p=1;for(let i=0;i<o;i++){let r=1-Math.abs(v(x,y)*2-1);r*=r;s+=a*r*p;w+=a;p=clamp(r*1.6);a*=.5;const q=x*1.62-y*1.18+17.3;y=x*1.18+y*1.62+9.1;x=q}return s/w};return{v,fbm,ridge}})();
const DAM={H:88,R:150,a:130,zc:Math.sqrt(150*150-130*130),th:Math.asin(130/150),cols:46,rows:16,rh:5.6,T:y=>6+14*Math.pow(clamp(1-y/88),1.25)};/* crest height, radius, half width */
const LANDT=15;
const LAND=(()=>{
 const axis=z=>z<0?110*sstep(-170,-850,z):-36*sstep(170,800,z)+60*sstep(1350,2300,z);
 const river=z=>axis(z)+(z>0?96*sstep(380,760,z)*(1-.8*sstep(1450,2100,z))+16*Math.sin(z/95)*sstep(300,500,z):0);
 const half=z=>z<0?mix(26,mix(78,34,sstep(-600,-1150,z)),sstep(-60,-420,z)):mix(26,mix(240,255,sstep(1400,2200,z)),sstep(130,820,z));
 const floor=z=>z<0?96*Math.pow(clamp((-z-90)/1080,0,3),1.35):-.0105*z;
 const height=(x,z)=>{const c=axis(z),w=half(z),d=Math.abs(x-c)-w,far=Math.hypot(x*.8,z-400),big=sstep(500,3600,far);let y=floor(z);
  if(z>0){const r=Math.abs(x-river(z)),t=x<river(z)?1:.75;y+=sstep(200,520,z)*(t*mix(8.5,LANDT,sstep(560,800,z))*sstep(16,120,r)+1.2*(Noise.v(x/70,z/70)-.5))}
  const steep=mix(1.5,z<0?.62:.55,sstep(50,330,Math.abs(z+10)));if(d>-30){const A=170+190*Noise.fbm(x/900+3,z/900,3)+big*180;const q=Math.max(0,d+6*Math.sin(z/60)*sstep(60,200,Math.abs(z))),e=q*q/(q+22);y+=A*(1-Math.exp(-e*steep/A));
   const f=sstep(12,170,d);y+=f*((Noise.fbm(x/150,z/150,5)-.5)*90*sstep(20,200,Math.abs(z)+d*.4));}
  if(big>0){const m=Noise.ridge(x/2300+1.3,z/2300+.7,7);y+=big*sstep(150,1300,d)*(m*mix(1650,900,sstep(700,2600,z))-60)}
  if(z>-20){const r=Math.abs(x-river(z)),b=mix(9,11,sstep(200,500,z));y-=3.6*sstep(b+8,b,r)}
  return y};
 return{axis,river,half,floor,height}})();
/* the part where water can go: a grid of square cells */
function Grid(C){const X0=-480,Z0=-1200,nx=Math.round(960/C),nz=Math.round(3240/C);const G={C,X0,Z0,nx,nz,n:nx*nz,W:nx*C,L:nz*C};
 const g=G.ground=new Float32Array(G.n);for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const x=X0+(i+.5)*C,z=Z0+(k+.5)*C;g[k*nx+i]=LAND.height(x,z)}
 G.ix=x=>clamp(Math.floor((x-X0)/C),0,nx-1);G.iz=z=>clamp(Math.floor((z-Z0)/C),0,nz-1);
 G.at=(a,x,z)=>{const u=clamp((x-X0)/C-.5,0,nx-1.001),v=clamp((z-Z0)/C-.5,0,nz-1.001),i=u|0,k=v|0,s=u-i,t=v-k,o=k*nx+i;return mix(mix(a[o],a[o+1],s),mix(a[o+nx],a[o+nx+1],s),t)};
 G.y=(x,z)=>x>X0+C&&x<X0+G.W-C&&z>Z0+C&&z<Z0+G.L-C?G.at(g,x,z):LAND.height(x,z);return G}
/* ---- town */
function Town(G){const R=rng(41),rx=LAND.river,S=[];/* roads: x0,z0,x1,z1,half width */
 const poly=(pts,w)=>{for(let i=1;i<pts.length;i++)S.push([...pts[i-1],...pts[i],w])};
 const mainX=-96,Z=[800,900,1000,1100,1200,1300];
 const left=[];for(let z=60;z<=760;z+=20)left.push([rx(z)-mix(26,30,sstep(100,300,z))-sstep(300,760,z)*(rx(760)-30-mainX),z]);left.push([mainX,800]);poly(left,3.6);
 const out=[[mainX,800]];for(let z=820;z<=2060;z+=40)out.push([mainX+sstep(1340,1900,z)*70,z]);poly(out,4.2);
 for(const z of Z)poly([[-232,z],[12,z]],3.2);poly([[-176,800],[-176,1300]],3.2);poly([[-30,800],[-30,1300]],3.2);
 const bz=700,bx=rx(bz),bridge={z:bz,x0:bx-34,x1:bx+34};poly([[left[left.findIndex(p=>p[1]>=bz)][0],bz],[bridge.x0,bz]],3.6);const rt=[[bridge.x1,bz]];for(let i=1;i<=9;i++){const z=bz+i*90;rt.push([rx(z)+30+22*sstep(0,3,i),z])}poly(rt,3.4);
 const seg=(x,z,s)=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz));return Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)-s[4]};
 const road=(x,z)=>{let d=99;for(const s of S)d=Math.min(d,seg(x,z,s));return d};
 /* flatten under roads and houses a little */
 const H=[],T=[],taken=[];const free=(x,z,r)=>taken.every(q=>Math.hypot(x-q[0],z-q[1])>r+q[2]);
 const put=(k,x,z,a,w,h,d,c,mass)=>{taken.push([x,z,Math.hypot(w,d)/2]);H.push({k,x,z,a,w,h,d,c,strong:mass||0})};
 const wall=[[.62,.60,.55],[.55,.22,.17],[.36,.47,.55],[.70,.60,.38],[.42,.50,.38],[.66,.63,.60],[.50,.32,.24],[.30,.38,.46]];
 put('church',-136,1050,Math.PI/2,13,11,26,[.80,.79,.75],1);put('school',-136,950,0,40,9,20,[.52,.25,.18],1);
 for(const s of[-1,1])for(let z=812;z<1300;z+=15.5){const x=mainX+s*13.5;if(Z.some(q=>Math.abs(z-q)<9)||!free(x,z,7)||s<0&&z>925&&z<1085)continue;const h=6.5+R()*4.5;put('shop',x,z,s>0?-Math.PI/2:Math.PI/2,13.6,h,12.5,wall[R()*8|0],1)}
 for(const cx of[-176,-30])for(const s of[-1,1])for(let z=812;z<1300;z+=19){const x=cx+s*(14+R()*3);if(Z.some(q=>Math.abs(z-q)<9)||!free(x,z,8))continue;put('house',x+R()*2,z+R()*3,s>0?-Math.PI/2:Math.PI/2,9+R()*4,5+R()*2.4,8+R()*2,wall[R()*8|0])}
 for(const z0 of Z)for(const s of[-1,1])for(let x=-226;x<16;x+=20){const z=z0+s*(14+R()*3);if(!free(x,z,8.5)||road(x,z)<7)continue;put('house',x,z,s>0?Math.PI:0,9+R()*4,5+R()*2.4,8+R()*2,wall[R()*8|0])}
 /* farms on the way */
 for(const[x,z]of[[-120,560],[-10,610],[-205,650]]){put('barn',x,z,R()*.5,14,8,22,[.46,.10,.07]);put('house',x+24,z+8,R()*.5,10,5.5,9,[.72,.70,.66])}
 for(const z of[820,905,1010,1120,1240]){const x=rx(z)+72;put('house',x,z,-Math.PI/2,10,5.5,9,wall[R()*8|0])}
 put('plant',LAND.river(118)-32,112,0,18,11,34,[.60,.59,.56],1);
 const cars=[];for(let i=0;i<74;i++){const s=S[R()*S.length|0];const t=R(),L=Math.hypot(s[2]-s[0],s[3]-s[1]);if(L<15&&R()<.7)continue;const dx=(s[2]-s[0])/L,dz=(s[3]-s[1])/L,side=R()<.5?1:-1;const x=mix(s[0],s[2],t)+dz*side*(s[4]-1.1),z=mix(s[1],s[3],t)-dx*side*(s[4]-1.1);if(cars.some(c=>Math.hypot(c.x-x,c.z-z)<7))continue;cars.push({k:R()<.12?'truck':'car',x,z,a:Math.atan2(dx,dz)+(side>0?Math.PI:0),c:[[.62,.04,.03],[.75,.75,.74],[.03,.03,.035],[.07,.16,.42],[.35,.36,.38],[.72,.45,.05],[.08,.25,.16]][R()*7|0]})}
 const boats=[];for(let i=0;i<16;i++){const z=-150-R()*620,x=LAND.axis(z)+(R()-.5)*1.5*LAND.half(z);boats.push({k:'boat',x,z,a:R()*6.3,c:[[.85,.84,.8],[.7,.08,.06],[.08,.2,.5],[.9,.6,.1]][R()*4|0]})}
 /* map: road distance, field, town lawn, river bank */
 const M=new Uint8Array(G.n*4);const field=(x,z)=>{const r=rx(z);if(z<440||z>1960)return-1;const l=LAND.axis(z)-LAND.half(z)+16,e=LAND.axis(z)+LAND.half(z)-14;if(x<l||x>e||Math.abs(x-r)<34)return-1;if(z>780&&z<1330&&x<r)return-1;const u=Math.floor((x+z*.12)/62),v=Math.floor((z-x*.1)/88);const f=Math.min(fract((x+z*.12)/62),1-fract((x+z*.12)/62))*62,g=Math.min(fract((z-x*.1)/88),1-fract((z-x*.1)/88))*88;return Math.min(f,g)>2.2?Math.floor(1+hash(u*7.1+v*3.3)*5):-1};
 for(let k=0;k<G.nz;k++)for(let i=0;i<G.nx;i++){const x=G.X0+(i+.5)*G.C,z=G.Z0+(k+.5)*G.C,o=(k*G.nx+i)*4;const d=z>40?road(x,z):99;M[o]=clamp((d+4)/16)*255;const f=field(x,z);M[o+1]=f>0&&d>2?f*40:0;const tw=z>770&&z<1345&&x>-250&&x<rx(z)-22;M[o+2]=tw?255:0;M[o+3]=255}
 /* trees */
 const NT=G.C>3.4?5200:15000;let tries=0;while(T.length<NT&&tries++<NT*9){const z=-1180+R()*3180,near=R()<.35;const x=near?LAND.axis(z)+(R()-.5)*2*(LAND.half(z)+60):-478+R()*956;const y=G.y(x,z);if(z<20&&y<DAM.H+1)continue;const r=Math.abs(x-rx(z)),d=Math.abs(x-LAND.axis(z))-LAND.half(z);
  const dens=Noise.fbm(x/110,z/110,3);let p=d>10?sstep(.36,.56,dens+.16):0;const town=z>770&&z<1345&&x<rx(z);if(d<=10){p=r<30&&r>19?.5:.02;if(field(x,z)>0)p=0;if(town)p=.10}if(z>0&&z<150&&d<30)p*=.3;
  if(R()>p||r<17)continue;if(z>40&&(d<30)&&(road(x,z)<2.5||!free(x,z,3.4)))continue;const sl=Math.abs(G.y(x+3,z)-G.y(x-3,z))+Math.abs(G.y(x,z+3)-G.y(x,z-3));if(sl>13)continue;const leaf=d<=10&&R()<.75||R()<.045;T.push({k:leaf?1:0,x,z,y,s:leaf?7+R()*6:8+R()*15,a:R()*6.3,h:R()})}
 return{H,T,cars,boats,bridge,S,M,road,mainX,field}}
