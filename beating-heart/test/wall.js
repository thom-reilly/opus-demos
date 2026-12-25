/* Does the squeeze ever pinch a wall to nothing? node test/wall.js
   Walks pairs of points across the wall (outer surface, then straight in to the lumen) and measures the gap at every stage of the beat. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),d=path.join(__dirname,'../page/');const src=['util','model'].map(f=>fs.readFileSync(d+f+'.js','utf8').replace(/'use strict';/,'').replace(/if\(typeof module[^\n]*\n?/,'')).join('\n');const{readHeart,surface,wallAt,deform}=new Function(src+';return{readHeart,surface,wallAt,deform}')();
const z=zlib.gunzipSync(fs.readFileSync(d+'heart.dat')),m=readHeart(z.buffer.slice(z.byteOffset,z.byteOffset+z.length));const s=surface(m,1);
const gr=p=>{const e=.04,g=[0,1,2].map(k=>{const a=p.slice(),b=p.slice();a[k]+=e;b[k]-=e;return wallAt(m,a)-wallAt(m,b)});const l=Math.hypot(...g)||1;return g.map(x=>x/l)};
let bad=0;const BE=[[1,1,0,1,1,1],[.80,.88,.26,.78,.92,.92],[.70,.865,.30,.72,.90,.90],[.90,.95,.10,.88,1.02,1.02]];
for(const b of BE){const B={k:b[0],l:b[1],t:b[2],r:b[3],la:b[4],ra:b[5]};let worst=9,at=null,n=0,sum=0;
 for(let i=0;i<s.pos.length/3;i+=37){const p=[s.pos[i*3],s.pos[i*3+1],s.pos[i*3+2]],g=gr(p);if(wallAt(m,[p[0]-g[0]*.09,p[1]-g[1]*.09,p[2]-g[2]*.09])>-.02)continue;/* only where we point into flesh */
  let q=null;for(let t=.10;t<2.6;t+=.05){const r=[p[0]-g[0]*t,p[1]-g[1]*t,p[2]-g[2]*t];if(wallAt(m,r)>0){q=r;break}}if(!q)continue;
  const a=deform(m,B,p),c=deform(m,B,q),gap=Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2]),rest=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  const k=gap/rest;n++;sum+=k;if(k<worst){worst=k;at=[p.map(x=>+x.toFixed(1)),rest.toFixed(2),gap.toFixed(2)]}}
 const ok=worst>.42;if(!ok)bad++;console.log(ok?'ok  ':'BAD ','beat',JSON.stringify(b),'thinnest wall keeps',(worst*100).toFixed(0)+'% of its rest thickness, average',(sum/n*100).toFixed(0)+'%',JSON.stringify(at))}
process.exit(bad)
