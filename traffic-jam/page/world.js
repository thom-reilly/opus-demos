'use strict';
/* Everything that stands still: lamps, rails, sign gantries, a city, houses, trees and hills. Made up; no real place. */
const GANTRY=[250,910,1590];/* metres along the loop */
const WORLD=(()=>{const L={},R=rng(11);const put=(m,x,y,z,sx,sy,sz,col,mat,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);(L[m]=L[m]||[]).push(c*sx,0,-s*sz,x, 0,sy,0,y, s*sx,0,c*sz,z, col[0],col[1],col[2],mat)};
/* put something on the road's own axes: along s, across d */
const on=(m,s,d,y,sx,sy,sz,col,mat)=>{const[x,z,tx,tz]=LOOP.at(s,d);put(m,x,y,z,sx,sy,sz,col,mat,Math.atan2(tz,tx))};
const steel=[.20,.21,.22],warm=[1,.62,.27];
for(let s=LAMP/2;s<ROAD.L;s+=LAMP){on('pole',s,BARRIER,.8,.26,10.4,.26,steel,1);for(const e of[-1,1]){on('box',s,BARRIER+e*1.5,11.1,.10,.10,3,steel,1);on('box',s,BARRIER+e*3.0,11.06,.34,.16,.95,steel,1);on('box',s,BARRIER+e*3.0,10.96,.26,.05,.8,warm,3)}}
for(let s=0;s<ROAD.L;s+=4)for(const d of[OUTER+.62,INNER-.62])on('box',s,d,.36,.12,.8,.10,steel,1);
for(const s of GANTRY){for(const d of[BARRIER,OUTER+1.5])on('box',s,d,3.9,.42,7.8,.42,steel,1);for(const y of[6.0,7.5]){on('box',s,(BARRIER+OUTER+1.5)/2,y,.16,.16,OUTER+1.5-BARRIER,steel,1)}for(let d=BARRIER;d<OUTER+1;d+=1.5)on('box',s,d+.7,6.75,.08,1.5,.08,steel,1);on('box',s-.42,1.2,6.95,.5,2.7,10.6,[.02,.02,.022],1);on('box',s-.42,-5.5,6.9,.12,2.5,2.4,[.02,.02,.022],1)}
const inCity=(x,z)=>{const a=Math.atan2(-z,x);return a>.75&&a<2.45};
/* city blocks */
const cx=30,cz=-560;for(let i=-13;i<=13;i++)for(let j=-9;j<=9;j++){const x=cx+i*44+(R()-.5)*6,z=cz+j*44+(R()-.5)*6,o=LOOP.off(x,z);if(o<58)continue;const r=Math.hypot(x-cx,(z-cz)*1.15);if(R()<sstep(190,560,r)*.75)continue;const n=R()<.35?2:1;for(let k=0;k<n;k++){const core=Math.exp(-r*r/(2*150*150));let h=9+R()*16+core*(35+Math.pow(R(),1.7)*150);if(o<100)h=Math.min(h,26+R()*16);const w=n>1?15:20+R()*12,d=20+R()*13,px=x+(n>1?(k-.5)*18:0),g=groundY(px,z);const t=R(),col=t<.3?[.30,.27,.24]:t<.55?[.17,.20,.24]:t<.8?[.24,.24,.25]:[.33,.22,.17];const mat=h>60&&R()<.55?10:6;put('box',px,g+h/2-1,z,w,h+2,d,col,mat);
 if(h>70&&R()<.7){const q=.72,h2=h*.18;put('box',px,g+h+h2/2,z,w*q,h2,d*q,col,mat);h+=h2}if(h>95){put('pole',px,g+h,z,1.1,24,1.1,steel,1);put('bulb',px,g+h+24,z,1.5,1.5,1.5,[1,.05,.03],11)}else put('box',px+(R()-.5)*w*.4,g+h+1.4,z+(R()-.5)*d*.4,4+R()*4,3,4+R()*3,[.2,.2,.2],1)}}
/* houses on the other shores */
for(let i=0;i<620;i++){const a=R()*6.283,o=48+Math.pow(R(),1.25)*430,r=LOOP.radius(a)+o,x=Math.cos(a)*r,z=-Math.sin(a)*r;if(inCity(x,z)&&R()<.93)continue;const g=groundY(x,z),y=a+(R()<.5?0:1.57)+(R()-.5)*.2,w=11+R()*5,d=8+R()*2,h=R()<.5?3.4:6,q=R(),col=q<.35?[.52,.50,.46]:q<.6?[.30,.33,.36]:q<.8?[.42,.34,.26]:[.36,.17,.12];put('box',x,g+h/2-.6,z,w,h+1.2,d,col,8,y);put('roof',x,g+h,z,w+1,3+R()*2,d+1,[.085,.075,.075],9,y);if(R()<.4)put('box',x+Math.cos(y)*w*.3,g+h+2.2,z+Math.sin(y)*w*.3,.9,3,.9,[.3,.16,.12],2,y)}
/* trees, thick near the road and thinner in the city */
for(let i=0;i<2300;i++){const a=R()*6.283,o=i<620?-28.6-R()*2.4:OUTER+8+Math.pow(R(),1.7)*560,r=LOOP.radius(a)+o,x=Math.cos(a)*r,z=-Math.sin(a)*r;if(i<620&&vnoise(a*9,3)<.50)continue;if(inCity(x,z)&&o>40&&R()<.75)continue;const g=groundY(x,z),p=R()<.32,h=i<620?3+R()*3.5:p?9+R()*9:6+R()*8,w=h*(.85+R()*.4),k=.75+R()*.5;put(p&&i>620?'pine':'tree',x,g-.2,z,w,h,w,p?[.030*k,.055*k,.034*k]:[.052*k,.070*k,.026*k],7,R()*6.28)}
/* a small island with a light on it */
{const ix=-26,iz=36;for(let i=0;i<46;i++){const a=R()*6.28,r=Math.sqrt(R())*24,h=5+R()*7;put(R()<.4?'pine':'tree',ix+Math.cos(a)*r,-.4,iz+Math.sin(a)*r*.7,h*.9,h,h*.9,[.045,.065,.028],7,R()*6)}put('pole',ix+27,-.6,iz-4,2.6,11,2.6,[.72,.70,.66],2);put('cyl',ix+27,10.9,iz-4,2.2,1.5,2.2,[1,.86,.55],3);put('cyl',ix+27,12,iz-4,2.6,.6,2.6,[.4,.06,.05],1)}
return{L,isle:[-26,36]}})();
