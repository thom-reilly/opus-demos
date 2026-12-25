'use strict';
/* The five landings. sun: height and direction in degrees. sea: how tall the waves are, in metres. cloud: how much sky is covered, bottom, top. */
const MISSIONS=[
{key:'calm',cushion:0.8,name:'First try',line:'Calm sea, clear morning, a little extra fuel.',h:3600,v:222,x:-110,vx:3,fuel:3970,wind:2,gust:.4,sea:.55,cloud:[.46,950,1450],sun:[17,205],seed:1},
{key:'wind',cushion:0.84,name:'Crosswind',line:'The wind pushes you sideways the whole way down.',h:3800,v:226,x:330,vx:-6,fuel:3900,wind:10,gust:4,sea:1.5,cloud:[.53,850,1400],sun:[38,140],seed:2},
{key:'night',cushion:0.86,name:'Night',line:'You can’t see much until you light the engine.',h:3600,v:222,x:-330,vx:0,fuel:3800,wind:5,gust:2,sea:1.0,cloud:[.42,1000,1450],sun:[-18,200],moon:[34,240],night:1,seed:3},
{key:'storm',cushion:0.86,name:'Storm',line:'The ship is moving too. Land when it’s coming up slowly.',h:3700,v:224,x:-340,vx:6,fuel:3900,wind:12,gust:6,sea:4.2,cloud:[.93,520,1500],sun:[24,150],storm:1,wet:1,seed:4},
{key:'three',cushion:0.78,name:'Three engines',line:'Three times the push, so you wait three times longer. The whole burn takes about four seconds.',h:3600,v:224,x:-140,vx:0,fuel:3300,wind:4,gust:1.5,sea:.9,cloud:[.43,950,1450],sun:[4.5,196],engines:3,seed:5}];
/* waves for a sea with the given height; the same list moves the ship and the water on screen. size: metres before the pattern repeats */
function makeWaves(H,size,n,kmin,kmax,seed,dir=.6){const R=rng(seed),o=[];const kp=H>3?.055:H>1.2?.075:.10;let e=0;for(let i=0;i<n;i++){const f=(i+R())/n,k0=kmin*Math.pow(kmax/kmin,f),a=dir+(R()+R()+R()-1.5)*1.35;const u=2*Math.PI/size,kx=Math.round(Math.cos(a)*k0/u)*u,kz=Math.round(Math.sin(a)*k0/u)*u,k=Math.hypot(kx,kz);if(k<1e-6)continue;const s=Math.exp(-1.25*Math.pow(kp/k,2))*Math.pow(k,-1.5)*Math.pow(k0*Math.log(kmax/kmin)/n,.5);o.push([kx,kz,s,R()*6.2832,Math.sqrt(9.81*k)]);e+=s*s/2}const g=H/4/Math.sqrt(e);for(const w of o)w[2]*=g;return o}
for(const m of MISSIONS)m.waves=makeWaves(m.sea,512,48,.0125,.55,m.seed*7+1);
