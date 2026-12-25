'use strict';
/* The flood: the shallow water equations, the same ones engineers use for dam breaks, on a grid of squares, on the graphics card.
   Each square holds its water depth and the speed through two of its sides (a staggered grid after Stelling & Duinmeijer, 2003). */
const WCOM=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D uA,uB,uS,uF;uniform float uC,uDt,uDt2;uniform ivec2 uN;
ivec2 cl(ivec2 p){return clamp(p,ivec2(0),uN-1);}
#define A(x,y) texelFetch(uA,cl(p+ivec2(x,y)),0)
#define B(x,y) texelFetch(uB,cl(p+ivec2(x,y)),0).r
`;
/* new speeds, from how the surface slopes and what the water carries with it */
const FS_VEL=WCOM+`out vec4 o;
float up(float u,float a,float b){return u>0.?u*a:u*b;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=A(0,0),r=A(1,0),d=A(0,1),l=A(-1,0),u=A(0,-1),rr=A(2,0),dd=A(0,2),ru=A(1,-1),rd=A(1,1),ld=A(-1,1);
 float bc=B(0,0),br=B(1,0),bd=B(0,1);const float e=.012,g=9.81;vec2 v=vec2(0);float k=uDt/uC;
 {float bm=max(bc,br),hl=max(c.r+bc-bm,0.),hr=max(r.r+br-bm,0.);if((hl>e||hr>e)&&p.x<uN.x-1){float U=c.g;float hb=max(.5*(c.r+r.r),.05);
  float qw=.5*(up(l.g,l.r,c.r)+up(c.g,c.r,r.r)),qe=.5*(up(c.g,c.r,r.r)+up(r.g,r.r,rr.r)),qn=.5*(up(u.b,u.r,c.r)+up(ru.b,ru.r,r.r)),qs=.5*(up(c.b,c.r,d.r)+up(r.b,r.r,rd.r));
  float ad=(max(qw,0.)*(U-l.g)+min(qe,0.)*(r.g-U)+max(qn,0.)*(U-u.g)+min(qs,0.)*(d.g-U))/hb;
  float V=.25*(c.b+r.b+u.b+ru.b);float s=length(vec2(U,V));U=U-k*ad-g*k*(hr-hl);float hf=max(hl,hr);U/=1.+uDt*g*.0011*s/pow(max(hf,.05),1.3333);if(hl<=e&&U>0.)U=0.;if(hr<=e&&U<0.)U=0.;v.x=U;}}
 {float bm=max(bc,bd),hl=max(c.r+bc-bm,0.),hr=max(d.r+bd-bm,0.);if((hl>e||hr>e)&&p.y<uN.y-1){float W=c.b;float hb=max(.5*(c.r+d.r),.05);
  float qw=.5*(up(u.b,u.r,c.r)+up(c.b,c.r,d.r)),qe=.5*(up(c.b,c.r,d.r)+up(d.b,d.r,dd.r)),qn=.5*(up(l.g,l.r,c.r)+up(ld.g,ld.r,d.r)),qs=.5*(up(c.g,c.r,r.r)+up(d.g,d.r,rd.r));
  float ad=(max(qw,0.)*(W-u.b)+min(qe,0.)*(d.b-W)+max(qn,0.)*(W-l.b)+min(qs,0.)*(r.b-W))/hb;
  float V=.25*(c.g+d.g+l.g+ld.g);float s=length(vec2(W,V));W=W-k*ad-g*k*(hr-hl);float hf=max(hl,hr);W/=1.+uDt*g*.0011*s/pow(max(hf,.05),1.3333);if(hl<=e&&W>0.)W=0.;if(hr<=e&&W<0.)W=0.;v.y=W;}}
 float m=.30/k;v=clamp(v,-m,m);o=vec4(c.r,v,c.a);}`;
/* new depths: what came in through the four sides minus what left */
const FS_DEP=WCOM+`out vec4 o;uniform vec4 uWin;/* where the jets are added: first cell, size */
float fx(vec4 a,float ba,vec4 b,float bb,float v){float m=max(ba,bb);return v>0.?v*max(a.r+ba-m,0.):v*max(b.r+bb-m,0.);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=A(0,0),r=A(1,0),d=A(0,1),l=A(-1,0),u=A(0,-1);float bc=B(0,0);float k=uDt/uC;
 float h=c.r-k*(fx(c,bc,r,B(1,0),c.g)-(p.x>0?fx(l,B(-1,0),c,bc,l.g):0.)+fx(c,bc,d,B(0,1),c.b)-(p.y>0?fx(u,B(0,-1),c,bc,u.b):0.));h=max(h,0.);vec2 v=c.gb;
 vec2 w=(vec2(p)-uWin.xy);if(all(greaterThanEqual(w,vec2(0)))&&all(lessThan(w,uWin.zw))){vec4 s=texelFetch(uS,ivec2(w),0);if(s.r!=0.){float q=s.r*uDt;if(q>0.){v=mix(v,s.gb,min(q/(h+q+.01),1.));}h=max(h+q,0.);}}
 if(p.y>uN.y-4)h*=.93;if(h<.004)h*=.9;o=vec4(h,v,c.a);}`;
/* foam, mud, wet ground and how torn up the surface is, carried along with the water */
const FS_FOAM=WCOM+`out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=A(0,0),l=A(-1,0),u=A(0,-1),r=A(1,0),d=A(0,1);vec2 v=.5*vec2(c.g+l.g,c.b+u.b);vec2 x=(vec2(p)+.5-v*uDt2/uC)/vec2(uN);vec4 f=textureLod(uF,x,0.);float wet0=texelFetch(uF,p,0).b;
 float h=c.r,s=length(v),b=B(0,0);if(h<.03){o=vec4(0.,.0,max(wet0-uDt2*.0006,0.),0.);return;}
 float dv=((c.g-l.g)+(c.b-u.b))/uC;vec2 gz=.5*vec2(r.r+B(1,0)-l.r-B(-1,0),d.r+B(0,1)-u.r-B(0,-1))/uC;float fr=s/sqrt(9.81*max(h,.2));
 float edge=step(min(min(l.r,r.r),min(u.r,d.r)),.05);float tur=max(-dv-.22,0.)*1.5+min(max(fr-1.2,0.)*.07,.16)*step(3.,s)+edge*smoothstep(2.,8.,s)*3.+max(length(gz)-.22,0.)*smoothstep(1.5,7.,s)*1.3;
 float foam=f.r+uDt2*tur*1.1;foam*=exp(-uDt2*(.16+.42*smoothstep(0.,.9,foam)));float dig=smoothstep(1.2,9.,s)*(1.-smoothstep(14.,40.,h));float silt=f.g+uDt2*dig*.22*(1.-f.g);if(float(p.y)*uC<1120.&&c.r>2.)silt*=exp(-uDt2*.02);
 float rough=mix(f.a,clamp(tur*.8+s*.035,0.,1.5),1.-exp(-uDt2*2.5));o=vec4(min(foam,1.15),clamp(silt,0.,1.),max(wet0,step(.1,h)),rough);}`;
const FS_COPY1=WCOM+`out vec4 o;uniform float uK;void main(){ivec2 q=ivec2(gl_FragCoord.xy)*int(uK);vec4 s=vec4(0);float zt=-1e3,w=0.;for(int j=0;j<int(uK);j++)for(int i=0;i<int(uK);i++){ivec2 p=q+ivec2(i,j);vec4 a=A(0,0);float wt=a.r>.05?1.:0.;s+=vec4(a.r,a.gb*wt,texelFetch(uF,cl(p),0).a);w+=wt;if(a.r>.05)zt=max(zt,a.r+B(0,0));}float n=uK*uK;o=vec4(s.r/n,s.gb/max(w,1.),zt);}`;
const FS_COPY2=WCOM+`out vec4 o;uniform float uK;void main(){ivec2 q=ivec2(gl_FragCoord.xy)*int(uK);vec4 s=vec4(0);for(int j=0;j<int(uK);j++)for(int i=0;i<int(uK);i++)s+=texelFetch(uF,cl(q+ivec2(i,j)),0);o=s/(uK*uK);}`;
function Water(gl,prog,G,quad){const{nx,nz,C}=G,N=[nx,nz],tx=(i,f,t,w,h,d,lin)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,lin?gl.LINEAR:gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return x};
 const rt=(i,f,t,w,h,lin)=>{const x=tx(i,f,t,w,h,null,lin),b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);return{t:x,f:b,w,h}};
 const P={vel:prog(FS_VEL),dep:prog(FS_DEP),foam:prog(FS_FOAM),c1:prog(FS_COPY1),c2:prog(FS_COPY2)};const st=[0,1].map(()=>rt(gl.RGBA32F,gl.RGBA,gl.FLOAT,nx,nz)),fo=[0,1].map(()=>rt(gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,nx,nz,1));
 const bed=new Float32Array(G.n),bT=tx(gl.R32F,gl.RED,gl.FLOAT,nx,nz,bed),gT=tx(gl.R32F,gl.RED,gl.FLOAT,nx,nz,G.ground);
 const HL=2,hx=nx/HL|0,hz=nz/HL|0,sm=rt(gl.RGBA32F,gl.RGBA,gl.FLOAT,hx,hz);const field=new Float32Array(hx*hz*4);field.fill(0);
 const win=[G.ix(-165),G.iz(-105),Math.ceil(330/C),Math.ceil(300/C)],src=new Float32Array(win[2]*win[3]*4),sT=tx(gl.RGBA32F,gl.RGBA,gl.FLOAT,win[2],win[3],src);
 const pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,field.byteLength,gl.STREAM_READ);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);let fence=null;
 const pass=(p,to,set)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);gl.useProgram(p.p);const u=(n,f,...a)=>p.u[n]&&gl[f](p.u[n][0],...a);[['uA',st[0].t],['uB',bT],['uS',sT],['uF',fo[0].t]].forEach(([n,t],i)=>{if(p.u[n]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u[n][0],i)}});u('uC','uniform1f',C);u('uN','uniform2i',nx,nz);u('uWin','uniform4f',...win);u('uK','uniform1f',HL);for(const k in set)u(k,'uniform1f',set[k]);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3)};
 const upl=(t,a,i0,k0,w,h,arr)=>{gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,nx);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,i0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,k0);gl.texSubImage2D(gl.TEXTURE_2D,0,i0,k0,w,h,gl.RED,gl.FLOAT,arr);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)};
 const off=()=>{gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)};
 const S={N,C,bed,bT,gT,field,hx,hz,HL,win,src,get A(){return st[0].t},get F(){return fo[0].t},P,
  bedRect:(i0,k0,w,h)=>{i0=Math.max(0,i0);k0=Math.max(0,k0);w=Math.min(w,nx-i0);h=Math.min(h,nz-k0);if(w>0&&h>0)upl(bT,0,i0,k0,w,h,bed)},groundRect:(i0,k0,w,h)=>{i0=Math.max(0,i0);k0=Math.max(0,k0);w=Math.min(w,nx-i0);h=Math.min(h,nz-k0);if(w>0&&h>0)upl(gT,0,i0,k0,w,h,G.ground)},
  /* fill the lake to a level and the river to its usual depth */
  fill(level,wall){const a=new Float32Array(G.n*4),z0=DAM.zc;for(let k=0;k<nz;k++){const z=G.Z0+(k+.5)*C;for(let i=0;i<nx;i++){const x=G.X0+(i+.5)*C,o=k*nx+i,r=Math.hypot(x,z-z0),lake=z<z0&&(r>DAM.R-1||z<-80);if(lake){a[o*4]=Math.max(0,level-bed[o])}else if(z>-60){const d=Math.abs(x-LAND.river(z));if(d<24&&(z>z0||r<DAM.R-DAM.T(4)-2)){const y=LAND.floor(z)-2.1+(z<20?0:0);a[o*4]=Math.max(0,y-bed[o]);if(a[o*4]>.1)a[o*4+2]=2.2}}}}for(const s of st){gl.bindTexture(gl.TEXTURE_2D,s.t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,nx,nz,gl.RGBA,gl.FLOAT,a)}for(const f of fo){gl.bindFramebuffer(gl.FRAMEBUFFER,f.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}let v=0;for(let o=0;o<G.n;o++)if(Math.floor(o/nx)*C+G.Z0<DAM.zc)v+=a[o*4];S.volume=v*C*C;S.sync()},
  jets(on){gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,sT);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,win[2],win[3],gl.RGBA,gl.FLOAT,src)},
  step(dt){off();pass(P.vel,st[1],{uDt:dt});st.reverse();pass(P.dep,st[1],{uDt:dt});st.reverse()},
  foam(dt){off();pass(P.foam,fo[1],{uDt2:dt});fo.reverse()},
  sync(){off();pass(P.c1,sm,{});gl.readPixels(0,0,hx,hz,gl.RGBA,gl.FLOAT,field);fence=null},
  /* bring the picture of the water back for the floating things, without making the graphics card wait */
  poll(){if(fence){const r=gl.clientWaitSync(fence,0,0);if(r===gl.TIMEOUT_EXPIRED)return false;gl.deleteSync(fence);fence=null;gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,field);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);S.ask();return true}S.ask();return false},
  ask(){off();pass(P.c1,sm,{});gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.readPixels(0,0,hx,hz,gl.RGBA,gl.FLOAT,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()},
  /* depth, speed x, speed z, surface height at a place */
  at(x,z){const i=clamp(Math.floor((x-G.X0)/C/HL),0,hx-1),k=clamp(Math.floor((z-G.Z0)/C/HL),0,hz-1),o=(k*hx+i)*4;return o}};
 return S}
