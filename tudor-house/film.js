// shots, light and camera
let T,SH,LV;
const sstep=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function setup(){T=SC.T;SH=SC.S;LV=SC.levels;const F1=LV.FF1,Z1=LV.ZP1,F2=LV.FF2,Z2=LV.ZP2;
 const R=[[.4,.3,18.3,15.2],[3.9,-3.6,19.6,.3],[18.4,.3,25.8,15.2],[25.9,.3,39.7,15.2],[.3,15.2,13.8,29.7],[13.9,15.2,28.8,29.7],[28.9,15.2,39.7,22.2],[28.9,22.2,39.7,29.7]],R2=[[.3,.3,18.1,15.2],[3.9,-3.6,19.6,.3],[18.2,.3,22.1,15.2],[22.2,.3,29.3,15.2],[29.4,.3,39.7,15.2],[.3,15.2,39.7,18.6],[.3,18.7,13.8,29.7],[13.9,18.7,25.8,29.7],[25.9,18.7,39.7,29.7]];
 const A=[],Bb=[];for(const r of R){A.push(r[0],r[1],F1-.1,0);Bb.push(r[2],r[3],Z1+.1,0)}for(const r of R2){A.push(r[0],r[1],F2-.1,0);Bb.push(r[2],r[3],Z2+.1,0)}A.push(.5,.5,-7.2,0);Bb.push(39.5,29.6,1.9,0);Q.rA=new Float32Array(A);Q.rB=new Float32Array(Bb);
 const l=[[21.2,-6.7,F1+6.4,1.3],[26.8,-6.7,F1+6.4,1.3],[40.75,2.7,7,1.2],[51,2.7,7,1.2],[61.3,2.7,7,1.2]];const wp=f=>{const a=1-f,P=[[24,-11.5],[24,-22],[30,-24],[41,-22]];return[0,1].map(i=>0)};
 for(let i=0;i<6;i++){const f=(i+.5)/6,a=1-f;const p=[0,1].map(k=>a**3*[41,-22][k]+3*a*a*f*[30,-24][k]+3*a*f*f*[24,-22][k]+f**3*[24,-11.5][k]);l.push([p[0]+(i%2?-2.6:2.6)*(i%2?1:1),p[1],1.7,.55])}l.push([33,-4.5,1,.5]);Q.lan=new Float32Array(l.flat())}
function light(az,el){// az degrees from +x counter clockwise, el degrees
 const a=az*Math.PI/180,e=el*Math.PI/180,sun=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)];const k=Math.max(0,Math.min(1,(el+2)/40)),d=Math.pow(k,.55);
 const scol=el<-1?[0,0,0]:mix([9,3.4,1.0],[21,18.6,15.6],d);const up=Math.max(0,Math.min(1,(el+7)/14));
 {const q=sstep((el+1.5)/5.5);for(let i=0;i<3;i++)scol[i]*=q}return{sun,scol,zen:mix(mix([.030,.055,.15],[.10,.17,.38],up),[.20,.42,1.0],d),hor:mix(mix([.27,.19,.22],[1.0,.52,.30],up),[.95,1.15,1.40],d)}}
