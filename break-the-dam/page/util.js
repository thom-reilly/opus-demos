'use strict';
/* Small math and random helpers. Units are metres, y is up, the dam stands at z = 0, water runs towards +z. */
const V=(x,y,z)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],sstep=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const fract=x=>x-Math.floor(x),hash=n=>fract(Math.sin(n*91.3458+1.7)*47453.5453);
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const M={
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
 id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
 persp(f,a,n,r){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/a;o[5]=t;o[10]=(r+n)/(n-r);o[11]=-1;o[14]=2*r*n/(n-r);return o},
 ortho(w,h,n,f){const o=M.id();o[0]=1/w;o[5]=1/h;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);return o},
 look(e,t,u){const z=norm(sub(e,t)),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])},
 inv(m){const a=[...m],o=[...M.id()];for(let i=0;i<4;i++){let p=i;for(let r=i;r<4;r++)if(Math.abs(a[i*4+r])>Math.abs(a[i*4+p]))p=r;for(let c=0;c<4;c++){[a[c*4+i],a[c*4+p]]=[a[c*4+p],a[c*4+i]];[o[c*4+i],o[c*4+p]]=[o[c*4+p],o[c*4+i]]}const d=a[i*4+i];for(let c=0;c<4;c++){a[c*4+i]/=d;o[c*4+i]/=d}for(let r=0;r<4;r++)if(r!==i){const k=a[i*4+r];for(let c=0;c<4;c++){a[c*4+r]-=k*a[c*4+i];o[c*4+r]-=k*o[c*4+i]}}}return new Float32Array(o)},
 tr(x,y,z){const o=M.id();o[12]=x;o[13]=y;o[14]=z;return o},
 rotY(a){const o=M.id(),c=Math.cos(a),s=Math.sin(a);o[0]=c;o[2]=-s;o[8]=s;o[10]=c;return o},
 rotZ(a){const o=M.id(),c=Math.cos(a),s=Math.sin(a);o[0]=c;o[1]=s;o[4]=-s;o[5]=c;return o},
 pt(m,p){return[0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r])}
};
/* keyframes: [[x,v],...] with smooth interpolation; v is a number or a list */
function keys(k,x,ease=true){if(x<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(x<=k[i][0]){let t=(x-k[i-1][0])/(k[i][0]-k[i-1][0]);if(ease)t=t*t*(3-2*t);const a=k[i-1][1],b=k[i][1];return Array.isArray(a)?a.map((v,j)=>mix(v,b[j],t)):mix(a,b,t)}return k[k.length-1][1]}
