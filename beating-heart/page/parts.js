'use strict';
/* Builds the pieces that aren't part of the muscle: coronary vessels, valve leaflets with their strings, and the paths blood takes. */
function tubeMesh(lines,sides=7){const pos=[],nor=[],ex=[],ix=[];for(const l of lines){const n=l.p.length/4;if(n<3)continue;let prev=null;const base=pos.length/3;for(let i=0;i<n;i++){const p=[l.p[i*4],l.p[i*4+1],l.p[i*4+2]],r=l.p[i*4+3];const a=i?[l.p[i*4]-l.p[i*4-4],l.p[i*4+1]-l.p[i*4-3],l.p[i*4+2]-l.p[i*4-2]]:[l.p[4]-l.p[0],l.p[5]-l.p[1],l.p[6]-l.p[2]];const t=norm(a);let u=prev?norm(sub(prev,mul(t,dot(prev,t)))):norm(Math.abs(t[1])<.9?cross(t,[0,1,0]):cross(t,[1,0,0]));prev=u;const w=cross(t,u);
  for(let k=0;k<sides;k++){const q=k/sides*6.28319,c=Math.cos(q),s=Math.sin(q),nn=[u[0]*c+w[0]*s,u[1]*c+w[1]*s,u[2]*c+w[2]*s],e=i===0||i===n-1?.55:1;pos.push(p[0]+nn[0]*r*e,p[1]+nn[1]*r*e,p[2]+nn[2]*r*e);nor.push(...nn);ex.push(l.kind,0,0,0)}}
  for(let i=0;i<n-1;i++)for(let k=0;k<sides;k++){const a=base+i*sides+k,b=base+i*sides+(k+1)%sides;ix.push(a,b,a+sides,b,b+sides,a+sides)}}
 return{pos:new Float32Array(pos),nor:new Float32Array(nor),ex:new Float32Array(ex),ix:new Uint32Array(ix)}}
/* A string must stop where it first meets muscle, or it pokes out through the wall. */
function anchor(m,a,b){const N=24;for(let i=1;i<=N;i++){const t=i/N,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  if(wallAt(m,q)<-.04){const u=Math.min(1,t+.6/N);return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}}
 return b}
/* A valve: curtains hanging from a ring. open=0 shut, 1 wide. Two or three flaps; the first two also have strings down to the muscle. */
function Valve(m,o){const{c,ax,up,r,n,len,chord,paps}=o,NU=11,NV=o.nv||7,V=[];
 const az=norm(ax),ux=norm(sub(up,mul(az,dot(up,az)))),uy=cross(az,ux);
 const seam=[];for(let f=0;f<n;f++){const a0=f/n*6.28319+(o.rot||0),a1=(f+1)/n*6.28319+(o.rot||0);V.push({a0,a1})}
 const vn=n*NU*NV,pos=new Float32Array(vn*3),nor=new Float32Array(vn*3),ex=new Float32Array(vn*4),ix=[];
 for(let f=0;f<n;f++)for(let j=0;j<NV-1;j++)for(let i=0;i<NU-1;i++){const b=(f*NV+j)*NU+i;ix.push(b,b+1,b+NU,b+1,b+NU+1,b+NU)}
 const tips=[];for(let f=0;f<n;f++)for(let i=0;i<NU;i++)if(i%3===1)tips.push([f,i/(NU-1)]);
 const str=[],SN=o.strings||0;
 const upd=(open,t,beat)=>{const curl=1-open;
  for(let f=0;f<n;f++){const{a0,a1}=V[f];for(let j=0;j<NV;j++){const v=j/(NV-1);for(let i=0;i<NU;i++){const u=i/(NU-1),a=mix(a0,a1,u);
   const edge=Math.sin(Math.PI*u)**.6;const rr=r*(1-.10*v*(1-open))*(1+.07*v*open*edge);
   /* shut: free edges meet at the middle; open: they swing out to the wall */
   const lean=mix(.95,-.10,open)*edge,k=v*v*(3-2*v);
   const rad=mix(rr,mix(r*.14,r*1.02,open),k*lean)+ (1-k)*0;
   const dz=-len*v*(mix(.62,1.0,open))*(1-.25*lean*k);
   const fl=.045*r*Math.sin(t*5.1+f*2.1+u*4.2)*k*(.2+open*1.4)+(beat||0)*.05*r*k;
   const R=rad+fl*.4,p=[0,1,2].map(q=>c[q]+ux[q]*(R*Math.cos(a))+uy[q]*(R*Math.sin(a))+az[q]*(dz+fl));
   const q=(f*NV+j)*NU+i;pos.set(p,q*3);ex.set([2,0,0,0],q*4)}}}
  /* normals from the grid */
  for(let f=0;f<n;f++)for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const b=(f*NV+j)*NU+i,a=(f*NV+j)*NU+Math.min(i+1,NU-1),d=(f*NV+j)*NU+Math.max(i-1,0),e=(f*NV+Math.min(j+1,NV-1))*NU+i,g=(f*NV+Math.max(j-1,0))*NU+i;
   const t1=[pos[a*3]-pos[d*3],pos[a*3+1]-pos[d*3+1],pos[a*3+2]-pos[d*3+2]],t2=[pos[e*3]-pos[g*3],pos[e*3+1]-pos[g*3+1],pos[e*3+2]-pos[g*3+2]];nor.set(norm(cross(t1,t2)),b*3)}
  if(SN){str.length=0;for(let s=0;s<tips.length;s++){const[f,u]=tips[s],pk=paps[s%paps.length];const q=(f*NV+NV-1)*NU+Math.round(u*(NU-1));const a=[pos[q*3],pos[q*3+1],pos[q*3+2]];str.push({a,b:anchor(m,a,pk.p),r:.045})}}};
 return{n,NU,NV,pos,nor,ex,ix:new Uint32Array(ix),upd,get strings(){return str}}}
function stringMesh(str){const lines=str.map(s=>{const p=[];for(let i=0;i<=4;i++){const t=i/4,q=[0,1,2].map(k=>mix(s.a[k],s.b[k],t));q[1]-=.06*Math.sin(Math.PI*t);p.push(q[0],q[1],q[2],s.r*(1-.25*t))}return{kind:3,p}});return tubeMesh(lines,4)}
/* where the blood is going: each cell walks a route, and the doors let it through only when the valves are open */
function Blood(m,n){const R=m.routes,per=Math.ceil(n/R.length),cells=[];const rr=rng(21);
 for(let r=0;r<R.length;r++)for(let i=0;i<per&&cells.length<n;i++)cells.push({r,u:(i+rr())/per,w:[(rr()-.5),(rr()-.5),(rr()-.5)],sp:.85+.3*rr(),ph:rr()*6.28,ox:r<2?0:1});
 const at=(c,u)=>{const p=R[c.r].p,N=96,x=clamp(u,0,.9999)*(N-1),i=x|0,f=x-i;const o=i*4;return[mix(p[o],p[o+4],f),mix(p[o+1],p[o+5],f),mix(p[o+2],p[o+6],f),mix(p[o+3],p[o+7],f)]};
 return{cells,at,R}}
if(typeof module!=='undefined')module.exports={tubeMesh,Valve,Blood,stringMesh,anchor};
