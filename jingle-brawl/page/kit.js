'use strict';
/* Puts shapes together into puppets and houses. A placement is 12 numbers: three rows of a 3x4 matrix. */
const mm=(a,b)=>{const o=new Array(12);for(let r=0;r<3;r++){const i=r*4,x=a[i],y=a[i+1],z=a[i+2];for(let c=0;c<4;c++)o[i+c]=x*b[c]+y*b[4+c]+z*b[8+c]+(c===3?a[i+3]:0)}return o};
const tf=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);/* Ry*Rx*Rz */return[(c*e+d*b*f)*sx,(-c*f+d*b*e)*sy,d*a*sz,x,a*f*sx,a*e*sy,-b*sz,y,(-d*e+c*b*f)*sx,(d*f+c*b*e)*sy,c*a*sz,z]};
const at=(m,x,y,z)=>[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];
const hx=s=>[1,3,5].map(i=>Math.pow(parseInt(s.slice(i,i+2),16)/255,2.2));
const C={red:hx('#c8202b'),berry:hx('#9c1428'),green:hx('#1f7a45'),pine:hx('#1c5538'),blue:hx('#2563a8'),teal:hx('#15807f'),gold:hx('#eab02c'),mustard:hx('#d99a22'),purple:hx('#6d3b8f'),pink:hx('#e88a94'),cream:hx('#f1e4c8'),white:hx('#f3f1ec'),snow:hx('#eef2f7'),black:hx('#17151a'),coal:hx('#201d22'),brown:hx('#6a4025'),dark:hx('#3a2418'),wood:hx('#8a5a34'),tan:hx('#b98a5a'),grey:hx('#8d8f98'),silver:hx('#b9bec8'),orange:hx('#e8722a'),brick:hx('#8e3a2c'),ice:hx('#cfe4f5')};
const COATS=[C.red,C.green,C.blue,C.mustard,C.purple],TRIMS=[C.green,C.red,C.gold,C.berry,C.teal],SKINS=[hx('#f0b896'),hx('#e09a72'),hx('#a5663f'),hx('#6f4128')],HAIRS=[hx('#7a3b1a'),hx('#e0a848'),hx('#2b1a14'),hx('#c4532a')];
const NOL=new Set();/* helper that remembers a parent placement and a texture seed */
function Kit(put){let M=tf(),sd=0,boil=0,cast=true;const K={
 on(m,seed=0,b=0,c=true){M=m;sd=seed;boil=b;cast=c;return K},get m(){return M},set sd(v){sd=v},
 /* kind, position, turn, size, colour, fuzz, gloss, pattern, glow */
 p(k,x,y,z,rx,ry,rz,sx,sy,sz,c,fz=.8,gl=.1,pt=0,em=0){sd+=.137;put(k,mm(M,tf(x,y,z,rx,ry,rz,sx,sy,sz)),c[0],c[1],c[2],em,fz,gl,pt,sd+boil,cast);return K},
 /* a limb from a to b */
 limb(k,a,b,r,c,fz=.8,gl=.1,pt=0,r2=r){const d=sub(b,a),l=len(d)||.001,y=mul(d,1/l),x=norm(cross(Math.abs(y[2])>.95?[1,0,0]:[0,0,1],y)),z=cross(x,y);sd+=.137;put(k,mm(M,[x[0]*r,y[0]*l,z[0]*r2,a[0],x[1]*r,y[1]*l,z[1]*r2,a[1],x[2]*r,y[2]*l,z[2]*r2,a[2]]),c[0],c[1],c[2],0,fz,gl,pt,sd+boil,cast);return K},
 sub(m,f){const o=M;M=mm(M,m);f(K);M=o;return K}};return K}
