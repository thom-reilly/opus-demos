'use strict';
/* Meshes are lists of [pos3, normal3, colour4]. Unit pieces run 0..1 along x and -.5...5 across; vehicles and people are in metres. */
function Mesh(){const v=[];const tri=(a,b,c,n,k)=>{for(const p of[a,b,c])v.push(...p,...(Array.isArray(n[0])?n[[a,b,c].indexOf(p)]:n),...k)};
 const self={v,tri,quad(a,b,c,d,n,k){tri(a,b,c,n,k);tri(a,c,d,n,k)},
 box(x0,x1,y0,y1,z0,z1,k=[1,1,1,1]){const p=(i,j,l)=>[i?x1:x0,j?y1:y0,l?z1:z0],q=self.quad;
  q(p(1,0,1),p(1,0,0),p(1,1,0),p(1,1,1),[1,0,0],k);q(p(0,0,0),p(0,0,1),p(0,1,1),p(0,1,0),[-1,0,0],k);q(p(0,1,1),p(1,1,1),p(1,1,0),p(0,1,0),[0,1,0],k);q(p(0,0,0),p(1,0,0),p(1,0,1),p(0,0,1),[0,-1,0],k);q(p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1),[0,0,1],k);q(p(1,0,0),p(0,0,0),p(0,1,0),p(1,1,0),[0,0,-1],k);return self},
 /* tapered box: top is scaled */
 hull(x0,x1,y0,y1,z0,z1,tx0,tx1,tz,k){const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y0,z1],d=[x0,y0,z1],e=[tx0,y1,z0+tz],f=[tx1,y1,z0+tz],g=[tx1,y1,z1-tz],h=[tx0,y1,z1-tz],nn=(p,q,r)=>norm(cross(sub(q,p),sub(r,p)));const Q=(p,q,r,s)=>self.quad(p,q,r,s,nn(p,q,r),k);Q(d,c,g,h);Q(b,a,e,f);Q(c,b,f,g);Q(a,d,h,e);Q(h,g,f,e);return self},
 cyl(n,axis,c,r0,r1,h,k=[1,1,1,1],caps=true){const P=(i,t)=>{const a=i/n*6.28318,r=t?r1:r0,u=Math.cos(a)*r,w=Math.sin(a)*r,l=t*h;return axis==='x'?[c[0]+l,c[1]+u,c[2]+w]:axis==='y'?[c[0]+w,c[1]+l,c[2]+u]:[c[0]+u,c[1]+w,c[2]+l]},Nn=i=>{const a=i/n*6.28318,u=Math.cos(a),w=Math.sin(a);return axis==='x'?[0,u,w]:axis==='y'?[w,0,u]:[u,w,0]};
  for(let i=0;i<n;i++){const a=P(i,0),b=P(i,1),cc=P(i+1,1),d=P(i+1,0);for(const[p,nn]of[[a,i],[b,i],[cc,i+1],[a,i],[cc,i+1],[d,i+1]].map(([p,j])=>[p,Nn(j)]).reverse())v.push(...p,...nn,...k);if(caps)for(const t of[0,1]){const ax=axis==='x'?[1,0,0]:axis==='y'?[0,1,0]:[0,0,1],ce=add(c,mul(ax,t*h)),nn=mul(ax,t?1:-1);const l=t?[ce,P(i,1),P(i+1,1)]:[ce,P(i+1,0),P(i,0)];const g=norm(cross(sub(l[1],l[0]),sub(l[2],l[0])));if(dot(g,nn)<0)l.reverse();for(const p of l)v.push(...p,...nn,...k)}}return self},
 ball(c,r,k=[1,1,1,1],lat=6,lon=10,bump=0,seed=1,sy=1){const P=(i,j)=>{const a=i/lat*Math.PI,b=(j%lon)/lon*6.28318,d=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)],q=1+bump*(hash(seed+Math.round(d[0]*9)*3.1+Math.round(d[1]*9)*7.7+Math.round(d[2]*9)*13.3)-.5);return[[c[0]+d[0]*r*q,c[1]+d[1]*r*q*sy,c[2]+d[2]*r*q],d]};
  for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){const a=P(i,j),b=P(i,j+1),cc=P(i+1,j+1),d=P(i+1,j);for(const t of[[a,b,cc],[a,cc,d]])for(const[p,n]of t)v.push(...p,...n,...k)}return self}};return self}
