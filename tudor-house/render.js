// custom deferred-free accumulation renderer : every output frame = N full sub-frames with jittered time, camera, lens, sun and sky direction
let gl,SC,BIN,P={},B={},W,H,NS=32,Q={};
const m4={mul(a,b){const o=new Float64Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
persp(f,a,n,z,jx,jy){const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,jx,jy,-(z+n)/(z-n),-1,0,0,-2*z*n/(z-n),0]},
ortho(r,n,f){return[1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]},
look(e,c,u){const z=nrm(sub(e,c)),x=nrm(crs(u,z)),y=crs(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]},
inv(m){const a=[];for(let i=0;i<4;i++){a.push([m[i],m[4+i],m[8+i],m[12+i],0,0,0,0]);a[i][4+i]=1}for(let i=0;i<4;i++){let p=i;for(let j=i;j<4;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let k=0;k<8;k++)a[i][k]/=d;for(let j=0;j<4;j++)if(j!=i){const f=a[j][i];for(let k=0;k<8;k++)a[j][k]-=f*a[i][k]}}const o=new Float64Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][4+c];return o}};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mulS=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},mix=(a,b,f)=>Array.isArray(a)?a.map((x,i)=>x+(b[i]-x)*f):a+(b-a)*f;
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
function prog(v,f){const mk=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x)+'\n'+s.split('\n').slice(0,3));return x};
 const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,v));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=[gl.getUniformLocation(p,a.name),a.type,a.size]}return{p,u}}
