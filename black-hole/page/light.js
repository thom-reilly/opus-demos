'use strict';
/* How light bends. Units: the black hole's mass is 1, so its edge (the horizon) is at r = 2 and light can circle it at r = 3.
   Every ray stays in one plane through the center. In that plane u = 1/r obeys u'' = 3u*u - u (Schwarzschild), where ' is per radian swept.
   We trace a fan of rays backward from the camera once and keep two tables:
   A: how deep the ray is (u) after sweeping an angle.   Used per pixel, for the disk and the sky.
   B: which way to look to see a point (r, angle).       Used per vertex, so anything drawn with triangles or dots is bent exactly.
   The camera may stand still (w = 0) or fall. w is its inward speed, k = sqrt(1-2/r)/sqrt(1-w*w), and k = 1 for someone falling from rest far away, even inside the horizon. */
const NS=384,NP=226,PHM=3*Math.PI,DP=PHM/(NP-1),NU=112,WARP=3;
const LT={A:new Float32Array(NS*NP),D:new Float32Array(NS),B:new Float32Array(NU*NP*2),psc:0,uo:0,w:0,k:1};
const psiOf=(s,pc)=>s<.5?pc-pc*Math.pow(1-2*s,WARP):pc+(Math.PI-pc)*Math.pow(2*s-1,WARP);
/* does a ray looking at angle psi from the center end in the hole? */
function falls(psi,uo,w,k){const c=Math.cos(psi);if(1-w*c<=1e-9)return true;/* inside, some directions point at light that could only have come from the hole itself */const s=Math.sin(psi),up=uo*k*(c-w)/s,b=s/(uo*k*(1-w*c)),bc=Math.sqrt(27);return uo<1/3?(up>0&&b<bc):!(up<0&&b<bc)}
function critical(uo,w,k){let a=1e-6,b=Math.PI-1e-6;for(let i=0;i<46;i++){const m=(a+b)/2;if(falls(m,uo,w,k))a=m;else b=m}return(a+b)/2}
const _u=new Float64Array(NS),_v=new Float64Array(NS),_st=new Uint8Array(NS),_ph=new Float64Array(NS),_psi=new Float64Array(NS);
function bend(ro,w=0,k=Math.sqrt(1-2/ro)){
 const uo=1/ro,pc=critical(uo,w,k),cap=Math.max(1.2,2.5*uo),h=DP,{A,B,D}=LT;LT.psc=pc;LT.uo=uo;LT.w=w;LT.k=k;
 for(let i=0;i<NS;i++){let p=psiOf(i/(NS-1),pc);p=Math.min(Math.PI-1e-5,Math.max(1e-5,p));_psi[i]=p;_u[i]=uo;_v[i]=uo*k*(Math.cos(p)-w)/Math.sin(p);_st[i]=1-w*Math.cos(p)<=1e-9?1:0;_ph[i]=0;A[i]=uo;D[i]=p<pc?99:PHM}
 for(let q=0;q<NU;q++){const o=q*2;B[o]=0;B[o+1]=q*.5/(NU-1)>uo?1:-1}
 for(let j=1;j<NP;j++){const ph=j*h,row=j*NS;
  for(let i=0;i<NS;i++){let u=_u[i],v=_v[i];
   if(!_st[i]){const a1=(3*u-1)*u,u2=u+.5*h*v,v2=v+.5*h*a1,a2=(3*u2-1)*u2,u3=u+.5*h*v2,v3=v+.5*h*a2,a3=(3*u3-1)*u3,u4=u+h*v3,v4=v+h*a3,a4=(3*u4-1)*u4,un=u+h/6*(v+2*v2+2*v3+v4),vn=v+h/6*(a1+2*a2+2*a3+a4);
    if(!(un<cap)||u4>50){_st[i]=1;_ph[i]=ph-(v>0?Math.min(h,(cap-u)/v):0);u=cap+(ph-_ph[i])*40;v=1e3}
    else if(un<0){_st[i]=2;/* it left: find where u reached zero */let t=v<0?u/-v:h*.5;for(let n=0;n<3;n++){const T=Math.min(h,t),q=T/h,uu=u+(un-u)*q+q*(1-q)*((1-q)*(h*v-(un-u))+q*((un-u)-h*vn));t=T+uu/Math.max(1e-6,-(v+(vn-v)*q))}t=Math.max(0,Math.min(h,t));_ph[i]=ph-h+t;D[i]=_ph[i];v=v+(vn-v)*t/h;u=v*(ph-_ph[i])}
    else{u=un;v=vn}_u[i]=u;_v[i]=v}
   else if(_st[i]===1)u=_u[i]=cap+(ph-_ph[i])*40;else u=_u[i]=v*(ph-_ph[i]);
   A[row+i]=u<-.2?-.2:u>9?9:u}
  let i=NS-1;const flat=ph<=Math.PI;
  for(let q=0;q<NU;q++){const ut=q*.5/(NU-1);while(i>0&&_u[i-1]<ut)i--;/* _u[i] < ut <= _u[i-1] */
   const a=Math.max(0,i-1),ua=_u[a],ub=_u[i],t=ua>ub?Math.min(1,Math.max(0,(ut-ub)/(ua-ub))):0,p=_psi[i]+(_psi[a]-_psi[i])*t,ct=Math.cos(p),st=Math.max(1e-7,Math.sin(p)),b=st/(uo*k*Math.max(1e-9,1-w*ct));
   let vv=1/(b*b)-ut*ut+2*ut*ut*ut;vv=Math.sqrt(Math.max(0,vv));const sg=_v[i]+(Math.min(9,_v[a])-_v[i])*t;const v=sg<0?-vv:vv,o=(j*NU+q)*2;
   B[o]=flat?p-Math.atan2(Math.sin(ph)*uo,ut-uo*Math.cos(ph)+0):p;B[o+1]=v/Math.sqrt(v*v+ut*ut*(1-2*ut)+1e-12)}}
 return LT}
/* the same lookup as the vertex shader, for the page's own use and the tests: where does the camera see (r, ph)? */
function look(r,ph){const x=Math.min(.5,1/r)/.5*(NU-1),y=ph/DP,i=Math.min(NU-2,x|0),j=Math.min(NP-2,y|0),f=x-i,g=y-j,at=(a,b)=>LT.B[(b*NU+a)*2];const d=(at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g;return d+(ph<=Math.PI?Math.atan2(r*Math.sin(ph),1/LT.uo-r*Math.cos(ph)):0)}