// key framed camera: list of [u, eye, target, fov]
function camK(K,ap){return u=>{let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const a=K[i],b=K[i+1],f=sstep((u-a[0])/(b[0]-a[0]));return{e:mix(a[1],b[1],f),c:mix(a[2],b[2],f),f:mix(a[3],b[3],f),ap:ap?ap[0]:0,fd:ap?ap[1]:0}}}
const orb=(cx,cy,r,a,z)=>[cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180),z];
const V=(a,b,f0=38,f1=f0)=>camK([[0,a[0],a[1],f0],[1,b[0],b[1],f1]]);
const SHOT={
 intro:{cam:u=>u<.46?{e:mix([-34,-62,17],[-22,-58,12],u/.46),c:[22,6,13],f:38}:{e:mix([-46,-70,34],[-38,-66,38],(u-.46)/.54),c:[22,4,2],f:40},sun:[215,16,230,20]},
 site:{cam:V([orb(22,6,88,232,34),[22,6,0]],[orb(22,6,80,246,42),[22,8,-1]]),sun:[300,38,262,48]},
 dig:{cam:V([orb(24,8,78,238,40),[24,10,-3]],[orb(24,10,66,262,46),[24,12,-4]]),sun:[300,34,250,50]},
 footings:{cam:V([orb(18,8,58,236,34),[18,10,-7]],[orb(20,8,50,262,30),[20,12,-7]]),sun:[305,40,250,52]},
 fwalls:{cam:V([orb(20,8,62,232,30),[19,10,-4]],[orb(20,8,56,266,26),[20,12,-4]]),sun:[300,36,245,50]},
 drain:{cam:V([[-17,-17,8],[2,1,-4.6]],[[-7.5,-10.5,2.6],[2.2,-1.5,-6.4]],42,40),sun:[255,42,235,46]},
 slab:{cam:V([orb(20,14,46,240,28),[20,15,-7]],[orb(20,14,40,268,30),[20,16,-7]],42),sun:[290,48,250,54]},
 floor1:{cam:V([orb(20,12,58,234,22),[20,13,0]],[orb(20,12,52,262,24),[20,14,0]]),sun:[300,36,245,48]},
 backfill:{cam:V([orb(20,10,72,216,22),[16,10,0]],[orb(20,10,66,228,20),[16,10,0]]),sun:[290,34,250,42]},
 walls1:{cam:V([orb(20,12,60,232,24),[20,12,5]],[orb(20,12,54,266,20),[21,12,5]]),sun:[298,32,238,44]},
 floor2:{cam:V([orb(21,12,66,226,26),[21,12,11]],[orb(21,12,62,252,28),[21,12,12]]),sun:[300,34,245,44]},
 roof:{cam:V([orb(22,12,86,238,38),[23,12,16]],[orb(22,12,80,272,42),[24,12,17]]),sun:[300,34,240,42]},
 sheath:{cam:V([orb(24,10,78,228,20),[24,10,14]],[orb(24,10,74,254,24),[24,10,15]]),sun:[298,34,245,42]},
 chimney:{cam:V([[-38,-18,16],[0,9,16]],[[-32,-22,30],[2,10,22]],40),sun:[240,32,226,36]},
 roofing:{cam:V([[-6,-46,40],[18,4,24]],[[46,-42,42],[21,6,25]],36),sun:[300,42,240,44]},
 windows:{cam:V([orb(24,2,66,238,12),[24,4,12]],[orb(24,2,58,272,11),[25,4,12]]),sun:[300,30,245,36]},
 rough:{cam:camK([[0,[20,-62,16],[20,10,10],36],[.12,[20,-60,16],[20,10,10],36],[.30,[31,-15,9.5],[27.6,14,7.6],42],[.40,[31,-14,12],[27.4,14,11],42],[.56,[24,-17,2.6],[20,15,-.6],46],[.66,[19,-17,2.4],[17,15,-.4],46],[.82,[11,-17,10],[12.5,14,8.4],44],[1,[17,-50,14],[19,12,10],36]]),sun:[285,30,262,34],cut:[.0,.14,.99,1.2]},
 insul:{cam:V([[10,-50,17],[16,12,11]],[[28,-48,19],[23,12,12]],36),sun:[285,30,262,34],cut:[-1,-.5,2,3]},
 drywall:{cam:V([[30,-48,14],[24,12,10]],[[14,-46,12],[18,12,10]],36),sun:[285,30,262,34],cut:[-1,-.5,.88,1.]},
 brick:{cam:V([[-24,-40,9],[12,0,6]],[[8,-38,8],[19,0,7]],38),sun:[235,30,250,38]},
 stucco:{cam:V([[-14,-48,16],[15,0,15]],[[14,-52,17],[20,0,15]],38),sun:[238,30,255,38]},
 interior:{cam:camK([[0,[16,-48,13],[19,12,10],36],[.45,[24,-44,12],[23,12,9.4],36],[1,[20,-43,13],[20,12,10],37]]),sun:[285,28,255,30],cut:[.0,.1,2,3],room:1.},
 grounds:{cam:V([orb(28,-4,94,232,36),[27,-2,6]],[orb(28,-4,88,256,28),[27,-2,8]]),sun:[232,26,248,32]},
 final:{cam:V([[62,-54,10],[30,2,11]],[[50,-58,8],[27,2,12]],36),sun:[225,18,232,20]},
 hero:{cam:camK([[0,[-30,-64,11],[20,2,14],36],[.33,[24,-72,14],[24,4,14],36],[.66,[78,-52,24],[26,6,13],36],[1,[42,-78,15],[25,4,14],34]]),sun:[222,17,205,-6]}
};
const ORDER=Object.keys(SHOT);
function shotAt(t){for(const n of ORDER){const s=SH[n];if(t>=s[0]&&t<s[1])return n}return'hero'}
function state(t){const n=shotAt(t),s=SH[n],u=(t-s[0])/(s[1]-s[0]),D=SHOT[n];let az=D.sun[0]+(D.sun[2]-D.sun[0])*u,el=D.sun[1]+(D.sun[3]-D.sun[1])*u;
 if(n=='hero'){el=17-21.8*sstep((u-.30)/.42)}
 const L=light(az,el);const p=t/SC.total;let season=Math.max(0,Math.min(1,(t-SH.dig[0])/(SH.final[0]-SH.dig[0])*1.0));if(n=='intro'&&u<.46)season=1;
 let ycut=-1e3,roofy=-1e3,pit=0,room=0;if(D.cut){const c=D.cut,f=sstep((u-c[0])/(c[1]-c[0]))*(1-sstep((u-c[2])/(c[3]-c[2])));ycut=f>=.999?.9:-7+7.9*f;roofy=f<=0?-1e3:-12+ (n=='insul'?34:27.2)*f;pit=f;room=f*(n=='rough'?1.15:.7)}
 if(D.room)room=.55+.45*sstep((u-.62)/.2);
 const dusk=n=='hero'?sstep((u-.42)/.2):0;if(n=='hero'||n=='final'||n=='grounds')room=n=='hero'?.10+.9*dusk:.10;if(n=='intro'&&u<.46)room=.25;
 const day=Math.max(.0,Math.min(1,(el+6)/20));const b=L.scol.map((c,i)=>c*.030*[1,.93,.8][i]+L.zen[i]*.16);
 const ex=n=='hero'?mix(.62,3.6,sstep((6-el)/12)):mix(.80,.60,sstep((el-12)/30));
 const focus=n=='rough'?sstep((u-.12)/.1)*(1-sstep((u-.93)/.07)):0;return{...L,focus,season,ycut,roofy,pit,room,roomC:[2.0,1.32,.74].map((x,i)=>D.cut?[1.35,1.2,1.0][i]*1.5:x*1.1),dusk,night:sstep((-1-el)/5),bounce:b,sky:1.0,cloud:.55,expo:ex*(D.cut?1.25:1),nograss:false,fade:1,name:n,u,el}}
function camera(t){const n=shotAt(t),s=SH[n];return SHOT[n].cam(Math.max(0,Math.min(1,(t-s[0])/(s[1]-s[0]))))}
// intro first half shows the finished house: remap build clock
function clock(t){const s=SH.intro;if(t<s[0]+(s[1]-s[0])*.46)return SC.total-20+t;return t}
function go(t,ns,fps=24){const s0=SH[shotAt(t)][0];if(s0>0)t=Math.max(t,Math.ceil(s0*48-1e-6)/48+.3/fps+1e-4);const S=state(t),off=clock(t)-t;const s_=SH[shotAt(t)];return frame(t+off,x=>camera(Math.max(s_[0],Math.min(s_[1]-1e-4,x-off))),_=>S,ns,.6,fps)}