const MESH={};
(()=>{const W=[1,1,1,1],own=(r,g,b,a=.6)=>[r,g,b,a];
MESH.box=Mesh().box(0,1,-.5,.5,-.5,.5);MESH.glow=MESH.box;
MESH.ibeam=Mesh().box(0,1,.38,.5,-.5,.5).box(0,1,-.5,-.38,-.5,.5).box(0,1,-.38,.38,-.07,.07);
MESH.cyl=Mesh().cyl(12,'x',[0,0,0],.5,.5,1);
MESH.cone=Mesh().cyl(12,'x',[0,0,0],.5,.02,1);
MESH.ball=Mesh().ball([.5,0,0],.5,W,12,18);
MESH.panel=Mesh().box(0,1,-.5,.5,-.5,.5).box(-.09,.09,-.5,.5,.5,3.4,own(1,1,1)).box(0,1,-.5,-.47,.5,1.6,own(1,1,1));
{const m=MESH.person=Mesh(),skin=own(.45,.28,.19),pant=own(.05,.07,.13),boot=own(.10,.06,.03);
 m.box(-.10,.08,.08,.82,.02,.17,pant).box(-.10,.08,.08,.82,-.17,-.02,pant).box(-.12,.17,0,.09,.02,.16,boot).box(-.12,.17,0,.09,-.16,-.02,boot);
 m.hull(-.13,.12,.80,1.42,-.21,.21,-.13,.12,.0,W).box(-.135,.125,1.0,1.06,-.215,.215,own(.8,.8,.75)).box(-.135,.125,1.2,1.25,-.215,.215,own(.8,.8,.75));
 m.box(-.06,.34,1.02,1.13,.22,.33,W).box(-.06,.34,1.02,1.13,-.33,-.22,W).box(-.07,.06,1.02,1.4,.21,.33,W).box(-.07,.06,1.02,1.4,-.33,-.21,W);
 m.ball([0,1.55,0],.115,skin,6,8).cyl(10,'y',[0,1.59,0],.16,.10,.12,own(.86,.62,.03)).cyl(10,'y',[.02,1.585,0],.19,.19,.02,own(.86,.62,.03));}
{const m=MESH.walker=Mesh(),skin=own(.50,.33,.24),pant=own(.05,.055,.08),hair=own(.06,.04,.03);m.box(-.09,.08,.0,.84,.02,.15,pant).box(-.09,.08,.0,.84,-.15,-.02,pant).hull(-.12,.11,.80,1.42,-.19,.19,-.11,.10,.0,W).box(-.06,.05,.75,1.4,.19,.28,W).box(-.06,.05,.75,1.4,-.28,-.19,W).ball([0,1.56,0],.115,skin,6,8).ball([-.02,1.60,0],.125,hair,5,8,0,1,.8);}
{const g=own(.02,.025,.03,.1),t=own(.015,.015,.017),h=own(1,1,1,.4),r=own(.5,0,0,.5);
 MESH.car=Mesh().hull(-2.2,2.2,.32,.86,-.9,.9,-2.1,2.05,.06,W).hull(-1.75,1.05,.86,1.40,-.84,.84,-1.15,.35,.14,g).box(-1.1,.3,1.38,1.42,-.66,.66,W).box(2.12,2.2,.56,.72,.5,.84,h).box(2.12,2.2,.56,.72,-.84,-.5,h).box(-2.2,-2.12,.6,.74,.48,.86,r).box(-2.2,-2.12,.6,.74,-.86,-.48,r);
 for(const x of[-1.35,1.35])for(const z of[-.92,.72])MESH.car.cyl(10,'z',[x,.33,z],.33,.33,.2,t);
 MESH.carlo=Mesh().box(-2.2,2.2,.3,.9,-.9,.9,W).box(-1.5,.7,.9,1.4,-.8,.8,g).box(2.12,2.25,.5,.75,-.8,.8,h).box(-2.25,-2.12,.55,.78,-.8,.8,r);
 MESH.bus=Mesh().box(-6,6,.45,3.1,-1.27,1.27,W).box(-5.7,6.03,1.45,2.55,-1.29,1.29,g).box(5.98,6.05,.7,.95,.7,1.15,h).box(5.98,6.05,.7,.95,-1.15,-.7,h).box(-6.05,-5.98,.8,1.05,-1.15,-.8,r).box(-6.05,-5.98,.8,1.05,.8,1.15,r);
 for(const x of[-3.6,3.6])for(const z of[-1.3,1.0])MESH.bus.cyl(10,'z',[x,.5,z],.5,.5,.3,t);
 const wh=(m,xs)=>{for(const x of xs)for(const z of[-1.25,.85])m.cyl(12,'z',[x,.52,z],.52,.52,.4,t)};
 const cab=m=>m.box(2.6,4.6,.8,2.0,-1.2,1.2,W).hull(2.6,4.4,2.0,3.0,-1.15,1.15,2.6,4.1,.08,g).box(2.6,4.05,2.98,3.06,-1.1,1.1,W).box(4.55,4.66,.95,1.2,.7,1.1,h).box(4.55,4.66,.95,1.2,-1.1,-.7,h).box(-4.6,4.4,.6,.85,-.5,.5,t);
 const d=MESH.dump=Mesh();cab(d);d.hull(-4.6,2.3,1.0,2.5,-1.25,1.25,-4.9,2.45,-.05,own(.45,.44,.42)).hull(-4.3,1.9,2.4,3.0,-1.0,1.0,-3,.8,.6,own(.24,.17,.11));wh(d,[-3.4,-2.2,3.5]);
 const x=MESH.mixer=Mesh();cab(x);x.cyl(14,'x',[-4.2,2.2,0],.75,1.35,2.6,own(.78,.78,.76)).cyl(14,'x',[-1.6,2.2,0],1.35,.9,2.7,own(.78,.78,.76)).cyl(14,'x',[-2.4,2.2,0],1.37,1.42,.5,W).hull(-5.1,-4.2,1.2,2.6,-.4,.4,-4.7,-4.2,.1,t);wh(x,[-3.4,-2.2,3.5]);
 const f=MESH.flat=Mesh();cab(f);f.box(-9.5,2.3,.95,1.2,-1.25,1.25,own(.13,.13,.14));wh(f,[-8.4,-7.2,-2.2,-1,3.5]);
 const p=MESH.pump=Mesh();cab(p);p.box(-4.8,2.4,.9,1.6,-1.2,1.2,W).cyl(12,'y',[1.4,1.5,0],.6,.6,1.6,W);for(const s of[-1,1])p.box(-4.2,-3.9,0,1.2,s*2.6-.2,s*2.6+.2,W).box(-4.15,-3.95,.9,1.1,Math.min(0,s*2.6),Math.max(0,s*2.6),W);wh(p,[-3.4,-2.2,3.5]);
 const e=MESH.exbody=Mesh();for(const s of[-1,1])e.hull(-2.1,2.1,.0,.9,s*1.25-.3,s*1.25+.3,-1.8,1.8,0,t);e.box(-.9,.9,.4,1.0,-1,1,t).box(-2.5,1.5,1.0,1.9,-1.35,1.35,W).box(-2.6,-1.0,1.9,2.45,-1.3,1.3,W).box(-2.75,-2.45,1.05,2.2,-1.3,1.3,own(.08,.08,.08)).hull(.0,1.6,1.9,3.1,.35,1.33,.1,1.4,.05,g).box(.1,1.4,3.08,3.15,.4,1.28,W);
 MESH.bucket=Mesh().hull(0,1.3,-.55,.45,-.65,.65,.1,1.0,.05,own(.16,.15,.14)).box(1.2,1.5,-.55,-.45,-.6,.6,own(.3,.29,.28));
}
{const m=MESH.tree=Mesh();m.cyl(6,'y',[0,0,0],.16,.10,3.2,own(.10,.07,.05),false);let s=3;for(const[x,y,z,r]of[[0,4.9,0,1.9],[1.1,4.2,.4,1.35],[-.9,4.1,.8,1.3],[.1,4.0,-1.2,1.35],[.3,6.3,.2,1.2]])m.ball([x,y,z],r,W,5,8,.5,s++,.85);}
{const m=MESH.fir=Mesh();m.cyl(6,'y',[0,0,0],.05,.04,.5,own(.10,.07,.05));for(let i=0;i<5;i++)m.cyl(9,'y',[0,.3+i*.42,0],.72-i*.13,.02,.8,W)}
MESH.tank=Mesh().cyl(12,'y',[0,2.2,0],1.7,1.65,3.6,own(.22,.14,.09)).cyl(12,'y',[0,5.8,0],1.85,.05,1.2,own(.16,.12,.10));for(const x of[-1.1,1.1])for(const z of[-1.1,1.1])MESH.tank.box(x-.1,x+.1,0,2.2,z-.1,z+.1,own(.12,.11,.10));
})();
/* one instance = 20 numbers */
function Batch(){const lists={};return{lists,n:0,add(mesh,p0,p1,w,h,o={}){(lists[mesh]||(lists[mesh]=[])).push(p0[0],p0[1],p0[2],o.kind||0,p1[0],p1[1],p1[2],o.birth??-1e4,w,h,o.dur||4,o.seed??Math.random(),...(o.col||[.5,.5,.5]),o.mat||0,o.death??1e6,o.group||0,o.floor??-1,o.extra??-1)},
 at(mesh,p,yaw,o){this.add(mesh,p,[p[0]+Math.cos(yaw),p[1],p[2]-Math.sin(yaw)],1,1,o)}}}
