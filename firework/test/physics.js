// node test/physics.js : fires every size and prints height, time and width, then the ways to get it wrong
global.window=global;require('../page/design.js');require('../page/sim.js');
const go=(D,l)=>{const S=makeSim({sparks:200000,puffs:900});let b,dud,mx=0,al=0;S.onburst=x=>b=x;S.ondud=s=>dud=s;S.launch(D,{exact:1});const t0=Date.now();while(S.busy()&&S.t<60){S.advance(1/60);mx=Math.max(mx,S.n);al+=S.up}console.log(l.padEnd(16),dud?'hit the water, peak '+dud.peak.toFixed(0)+' m':`burst ${b.height.toFixed(0)} m at ${b.fuse.toFixed(1)} s going ${b.vy.toFixed(0)} m/s, ${(2*Math.sqrt(b.rad)).toFixed(0)} m wide, ${b.lit}/${b.all} lit, over at ${S.t.toFixed(1)} s, sparks ${al}`,(Date.now()-t0)+' ms')};
for(const s of FW.SIZES){const p=SPEC[s];console.log(s+'in v0',p.v0.toFixed(0),'peak',p.H.toFixed(0),'m',p.T.toFixed(1),'s');go({...FW.PRE.peony[1](),size:s},'  peony')}
for(const k in FW.PRE)go(FW.PRE[k][1](),k);
const P=o=>({...FW.PRE.peony[1](),...o});go(P({fuse:.5}),'short fuse');go(P({fuse:1.6}),'long fuse');go(P({fuse:1.9,lift:.5}),'dud');go(P({burst:.4}),'weak burst');go(P({burst:2}),'overpowered');go(P({lift:.4}),'weak lift');
for(const k in FW.PRE){const D=FW.PRE[k][1](),c=FW.encode(D),e=FW.encode(FW.decode(c));if(c!==e)console.log('code mismatch',k);else process.stdout.write(k+' '+c.length+' ok, ')}console.log()
