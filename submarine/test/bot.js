D.start();let bot2=0,sg=1;const o=D.ship0,G=D.G,W=D.W,log=[];let last='',lh=100,t=0,st=0;const seen=[];
const V=o.p.constructor;
for(;t<420&&G.state!=='end';t+=1/30){
 if(G.state==='play'){const s=-o.p.z;const nb=D.beacons.find(b=>!b.userData.got);let T;if(nb&&nb.position.distanceTo(o.p)<34)T=nb.position;else if(s>925)T=D.beacons[4].position;else{const q=s+17;const f=x=>{let g=-1e9;for(let k=0;k<=q-s+2;k+=3){const h=W.groundAt(W.cx(s+k)+x,-(s+k),W.floorY(s+k)+27);g=Math.max(g,h)}return g};let bx=0,by=1e9;for(const dx of [0,5,-5,10,-10,15,-15]){const h=f(dx)+Math.abs(dx)*.5;if(h<by-1){by=h;bx=dx}}let y=by-Math.abs(bx)*.5+9;T=new V(W.cx(q)+bx,y,-q);}
  const d=T.clone().sub(o.p);let y=Math.atan2(d.x,d.z)-o.yaw;y=Math.atan2(Math.sin(y),Math.cos(y));D.inp.x=Math.max(-1,Math.min(1,-y*1.6));D.inp.y=Math.max(-1,Math.min(1,-Math.atan2(d.y,Math.hypot(d.x,d.z))));D.inp.th=Math.abs(y)>1.2?.3:1;
  if(o.v.length()<3)st+=1/30;else st=Math.max(0,st-1/30);if(st>1.5){bot2=2;st=0;sg=-sg}if(bot2>0){bot2-=1/30;D.inp.th=bot2>1?-.8:1;D.inp.x=.8*sg;D.inp.y=-.9}if(G.waitPing>0){D.inp.th=0} }
 else if(G.state==='chase'){D.inp.th=0;const l=G.chase.l;D.inp.x=l&&l.t<l.d+.2?((o.p.x-D.W.CH.x-l.x)>=0&&l.x<8?1:-1):Math.max(-.6,Math.min(.6,-(o.p.x-D.W.CH.x)*.1));D.inp.y=0}
 D.step(1/30);const x=document.getElementById('say').textContent;if(x!==last){last=x;log.push(t.toFixed(0)+'s '+G.state+' '+(-o.p.z).toFixed(0)+' '+x)}
 if(G.hull<lh-1)log.push(t.toFixed(0)+'s hull '+G.hull.toFixed(0)+' at '+[o.p.x-W.cx(-o.p.z),o.p.y-W.floorY(-o.p.z)].map(v=>v.toFixed(0))+' s'+(-o.p.z).toFixed(0)+' '+G.state);lh=G.hull}
log.push(['pos',o.p.x-W.cx(-o.p.z),o.p.y-W.floorY(-o.p.z),-o.p.z,o.yaw,o.pitch]);log.push(['end',t,G.state,document.getElementById('sum').textContent]);return log
