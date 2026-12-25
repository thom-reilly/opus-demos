'use strict';
/* The hall the crash happens in, and the five things a car can be driven into. Plain boxes; the surface patterns are in the shaders. */
const WX=.004;/* where the hard face stands */
function Geo(){const v=[],ix=[];const g={v,ix,quad(a,b,c,d,k,n){n=n||norm(cross(sub(b,a),sub(d,a)));const o=v.length/7;for(const p of[a,b,c,d])v.push(...p,...n,k);ix.push(o,o+1,o+2,o,o+2,o+3)},
 box(a,b,k,skip=''){const[x,y,z]=a,[X,Y,Z]=b;if(!skip.includes('x'))g.quad([x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z],k,[-1,0,0]);if(!skip.includes('X'))g.quad([X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z],k,[1,0,0]);if(!skip.includes('y'))g.quad([x,y,z],[X,y,z],[X,y,Z],[x,y,Z],k,[0,-1,0]);if(!skip.includes('Y'))g.quad([x,Y,z],[x,Y,Z],[X,Y,Z],[X,Y,z],k,[0,1,0]);if(!skip.includes('z'))g.quad([x,y,z],[x,Y,z],[X,Y,z],[X,y,z],k,[0,0,-1]);if(!skip.includes('Z'))g.quad([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],k,[0,0,1])},
 tube(a,b,r,k,n=20){const d=norm(sub(b,a)),e=norm(cross(d,Math.abs(d[1])>.8?[1,0,0]:[0,1,0])),f=cross(d,e),o=v.length/7;for(let i=0;i<=n;i++){const t=i/n*6.28318,q=add(mul(e,Math.cos(t)),mul(f,Math.sin(t)));v.push(...add(a,mul(q,r)),...q,k,...add(b,mul(q,r)),...q,k);if(i<n)ix.push(o+i*2,o+i*2+1,o+i*2+3,o+i*2,o+i*2+3,o+i*2+2)}},
 done:()=>[new Float32Array(v),new Uint32Array(ix)]};return g}
function Hall(){const g=Geo(),parts=[];let a=0;const end=k=>{parts.push([k,a,g.ix.length-a]);a=g.ix.length};
 g.quad([-44,0,-13],[-44,0,13],[13,0,13],[13,0,-13],0,[0,1,0]);end('floor');
 g.quad([-44,0,13],[13,0,13],[13,8,13],[-44,8,13],6,[0,0,-1]);g.quad([-44,0,-13],[13,0,-13],[13,8,-13],[-44,8,-13],6,[0,0,1]);g.quad([13,0,-13],[13,0,13],[13,8,13],[13,8,-13],6,[-1,0,0]);g.quad([-44,0,-13],[-44,0,13],[-44,8,13],[-44,8,-13],6,[1,0,0]);g.quad([-44,8,-13],[-44,8,13],[13,8,13],[13,8,-13],5,[0,-1,0]);
 for(let x=-40;x<12;x+=5.2)g.box([x,7.2,-13],[x+.24,7.8,13],5);end('hall');
 /* lamp bank */
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){const x=-1.6+(i-3+.5)*1.55,z=(j-2+.5)*1.7;g.quad([x-.65,6.2,z-.68],[x+.65,6.2,z-.68],[x+.65,6.2,z+.68],[x-.65,6.2,z+.68],4,[0,-1,0]);g.box([x-.67,6.21,z-.70],[x+.67,6.36,z+.70],5)}
 for(const z of[-2.55,-.85,.85,2.55])g.box([-6.6,6.38,z-.05],[3.4,6.5,z+.05],5);for(const x of[-6.2,3.0])for(const z of[-2.55,2.55])g.tube([x,6.5,z],[x,8,z],.03,5,8);end('lamps');
 /* measuring board with the clock on top */
 g.quad([-5.6,.02,3.4],[5.0,.02,3.4],[5.0,2.45,3.4],[-5.6,2.45,3.4],2,[0,0,-1]);g.box([-5.68,0,3.401],[5.08,2.53,3.47],5);for(const x of[-5.2,-2.2,.8,4.6]){g.box([x-.05,0,3.47],[x+.05,2.5,3.55],5);g.tube([x,1.7,3.55],[x,.03,4.5],.03,5,8)}
 end('board');g.box([-5.18,2.60,3.33],[-3.62,3.13,3.47],5,'z');g.quad([-5.18,2.60,3.329],[-3.62,2.60,3.329],[-3.62,3.13,3.329],[-5.18,3.13,3.329],3,[0,0,-1]);for(const x of[-4.9,-3.9])g.box([x-.03,2.45,3.38],[x+.03,2.6,3.44],5);end('clock');
 /* high speed cameras on stands, either side of the track */
 for(const[x,z]of[[-9.5,-3.6],[-7.4,3.6],[-11,3.0]]){const y=1.25;for(let i=0;i<3;i++){const t=i*2.094+.4;g.tube([x,y-.1,z],[x+Math.cos(t)*.5,.0,z+Math.sin(t)*.5],.016,5,8)}g.box([x-.11,y-.09,z-.16],[x+.11,y+.09,z+.16],5);const s=z>0?-1:1;g.tube([x,y,z+.16*s],[x,y,z+.30*s],.055,5,16)}end('cams');
 return{parts,d:g.done()}}
