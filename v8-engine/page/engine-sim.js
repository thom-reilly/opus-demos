/* engine-sim.js : live physics and sound of the 5.7 L cross-plane V8.   Classic script, no dependencies. Also loads in Node.
================================================================================================================
GLOBALS (browser: window.*, Node: module.exports.*)      EngineSim   makeEngine   ENGINE_SIM_FIRE   ENGINE_SIM_TDC

--- const eng = makeEngine({ onState, onCycle?, audioContext?, controls? })         starts its own Worker at once (engine at rest, "off")
  eng.set(control, value)     controls (all may be changed at any moment, values are clamped, rubbish is ignored):
      'ignition'  0/1         ignition switch
      'starter'   0/1         starter motor held in (over-running clutch: harmless when the engine runs)
      'throttle'  0..1        pedal; the plates follow with a small lag (state.throttle = where they really are)
      'load'      0..1        water-brake dyno, torque ~ load * speed^2. Full throttle + load 1 holds ~1800 rpm, .1 holds ~5000
      'dyno'      0 or rpm    speed-holding dyno (absorbs only, cannot drive the engine). 0 = off
      'kill'      [cyl, 0/1]  pull (1) or refit (0) the plug wire of cylinder 1..8. Also accepts an array of 8 flags
      'timeScale' 0..1        1 = real time, .0005 = 1/2000, 0 = frozen. Glides there in ~0.15 s
      'warmRate'  1..500      warm-up speed multiplier (default 8).   'coolant' degC sets the temperature directly (20 = cold, 88 = warm)
      'volume'    0..1        sound volume (default .8).              'mech' 0..2  mechanical noise share (default 1)
  eng.start()                 turn the key: ignition on, starter in until it catches by itself, then let go (gives up after 8 simulated s)
  eng.stop()                  ignition off; the engine coasts down and rocks to rest
  eng.reset()                 back to rest, cold
  eng.enableSound(ctx)        call from a user gesture. Returns a promise of 'worklet' or 'fallback'.  ctx optional if audioContext was given
  eng.disableSound()
  eng.output                  AudioNode the sound comes out of (null until enabled); connected to ctx.destination; tap it for an analyser
  eng.destroy()               ends the worker and the sound
  eng.state                   newest raw snapshot
  eng.sample(tMs?)            interpolated snapshot for drawing. tMs = performance.now() clock (default now). It is drawn eng.delay ms
                              (default 24) in the past so there are always two snapshots to blend. USE THIS IN requestAnimationFrame.
                              Returns the same object every time (do not keep it).  null before the first snapshot
  eng.cycle                   last complete 720 degree cycle (see CYCLE), refreshed at most 15 times a second
  eng.cycleAt(c, phi)         {p,T,burn,mi,me,V} of cylinder c at engine angle phi, looked up in eng.cycle (null before the first one).
                              At speed the per-frame values jump about (the crank turns 500 deg per frame): use this for a stroboscopic look

--- SNAPSHOT (onState gets one about every 8 ms of wall time, at every time scale; between solver steps values are interpolated)
  t            wall time, ms since the epoch (performance.timeOrigin + performance.now(), same clock in page and worker)
  simTime      simulated seconds
  phi          crank angle 0..720, 0 = cylinder 1 at firing top dead centre (same phi as layout.py)
  phiTotal     same angle, unwrapped (continuous, can also run backwards a little when the engine rocks to rest)
  rpm          instantaneous crank speed;  rpmAvg: smoothed for a gauge
  state        'off' | 'cranking' | 'running' | 'stalled'
  ignition, starter (0/1, starter really engaged), timeScale (current), sound 'off'|'on'
  throttle     0..1 real plate opening;   choke 0..1 (1 = closed, cold)
  map          [bar, bar] absolute pressure in the two planes of the intake (plane 0 feeds cyl 1,4,6,7; plane 1 feeds 8,3,5,2)
  torque       N m at the flywheel averaged over the last cycle;  power kW;  hp;  loadTorque N m taken by the dyno
  torqueNow    instantaneous crank torque N m (gas + inertia - friction), pulses with every firing
  airFlow g/s, fuelFlow g/s, afr (air:fuel at the carburettor), advance (spark, crank deg before TDC), volEff
  coolant degC, oilTemp degC, oilPressure bar, exhaustT [K left bank, K right bank]
  Per cylinder, Float32Array(8), index = cylinder number - 1:
    p bar absolute | T gas temperature K | burn fraction of this charge burned, 0..1 (0 before the spark, stays 1 until the exhaust valve opens,
    then 0) | flame flame-front radius mm from the plug (0 = none) | mi intake valve flow g/s (+ into the cylinder) | me exhaust valve
    flow g/s (+ out) | lift: use layout curves via EngineSim.lift(kind,c,phi) mm
    sparkAge crank degrees since this cylinder's last spark (999 = long ago) | misfire 1 if the last charge did not burn | peak bar, last cycle
  events       array of what happened since the previous snapshot: {type:'spark'|'evo'|'evc'|'ivo'|'ivc'|'fire'|'misfire'|'pop', c, phi, simTime, t}
               (pop = afterfire in the exhaust, c = cylinder that lit it; list capped at 64)
               'fire' (type, too) = the flame of cylinder c has caught (12 % burned)
--- CYCLE      At slow time scales this is the rolling last 720 degrees (head = engine phi of the newest sample) so charts draw live.
               {n:360, step:2, id, rpm, phi0:0, head, p, T, burn, mi, me: Float32Array(8*360) indexed [ (c-1)*360 + floor(phi/2) ] in ENGINE phi,
                V: Float32Array(8*360) litres, imep: Float32Array(8) bar, peak, torque: Float32Array(360) total crank torque}
               For a cylinder-1-style plot shift by ENGINE_SIM_TDC[c].

--- new EngineSim({seed}) : the bare simulation (Node or same thread)
  sim.set(control,value)  sim.start()  sim.stop()  sim.reset()   sim.advance(simSeconds)   sim.snapshot() -> SNAPSHOT   sim.lastCycle() -> CYCLE
  EngineSim.lift(kind 'I'|'E', c, phi) valve lift mm;  EngineSim.volume(c, phi) litres;  sim.FS solver steps per simulated second (48000)
================================================================================================================ */
(function(root){
'use strict';
/* Everything lives in one self-contained factory so that its own source text can be turned into the Worker. */
function engineSimFactory(){
'use strict';
// ---------------------------------------------------------------- geometry, straight from geo/layout.py (SI below)
var PI=Math.PI, D2R=PI/180, FS=48000, DT=1/FS;
var BORE=.1016, STROKE=.0884, CR=STROKE/2, ROD=.1448, AP=PI*BORE*BORE/4, VD=AP*STROKE, CRATIO=9.5, VC=VD/(CRATIO-1);
var FIRE=[1,8,4,3,6,5,7,2], TDC=[0,0,0,0,0,0,0,0,0]; FIRE.forEach(function(c,i){TDC[c]=i*90;});
var IN_D=.0493, EX_D=.0381, IN_CENTER=108, EX_CENTER=112, DUR_IN=272, DUR_EX=278, LL_IN=7.1, LL_EX=7.4, RR=1.5;
var PLANE=[0,1,1,0,1,0,0,1];      // cyl 1,4,6,7 -> 0 ; 2,3,5,8 -> 1
function lobe(t,k){ var w=(k==='I'?DUR_IN:DUR_EX)/2, L=k==='I'?LL_IN:LL_EX; t=Math.abs((((t+360)%720)+720)%720-360); var q=1-(t/w)*(t/w); return q<=0?0:L*Math.pow(q,2.6)*(1+.55*(t/w)*(t/w)); }
function lift(kind,c,phi){ return RR*lobe(phi-(TDC[c]+360+(kind==='I'?IN_CENTER:-EX_CENTER)),kind); }
function volume(c,phi){ var a=(phi-TDC[c])*D2R,s=CR*Math.sin(a); return (VC+AP*(CR+ROD-CR*Math.cos(a)-Math.sqrt(ROD*ROD-s*s)))*1000; }
// effective valve areas (m2) against local angle, half degree table; curtain area with a flow coefficient that fades, capped by throat/port
var CDA_I=new Float64Array(1442), CDA_E=new Float64Array(1442);
(function(){ for(var i=0;i<1442;i++){ var a=i/2, li=RR*lobe(a-(360+IN_CENTER),'I')/1000, le=RR*lobe(a-(360-EX_CENTER),'E')/1000;
  var ci=PI*IN_D*li*(.70-.10*li/(IN_D*.25)), ce=PI*EX_D*le*(.72-.10*le/(EX_D*.25)), ti=.0018, te=.0011;
  CDA_I[i]=ci/Math.sqrt(1+(ci/ti)*(ci/ti)); CDA_E[i]=ce/Math.sqrt(1+(ce/te)*(ce/te)); if(li<2e-5)CDA_I[i]=0; if(le<2e-5)CDA_E[i]=0; } })();
var RG=287, P0=101325, G13=1.36, LHV=43.8e6, STOICH=14.6;
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function num(x,d){ x=typeof x==='boolean'?+x:Number(x); return isFinite(x)?x:d; }
// Compressible orifice between two reservoirs whose pressures give way with the flow itself (pipe end impedance, small volume):
// up = pu-zu*m, down = pd+zd*m.  m^2 = 2 (CdA)^2/(R Tu) * down*(up-down); closed form, unconditionally stable. Choked below half pressure.
function orifice(cda,pu,zu,Tu,pd,zd){
  var K=2*cda*cda/(RG*Tu), b=pu-pd, z=zu+zd, A=1+K*zd*z, B=K*(zd*b-pd*z), m=(B+Math.sqrt(B*B+4*A*K*pd*b))/(2*A);
  if(pd+zd*m<.5*(pu-zu*m)){ var cs=cda*.6847/Math.sqrt(RG*Tu); m=cs*pu/(1+cs*zu); }
  return m;
}
function uOf(T){ var d=T-300; return 730*d+.1*d*d; }
function hOf(T){ var d=T-300; return 730*d+.1*d*d+RG*T; }

// ---------------------------------------------------------------- tuning block
var TUNE={
  idleArea:14.4e-6, wotArea:18e-4, plenumV:.8e-3, inRunnerA:10.8e-4, inRunnerL:.44,
  exRunnerA:9.6e-4, exLogA:15e-4, exPipeA:22.9e-4, J:.36, mRec:.92,
  comb:.98, inFlow:1.15, exFlow:1.05, heat:.75, muff:.7, ch:.0055, turb:.034, jet:.65e5, inL:.22, Lh:150, starterStall:300, starterFree:31
};
var CYLB=[1.0,1.07,.95,1.03,.98,1.05,1.08,.96];                // no two cylinders burn alike: mixture spread of a real manifold
var N=512, M=511;                                            // delay line length

function EngineSim(opt){ opt=opt||{}; this.seed=(opt.seed||12345)>>>0; this.FS=FS; this.ctl={ignition:0,starter:0,throttle:0,load:0,dyno:0,warmRate:8,kill:new Uint8Array(8),mech:1}; this.audio=null; this._alloc(); this.reset(); }
var E=EngineSim.prototype;
EngineSim.lift=lift; EngineSim.volume=volume; EngineSim.TUNE=TUNE;
E.rnd=function(){ var s=this.seed; s^=s<<13; s^=s>>>17; s^=s<<5; this.seed=s>>>0; return this.seed/4294967296; };
E._alloc=function(){ var f=function(n){return new Float64Array(n);};
  this.m=f(8); this.T=f(8); this.p=f(8); this.V=f(8); this.mb=f(8); this.mf=f(8); this.hA=f(8); this.burn=f(8); this.mi=f(8); this.me=f(8);
  this.bOn=new Uint8Array(8); this.bA=f(8); this.bD=f(8); this.bQ=f(8); this.bLast=f(8); this.bGas=f(8); this.bFuel=f(8); this.fired=new Uint8Array(8);
  this.armed=new Uint8Array(8); this.sparkAge=f(8); this.misfire=new Uint8Array(8); this.pk=f(8); this.peak=f(8); this.pivc=f(8); this.Vivc=f(8); this.Tivc=f(8);
  this.oI=new Uint8Array(8); this.oE=new Uint8Array(8);
  this.pocM=f(8); this.pocB=f(8); this.pocF=f(8); this.pocT=f(8); this.Tport=f(8); this.inLP=f(8); this.exLP=f(8);
  var mk=function(k){ var a=[]; for(var i=0;i<k;i++)a.push(f(N)); return a; };
  this.inA=mk(8); this.inB=mk(8);               // intake runners: A plenum->valve, B valve->plenum (gauge Pa)
  this.exA=mk(8); this.exB=mk(8);               // exhaust runners: A valve->log, B back
  this.lgA=mk(6); this.lgB=mk(6);               // 3 log segments per bank, A rearward
  this.hpA=mk(2); this.hpB=mk(2); this.c1A=mk(2); this.c1B=mk(2); this.c2A=mk(2); this.c2B=mk(2); this.tpA=mk(2); this.tpB=mk(2);
  this.flt=f(64);
  this.pPl=f(2); this.fPl=f(2); this.film=f(2); this.mth=f(2); this.Tex=f(2); this.unb=f(2); this.pop=f(2); this.popC=[0,0];
  this.hist={p:new Float32Array(2880),T:new Float32Array(2880),burn:new Float32Array(2880),mi:new Float32Array(2880),me:new Float32Array(2880),torque:new Float32Array(360)};
  this.last=null; this.histV=new Float32Array(2880); for(var c=1;c<9;c++)for(var i=0;i<360;i++)this.histV[(c-1)*360+i]=volume(c,i*2);
  this.imepA=f(8); this.imep=f(8);
  this.pv={phiT:0,w:0,p:f(8),T:f(8),burn:f(8),mi:f(8),me:f(8),tq:0};
  this.res=f(24);
};
E.reset=function(){ var i,self=this;
  this.phiT=38+720*0; this.phi=this.phiT; this.w=0; this.n=0; this.acc=0; this.frac=0; this.events=[]; this.state='off'; this.wasRun=0; this.auto=0; this.autoT=0;
  this.thr=0; this.thrPrev=0; this.cool=20; this.oil=20; this.oilP=0; this.adv=8; this.cut=0; this.cycId=0; this.tqA=0; this.tqN=0; this.torque=0; this.rpmAvg=0; this.lastFire=-1e9; this.starterOn=0; this.stTq=0; this.loadT=0; this.air=0; this.fuel=0; this.airQ=0; this.fuelQ=0; this.qw=0; this.bin=-1; this.tqNow=0; this.pkAvg=0; this.pwr=0; this.nCyc=0; this.volEff=0; this.airC=0; this.cycT=0;
  this.choke=1; this.stick=1; this.pumpShot=0; this.phase=0; this.dynoI=0;
  [this.inA,this.inB,this.exA,this.exB,this.lgA,this.lgB,this.hpA,this.hpB,this.c1A,this.c1B,this.c2A,this.c2B,this.tpA,this.tpB].forEach(function(l){l.forEach(function(a){a.fill(0);});});
  this.flt.fill(0); this.res.fill(0); this.last=null;
  for(i=0;i<8;i++){ this.V[i]=volume(i+1,this.phi)/1000; this.T[i]=295; this.m[i]=P0*this.V[i]/(RG*295); this.p[i]=P0; this.mb[i]=0; this.mf[i]=0; this.hA[i]=.5; this.burn[i]=0; this.mi[i]=this.me[i]=0; this.bOn[i]=0; this.fired[i]=0; this.armed[i]=0; this.sparkAge[i]=999; this.misfire[i]=0; this.pk[i]=this.peak[i]=P0; this.pivc[i]=P0; this.Vivc[i]=VD+VC; this.Tivc[i]=300; this.pocM[i]=0; this.pocB[i]=0; this.pocF[i]=0; this.pocT[i]=300; this.Tport[i]=300; this.imepA[i]=this.imep[i]=0;
    var a=(this.phi-TDC[i+1]+1440)%720; this.oI[i]=CDA_I[(a*2)|0]>0?1:0; this.oE[i]=CDA_E[(a*2)|0]>0?1:0; }
  for(i=0;i<2;i++){ this.pPl[i]=P0; this.fPl[i]=0; this.film[i]=0; this.mth[i]=0; this.Tex[i]=300; this.unb[i]=0; this.pop[i]=0; }
  var h=this.hist; ['p','T','burn','mi','me','torque'].forEach(function(k){h[k].fill(k==='p'?1.013:k==='T'?295:0);});
  this._slow(); this._save(); };
E.set=function(k,v){ var c=this.ctl; switch(k){
  case 'ignition': c.ignition=num(v,c.ignition)?1:0; if(!c.ignition)this.auto=0; break;
  case 'starter': c.starter=num(v,c.starter)?1:0; break;
  case 'throttle': case 'load': c[k]=clamp(num(v,c[k]),0,1); break;
  case 'dyno': v=num(v,c.dyno); c.dyno=v<=0?0:clamp(v,300,6500); break;
  case 'warmRate': c.warmRate=clamp(num(v,c.warmRate),0,500); break;
  case 'mech': c.mech=clamp(num(v,c.mech),0,2); break;
  case 'coolant': this.cool=clamp(num(v,this.cool),-20,110); this.oil=this.cool; break;
  case 'kill': if(v&&v.length===2&&v[0]>=1&&v[0]<=8)c.kill[(v[0]|0)-1]=num(v[1],0)?1:0; else if(v&&v.length===8)for(var i=0;i<8;i++)c.kill[i]=num(v[i],0)?1:0; break; } };
E.start=function(){ this.ctl.ignition=1; this.auto=1; this.autoT=0; };
E.stop=function(){ this.ctl.ignition=0; this.ctl.starter=0; this.auto=0; };
E.ev=function(type,c){ if(this.events.length<64)this.events.push({type:type,c:c+1,phi:this.phi,simTime:this.n*DT,n:this.n}); };
E._save=function(){ var q=this.pv; q.phiT=this.phiT; q.w=this.w; q.tq=this.tqNow; for(var i=0;i<8;i++){ q.p[i]=this.p[i]; q.T[i]=this.T[i]; q.burn[i]=this.burn[i]; q.mi[i]=this.mi[i]; q.me[i]=this.me[i]; } };
/* advance by simulated seconds; writes raw sound (2 channels, one frame per solver step) into this.audio.L/R if set. Returns the number of steps */
E.advance=function(sec){ this.acc+=clamp(num(sec,0),0,10)*FS; var n=Math.floor(this.acc); this.acc-=n; this.audioN=0;
  for(var i=0;i<n;i++){ if(i===n-1)this._save(); this.step(); }
  if(n&&!(isFinite(this.w)&&isFinite(this.p[0]+this.p[1]+this.p[2]+this.p[3]+this.p[4]+this.p[5]+this.p[6]+this.p[7]+this.pPl[0]+this.pPl[1]+this.tpA[0][this.n&M]+this.tpA[1][this.n&M])))this._rescue();
  this.frac=this.acc; return n; };
E._rescue=function(){ var c=this.cool,ph=isFinite(this.phiT)?this.phiT:0,o=this.oil,s=this.n; this.reset(); this.phiT=ph; this.phi=((ph%720)+720)%720; this.cool=isFinite(c)?c:20; this.oil=isFinite(o)?o:20; this.n=s; this.rescued=(this.rescued||0)+1;
  for(var i=0;i<8;i++){ this.V[i]=volume(i+1,this.phi)/1000; this.m[i]=P0*this.V[i]/(RG*295); } };

/* once every 48 steps (1 ms): slow things */
E._slow=function(){ var c=this.ctl, dt=.001, rpm=this.w*30/PI, i;
  this.thrPrev=this.thr; this.thr+=(c.throttle-this.thr)*.035; if(Math.abs(this.thr-c.throttle)<1e-4)this.thr=c.throttle;
  var warm=clamp((this.cool-20)/60,0,1); this.warm=warm; this.choke=1-warm;
  this.pumpShot+=Math.max(0,this.thr-this.thrPrev)*3.2e-4; var shot=this.pumpShot*dt/.12; this.pumpShot-=shot; this.shotRate=shot/dt;
  // spark: base 10, weights to 31 total by 2900, vacuum can up to 16 at part load
  var cent=clamp((rpm-900)/2000,0,1)*26, map=(this.pPl[0]+this.pPl[1])/2/P0, vac=this.thr>.02?clamp((.82-map)/.35,0,1)*16*clamp((rpm-900)/500,0,1):0;
  this.adv+=((rpm<350?6:clamp(8+(700-rpm)*.06,5,24))+cent+vac-this.adv)*.06;
  if(rpm>5620)this.cut=1; else if(rpm<5480)this.cut=0;
  // carburettor areas and fuel
  var t=this.thr, open=1-Math.cos(t*PI/2);  this.aTh=TUNE.idleArea*(1+1.15*(1-warm))+TUNE.wotArea*open*(1+.0*t);
  // temperatures. qw collects wall heat (J)
  var q=this.qw||0; this.qw=0; var rate=c.warmRate, open_t=clamp((this.cool-84)/9,0,1);
  this.cool+=rate*dt*(q/dt*.75-(this.cool-20)*(25+1500*open_t*open_t))/62000; this.cool=clamp(this.cool,-20,112);
  this.oil+=rate*dt*((this.cool+8-this.oil)/140+Math.abs(rpm)*2e-5);
  this.Tw=273+this.cool+45+75*clamp(this.pkAvg/45e5,0,1)+ (rpm>400?25:0); this.Tin=288+.09*(this.cool+5);
  var visc=.35+.65*Math.exp(-(this.oil-20)/30), tgt=Math.min(Math.abs(rpm)/1000*(1.5+2.2*visc),4.0+.5*visc+Math.abs(rpm)*3e-5); this.oilP+=(tgt-this.oilP)*(tgt>this.oilP?.004:.0025);
  this.visc=visc;
  this.rpmAvg+=(rpm-this.rpmAvg)*.007; if(this.stick&&Math.abs(this.rpmAvg)<.5)this.rpmAvg=0;
  this.film_x=.25+.5*(1-warm); this.film_k=dt*(1/(.22+1.1*(1-warm)));
  this.air+=(this.airQ/dt-this.air)*.012; this.airQ=0; this.fuel+=(this.fuelQ/dt-this.fuel)*.012; this.fuelQ=0;
  // starter logic
  if(this.auto){ this.autoT+=dt; if((rpm>480&&this.n*DT-this.lastFire<.1)||this.autoT>8)this.auto=0; }
  var on=(c.starter||this.auto)&&rpm<900?1:0; this.starterOn=on; 
  // state
  var fire=this.n*DT-this.lastFire<.35+ (rpm<250?0:.2);
  if(on&&rpm<420)this.state='cranking'; else if(rpm>300&&(fire||this.state==='running')){ this.state='running'; this.wasRun=1; }
  else if(this.state==='running'&&rpm>60){} else if(Math.abs(rpm)<60||this.state==='cranking'){ this.state=c.ignition&&this.wasRun?'stalled':'off'; if(!c.ignition)this.wasRun=0; }
  if(this.state==='running'&&!c.ignition&&rpm<300)this.state='off';
};

E.step=function(){
  var n=++this.n; if(n%48===0)this._slow();
  var i,c,w=this.w,wdeg=w*DT/D2R; this.phiT+=wdeg; var phi=this.phi+wdeg; if(phi>=720)phi-=720; else if(phi<0)phi+=720; var wrapped=phi<this.phi-360; this.phi=phi;
  var ctl=this.ctl, sn=Math.sin(phi*D2R), cs=Math.cos(phi*D2R), Tgas=0, Jr=0, Trec=0, w2=w*w, kn=0;
  var p=this.p,T=this.T,m=this.m,Vv=this.V,mb=this.mb,mf=this.mf, F=this.flt;
  var thrM0=0, white=this.rnd()*2-1; this.white=white; F[33]+=(white-F[33])*.16; F[34]+=(F[33]-F[34])*.45; var rough=F[34]*2.6;
  var Tin=this.Tin, cI=Math.sqrt(1.4*RG*Tin), YI=TUNE.inRunnerA/cI, dI=TUNE.inRunnerL/cI*FS, dIi=dI|0, dIf=dI-dIi, ZI=1/YI, run0=0, run1=0, fu0=0, fu1=0;
  var cE=570, YE=TUNE.exRunnerA/cE, ZE=1/YE, dE=13, nq=n&M, q1=(n-dIi)&M, q2=(n-dIi-1)&M, qE=(n-dE)&M;
  for(c=0;c<8;c++){
    var la=phi-TDC[c+1]; if(la<0)la+=720;
    var sa,ca; switch((TDC[c+1]/90)&3){case 0:sa=sn;ca=cs;break;case 1:sa=-cs;ca=sn;break;case 2:sa=-sn;ca=-cs;break;default:sa=cs;ca=-sn;}
    var s=CR*sa, rt=Math.sqrt(ROD*ROD-s*s), x1=-s-CR*ca*s/rt, V=VC+AP*(CR+ROD-CR*ca-rt), V0=Vv[c], Tc=T[c], mc=m[c]; Vv[c]=V;
    // piston work, second order
    var cv=730+.2*(Tc-300), g=RG/cv*(V-V0)/(V+V0); Tc*=(1-g)/(1+g); 
    var pc=mc*RG*Tc/V, comp=G13*RG*Tc/V*DT;
    // ---- exhaust valve and runner
    var ti=la*2, k=ti|0, fr=ti-k, ce=CDA_E[k]+(CDA_E[k+1]-CDA_E[k])*fr, ci=CDA_I[k]+(CDA_I[k+1]-CDA_I[k])*fr; ce*=TUNE.exFlow; ci*=TUNE.inFlow;
    var bk=this.exB[c][qE], me=0, a=P0+2*bk; if(a<2e4)a=2e4;
    if(ce>0){ if(!this.oE[c]){ this.oE[c]=1; this._evo(c,la); }
      if(pc>a){ me=orifice(ce,pc,comp,Tc,a,ZE); if(me*DT>.3*mc)me=.3*mc/DT; var dm=me*DT, fb=mb[c]/mc, ff=mf[c]/mc; Tc-=dm*RG*Tc/(mc*cv); mc-=dm; mb[c]-=dm*fb; mf[c]-=dm*ff; this.Tport[c]+=(Tc-this.Tport[c])*Math.min(1,dm*4e3); if(ff>.036)this.unb[c&1]+=dm*ff; }
      else { me=-orifice(ce,a,ZE,this.Tport[c],pc,comp); var d2=-me*DT; Tc+=d2*(hOf(this.Tport[c])-uOf(Tc))/(mc*cv); mc+=d2; mb[c]+=d2; }
    } else if(this.oE[c]){ this.oE[c]=0; this.ev('evc',c); this._tick(c,.8); }
    this.me[c]=me;
    // turbulence of the jet rides on the wave
    var am=me<0?-me:me; this.exA[c][nq]=bk*.985+me*ZE+(am>1e-4?rough*am*ZE*TUNE.turb:0);
    // ---- intake valve and runner
    var aL=this.inA[c], fw=aL[q1]+(aL[q2]-aL[q1])*dIf, mi=0, ai=P0+2*fw; if(ai<4e3)ai=4e3;
    if(ci>0){ if(!this.oI[c]){ this.oI[c]=1; this.ev('ivo',c); }
      if(ai>pc){ mi=orifice(ci,ai,ZI,Tin,pc,comp); var di=mi*DT, pm=this.pocM[c], pl=PLANE[c]; 
        if(pm>1e-9){ var tk=di<pm?di:pm, r=tk/pm, tb=this.pocB[c]*r, tf=this.pocF[c]*r; mb[c]+=tb; mf[c]+=tf; this.pocM[c]-=tk; this.pocB[c]-=tb; this.pocF[c]-=tf; var Tp=this.pocT[c]; Tc+=tk*(hOf(Tp)-uOf(Tc))/(mc*cv); mc+=tk; di-=tk; }
        if(di>0){ mf[c]+=di*this.fPl[pl]; Tc+=di*(hOf(Tin)-uOf(Tc))/(mc*cv); mc+=di; }
      } else { mi=-orifice(ci,pc,comp,Tc,ai,ZI); var d3=-mi*DT; if(d3>.3*mc)d3=.3*mc; var b3=mb[c]/mc*d3,f3=mf[c]/mc*d3; mi=-d3/DT; var P3=this.pocM[c]+d3+1e-12; this.pocT[c]=(this.pocT[c]*this.pocM[c]+(Tc*.75+Tin*.25)*d3)/P3; this.pocM[c]=P3; this.pocB[c]+=b3; this.pocF[c]+=f3; mb[c]-=b3; mf[c]-=f3; Tc-=d3*RG*Tc/(mc*cv); mc-=d3; }
    } else if(this.oI[c]){ this.oI[c]=0; this.ev('ivc',c); this._tick(c,1); this.pivc[c]=pc; this.Vivc[c]=V; this.Tivc[c]=Tc; this.airC+=mc-mb[c]-mf[c]; }
    this.mi[c]=mi;
    this.inB[c][nq]=fw-mi*ZI;
    // plenum end of the runner
    var bL=this.inB[c], bw=bL[q1]+(bL[q2]-bL[q1])*dIf; this.inLP[c]+=(bw-this.inLP[c])*.6; bw=this.inLP[c]; var pp=this.pPl[PLANE[c]]-P0, fl=(pp-2*bw)/(ZI*1.10); aL[nq]=bw+fl*ZI;   // small series loss, so mass is conserved
    if(PLANE[c])run1+=fl; else run0+=fl;
    // ---- spark and flame
    if(la>400&&la<600)this.armed[c]=1; this.sparkAge[c]+=wdeg;
    if(this.armed[c]&&(la>=720-this.adv||la<100)){ this.armed[c]=0; if(w>2&&ctl.ignition&&!ctl.kill[c]&&!(this.cut))this._spark(c,mc,pc,Tc); else if(w>2){ this.misfire[c]=1; if(ctl.ignition&&w>30)this.ev('misfire',c); } }
    if(this.bOn[c]){ var ra=(w>25?wdeg:25*DT/D2R); this.bA[c]+=ra; var xx=this.bA[c]/this.bD[c], X=0; if(xx>0)X=1-Math.exp(-5*xx*xx*xx); if(xx>1.08){ X=1; this.bOn[c]=0; }
      var dX=X-this.bLast[c]; if(dX>0){ this.bLast[c]=X; this.burn[c]=X; mb[c]+=this.bGas[c]*dX; if(mb[c]>mc)mb[c]=mc; mf[c]-=this.bFuel[c]*dX; if(mf[c]<0)mf[c]=0; Tc+=this.bQ[c]*dX/(mc*cv)*(Tc>2400?1/(1+(Tc-2400)/2400):1); if(X>.12&&!this.fired[c]){ this.fired[c]=1; this.lastFire=n*DT; this.ev('fire',c); } } }
    // ---- wall heat (coefficient refreshed every 8 steps), blow-by
    if((n&7)===c)this._woschni(c,pc,Tc,V,w);
    var qh=this.hA[c]*(Tc-this.Tw)*DT; Tc-=qh/(mc*cv); this.qw=(this.qw||0)+qh;
    var leak=(pc-P0)*2.2e-9*DT*(pc>P0?1:1); if(leak>0){ var lk=leak*(300/Tc+.2); if(lk>.1*mc)lk=.1*mc; mb[c]*=1-lk/mc; mf[c]*=1-lk/mc; mc-=lk; } else { mc-=leak*.12; }
    if(Tc<180)Tc=180; else if(Tc>3600)Tc=3600; if(mc<2e-7)mc=2e-7; 
    T[c]=Tc; m[c]=mc; var pn=mc*RG*Tc/V; if(pn>this.pk[c])this.pk[c]=pn; if(this.bOn[c])kn+=pn-p[c]; 
    var dw=((p[c]+pn)*.5-P0)*AP*-x1; p[c]=pn; Tgas+=dw; this.imepA[c]+=dw*wdeg*D2R; 
    Jr+=x1*x1; Trec-=x1*-(CR*ca+CR*CR/ROD*(2*ca*ca-1));
  }
  // ---- plenums, throttle, carburettor
  var Vp=TUNE.plenumV, zp=RG*Tin/Vp*DT, xo=(this.pPl[0]-this.pPl[1])*1.1e-7*1.2, runs=[run0,run1];
  for(i=0;i<2;i++){ var P=this.pPl[i], fl2=i?run1:run0, ma=P0>P+1?orifice(this.aTh,P0,0,300,P,zp):0; if(P>P0+50)ma=-orifice(this.aTh,P,0,Tin,P0,0); this.mth[i]=ma;
    var mass=P*Vp/(RG*Tin), fuel=0; if(ma>0){ fuel=ma/this._afr(P); } fuel+=this.shotRate*.5; this.airQ+=ma*DT; this.fuelQ=(this.fuelQ||0)+fuel*DT;
    var vap=fuel*(1-this.film_x), ev=this.film[i]*this.film_k/.001; this.film[i]+=(fuel-vap-ev)*DT; if(this.film[i]>.004)this.film[i]=.004;
    var fm=this.fPl[i]*mass+(vap+ev-fl2*this.fPl[i]-(i?-xo:xo)*this.fPl[i])*DT; 
    P+=zp*(ma-fl2-(i?-xo:xo))+0; if(P<5e3)P=5e3; else if(P>3e5)P=3e5; this.pPl[i]=P; mass=P*Vp/(RG*Tin); var fx=fm/mass; this.fPl[i]=fx<0?0:fx>.35?.35:fx; }
  // ---- exhaust: runner -> log -> head pipe -> two-chamber muffler -> tail pipe, one per bank (c&1: 0 = left/odd, 1 = right/even)
  var YL=TUNE.exLogA/570, YH=TUNE.exPipeA/540, dL=9, qL=(n-dL)&M, gx=.992;
  for(i=0;i<2;i++){ var o=i*3, u, r0=this.exA[i],r1=this.exA[i+2],r2=this.exA[i+4],r3=this.exA[i+6], j;
    var e0=r0[qE],e1=r1[qE],e2=r2[qE],e3=r3[qE];
    if(this.pop[i]>1){ e2+=this.pop[i]*(.6+.8*this.rnd()); this.pop[i]*=.985; }
    var A0=this.lgA[o][qL]*gx,A1=this.lgA[o+1][qL]*gx,A2=this.lgA[o+2][qL]*gx,B0=this.lgB[o][qL]*gx,B1=this.lgB[o+1][qL]*gx,B2=this.lgB[o+2][qL]*gx;
    j=2*(YE*e0+YL*B0)/(YE+YL); this.exB[i][nq]=j-e0; this.lgA[o][nq]=j-B0;
    j=2*(YE*e1+YL*(A0+B1))/(YE+2*YL); this.exB[i+2][nq]=j-e1; this.lgB[o][nq]=j-A0; this.lgA[o+1][nq]=j-B1;
    j=2*(YE*e2+YL*(A1+B2))/(YE+2*YL); this.exB[i+4][nq]=j-e2; this.lgB[o+1][nq]=j-A1; this.lgA[o+2][nq]=j-B2;
    // head pipe: finite amplitude, crests travel faster than troughs, so the fronts steepen
    var hA=this.hpA[i], hB=this.hpB[i], LH=150+i*19, nom=hA[(n-LH)&M], dl=LH/(1+clamp(nom*.86/P0,-.3,.55)), di2=dl|0, df=dl-di2, inH=(hA[(n-di2)&M]*(1-df)+hA[(n-di2-1)&M]*df);
    F[i]+=(inH-F[i])*.72; inH=F[i]*.985; var bH=hB[(n-LH)&M]; F[2+i]+=(bH-F[2+i])*.72; bH=F[2+i]*.96;
    j=2*(YE*e3+YL*A2+YH*bH)/(YE+YL+YH); this.exB[i+6][nq]=j-e3; this.lgB[o+2][nq]=j-A2; hA[nq]=j-bH;
    // muffler: chamber 1, perforated tube, chamber 2. Series jet losses, wool swallowing the top end
    var cM=500, Y1=TUNE.ch/cM, Y2=TUNE.ch/cM, YT=.00205/480, d1=22, d3=15, LT=118;
    var b1=this.c1B[i][(n-d1)&M]; F[4+i]+=(b1-F[4+i])*.62; b1=F[4+i]*.90;
    var mm=this._jn(inH,1/YH,b1,1/Y1,7.0e5*TUNE.muff); hB[nq]=inH-mm/YH; this.c1A[i][nq]=b1+mm/Y1;
    var a1=this.c1A[i][(n-d1)&M]; F[6+i]+=(a1-F[6+i])*.62; a1=F[6+i]*.90; var b2=this.c2B[i][(n-d3)&M]; F[8+i]+=(b2-F[8+i])*.65; b2=F[8+i]*.92;
    var tubeZ=1/(.0023/cM); mm=this._jn(a1,1/Y1+tubeZ*.55,b2,1/Y2+tubeZ*.55,7.0e5*TUNE.muff); this.c1B[i][nq]=a1-mm/Y1; this.c2A[i][nq]=b2+mm/Y2;
    var a2=this.c2A[i][(n-d3)&M]; F[10+i]+=(a2-F[10+i])*.65; a2=F[10+i]*.92; var bT=this.tpB[i][(n-LT-(i?17:0))&M];
    mm=this._jn(a2,1/Y2,bT,1/YT,5.0e5*TUNE.muff); this.c2B[i][nq]=a2-mm/Y2; var amt=mm<0?-mm:mm; this.tpA[i][nq]=bT+mm/YT+this.pink(i)*amt*amt*TUNE.jet;
    var at=this.tpA[i][(n-LT-(i?17:0))&M]; F[12+i]+=(at-F[12+i])*.75; at=F[12+i]*.955; F[14+i]+=(at-F[14+i])*.30; var rf=-.86*F[14+i]; this.tpB[i][nq]=rf;
    var mo=YT*(at-rf); F[16+i]=mo-F[18+i]; F[18+i]=mo;       // F16 = change of outlet mass flow per step
    this.unb[i]*=.99998; if(this.Tport[i]>0)this.Tex[i]+=((r3===null?0:(this.Tport[i]+this.Tport[i+2]+this.Tport[i+4]+this.Tport[i+6])/4)-this.Tex[i])*2e-5; }
  // ---- crankshaft
  var J=TUNE.J+TUNE.mRec*Jr, rpmA=(w<0?-w:w), Sp=2*STROKE*rpmA/(2*PI), fm2=(.86+.0042e-5*this.pkAvg+.026*Sp+.0011*Sp*Sp)*(1+1.5*(this.visc-.35))*1e5, Tf=fm2*VD*8/(4*PI)+4;
  this.stTq=0; if(this.starterOn&&w<TUNE.starterFree&&w>-20){ this.stTq=TUNE.starterStall*(1-w/TUNE.starterFree); if(this.stTq>TUNE.starterStall)this.stTq=TUNE.starterStall; }
  this.loadT=ctl.load*.01245*w2*(w<0?-1:1); 
  if(ctl.dyno&&w>0){ var er=w-ctl.dyno*PI/30; this.dynoI=clamp(this.dynoI+er*DT*400,0,900); this.loadT+=clamp(this.dynoI+er*25,0,1200); } else this.dynoI=0;
  var Tr=TUNE.mRec*Trec*w2, Td=Tgas+Tr+this.stTq;
  if(this.stick){ if(Math.abs(Td)>Tf*1.25){ this.stick=0; } else { this.w=0; } }
  if(!this.stick){ var sg=w/(w<0?.4-w*.2:.4+w*.2); sg=w>1?1:w<-1?-1:w; var nw=w+(Td-Tf*sg-this.loadT)/J*DT; if(w!==0&&Math.abs(w)<.25&&Math.abs(Td)<Tf*.9){ nw=0; this.stick=1; } this.w=clamp(nw,-60,760); }
  this.tqNow=Tgas+Tr-Tf*(w>1?1:w<-1?-1:w); this.tqA+=this.tqNow*wdeg; this.tqN+=wdeg; this.cycT+=DT;
  // ---- history, 2 degree bins
  var bin=(phi/2)|0; if(bin!==this.bin){ this.bin=bin; var H=this.hist; H.torque[bin]=this.tqNow; for(c=0;c<8;c++){ var z=c*360+bin; H.p[z]=p[c]*1e-5; H.T[z]=T[c]; H.burn[z]=this.burn[c]; H.mi[z]=this.mi[c]*1000; H.me[z]=this.me[c]*1000; } }
  if(wrapped&&w>0)this._cycle();
  if(this.audio)this._sound(kn,wdeg);
};
E._jn=function(a,Za,b,Zb,r){ var d=2*(a-b), Z=Za+Zb, ad=d<0?-d:d; return 2*d/(Z+Math.sqrt(Z*Z+4*r*ad)); };   // m through a series junction: d = m (Z + r|m|)
E.pink=function(i){ var F=this.flt; F[20+i]+=(this.rnd()*2-1-F[20+i])*.10; return F[20+i]; };
E._afr=function(P){ var pw=clamp((P/P0-.72)/.12,0,1), cold=1-this.warm, a=13.7+ .7*clamp((this.thr-.03)/.08,0,1); a+=(12.5-a)*pw; if(cold>0){ var crank=this.w<45?1:0; a*=1-cold*(crank?.56:.21); } return a; };
E._woschni=function(c,p,T,V,w){ var Sp=STROKE*Math.abs(w)/PI, mot=this.bLast[c]>0?1:0, pr=this.pivc[c], pm=pr*Math.pow(this.Vivc[c]/V,1.32), wg=(this.oE[c]||this.oI[c]?6.18:2.28)*Sp+(mot&&p>pm?3.24e-3*VD*this.Tivc[c]/(pr*this.Vivc[c])*(p-pm):0)+1.1;
  var h=3.26*Math.pow(BORE,-.2)*Math.pow(p*.001,.8)*Math.pow(T,-.55)*Math.pow(wg,.8)*TUNE.heat; this.hA[c]=h*(2.35*AP+4*(V-VC)/BORE); };
E._evo=function(c,la){ this.ev('evo',c); var b=c&1; if(this.bLast[c]<.02&&this.w>5)this.misfire[c]=1; this.bOn[c]=0; this.fired[c]=0; this.burn[c]=0; this.bLast[c]=0; 
  // afterfire: raw mixture lying in the hot manifold is lit by the next burning blowdown
  if(this.unb[b]>6e-5&&this.T[c]>950&&this.rnd()<.22){ var f=Math.min(this.unb[b],2.2e-4); this.pop[b]=f*3.2e8*(.5+this.rnd()); this.unb[b]=0; this.ev('pop',c); } if(this.unb[b]>6e-4)this.unb[b]=6e-4; };
E._spark=function(c,mc,pc,Tc){ this.sparkAge[c]=0; this.ev('spark',c); var fu=this.mf[c], air=mc-this.mb[c]-fu; if(air<1e-7)air=1e-7; var eq=fu*STOICH/air, res=clamp(this.mb[c]/mc,0,1), rpm=this.w*30/PI;
  // can it burn? lean, flooded, diluted or stone cold charges may not
  var ok=clamp((eq-.52)/.2,0,1)*clamp((3.4-eq)/.8,0,1)*clamp((.64-res)/.14,0,1), r=this.rnd(); this.eq=eq; this.resid=res; if(this.warm<.3&&rpm<300)ok*=.75;
  if(r>ok||this.bOn[c]){ this.misfire[c]=1; this.ev('misfire',c); return; }
  this.misfire[c]=0; var g1=(this.rnd()+this.rnd()+this.rnd())/1.5-1, g2=(this.rnd()+this.rnd()+this.rnd())/1.5-1;   // rough normal, +-1
  var mix=1+1.1*Math.pow(Math.abs(eq-1.12),1.6), dil=1+4.5*res*res+.7*res, turb=Math.pow(clamp(rpm,150,6500)/2500,.22), dur=46*mix*dil*turb*Math.pow(clamp(pc/9e5,.2,3),-.10), cov=.075+1.0*Math.max(0,res-.13);
  dur*=(1+cov*1.3*g1)*CYLB[c]; this.bD[c]=clamp(dur,28,190); this.bA[c]=-(3+2.2*rpm/1000*dil*.6)*(1+.5*cov*g2)*.5; this.bLast[c]=0; this.bOn[c]=1; this.fired[c]=0;
  var use=Math.min(fu,air/STOICH), eff=TUNE.comb*(1-.25*Math.max(0,res-.2))*(1-(.25*cov)*Math.abs(g2)); this.bFuel[c]=use*eff; this.bGas[c]=(mc-this.mb[c])*eff; this.bQ[c]=use*LHV*eff; };
E._cycle=function(){ var H=this.hist,i,a=0; for(i=0;i<8;i++){ this.peak[i]=this.pk[i]; a+=this.pk[i]/8; this.pk[i]=0; this.imep[i]=this.imepA[i]/VD*1e-5; this.imepA[i]=0; } this.pkAvg+=(a-this.pkAvg)*.5;
  this.torque=this.tqN>1?this.tqA/this.tqN:0; this.cycRpm=this.cycT>0?120/this.cycT*Math.min(1,this.tqN/720):0; this.volEff=this.airC/(8*VD*1.18); this.airC=0; this.tqA=this.tqN=0; this.cycT=0; this.cycId++; this.fresh=1; 
  if(!this.keep||this.keepNext){ this.keepNext=0; this.last=this._copy(); } };
E._copy=function(){ var H=this.hist,f32=function(a){return new Float32Array(a);}; return {n:360,step:2,id:this.cycId,rpm:this.rpmAvg,phi0:0,head:this.phi,p:f32(H.p),T:f32(H.T),burn:f32(H.burn),mi:f32(H.mi),me:f32(H.me),torque:f32(H.torque),V:this.histV,imep:f32(this.imep),peak:f32(this.peak).map(function(x){return x*1e-5;})}; };
E.lastCycle=function(){ return this.last; };
E.rolling=function(){ return this._copy(); };
E.snapshot=function(){ var q=this.pv,f=this.frac,L=function(a,b){return a+(b-a)*f;},i,o={}, A=function(){return new Float32Array(8);}, w=L(q.w,this.w), pt=L(q.phiT,this.phiT);
  o.t=0; o.simTime=(this.n-1+f)*DT; o.phiTotal=pt; o.phi=((pt%720)+720)%720; o.rpm=w*30/PI; o.rpmAvg=this.rpmAvg; o.state=this.state; o.ignition=this.ctl.ignition; o.starter=this.starterOn; o.throttle=this.thr; o.choke=this.choke; o.map=[this.pPl[0]*1e-5,this.pPl[1]*1e-5];
  var stop=Math.abs(this.rpmAvg)<20; o.torque=stop?0:this.torque; o.power=o.torque*Math.max(0,this.rpmAvg)*PI/30/1000; o.hp=o.power*1.34102; o.loadTorque=this.loadT; o.torqueNow=L(q.tq,this.tqNow);
  o.airFlow=this.air*1000; o.fuelFlow=(this.fuel||0)*1000; o.afr=o.fuelFlow>.005?o.airFlow/o.fuelFlow:0; o.advance=this.adv; o.volEff=stop?0:this.volEff; o.coolant=this.cool; o.oilTemp=this.oil; o.oilPressure=this.oilP; o.exhaustT=[this.Tex[0],this.Tex[1]];
  o.p=A(); o.T=A(); o.burn=A(); o.flame=A(); o.mi=A(); o.me=A(); o.sparkAge=A(); o.misfire=A(); o.peak=A(); o.kill=A();
  for(i=0;i<8;i++){ o.p[i]=L(q.p[i],this.p[i])*1e-5; o.T[i]=L(q.T[i],this.T[i]); var x=this.burn[i]===0?0:L(q.burn[i],this.burn[i]); o.burn[i]=x; o.mi[i]=L(q.mi[i],this.mi[i])*1000; o.me[i]=L(q.me[i],this.me[i])*1000; o.sparkAge[i]=Math.min(999,this.sparkAge[i]); o.misfire[i]=this.misfire[i]; o.peak[i]=this.peak[i]*1e-5; o.kill[i]=this.ctl.kill[i];
    if(x>0){ var V=this.V[i], vb=V*x/(x+(1-x)/3.8), h=V/AP, r=Math.cbrt(3*vb/(2*PI)); if(r>h)r=Math.sqrt(vb/(PI*h)+h*h/3); o.flame[i]=Math.min(86,r*1000*(1+.35*x)); } }
  o.events=this.events; this.events=[]; return o; };

// ---------------------------------------------------------------- sound, one frame per solver step: this.audio={L,R,ex,in,...}; this.audioN frames written
var MODES=[[1650,.965],[2700,.955],[4300,.94],[880,.970]];
E._tick=function(c,a){ var w=Math.abs(this.w); if(!this.audio||w<3)return; var k=(c&1)*4, v=a*(.55+.9*this.rnd())*Math.min(1.6,Math.pow(w/73,.9)); this.tk=this.tk||new Float64Array(8); this.tk[k]+=v*(.6+.8*this.rnd()); this.tk[k+1]+=v*(.4+.8*this.rnd()); this.tk[k+2]+=v*.7*this.rnd(); this.tk[k+3]+=v*.6; };
E._sound=function(kn,wdeg){ var F=this.flt, A=this.audio, R=this.res, tk=this.tk||(this.tk=new Float64Array(8)), i,b, k=this.audioN++; if(k>=A.L.length)return;
  var mech=this.ctl.mech, wh=this.white, w=Math.abs(this.w), ph=this.phi;
  if(!this.mc)this.mc=MODES.map(function(q){return [2*q[1]*Math.cos(2*PI*q[0]/FS),-q[1]*q[1],(1-q[1])*.29];});
  // combustion rattle carried by the block
  F[24]+=(kn*2.2e-5-F[24])*.12; F[25]+=(F[24]-F[25])*.12; var kk=(F[24]-F[25]); 
  var st=0; if(this.starterOn&&this.stTq>0){ var g=ph*D2R*153, l=.25+.75*this.stTq/TUNE.starterStall; st=(Math.sin(g)*.5+Math.sin(2*g+.7)*.32+Math.sin(3*g+.2)*.2+Math.sin(g*17/9*2)*.16+Math.sin(ph*D2R*17)*.25+wh*.18)*l*Math.min(1,w/6); }
  F[26]+=(st-F[26])*.25;
  var mesh=Math.sin(ph*D2R*23), ch=wh*(.35+.65*mesh*mesh)*Math.min(1.5,w/150); F[27]+=(ch-F[27])*.5; F[28]+=(F[27]-F[28])*.08; var chn=(F[27]-F[28])*.05+Math.sin(ph*D2R*6.5)*.0;
  // intake roar: mass flow into the carburettor mouth, through the air cleaner (resonant low pass), plus hiss
  var mt=this.mth[0]+this.mth[1], dmt=mt-F[29]; F[29]=mt; var hs=wh*mt*mt*.6; F[30]+=.055*F[31]; F[31]+=.055*((dmt+hs*.02)*1-F[30]-1.1*F[31]); var inn=F[30]*FS/12.6;
  var out=[0,0];
  for(b=0;b<2;b++){ var s=0; for(i=0;i<4;i++){ var z=b*8+i*2, q=this.mc[i], y=q[0]*R[z]+q[1]*R[z+1]+(tk[b*4+i]+kk*(i===3?.8:.3))*q[2]*4; tk[b*4+i]=0; R[z+1]=R[z]; R[z]=y; s+=y; } out[b]=s; }
  F[42]+=(F[16]-F[42])*.42; F[43]+=(F[17]-F[43])*.42; F[44]+=(F[42]-F[44])*.55; F[45]+=(F[43]-F[45])*.55; var eL=F[44]*FS/12.6, eR=F[45]*FS/12.6;       // Pa at 1 m from each tail pipe
  var ml=mech*(.42*out[0]+.18*out[1]+F[26]*1.1+chn), mr=mech*(.42*out[1]+.18*out[0]+F[26]*1.0+chn);
  var X=this.xd||(this.xd=[new Float64Array(512),new Float64Array(512)]), xi=k&0; xi=this.n&511; X[0][xi]=eL; X[1][xi]=eR; F[40]+=(X[0][(xi-211)&511]-F[40])*.35; F[41]+=(X[1][(xi-173)&511]-F[41])*.35;   // far pipe: 1.3-1.5 m further away
  A.L[k]=eL*.95+F[41]*.42+inn*TUNE.inL+ml*A.mg; A.R[k]=eR*.95+F[40]*.42+inn*TUNE.inL+mr*A.mg;
};

// ---------------------------------------------------------------- slow motion sound: each firing a deep slowed thump, breath of the gas, valve ticks
function SlowSound(sim){ this.sim=sim; this.v=[]; for(var i=0;i<20;i++)this.v.push({on:0}); this.f=new Float64Array(40); this.lv=new Float64Array(6); this.tick=[]; }
SlowSound.prototype.trigger=function(ev,at,ts){ var s=this.sim, v,i, pan=ev.c%2?.36:.64, inv=1/Math.sqrt(Math.max(ts,1e-4)); if(this.v.filter(function(q){return q.on;}).length>16&&ev.type!=='fire')return;
  for(i=0;i<20;i++)if(!this.v[i].on)break; if(i===20){ i=0; for(var j=1;j<20;j++)if(this.v[j].t>this.v[i].t)i=j; } v=this.v[i];
  if(ev.type==='fire'){ var str=clamp(s.bQ[ev.c-1]/2000,.15,1); v.k=0; v.amp=.30+.62*Math.sqrt(str); v.tau=clamp(.034*inv,.05,.62); v.f0=118; v.f1=39+2*(ev.c%3); v.tf=clamp(.012*inv,.02,.11); v.nz=.5+.5*str; }
  else if(ev.type==='spark'){ v.k=1; v.amp=.05; v.tau=clamp(.0025*inv,.003,.03); }
  else if(ev.type==='ivc'||ev.type==='evc'){ v.k=2; v.amp=(ev.type==='ivc'?.075:.06)*(.7+.6*s.rnd()); v.tau=clamp(.004*inv,.006,.022); v.f0=(ev.type==='ivc'?430:500)*(.96+.08*s.rnd()); }
  else if(ev.type==='pop'){ v.k=0; v.amp=.6; v.tau=.2; v.f0=200; v.f1=60; v.tf=.03; v.nz=1; } else return;
  v.on=1; v.t=-Math.max(0,at)/FS; v.ph=0; v.pan=pan; v.lp=0; v.lp2=0; };
SlowSound.prototype.render=function(L,R,n,g0,g1){ var s=this.sim,f=this.f,i,k, tg=this.lv, t=[0,0,0,0,0,0]; for(i=0;i<8;i++){ t[i&1]+=Math.abs(s.me[i]); t[2+(i&1)]+=Math.abs(s.mi[i]); t[4]=Math.max(t[4],s.p[i]*1e-5); }
  var e=[Math.min(1.2,Math.pow(t[0]/.16,.62)),Math.min(1.2,Math.pow(t[1]/.16,.62)),Math.min(1,Math.pow(t[2]/.12,.7)),Math.min(1,Math.pow(t[3]/.12,.7)),Math.min(1,t[4]/45)];
  var a=1-Math.exp(-1/(FS*.018));
  for(i=0;i<n;i++){ var g=g0+(g1-g0)*i/n, l=0,r=0;
    for(k=0;k<5;k++)f[k]+=(e[k]-f[k])*a;
    for(k=0;k<4;k++){ var nz=s.rnd()*2-1, ex=k<2, fc=(ex?170+620*f[k]:520+900*f[k])*2*PI/FS, z=6+k*2; f[z]+=fc*f[z+1]; f[z+1]+=fc*(nz-f[z]-(ex?.95:.7)*f[z+1]); var y=(ex?.55*f[z]*1.8+.35*f[z+1]:.42*f[z+1])*f[k]*(ex?.62:.36); if(k&1){r+=y*.8;l+=y*.3;}else{l+=y*.8;r+=y*.3;} }
    f[20]+=2*PI*41/FS; if(f[20]>2*PI)f[20]-=2*PI; var bed=Math.sin(f[20])*.06*f[4]; l+=bed; r+=bed;
    for(k=0;k<20;k++){ var v=this.v[k]; if(!v.on)continue; v.t+=1/FS; if(v.t<0)continue; var x=0,env=Math.exp(-v.t/v.tau); if(env<.001){ v.on=0; continue; } 
      if(v.k===0){ var fr=v.f1+(v.f0-v.f1)*Math.exp(-v.t/v.tf); v.ph+=2*PI*fr/FS; var at=v.t<.003?v.t/.003:1; x=Math.sin(v.ph)+.28*Math.sin(2*v.ph+.4)*env; var lc=.012+.13*Math.exp(-v.t/(v.tf*1.4)); v.lp+=(s.rnd()*2-1-v.lp)*lc; v.lp2+=(v.lp-v.lp2)*lc; x=(x*env+v.lp2*5.5*v.nz*Math.exp(-v.t/(v.tau*1.2)))*at; }
      else if(v.k===1){ v.lp+=((s.rnd()<.25?s.rnd()*2-1:0)-v.lp)*.6; x=(v.lp-v.lp2)*env*2; v.lp2=v.lp; }
      else { var w=2*PI*v.f0/FS; v.ph+=((s.rnd()*2-1)*env-v.ph)*.22; v.lp+=w*v.lp2; v.lp2+=w*(v.ph*3-v.lp-1.1*v.lp2); x=(v.lp2*2.2+v.ph*.5)*Math.min(1,v.t/.0012); if(env<.02)x*=env/.02; }   // a dull knock: noise through a dead, low body, no note
      x*=v.amp; l+=x*(1.25-v.pan)*.95; r+=x*(.25+v.pan)*.95; }
    L[i]+=l*g; R[i]+=r*g; } };

// ---------------------------------------------------------------- last stage: outdoor/garage reflections, gentle levelling, soft limiter
function Post(){ this.d=[1433,1787,2311,2903].map(function(n){return {b:new Float64Array(n),i:0,n:n,l:0};}); this.er=new Float64Array(4096); this.ei=0; this.env=.02; this.dc=[0,0,0,0]; this.g=1; }
Post.prototype.run=function(L,R,n,wet0,vol){ var d=this.d,i,k, dc=this.dc; for(i=0;i<n;i++){ var l=L[i], r=R[i];
    dc[0]+=(l-dc[0])*.0016; dc[1]+=(r-dc[1])*.0016; l-=dc[0]; r-=dc[1];                      // ~12 Hz high pass
    var o=[0,0,0,0]; for(k=0;k<4;k++){ var q=d[k]; o[k]=q.b[q.i]; q.l+=(o[k]-q.l)*.33; o[k]=q.l; } var S=(o[0]+o[1]+o[2]+o[3])*.5, e=this.er; e[this.ei&4095]=l+r;
    var e1=e[(this.ei-331)&4095],e2=e[(this.ei-547)&4095],e3=e[(this.ei-911)&4095],e4=e[(this.ei-1277)&4095]; this.ei++;
    for(k=0;k<4;k++){ var qq=d[k]; qq.b[qq.i]=(o[k]-S)*.80+(k&1?r:l)*.5; if(++qq.i>=qq.n)qq.i=0; }
    var wl=(o[0]+o[2])*wet0+(e1*.16+e3*.12), wr=(o[1]+o[3])*wet0+(e2*.16+e4*.12); l+=wl; r+=wr;
    var a=Math.max(Math.abs(l),Math.abs(r)); this.env+=(a-this.env)*(a>this.env?.004:.00006); if(this.env<1e-5)this.env=1e-5;
    // levelling: 1:1 when quiet, about 2.6:1 when loud, so idle is audible and full throttle does not shout
    var gain=this.env<REF?1:Math.pow(REF/this.env,.68); this.g+=(gain-this.g)*.01; var gg=this.g*OUT*vol; l*=gg; r*=gg;
    L[i]=lim(l); R[i]=lim(r); } };
var REF=.19, OUT=1.3;
function lim(x){ var a=x<0?-x:x; if(a<.55)return x; a=.55+.32*Math.tanh((a-.55)/.32); return x<0?-a:a; }       // ceiling .87 = -1.2 dBFS

/* Glue of sim + both sound worlds at any time scale. pump(wall seconds) advances and returns {L,R,n} at 48 kHz wall time when sound is on */
function Rig(opt){ this.sim=new EngineSim(opt); this.ts=1; this.target=1; this.vol=.8; this.soundOn=0; this.slow=new SlowSound(this.sim); this.post=new Post(); this.raw={L:new Float64Array(16384),R:new Float64Array(16384),mg:1.0}; this.tail=[new Float64Array(4),new Float64Array(4)]; this.pos=0; this.fr=0; this.sg=0; this.rg=1; this.evq=[]; this.lp=[0,0,0,0]; }
Rig.prototype.sound=function(on){ this.soundOn=on?1:0; this.sim.audio=on?this.raw:null; };
Rig.prototype.pump=function(wall){ var sim=this.sim, t0=this.ts, out=null; wall=clamp(wall,0,.1);
  if(this.target<=0){ this.ts=this.ts<2e-4?0:this.ts*Math.exp(-wall/.03); } else { var b=Math.max(this.ts,1.5e-4); this.ts=Math.exp(Math.log(b)+(Math.log(this.target)-Math.log(b))*(1-Math.exp(-wall/.05))); if(Math.abs(this.ts/this.target-1)<.002)this.ts=this.target; }
  var ts=this.ts, evStart=sim.events.length, simBefore=sim.n+sim.acc, steps=sim.advance(wall*ts);
  if(!this.soundOn)return null;
  this.fr+=wall*FS; var n=Math.floor(this.fr); this.fr-=n; var L=new Float64Array(n),R=new Float64Array(n), i;
  // gains of the two worlds
  var rate=Math.abs(sim.rpmAvg)/15*ts, S=function(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}, rgT=Math.max(S(.28,.42,ts),.45*S(14,30,rate)*S(.06,.15,ts)), sgT=1-S(.30,.45,ts);
  // the raw stream, played at the speed it is made (a slowed engine is a lower engine)
  var rl=this.raw.L, rr=this.raw.R, na=Math.min(sim.audioN,rl.length), tl=this.tail[0], tr=this.tail[1], get=function(a,t,j){ return j<0?t[4+j]:a[j<na?j:na-1]; };
  if(na>0||ts>0){ var st=n?(na-this.pos)/n:0, x=this.pos; var g0=this.rg; // consume exactly what came
    if(st<0)st=0; for(i=0;i<n;i++){ var g=g0+(rgT-g0)*i/n, y=x-2, j=Math.floor(y), f=y-j; 
      if(na&&g>0){ if(f<1e-9&&Math.abs(st-1)<1e-9){ L[i]=get(rl,tl,j)*g; R[i]=get(rr,tr,j)*g; } else { var a0=get(rl,tl,j-1<-4?-4:j-1),a1=get(rl,tl,j),a2=get(rl,tl,j+1),a3=get(rl,tl,j+2); L[i]=g*(a1+.5*f*(a2-a0+f*(2*a0-5*a1+4*a2-a3+f*(3*(a1-a2)+a3-a0)))); a0=get(rr,tr,j-1<-4?-4:j-1);a1=get(rr,tr,j);a2=get(rr,tr,j+1);a3=get(rr,tr,j+2); R[i]=g*(a1+.5*f*(a2-a0+f*(2*a0-5*a1+4*a2-a3+f*(3*(a1-a2)+a3-a0)))); } } x+=st; }
    this.pos=0; var nt=[0,0,0,0],nu=[0,0,0,0]; for(i=0;i<4;i++){ nt[i]=get(rl,tl,na-4+i<-4?-4:na-4+i); nu[i]=get(rr,tr,na-4+i<-4?-4:na-4+i); } for(i=0;i<4;i++){ tl[i]=nt[i]; tr[i]=nu[i]; } }
  this.rg=rgT;
  if(sgT>0||this.sg>0){ var span=Math.max(1e-9,wall*ts*FS); for(i=evStart;i<sim.events.length;i++){ var e=sim.events[i]; this.slow.trigger(e,(e.n-simBefore)/span*n,Math.max(ts,1e-4)); } this.slow.render(L,R,n,this.sg*2.6,sgT*2.6); }
  this.sg=sgT; this.post.run(L,R,n,.05+.16*sgT,this.vol);
  return {L:L,R:R,n:n}; };

// ---------------------------------------------------------------- worker side. host = {post(msg,transfer), now()}
function serve(host){ var rig=new Rig({seed:(Math.random()*1e9)|1}), sim=rig.sim, last=host.now(), lastSnap=0, lastCyc=0, port=null, timer=0, dead=0; sim.keep=1; sim.keepNext=1;
  function tick(){ if(dead)return; var now=host.now(), d=(now-last)/1000; last=now; if(d>.1)d=.1; if(d>0){
      // batches of at most 8 ms keep events and envelopes well timed
      while(d>1e-6){ var h=d>.0085?.008:d; d-=h; var a=rig.pump(h); if(a&&port&&a.n){ var b=new Float32Array(a.n*2); for(var i=0;i<a.n;i++){ b[2*i]=a.L[i]; b[2*i+1]=a.R[i]; } port.postMessage(b,[b.buffer]); } } 
      if(now-lastSnap>=13){ lastSnap=now; var s=sim.snapshot(); s.t=now; s.timeScale=rig.ts; s.sound=rig.soundOn?'on':'off'; for(var k=0;k<s.events.length;k++){ var e=s.events[k]; e.t=now-(s.simTime-e.simTime)*1000/Math.max(rig.ts,1e-5); delete e.n; } host.post({k:'s',s:s}); }
      if(now-lastCyc>=66){ var slow=Math.abs(sim.rpmAvg)*6*rig.ts<720*4, cy=null; if(slow)cy=sim.rolling(); else if(sim.last){ cy=sim.last; sim.last=null; sim.keepNext=1; } if(cy){ lastCyc=now; host.post({k:'c',c:cy}); } } }
    timer=setTimeout(tick,4); }
  timer=setTimeout(tick,0);
  return function(m){ switch(m.k){ case 'set': if(m.c==='timeScale')rig.target=clamp(num(m.v,rig.target),0,1); else if(m.c==='volume')rig.vol=clamp(num(m.v,rig.vol),0,1); else sim.set(m.c,m.v); break;
    case 'start': sim.start(); break; case 'stop': sim.stop(); break; case 'reset': sim.reset(); break; case 'sound': port=m.port||null; rig.sound(m.on&&port); break; case 'die': dead=1; clearTimeout(timer); break; } }; }

/* Ring that turns the worker's 48 kHz chunks into the context's rate; holds ~60 ms, trims its speed by up to 0.4 % to stay there, fades rather than clicks */
function Ring(rate){ this.b=new Float32Array(65536); this.wr=0; this.rd=2; this.k=48000/rate; this.tgt=48000*.060; this.g=0; this.on=0; this.avg=this.tgt; this.z=[0,0]; }
Ring.prototype.push=function(a){ var n=a.length/2; if(this.wr-this.rd>32768-n-8)this.rd=this.wr-this.tgt; for(var i=0;i<n;i++){ var j=((this.wr+i)&32767)*2; this.b[j]=a[2*i]; this.b[j+1]=a[2*i+1]; } this.wr+=n; };
Ring.prototype.pull=function(L,R){ var n=L.length,b=this.b,i, fill=this.wr-this.rd; if(fill>48000*.16&&this.on)this.jump=1;
  if(!this.on&&fill>=this.tgt){ this.on=1; this.avg=fill; } this.avg+=(fill-this.avg)*.02; var e=(this.avg-this.tgt)/this.tgt, k=this.k*(1+(e>1?.004:e<-1?-.004:e*.004));
  for(i=0;i<n;i++){ var left=this.wr-this.rd, want=this.on&&left>200&&!this.jump?1:0; this.g+=(want-this.g)*(want?.004:.03); if(this.g<.002&&!want){ if(this.jump){ this.rd=this.wr-Math.min(fill,this.tgt); this.jump=0; } else if(left<=200)this.on=0; }
    if(left>4){ var j=Math.floor(this.rd),f=this.rd-j,A=((j-1)&32767)*2,B=(j&32767)*2,C=((j+1)&32767)*2,D=((j+2)&32767)*2; for(var c=0;c<2;c++){ var a0=b[A+c],a1=b[B+c],a2=b[C+c],a3=b[D+c]; this.z[c]=a1+.5*f*(a2-a0+f*(2*a0-5*a1+4*a2-a3+f*(3*(a1-a2)+a3-a0))); } if(this.on)this.rd+=k; } else { this.z[0]*=.99; this.z[1]*=.99; this.on=0; }
    L[i]=this.z[0]*this.g; R[i]=this.z[1]*this.g; } };

return {EngineSim:EngineSim,Rig:Rig,Ring:Ring,serve:serve,FIRE:FIRE,TDC:TDC,lift:lift,volume:volume,TUNE:TUNE};
}
var kit=engineSimFactory();

function wallNow(){ return performance.timeOrigin+performance.now(); }
function makeEngine(opt){ opt=opt||{}; var eng={state:null,cycle:null,output:null,delay:32}, buf=[], src='('+engineSimFactory.toString()+')()', send=null, worker=null, dead=false, node=null, actx=opt.audioContext||null, early=[];
  function recv(m){ if(dead)return; if(m.k==='s'){ eng.state=m.s; buf.push(m.s); if(buf.length>24)buf.shift(); if(opt.onState)opt.onState(m.s); } else if(m.k==='c'){ eng.cycle=m.c; if(opt.onCycle)opt.onCycle(m.c); } }
  function inline(){ if(dead||worker==='inline')return; worker='inline'; var h=kit.serve({post:function(m){recv(m);},now:wallNow}); send=function(m){h(m);}; early.forEach(function(e){send(e[0]);}); early=[]; }
  try{ var url=URL.createObjectURL(new Blob(['var kit='+src+';var h=kit.serve({post:function(m,t){postMessage(m,t||[]);},now:function(){return performance.timeOrigin+performance.now();}});onmessage=function(e){h(e.data);};'],{type:'text/javascript'}));
    var wk=new Worker(url), alive=false; worker=wk; wk.onmessage=function(e){ if(!alive){ alive=true; early=[]; URL.revokeObjectURL(url); } recv(e.data); }; wk.onerror=function(e){ if(!alive){ wk.terminate(); worker=null; inline(); } else if(root.console)console.error('engine worker',e.message); };
    send=function(m,t){ if(!alive&&!t)early.push([m]); wk.postMessage(m,t||[]); };
  }catch(err){ worker=null; inline(); }
  eng.set=function(c,v){ send({k:'set',c:c,v:v&&v.length?Array.prototype.slice.call(v):v}); }; eng.start=function(){ send({k:'start'}); }; eng.stop=function(){ send({k:'stop'}); }; eng.reset=function(){ send({k:'reset'}); };
  if(opt.controls)for(var k in opt.controls)eng.set(k,opt.controls[k]);
  eng.enableSound=function(ctx){ actx=ctx||actx; if(!actx){ var AC=root.AudioContext||root.webkitAudioContext; actx=new AC(); } eng.audioContext=actx; if(actx.state==='suspended')actx.resume(); if(node)eng.disableSound(); var ch=new MessageChannel();
    function done(kind){ node.connect(actx.destination); eng.output=node; send({k:'sound',on:1,port:ch.port1},[ch.port1]); return kind; }
    function fallback(){ var sp=actx.createScriptProcessor(1024,0,2), ring=new kit.Ring(actx.sampleRate); ring.tgt=48000*.08; ch.port2.onmessage=function(e){ ring.push(e.data); }; sp.onaudioprocess=function(e){ ring.pull(e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1)); }; node=sp; return done('fallback'); }
    if(!actx.audioWorklet||!root.AudioWorkletNode)return Promise.resolve().then(fallback);
    var name='v8-ring-'+Math.random().toString(36).slice(2), code='var kit='+src+';registerProcessor("'+name+'",class extends AudioWorkletProcessor{constructor(){super();this.r=new kit.Ring(sampleRate);this.port.onmessage=e=>{if(e.data.port){e.data.port.onmessage=f=>this.r.push(f.data);}else if(e.data.end)this.end=1;};}process(i,o){var a=o[0];this.r.pull(a[0],a[1]||a[0]);return !this.end;}});';
    var u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    return actx.audioWorklet.addModule(u).catch(function(){ return actx.audioWorklet.addModule('data:text/javascript;charset=utf-8,'+encodeURIComponent(code)); }).then(function(){ node=new AudioWorkletNode(actx,name,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]}); node.port.postMessage({port:ch.port2},[ch.port2]); return done('worklet'); },fallback); };
  eng.disableSound=function(){ send({k:'sound',on:0}); if(node){ var nd=node; node=null; eng.output=null; if(nd.port)nd.port.postMessage({end:1}); try{nd.disconnect();}catch(e){} } };
  eng.destroy=function(){ if(dead)return; eng.disableSound(); send({k:'die'}); dead=true; if(worker&&worker.terminate)worker.terminate(); };
  var view=null, ARR=['p','T','burn','flame','mi','me','sparkAge','misfire','peak'], NUM=['simTime','phiTotal','rpm','rpmAvg','throttle','choke','torque','power','hp','loadTorque','torqueNow','airFlow','fuelFlow','afr','advance','volEff','coolant','oilTemp','oilPressure','timeScale'];
  eng.sample=function(tMs){ if(!buf.length)return null; var t=performance.timeOrigin+(tMs===undefined?performance.now():tMs)-eng.delay, i=buf.length-1; while(i>0&&buf[i].t>t)i--; var a=buf[i], b=buf[Math.min(i+1,buf.length-1)], f=b.t>a.t?Math.min(1,Math.max(0,(t-a.t)/(b.t-a.t))):0, j,q;
    if(!view){ view={map:[0,0],exhaustT:[0,0]}; ARR.forEach(function(k){view[k]=new Float32Array(8);}); }
    var near=f<.5?a:b; for(j in near)if(ARR.indexOf(j)<0&&j!=='map'&&j!=='exhaustT')view[j]=near[j];
    for(j=0;j<NUM.length;j++){ q=NUM[j]; view[q]=a[q]+(b[q]-a[q])*f; } for(j=0;j<2;j++){ view.map[j]=a.map[j]+(b.map[j]-a.map[j])*f; view.exhaustT[j]=a.exhaustT[j]+(b.exhaustT[j]-a.exhaustT[j])*f; }
    for(j=0;j<ARR.length;j++){ var A=a[ARR[j]],B=b[ARR[j]],V=view[ARR[j]], cut=j===2||j===3||j===6||j===7; for(q=0;q<8;q++)V[q]=cut&&B[q]<A[q]?near[ARR[j]][q]:A[q]+(B[q]-A[q])*f; }
    view.t=t; view.phi=((view.phiTotal%720)+720)%720; return view; };
  eng.cycleAt=function(c,phi){ var y=eng.cycle; if(!y)return null; var x=(((phi%720)+720)%720)/2, i=Math.floor(x)%360, j=(i+1)%360, f=x-Math.floor(x), o=(c-1)*360, g=function(a){return a[o+i]+(a[o+j]-a[o+i])*f;}; return {p:g(y.p),T:g(y.T),burn:g(y.burn),mi:g(y.mi),me:g(y.me),V:g(y.V)}; };
  return eng; }

var api={EngineSim:kit.EngineSim,makeEngine:makeEngine,ENGINE_SIM_FIRE:kit.FIRE,ENGINE_SIM_TDC:kit.TDC,_kit:kit};
if(typeof module!=='undefined'&&module.exports)module.exports=api; else for(var q in api)if(q!=='_kit')root[q]=api[q];
})(typeof globalThis!=='undefined'?globalThis:this);
