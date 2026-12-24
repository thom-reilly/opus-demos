'use strict';
/* The city around the site. Avenues run north-south every 230 m, streets every 80 m, like Manhattan. All of it is invented. */
const CITY=(()=>{const R=rng(20261223),B=[],trees=[],tanks=[];
const PAL={0:[[.33,.17,.12],[.40,.25,.18],[.29,.18,.14],[.46,.36,.27],[.37,.20,.15]],1:[[.52,.47,.39],[.46,.43,.38],[.56,.52,.45],[.42,.38,.33]],2:[[.10,.12,.14],[.16,.17,.18],[.09,.10,.11],[.22,.2,.17]],3:[[.42,.42,.41],[.52,.50,.47],[.24,.24,.25]],4:[[.45,.40,.35],[.50,.48,.46],[.38,.30,.25]],5:[[.48,.45,.40],[.20,.18,.16],[.36,.33,.29]]};
const box=(x,y,z,sx,sy,sz,st,seed,col)=>B.push(x,y,z,st,sx,sy,sz,seed,...col,0);
function tower(x,z,w,d,h){let st=h>120?[2,2,5,1,3,2][R()*6|0]:h>55?[0,1,2,3,4,5,1][R()*7|0]:[0,0,0,1,4,3][R()*6|0];const seed=R(),p=PAL[st],kk=.82+R()*.32,c=p[R()*p.length|0].map(v=>v*kk);w-=.6;d-=.6;let y=0,a=w,b=d;
 if(h>70&&(st===1||st===0||R()<.55)){const ph=mix(14,h*.42,R());box(x,ph/2,z,a,ph,b,st,seed,c);y=ph;a*=mix(.62,.9,R());b*=mix(.62,.9,R());if(st===1&&h>120){const m=y+(h-y)*.62;box(x,(y+m)/2,z,a,m-y,b,st,seed,c);y=m;a*=.72;b*=.72}}
 if(h-y>3)box(x,(y+h)/2,z,a,h-y,b,st,seed,c);
 const rc=c.map(v=>v*.7);if(a>9&&b>9){box(x+(R()-.5)*a*.3,h+2,z+(R()-.5)*b*.3,a*mix(.25,.5,R()),4+R()*3,b*mix(.25,.5,R()),6,seed,rc);if(st<2&&h<110&&R()<.7&&!(x>-60&&z>20&&Math.hypot(x,z)<130))tanks.push([x+(R()-.5)*a*.6,h,z+(R()-.5)*b*.6]);for(let i=0;i<2;i++)if(R()<.6)box(x+(R()-.5)*a*.75,h+.9,z+(R()-.5)*b*.75,2+R()*3,1.8,2+R()*3,6,seed,[.35,.35,.35])}
 if(h>150&&R()<.55){const s=18+R()*36;box(x,h+s/2+4,z,1.1,s,1.1,6,seed,[.3,.3,.32]);box(x,h+s+4.4,z,1.3,1,1.3,8,seed,[1,.08,.04])}}
const hAt=(x,z)=>{const m=Math.exp(-(((x+90)/620)**2+((z-120)/780)**2)),dt=Math.exp(-(((x+150)/420)**2+((z-2350)/480)**2));return 26+185*m+190*dt};
for(let k=-5;k<=4;k++){const bx0=66+230*k-230+0,x0=bx0,x1=x0+200;/* block between avenues */
 for(let j=-46;j<=36;j++){const z0=80*j-30,z1=z0+60,cx=(x0+x1)/2,cz=80*j;if(x1>1170||x0<-1290)continue;if(x0<36&&x1>-394&&cz<-968&&cz>-2552)continue;
  const site=x0<0&&x1>0&&j===0;
  let x=x0;const end=site?-37.5:x1;while(x<end-8){let w=Math.min(18+R()*R()*52,end-x);if(end-x-w<14)w=end-x;const full=R()<.36||w>44;const parts=full?[[cz,60]]:[[cz-15.2,29.4],[cz+15.2,29.4]];
   for(const[pz,d]of parts){const px=x+w/2;let h=hAt(px,pz)*mix(.35,1.25,R()*R()*.6+R()*.4);if(w<24&&h>110)h=60+R()*50;h=Math.max(14,h);
    const dist=Math.hypot(px,pz);if(dist<420){const cap=px>-70&&pz>-20?mix(11,105,clamp((dist-45)/340)):mix(62,185,clamp((dist-40)/330));h=Math.min(h,cap*mix(.7,1.05,R()))}
    tower(px,pz,w,d,h)}
   x+=w}
  for(let i=0;i<9;i++){if(R()<.55&&Math.abs(cz)<700&&!(site&&i>4)){trees.push([x0+10+i*22+R()*4,cz+(R()<.5?-32.2:32.2),.75+R()*.4])}}}}
/* park */for(let i=0;i<2600;i++){const x=-388+R()*418,z=-975-R()*1570;trees.push([x,z,1.2+R()*1.1])}
/* far shores */for(let i=0;i<5200;i++){const e=R()<.55,x=e?1780+R()*R()*3600:-2330-R()*R()*3300,z=-4200+R()*8400;const near=e?Math.exp(-(((x-1850)/260)**2))*Math.exp(-(((z-200)/700)**2)):Math.exp(-(((x+2420)/220)**2))*Math.exp(-(((z-1500)/600)**2));const h=7+R()*12+(R()<.35?near*150*R():0);const st=h>45?2+(R()*2|0):R()<.6?0:4;box(x,h/2,z,14+R()*30,h,12+R()*24,st,R(),PAL[st][R()*PAL[st].length|0])}
/* suspension bridge over the east river */
const P=[];{const z=560,c=[.23,.25,.28],a=1180,b=1750,t1=a+110,t2=b-110,top=98,dk=42;P.push(['box',V(a-260,dk*.55,z),V(a,dk,z),26,2.5,c],['box',V(a,dk,z),V(b,dk,z),26,2.6,c],['box',V(b,dk,z),V(b+260,dk*.5,z),26,2.5,c]);
 for(const t of[t1,t2])for(const s of[-12,12]){P.push(['box',V(t,0,z+s),V(t,top,z+s),6,5,[.36,.33,.29]]);}for(const t of[t1,t2])for(const y of[dk+18,top-4])P.push(['box',V(t,y,z-14),V(t,y,z+14),5,6,[.36,.33,.29]]);
 const cab=x=>x<t1?mix(dk,top,Math.pow(clamp((x-a+30)/(t1-a+30)),1.4)):x>t2?mix(dk,top,Math.pow(clamp((b+30-x)/(b+30-t2)),1.4)):dk+5+(top-dk-5)*Math.pow(Math.abs((x-(t1+t2)/2)/((t2-t1)/2)),2);
 for(let x=a-20;x<b+20;x+=14)for(const s of[-12,12]){P.push(['box',V(x,cab(x),z+s),V(x+14,cab(x+14),z+s),.9,.9,[.3,.32,.35]]);if(cab(x)>dk+3)P.push(['box',V(x,dk,z+s),V(x,cab(x),z+s),.22,.22,[.3,.32,.35]]);P.push(['lamp',V(x,cab(x)+.8,z+s),V(x+.8,cab(x)+.8,z+s),.8,.8,[1,.8,.55]])}}
/* cars: every green light moves a street's cars exactly one block, so nobody ever stops inside a crossing */
const cars=[];{const col=()=>{const r=R();return r<.24?[.85,.52,.02]:r<.45?[.02,.02,.025]:r<.62?[.5,.5,.52]:r<.78?[.62,.62,.6]:r<.88?[.05,.09,.2]:r<.94?[.3,.03,.03]:[.12,.14,.13]};
 for(let k=-5;k<=4;k++){const ax=51+230*k;if(ax<-1290||ax>1160)continue;const dir=k&1?1:-1;for(const l of[-7.4,-3.6,.2,4,7.8])for(let j=-22;j<=19;j++)for(const s of[-19,-10,-1,8,17])if(R()<(Math.abs(ax)<400?.52:.3)){cars.push({av:1,x:ax+l*.98,z:80*j+s+R()*1.5,d:dir,c:col(),bus:false,o:R()})}}
 for(let j=-16;j<=18;j++){const sz=80*j+40;const dir=j&1?1:-1;for(let k=-4;k<=3;k++)for(let s=-88;s<=88;s+=9.5)if(R()<.24)cars.push({av:0,x:51+115+230*k+s,z:sz+(R()<.75?1.6:-1.7)*1,d:dir,c:col(),o:R()})}}
return{B:new Float32Array(B),n:B.length/12,trees,tanks,bridge:P,cars}})();
