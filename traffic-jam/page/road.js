'use strict';
/* The road: a loop around a lake. s is metres along it, d is metres outward from the middle lane. Cars go counterclockwise seen from above, so the lake is on the left. */
const LOOP=(()=>{const shape=a=>1+.11*Math.cos(2*a+.5)+.032*Math.sin(3*a+1.1)+.01*Math.cos(5*a),N=4096;let R=300;const P=a=>{const r=R*shape(a);return[Math.cos(a)*r,-Math.sin(a)*r]};
 const per=()=>{let q=0,p=P(0);for(let i=1;i<=N;i++){const e=P(i/N*6.283185307);q+=Math.hypot(e[0]-p[0],e[1]-p[1]);p=e}return q};R*=ROAD.L/per();
 /* even steps of one metre */const n=ROAD.L,T=new Float32Array((n+1)*4);let k=0,q=0,p=P(0);T.set([p[0],p[1]],0);for(let i=1;i<=N*8&&k<n;i++){const e=P(i/N/8*6.283185307),h=Math.hypot(e[0]-p[0],e[1]-p[1]);while(k<n&&q+h>=k+1){k++;const f=(k-q)/h;T[k*4]=p[0]+(e[0]-p[0])*f;T[k*4+1]=p[1]+(e[1]-p[1])*f}q+=h;p=e}
 T[n*4]=T[0];T[n*4+1]=T[1];for(let i=0;i<=n;i++){const a=((i%n)-3+n)%n,b=((i%n)+3)%n,x=T[b*4]-T[a*4],z=T[b*4+1]-T[a*4+1],l=Math.hypot(x,z);T[i*4+2]=x/l;T[i*4+3]=z/l}
 const out=[0,0,0,0];
 return{T,R:()=>R,shape,radius:a=>R*shape(a),
 /* x, z and the direction of travel at s, d */
 at(s,d=0,o=out){s=((s%n)+n)%n;const i=s|0,f=s-i,a=i*4,b=a+4;const tx=T[a+2]+(T[b+2]-T[a+2])*f,tz=T[a+3]+(T[b+3]-T[a+3])*f;o[0]=T[a]+(T[b]-T[a])*f-tz*d;o[1]=T[a+1]+(T[b+1]-T[a+1])*f+tx*d;o[2]=tx;o[3]=tz;return o},
 /* metres outside (+) or inside (-) the loop, close enough for land and trees */
 off(x,z){return Math.hypot(x,z)-R*shape(Math.atan2(-z,x))}}})();
const LANE_D=y=>(1-y)*ROAD.w,/* sim lane 0 is the right lane, on the outside */BARRIER=-8.3,OPP=[-12.4,-16.1,-19.8],INNER=-24.5,OUTER=9.5,LAKE=-1.3,LAMP=50;
const vnoise=(x,z)=>{const h=(i,j)=>fract(Math.sin(i*127.1+j*311.7)*43758.5453),i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)};
const groundY=(x,z)=>{const d=LOOP.off(x,z);if(d<0){const e=sstep(-29,-41,d);return mix(-.12,-5.5,e)-.0}const e=sstep(OUTER+6,OUTER+60,d);let y=-.12+e*(vnoise(x*.012,z*.012)*3-1);const h=sstep(330,1500,d);if(h>0)y+=h*(vnoise(x*.0021+7,z*.0021)*230+vnoise(x*.0061,z*.0061+3)*70);return y};
