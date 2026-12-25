'use strict';
/* The kit of shapes everything is built from. Each shape is one small mesh, drawn many times. */
const Prim=(()=>{
 const mesh=()=>({p:[],n:[],i:[]});
 /* spin a profile [[radius,height],...] around the y axis; corners sharper than ~45 degrees stay sharp */
 function lathe(pr,seg=20,bend){const m=mesh(),N=pr.length,sn=[];for(let k=0;k<N-1;k++){const dx=pr[k+1][0]-pr[k][0],dy=pr[k+1][1]-pr[k][1],l=Math.hypot(dx,dy)||1;sn.push([dy/l,-dx/l])}
  const rows=[];for(let k=0;k<N;k++){const a=sn[k-1],b=sn[k];if(a&&b){if(a[0]*b[0]+a[1]*b[1]>.7){const x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y);rows.push([pr[k],[x/l,y/l],k])}else{rows.push([pr[k],a,k]);rows.push([pr[k],b,k,1])}}else rows.push([pr[k],a||b,k])}
  for(const[r,n]of rows)for(let s=0;s<=seg;s++){const a=s/seg*Math.PI*2,c=Math.cos(a),q=Math.sin(a);m.p.push(r[0]*c,r[1],r[0]*q);m.n.push(n[0]*c,n[1],n[0]*q)}
  for(let k=0;k<rows.length-1;k++){if(rows[k+1][3])continue;for(let s=0;s<seg;s++){const a=k*(seg+1)+s,b=a+seg+1;m.i.push(a,b,a+1,a+1,b,b+1)}}
  if(bend)for(let j=0;j<m.p.length;j+=3){const y=m.p[j+1],o=bend(y),e=.01,o2=bend(y+e),sl=(o2-o)/e;m.p[j]+=o;m.n[j+1]-=m.n[j]*sl;const l=Math.hypot(m.n[j],m.n[j+1],m.n[j+2])||1;m.n[j]/=l;m.n[j+1]/=l;m.n[j+2]/=l}
  return m}
 const arc=(cx,cy,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[Math.max(0,cx+r*Math.cos(a)),cy+r*Math.sin(a)]}),H=Math.PI/2;
 function box(b,cuts){const m=mesh(),g=cuts?[-.5,-.5+b*.3,-.5+b,.5-b,.5-b*.3,.5]:[-.5,.5],k=.5-b;for(let ax=0;ax<3;ax++)for(const s of[-1,1]){const o=m.p.length/3,u=(ax+1)%3,v=(ax+2)%3;for(const a of g)for(const c of g){const p=[0,0,0];p[ax]=s*.5;p[u]=a;p[v]=c;if(cuts){const q=p.map(x=>clamp(x,-k,k)),n=norm(sub(p,q));m.p.push(...add(q,mul(n,b)));m.n.push(...n)}else{const n=[0,0,0];n[ax]=s;m.p.push(...p);m.n.push(...n)}}const L=g.length;for(let i=0;i<L-1;i++)for(let j=0;j<L-1;j++){const a=o+i*L+j;s>0?m.i.push(a,a+L,a+1,a+1,a+L,a+L+1):m.i.push(a,a+1,a+L,a+1,a+L+1,a+L)}}return m}
 function flat(tris){const m=mesh();for(const t of tris){const n=norm(cross(sub(t[1],t[0]),sub(t[2],t[0])));for(const p of t){m.i.push(m.p.length/3);m.p.push(...p);m.n.push(...n)}}return m}
 const quad=(a,b,c,d)=>[[a,b,c],[a,c,d]];
 /* gable roof: ridge along x, width 1 in x, depth 1 in z, height 1 */
 function gable(){const A=[-.5,0,.5],B=[.5,0,.5],C=[.5,1,0],D=[-.5,1,0],E=[-.5,0,-.5],F=[.5,0,-.5];return flat([...quad(A,B,C,D),...quad(F,E,D,C),[B,F,C],[E,A,D],...quad(E,F,B,A)])}
 function star(){const t=[],P=i=>{const r=i%2?.21:.5,a=i/10*Math.PI*2+H;return[r*Math.cos(a),r*Math.sin(a),0]};for(let i=0;i<10;i++){t.push([[0,0,.16],P(i),P(i+1)]);t.push([[0,0,-.16],P(i+1),P(i)])}return flat(t)}
 /* one layer of felt branches: a cone with a pointed, drooping hem */
 function tier(n=11){const t=[],R=(i,y)=>i/(2*n)*Math.PI*2;for(let i=0;i<2*n;i++){const f=k=>{const a=R(k),r=k%2?.40:.5,y=k%2?.10:-.02;return[r*Math.cos(a),y,r*Math.sin(a)]},g=k=>{const a=R(k);return[.24*Math.cos(a),.46,.24*Math.sin(a)]},a=f(i),b=f(i+1),c=g(i),d=g(i+1);t.push([a,c,b],[b,c,d],[c,[0,1,0],d],[a,b,[0,.12,0]])}const m=flat(t);/* soften: lean each normal toward the cone's own */for(let j=0;j<m.p.length;j+=3){const l=Math.hypot(m.p[j],m.p[j+2])||1,q=[m.p[j]/l*.8,.5,m.p[j+2]/l*.8];if(m.n[j+1]>-.3){const v=norm([m.n[j]+q[0]*.9,m.n[j+1]+q[1]*.9,m.n[j+2]+q[2]*.9]);m.n[j]=v[0];m.n[j+1]=v[1];m.n[j+2]=v[2]}}return m}
 function smile(){const m=mesh(),R=.42,r=.085,A=14,B=8;for(let i=0;i<=A;i++){const a=Math.PI*(1+i/A),k=r*(.35+.65*Math.sin(Math.PI*i/A)+.12);for(let j=0;j<=B;j++){const b=j/B*Math.PI*2,x=Math.cos(b),z=Math.sin(b);m.p.push((R+k*x)*Math.cos(a),(R+k*x)*Math.sin(a),k*z);m.n.push(x*Math.cos(a),x*Math.sin(a),z)}}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;m.i.push(a,b,a+1,a+1,b,b+1)}return m}
 return{list(){return{
  ball:lathe(arc(0,0,.5,-H,H,14),22),dot:lathe(arc(0,0,.5,-H,H,6),10),dome:lathe([...arc(0,0,.5,0,H,8)],22),
  box:box(.09,true),cube:box(0,false),
  cyl:lathe([[0,0],[.46,0],[.5,.04],[.5,.96],[.46,1],[0,1]],18),pole:lathe([[.5,0],[.5,1],[0,1]],8),
  cap:lathe([...arc(0,0,.5,-H,0,5),...arc(0,1,.5,0,H,5)],14),/* a limb: round ends, from y 0 to 1 before scaling */
  cone:lathe([[0,0],[.46,0],[.5,.03],[.05,.95],[.02,.99],[0,1]],16),
  bell:lathe([[0,0],[.47,0],[.5,.03],[.47,.16],[.40,.42],[.33,.66],[.27,.86],[.20,.97],[0,1]],22),
  hat:lathe([[.5,0],[.47,.1],[.38,.32],[.27,.55],[.16,.76],[.07,.92],[.03,.98],[0,1]],18,y=>.62*Math.max(0,y-.25)**2*1.2),
  ring:lathe(arc(.42,0,.08,-Math.PI,Math.PI,9),24),band:lathe([...arc(.40,0,.12,-Math.PI,Math.PI,9)],22),
  gable:gable(),star:star(),tier:tier(),smile:smile()}}}
})();
