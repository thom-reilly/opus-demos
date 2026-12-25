'use strict';
/* What each piece looks like. Numbers after a colour: two settings for its material, then which material. */
const PAPERS=['#c4122a','#0d7a4b','#0f6fb0','#5b2bb0','#d42a78','#0f8f98','#e8e2d6','#a81140','#1c4fd0','#0a5a3c','#d8541a','#7a1fa0'].map(hx),ORNS=['#e0142e','#f0a010','#1488e8','#12a862','#c026b8','#e8edf5'].map(hx),AMBER=hx('#ffb02e'),PICKC=['#ff3b3b','#2ee07a','#3aa0ff'].map(hx),SUITS=['#d8182c','#12924f','#1d62d6','#8a2bd0','#e8641a'].map(hx),SKIN=['#f2b48c','#d98e62','#9a5c36','#6b4026','#f0c4a0'].map(hx);
function Artist(R){const K=Kit((...a)=>R.put(...a)),D=C;
 /* body to placement matrix, smoothed between two physics steps */
 function pose(b,al,s=1){const x=mix(b.px,b.x,al),y=mix(b.py,b.y,al),z=mix(b.pz,b.z,al);let q0=b.qx,q1=b.qy,q2=b.qz,q3=b.qw;const d=b.ox*q0+b.oy*q1+b.oz*q2+b.ow*q3<0?-1:1;q0=mix(b.ox*d,q0,al);q1=mix(b.oy*d,q1,al);q2=mix(b.oz*d,q2,al);q3=mix(b.ow*d,q3,al);const l=1/Math.hypot(q0,q1,q2,q3);q0*=l;q1*=l;q2*=l;q3*=l;
  return[(1-2*(q1*q1+q2*q2))*s,2*(q0*q1-q3*q2)*s,2*(q0*q2+q3*q1)*s,x,2*(q0*q1+q3*q2)*s,(1-2*(q0*q0+q2*q2))*s,2*(q1*q2-q3*q0)*s,y,2*(q0*q2-q3*q1)*s,2*(q1*q2+q3*q0)*s,(1-2*(q0*q0+q1*q1))*s,z]}
 const bow=(h,c,s)=>{for(const k of[-1,1]){K.p('band',k*s*.62,h+s*.30,0,Math.PI/2,0,k*.55,s*1.25,s*.9,s*.95,c,.9,0,0)}K.p('ball',0,h+s*.18,0,0,0,0,s*.62,s*.5,s*.62,c,.9,0,0)};
 function item(b,m,t){const p=b.p,k=p.kind,x=p.hx*2,y=p.hy*2,z=p.hz*2,sd=b.seed;K.on(m,sd);
  if(k==='gift'){const c=PAPERS[p.c%12];K.p('box',0,0,0,0,0,0,x,y,z,c,p.pat,.10,1);K.sd=sd;bow(p.hy,sd>.36?hx1:cream,p.hx*.62)}
  else if(k==='lamp'){const on=b.down?.55:1;K.p('box',0,0,0,0,0,0,x,y,z,AMBER,1.5*on,0,2,1);bow(p.hy,gold2,p.hx*.6)}
  else if(k==='pick'){K.p('box',0,0,0,0,0,0,1.12,1.12,1.12,PICKC[p.c],1.7,0,2,1);bow(.56,gold2,.36)}
  else if(k==='ice')K.p('box',0,0,0,0,0,0,x,y,z,D.ice,.35,.10,3);
  else if(k==='cane')K.p('box',0,0,0,0,0,0,x,y,z,D.red,1,0,4);
  else if(k==='gold'){K.p('box',0,0,0,0,0,0,x,y,z,hx('#ffae1a'),1.4,0,0);bow(p.hy,D.red,p.hx*.7)}
  else if(k==='bang'){K.p('box',0,0,0,0,0,0,x,y,z,D.red,0,0,11);K.p('pole',0,p.hy,0,0,0,.35,.05,.17,.05,D.cream,.1);const s=mm(m,tf(-.06,p.hy+.17,0));R.spr(s[3],s[7],s[11],.20+.05*Math.sin(t*23+sd*9),2.4,1.1,.3,1,2,t*5+sd*6);if(b.fuse!==undefined)R.spr(s[3],s[7]-.3,s[11],1.5,3,1.4,.5,.9,0)}
  else if(k==='orn'){K.p('ball',0,0,0,0,0,0,x,x,x,ORNS[p.c%6],0,0,5);K.p('cyl',0,p.hx*.92,0,0,0,0,p.hx*.5,p.hx*.26,p.hx*.5,gold2,1,0,0)}
  else if(k==='elf')elf(b,m,t)}
 const hx1=hx('#ffab22'),cream=hx('#f4e9d6'),gold2=hx('#ffb62e'),ink=[.012,.010,.016],pinkc=hx('#ff7f7f');
 function elf(b,m,t){const p=b.p,c=SUITS[p.hat%5],tr=[1,.92,.78],sk=SKIN[(b.i*7+p.hat)%5],sd=b.seed*20,sc=b.face===2||b.st==='gone'&&b.dt<.5,wind=b.st==='wind'?clamp(1-b.et/.95):0,fl=sc?Math.sin(t*26+sd):0,br=Math.sin(t*2.6+sd)*.012,sway=sc?0:Math.sin(t*1.9+sd)*.05;
  K.on(mm(m,tf(0,-.52,0,wind*-.18,0,sway)),b.seed);const Y=br;
  for(const s of[-1,1]){K.p('cap',s*.11,.10,0,0,0,0,.13,.16,.13,ink,.2);K.p('ball',s*.12,.055,.06,0,0,0,.19,.12,.30,ink,1);K.p('ball',s*.12,.10,.20,0,0,0,.09,.09,.09,gold2,1)}
  K.p('bell',0,.17,0,0,0,0,.56,.46,.48,c,.25);K.p('cyl',0,.17,0,0,0,0,.555,.055,.475,tr,.1);K.p('cyl',0,.33,0,0,0,0,.45,.06,.39,ink,.7);K.p('cube',0,.36,.20,0,0,0,.10,.085,.03,gold2,1);
  const arm=(s,h,f)=>{const a=[s*.17,.52+Y,.02],e=[s*(.36+h*.02),.36+h*.50+Y,.06+f];K.limb('cap',a,e,.13,c,.25);K.p('ball',e[0],e[1],e[2],0,0,0,.17,.17,.17,tr,.1)};
  if(sc){arm(-1,.75+fl*.35,.05);arm(1,.75-fl*.35,.05)}else{arm(-1,.02+Math.max(0,Math.sin(t*1.3+sd)-.8)*1.5,.12);arm(1,wind*.95,.10-wind*.22);if(wind>.05)K.p('ball',.38,.92*wind+.40+Y,-.08,0,0,0,.24*wind+.02,.24*wind+.02,.24*wind+.02,D.snow,0,0,6)}
  K.sub(tf(0,.78+Y,0,sc?-.15:wind*-.2,sc?fl*.2:Math.sin(t*.9+sd)*.25,0),K=>{K.p('ball',0,0,0,0,0,0,.52,.47,.47,sk,.15);for(const s of[-1,1]){K.p('cone',s*.24,-.01,-.01,0,0,-s*1.35,.13,.21,.07,sk,.15);const e=sc?.145:.115;K.p('ball',s*.105,.035,.205,0,0,0,e,e*1.25,.07,[1,1,1],1);K.p('ball',s*.10,.03,.235,0,0,0,e*.62,e*.85,.05,ink,1.4);K.p('ball',s*.115,.06,.262,0,0,0,.025,.025,.015,[2,2,2],1);K.p('ball',s*.17,-.055,.185,0,0,0,.09,.06,.05,pinkc,.1)}K.p('ball',0,-.015,.245,0,0,0,.085,.08,.09,[sk[0]*1.1,sk[1]*.75,sk[2]*.7],.4);
   if(sc)K.p('ball',0,-.125,.205,0,0,0,.115,.13,.06,ink,.3);else K.p('smile',0,-.085,.215,.15,0,0,.17,.12,.09,ink,.3);
   K.p('band',0,.115,0,-.12,0,0,.60,.32,.56,tr,.05,0,6);K.p('hat',0,.13,-.01,-.12,sd,0,.50,.62,.48,c,.25);const q=mm(tf(0,.13,-.01,-.12,sd,0,.50,.62,.48),tf(.215,.99,0));K.p('ball',q[3],q[7],q[11],0,0,0,.14,.14,.14,tr,0,0,6)})}
 function ball(x,y,z,r,sp,glow=0,look=0){K.on(tf(x,y,z,sp*1.1,sp*.7,0),.3);if(look)K.p('ball',0,0,0,0,0,0,r*2,r*2,r*2,ORNS[1],0,0,5);else{K.p('ball',0,0,0,0,0,0,r*2,r*1.96,r*2,D.snow,0,0,6,glow);if(r>.25)for(const[a,b,c,s]of[[.6,.5,.3,.7],[-.55,.3,.55,.75],[.1,-.6,.6,.7],[-.3,.65,-.4,.65],[.5,-.3,-.6,.7]])K.p('ball',a*r*.75,b*r*.75,c*r*.75,0,0,0,r*2*s*.72,r*2*s*.72,r*2*s*.72,D.snow,0,0,6)}}
 function stand(b,al,light){const s=b.s,m=pose(b,al);K.on(m,.2);const g=[.20+.9*light,.55+.25*light,1-.55*light];if(s.round){K.p('cyl',0,-TOP/2,0,0,0,0,s.hx*2,TOP-.10,s.hz*2,g,.55,.55+light*.5,3);K.p('cyl',0,TOP/2-.12,0,0,0,0,s.hx*2+.10,.12,s.hz*2+.10,D.snow,0,0,6)}else{K.p('box',0,-.05,0,0,0,0,s.hx*2,TOP-.02,s.hz*2,g,.55,.55+light*.5,3);K.p('box',0,TOP/2-.075,0,0,0,0,s.hx*2+.10,.15,s.hz*2+.10,D.snow,0,0,6)}}
 function snowman(x,z,k,t){K.on(tf(x,0,z,-.18*Math.sin(k*Math.PI),.35,0,.62),.4);K.p('ball',0,.42,0,0,0,0,.95,.86,.95,D.snow,0,0,6);K.p('ball',0,1.05,0,0,0,0,.68,.62,.68,D.snow,0,0,6);K.p('ball',0,1.52,0,0,0,0,.50,.47,.50,D.snow,0,0,6);K.p('cyl',0,1.70,0,.1,0,0,.62,.05,.62,ink,.8);K.p('cyl',0,1.72,0,.1,0,0,.40,.36,.40,ink,.8);K.p('cyl',0,1.74,0,.1,0,0,.42,.07,.42,D.red,.5);K.p('band',0,1.27,0,0,0,0,.62,.55,.62,D.red,.1);K.limb('cap',[.28,1.1,0],[.62,1.25+Math.sin(k*Math.PI)*.6,-.1],.06,D.dark,.1);K.limb('cap',[-.28,1.1,0],[-.62,1.35,.1],.06,D.dark,.1)}
 /* the big tree on the far shore: one ring of lights for every tower you bring down */
 function town(t,lit,fl){const x=5.2,z=-34,H=17;for(let i=0;i<12;i++){const k=i/12,r=(1-k)*4.6+.35,y=2.2+k*(H-3.2),n=Math.max(4,Math.round(11*(1-k)+3)),on=i<lit;for(let j=0;j<n;j++){const a=j/n*6.283+i*.7,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(pz<z-1.6)continue;const c=ORNS[(i+j)%5];if(on){const w=.75+.25*Math.sin(t*2+j*2.1+i);R.spr(px,y,pz,.62*(1+fl*.6),c[0]*2.6*w,c[1]*2.6*w,c[2]*2.6*w,1,0)}}}const s=lit>=12?1:.12;K.on(tf(x,H+.35,z,0,0,0,2.2),.1);K.p('star',0,0,0,0,0,0,1,1,1,[1.6,1.15,.4],1.8*s,0,8);if(lit>=12)R.spr(x,H+.35,z,6,1.5,1.1,.5,1,2,t*.2)}
 function scenery(){const F=Kit((...a)=>R.fix(...a)),r=rng(5);F.on(tf(),0);
  for(let i=0;i<34;i++){const a=(i/34-.5)*4.4+(r()-.5)*.1,d=88+r()*30,h=13+r()*17*(1-.45*Math.exp(-a*a*6)),w=30+r()*22;F.p('cone',Math.sin(a)*d,-1.2,-Math.cos(a)*d,0,r()*6,0,w,h,w,[.035,.055,.11],.2,0,10)}
  for(let i=0;i<150;i++){const a=(r()-.5)*4.2,d=35+r()*22,h=3+r()*4.6,x=Math.sin(a)*d,z=-Math.cos(a)*d;if(Math.hypot(x-5.2,z+34)<6.5||Math.abs(x+4.5)<5&&z>-42&&z<-30&&r()<.7)continue;pine(F,x,z,h,r()*6)}
  pine(F,5.2,-34,17,1,true);
  /* a few houses with their lights on */for(const[x,z,ro,s]of[[-6.4,-36,.3,1.5],[-3.0,-38.5,-.15,1.2],[-10.5,-37,.5,1.3],[12.5,-37,-.4,1.4],[17,-36,-.5,1.3],[-17,-33,.6,1.4],[-24,-27,.9,1.4],[24,-28,-.9,1.4]]){F.on(tf(x,0,z,0,ro,0,s),r());F.p('cube',0,1,0,0,0,0,3,2,2.4,[.10,.045,.03],.1);F.p('gable',0,1.95,0,0,0,0,3.5,1.7,3.1,D.snow,0,0,6);for(const u of[-.8,.8])F.p('cube',u,1.05,1.21,0,0,0,.62,.75,.04,[1,.55,.16],2.2,0,8);F.p('cube',0,.7,1.21,0,0,0,.55,1.3,.05,[.35,.03,.03],.1);F.p('cube',1.0,3.1,-.3,0,0,0,.4,1.3,.4,[.08,.03,.03],.1)}
  /* the snowy shore */for(let i=0;i<46;i++){const a=(i/46-.5)*4.4,d=31+r()*3;F.p('dome',Math.sin(a)*d,-.2,-Math.cos(a)*d,0,r()*6,0,9+r()*7,1.0+r()*1.6,7+r()*4,D.snow,0,0,9)}R.done()}
 function pine(F,x,z,h,ro,big){F.on(tf(x,0,z,0,ro,0),ro*.1);const n=big?7:4,g=[.012,.050,.036];F.p('pole',0,0,0,0,0,0,h*.05,h*.16,h*.05,[.05,.025,.015],.1);for(let i=0;i<n;i++){const k=i/n,w=h*.56*(1-k*.80);F.p('tier',0,h*(.10+k*.80),0,0,i*1.7,0,w,h*(big?.24:.38),w,g,.2,0,7)}}
 return{K,pose,item,elf,ball,stand,snowman,town,scenery}}