/* kinds as in the physics: 0 wall, 1 half a wall, 2 pole, 3 cushion, 4 another car */
function Block(kind,cells){const g=Geo();
 if(kind===0){g.box([WX,0,-1.95],[2.2,1.62,1.95],1);for(const z of[-1.3,1.3])g.box([2.2,0,z-.2],[3.2,.9,z+.2],1)}
 if(kind===1){const r=.15,z=-.18-r;const n=10;for(let i=0;i<n;i++){const a=i/n*1.5708,b=(i+1)/n*1.5708,p=t=>[WX+r-r*Math.cos(t),z+r*Math.sin(t)],[x0,z0]=p(a),[x1,z1]=p(b);const o=g.v.length/7;for(const[x,zz,t]of[[x0,z0,a],[x1,z1,b]])for(const y of[0,1.5])g.v.push(x,y,zz,-Math.cos(t),0,Math.sin(t),1);g.ix.push(o,o+2,o+3,o,o+3,o+1);const q=g.v.length/7;g.v.push(x0,1.5,z0,0,1,0,1,x1,1.5,z1,0,1,0,1,WX+r,1.5,z,0,1,0,1);g.ix.push(q,q+1,q+2)}g.box([WX,0,-1.95],[2.2,1.5,z],1,'Z');g.box([WX+r,0,z],[2.2,1.5,z+r],1,'xz')}
 if(kind===2){g.tube([.154,0,0],[.154,3.1,0],.15,7,36);g.box([.02-.2,0,-.36],[.70,.035,.36],5);for(const s of[-1,1])g.tube([.154,2.2,0],[1.5,.03,s*.8],.05,5,12);g.tube([.154,3.1,0],[.154,3.12,0],.15,7,36)}
 if(kind===3){const W=1.7,s=.06,ny=15,nz=36,z0=-nz*s/2,X=(y,z)=>cells?Math.min(cells[y*36+z],W-.05):WX;for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){const x=X(y,z),a=y*s+.12,b=a+s,c=z0+z*s,d=c+s;g.quad([x,a,c],[x,a,d],[x,b,d],[x,b,c],8,[-1,0,0]);const e=(x2,p,q,n)=>{if(x2>x+.002)g.quad([x,...p],[x,...q],[x2,...q],[x2,...p],8,n)};e(y<ny-1?X(y+1,z):W,[b,c],[b,d],[0,1,0]);e(y?X(y-1,z):W,[a,c],[a,d],[0,-1,0]);e(z<nz-1?X(y,z+1):W,[a,d],[b,d],[0,0,1]);e(z?X(y,z-1):W,[a,c],[b,c],[0,0,-1])}
  g.box([WX+.02,0,-1.0],[W,.118,1.0],5);g.box([W,0,-1.95],[W+1.6,1.62,1.95],1)}
 return g.done()}