let texU=0;
function set(pr,vals){gl.useProgram(pr.p);texU=0;for(const k in pr.u){const[l,ty,sz]=pr.u[k];const v=vals[k];if(v===undefined)continue;
 if(ty==gl.FLOAT)gl.uniform1f(l,v);else if(ty==gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(ty==gl.FLOAT_VEC3)gl.uniform3fv(l,v);else if(ty==gl.FLOAT_VEC4)gl.uniform4fv(l,v);else if(ty==gl.FLOAT_MAT4)gl.uniformMatrix4fv(l,false,new Float32Array(v));else if(ty==gl.INT)gl.uniform1i(l,v);
 else{gl.activeTexture(gl.TEXTURE0+texU);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(l,texU++)}}}
function tex(w,h,i,f,t,d,flt=gl.NEAREST){const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,flt],[gl.TEXTURE_MAG_FILTER,flt],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return x}
function fbo(c,d){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(c)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!=gl.FRAMEBUFFER_COMPLETE)throw new Error('fbo '+gl.checkFramebufferStatus(gl.FRAMEBUFFER));return f}
const seg=k=>new Uint8Array(BIN,SC.idx[k][0],SC.idx[k][1]);const f32=k=>new Float32Array(BIN,SC.idx[k][0],SC.idx[k][1]/4);
async function init(w,h,sm=4096,km=2048){W=w;H=h;Q.sm=sm;Q.km=km;const cv=document.getElementById('c');cv.width=w;cv.height=h;gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 for(const e of['EXT_color_buffer_float','OES_texture_float_linear','EXT_float_blend'])if(!gl.getExtension(e))console.log('missing',e);
 SC=await(await fetch('scene.json')).json();BIN=await(await fetch('scene.bin')).arrayBuffer();
 P={main:prog(VS_MAIN,FS_MAIN),dep:prog(VS_DEP,FS_DEP),ter:prog(VS_TER,FS_MAIN),terd:prog(VS_TERD,FS_DEP),inst:prog(VS_INST,FS_MAIN),instd:prog(VS_INST.replace(/out vec3 vW,vL,vN;flat out int vM;flat out float vR;flat out float vS;/,'vec3 vW,vL,vN;int vM;float vR;float vS;'),FS_DEP),glass:prog(VS_MAIN,FS_GLASS),sky:prog(VS_FS,FS_SKY),blur:prog(VS_FS,FS_BLUR),post:prog(VS_FS,FS_POST)};
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,seg('verts'),gl.STATIC_DRAW);const st=32;
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,st,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,st,12);gl.vertexAttribPointer(2,4,gl.BYTE,true,st,24);gl.vertexAttribIPointer(3,1,gl.UNSIGNED_INT,st,28);for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
 const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,seg('tris'),gl.STATIC_DRAW);B.vao=vao;
 const pd=f32('pieces'),rows=Math.ceil(SC.np/512),pp=new Float32Array(2560*rows*4);pp.set(pd);B.tP=tex(2560,rows,gl.RGBA32F,gl.RGBA,gl.FLOAT,pp);
 B.gr=f32('groups');B.gn=B.gr.length/12/SC.ng;B.gd=new Float32Array(SC.ng*12);B.tG=tex(3,SC.ng,gl.RGBA32F,gl.RGBA,gl.FLOAT,null);
 B.tM=tex(4,SC.idx.mats[1]/64,gl.RGBA32F,gl.RGBA,gl.FLOAT,f32('mats'));
 // terrain grid : fine inside, coarse outside
 const ax=(a,b,s,o)=>{const l=[];let x=a,d=s;const out=[];while(x>-o){d*=1.28;x-=d;out.push(x)}out.reverse();for(let y=a;y<=b;y+=s)l.push(y);const e=[];x=b;d=s;while(x<o){d*=1.28;x+=d;e.push(x)}return[...out,...l,...e]};
 const X=ax(-36,86,.6,1800),Y=ax(-46,68,.6,1800),g=new Float32Array(X.length*Y.length*2),ti=new Uint32Array((X.length-1)*(Y.length-1)*6);let k=0;for(const y of Y)for(const x of X){g[k++]=x;g[k++]=y}k=0;const nx=X.length;for(let j=0;j<Y.length-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;ti.set([a,a+1,a+nx+1,a,a+nx+1,a+nx],k);k+=6}
 B.tv=gl.createVertexArray();gl.bindVertexArray(B.tv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,g,gl.STATIC_DRAW);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ti,gl.STATIC_DRAW);B.tn=k;
 B.inst=[];for(const n of['oak','maple','spruce','oakL','mapleL','spruceL','shrub','grass']){const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,seg('tv_'+n),gl.STATIC_DRAW);gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,32,12);gl.vertexAttribPointer(2,2,gl.FLOAT,false,32,24);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,seg('in_'+n),gl.STATIC_DRAW);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,16);for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(3,1);gl.vertexAttribDivisor(4,1);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,seg('ti_'+n),gl.STATIC_DRAW);B.inst.push({n,v,c:SC.idx['ti_'+n][1]/4,i:SC.idx['in_'+n][1]/32})}
 B.ev=gl.createVertexArray();
 const dt=(s,cmp)=>{const x=tex(s,s,gl.DEPTH_COMPONENT32F,gl.DEPTH_COMPONENT,gl.FLOAT,null,cmp?gl.LINEAR:gl.NEAREST);if(cmp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)}return x};
 B.sun=dt(sm,true);B.fSun=fbo(null,B.sun);B.skyD=dt(km,false);B.fSky=fbo(null,B.skyD);
 B.col=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,null);B.dep=tex(w,h,gl.DEPTH_COMPONENT32F,gl.DEPTH_COMPONENT,gl.FLOAT,null);B.fM=fbo(B.col,B.dep);
 B.acc=tex(w,h,gl.RGBA32F,gl.RGBA,gl.FLOAT,null,gl.LINEAR);B.fA=fbo(B.acc);
 const bw=w>>2,bh=h>>2;B.b1=tex(bw,bh,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,null,gl.LINEAR);B.b2=tex(bw,bh,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,null,gl.LINEAR);B.f1=fbo(B.b1);B.f2=fbo(B.b2);
 B.out=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null);B.fO=fbo(B.out);
 const FC=`#version 300 es
 precision highp float;uniform sampler2D A;out vec4 O;void main(){O=texelFetch(A,ivec2(gl_FragCoord.xy),0);}`;P.add=prog(VS_FS,FC);
 B.ov=document.createElement('canvas');B.ov.width=w;B.ov.height=h;B.tO=tex(w,h,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.LINEAR);
 return gl.getParameter(gl.RENDERER)+' '+gl.getError()}
function groups(t){const f=Math.max(0,Math.min(B.gn-1.001,t*48)),i=Math.floor(f),w=f-i;const G=B.gr,n=SC.ng,o=B.gd;for(let g=0;g<n;g++){const a=(g*B.gn+i)*12,b=a+12;const far=Math.abs(G[a+11]-G[b+11])>100;for(let k=0;k<12;k++)o[g*12+k]=far?G[a+k]:G[a+k]+(G[b+k]-G[a+k])*w}gl.bindTexture(gl.TEXTURE_2D,B.tG);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,3,n,gl.RGBA,gl.FLOAT,o)}
let run=[];
function lists(t,t2){// merge neighbouring visible batches into few draw calls
 const op=[],gls=[];for(const b of SC.batches){if(b.t0>t2||b.t1<t)continue;const L=b.m==SC.mats.glass?gls:op;const l=L[L.length-1];if(l&&l[0]+l[1]==b.o)l[1]+=b.c;else L.push([b.o,b.c])}return[op,gls]}
const drawL=L=>{for(const[o,c]of L)gl.drawElements(gl.TRIANGLES,c,gl.UNSIGNED_INT,o*4)};
const PH=k=>SC.T[k]||[1e5,1e5+1];
function frame(ts,cam,sh,ns=NS,shutter=.6,fps=24){
 // cam(t)->{e,c,f,ap,fd}  sh(t)->state
 gl.bindFramebuffer(gl.FRAMEBUFFER,B.fA);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.CULL_FACE);gl.disable(gl.CULL_FACE);
 const S=sh(ts);const L=lists(ts-.1,ts+.1);
 for(let s=0;s<ns;s++){const k=s+1,t=ts+(shutter/fps)*(((s*.618034)%1)-.5);const st=S,C=cam(t);
  groups(t);
  const f=nrm(sub(C.c,C.e)),r=nrm(crs(f,[0,0,1])),u=crs(r,f);let e=C.e,ct=C.c;
  if(C.ap){const a=6.2832*halton(k,3),q=C.ap*Math.sqrt(halton(k,2)),o=add(mulS(r,Math.cos(a)*q),mulS(u,Math.sin(a)*q));const fp=add(e,mulS(f,C.fd));e=add(e,o);ct=fp}
  const jx=(halton(k,2)-.5)*2.2/W,jy=(halton(k,3)-.5)*2.2/H;
  const VP=m4.mul(m4.persp(C.f*Math.PI/180,W/H,C.n||.6,2600,jx,jy),m4.look(e,ct,[0,0,1]));
  // sun
  const S0=st.sun,sa=nrm(crs(S0,[.1,.2,1])),sb=crs(S0,sa),ra=.0075*Math.sqrt(halton(k,5)),an=6.2832*halton(k,7);const Ls=nrm(add(S0,add(mulS(sa,ra*Math.cos(an)),mulS(sb,ra*Math.sin(an)))));
  const cen=st.centre||[20,8,4],R=st.rad||88;const mk=(d,r)=>m4.mul(m4.ortho(r,1,900),m4.look(add(cen,mulS(d,450)),cen,Math.abs(d[2])>.98?[0,1,0]:[0,0,1]));
  const mSun=mk(Ls,R);
  // sky direction : cosine-ish about zenith, golden spiral (same set every frame => no flicker)
  const z=1-(s+.5)/ns*.97,rh=Math.sqrt(1-z*z),pa=s*2.399963+.5;const Lk=[rh*Math.cos(pa),rh*Math.sin(pa),z];const kr=st.rad?st.rad*.9:62;const mSky=mk(Lk,kr);
  const m=Math.max(dot(Lk,S0),0),hz=1-Math.exp(-z*3.2);const cS=[0,1,2].map(i=>(st.hor[i]+(st.zen[i]-st.hor[i])*hz+st.scol[i]*.0045*m**8+st.cloud*.35*(st.scol[i]*.05))*2*st.sky);
  const U={t,pit:st.pit,pStrip:PH('site'),pDig:PH('dig'),pBack:PH('backfill'),pLawn:PH('lawn'),pDrive:PH('drive'),pPlant:PH('plant'),pDrain:PH('drain'),season:st.season,wind:1,ycut:st.ycut,roofy:st.roofy,tP:B.tP,tG:B.tG,tM:B.tM,sSun:B.sun,dSky:B.skyD,mSun,mSky,Ls,Lk,cSky:cS,cBounce:st.bounce,eye:e,roomL:st.room,focus:st.focus||0,roomC:st.roomC||[1.5,1.15,.8],dusk:st.dusk,night:st.night||0,S0,cZen:st.zen,cHor:st.hor,cSun:st.scol,cloudT:t*.055+3,cloudA:st.cloud,rA:Q.rA,rB:Q.rB,lan:Q.lan,skyRange:899,hazeD:st.haze||.0011,uK:0,expo:1,wet:0};
  const near=B.inst.filter(i=>!i.n.endsWith('L')&&i.n!='grass');
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);
  for(const[fb,sz,M,tr]of[[B.fSun,Q.sm,mSun,true],[B.fSky,Q.km,mSky,false]]){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,sz,sz);gl.clear(gl.DEPTH_BUFFER_BIT);const V={...U,VP:M};delete V.sSun;delete V.dSky;set(P.dep,V);gl.bindVertexArray(B.vao);drawL(L[0]);set(P.terd,V);gl.bindVertexArray(B.tv);gl.drawElements(gl.TRIANGLES,B.tn,gl.UNSIGNED_INT,0);
   set(P.instd,V);for(const i of(tr?near:near.filter(x=>x.n=='shrub'))){gl.bindVertexArray(i.v);gl.drawElementsInstanced(gl.TRIANGLES,i.c,gl.UNSIGNED_INT,0,i.i)}}
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,B.fM);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const V={...U,VP};
  if(Q.pre){gl.colorMask(false,false,false,false);set(P.dep,V);gl.bindVertexArray(B.vao);drawL(L[0]);gl.colorMask(true,true,true,true);gl.depthFunc(gl.LEQUAL)}
  set(P.main,V);gl.bindVertexArray(B.vao);drawL(L[0]);
  gl.depthFunc(gl.LESS);
  set(P.ter,V);gl.bindVertexArray(B.tv);gl.drawElements(gl.TRIANGLES,B.tn,gl.UNSIGNED_INT,0);
  for(const i of B.inst){if(i.n=='grass'&&st.nograss)continue;V.uK=i.n.startsWith('spruce')?1:0;set(P.inst,V);gl.bindVertexArray(i.v);gl.drawElementsInstanced(gl.TRIANGLES,i.c,gl.UNSIGNED_INT,0,i.i)}
  gl.depthFunc(gl.LEQUAL);set(P.sky,{...V,iVP:m4.inv(VP)});gl.bindVertexArray(B.ev);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  if(L[1].length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);set(P.glass,V);gl.bindVertexArray(B.vao);drawL(L[1]);gl.depthMask(true);gl.disable(gl.BLEND)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,B.fA);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);set(P.add,{A:B.col});gl.bindVertexArray(B.ev);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
  if(Q.fin&&s%4==3)gl.flush()}
 gl.bindVertexArray(B.ev);const bw=W>>2,bh=H>>2;gl.viewport(0,0,bw,bh);gl.bindFramebuffer(gl.FRAMEBUFFER,B.f1);set(P.blur,{A:B.acc,d:[1/bw,0],pre:S.expo/ns});gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,B.f2);set(P.blur,{A:B.b1,d:[0,1/bh],pre:0});gl.drawArrays(gl.TRIANGLES,0,3);
 for(let i=0;i<2;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,B.f1);set(P.blur,{A:B.b2,d:[1.6/bw,0],pre:0});gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,B.f2);set(P.blur,{A:B.b1,d:[0,1.6/bh],pre:0});gl.drawArrays(gl.TRIANGLES,0,3)}
 gl.bindTexture(gl.TEXTURE_2D,B.tO);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,B.ov);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 for(const f of[B.fO,null]){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,W,H);set(P.post,{A:B.acc,Bl:B.b2,Ov:B.tO,expo:S.expo,inv:1/ns,fade:S.fade===undefined?1:S.fade,sd:Math.floor(ts*24)%97,vig:.55,warm:S.warm||0});gl.drawArrays(gl.TRIANGLES,0,3)}
 return{S}}
