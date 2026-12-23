const fs=require('fs');global.window=global;require('../page/farm.js');
const F=makeFarm();exports.F=F;
exports.load=async(seed=1)=>{const {instance}=await WebAssembly.instantiate(fs.readFileSync(__dirname+'/../sim.wasm'),{env:{m_sin:Math.sin,m_cos:Math.cos,m_exp:Math.exp,m_log:Math.log}});const E=instance.exports,f=new Float32Array(E.memory.buffer,E.inp(),24);
E.clear();for(const g of F.flex)E.flex(g.x,g.y,g.z,g.H,g.k);E.sethub(...F.hub);
F.P.forEach((p,i)=>{for(const s of p.sup)if(s>=i||s===undefined||isNaN(s))throw Error('bad sup '+i+' '+p.part+' '+p.sup);f.set([...p.x,...p.q,...p.h,p.m,p.area,p.cd,p.vf,p.f,p.bld,p.flex,...p.sup]);E.add()});E.reset(seed);return E};
if(require.main===module)(async()=>{const n=F.P.length,c={};F.P.forEach(p=>c[p.part]=(c[p.part]||0)+1);console.log(n,F.meshKeys.length,JSON.stringify(c));
for(const mph of (process.argv[2]||'65,80,95,110,125,140,155,175,200,220').split(',').map(Number)){const E=await exports.load(3);const st=new Float32Array(E.memory.buffer,E.state(),n*2),po=new Float32Array(E.memory.buffer,E.poses(),n*7);
 let t0=process.hrtime.bigint(),N=0,first={},mxh=0;const S=(x0,z0,x1,z1,T)=>{const k=T*120;for(let i=0;i<k;i++){const u=i/k;E.twister(x0+(x1-x0)*u,z0+(z1-z0)*u,(x1-x0)/T,(z1-z0)/T,mph);E.tick(1/120);N++;if(i%60==0)for(let j=0;j<n;j++){if(!(po[j*7]===po[j*7]))throw Error('nan '+j);if(st[j*2]==1&&po[j*7+1]>mxh)mxh=po[j*7+1]}}};
 E.settop(70,-10);S(70,-10,0,-6,9);S(0,-6,-50,-6,7);
 const g={};F.P.forEach((p,i)=>{const k=p.part;if(p.f&(256|64))return;g[k]=g[k]||[0,0];g[k][1]++;if(st[i*2])g[k][0]++});
 let aw=0,fly=0;for(let i=0;i<n;i++)if(st[i*2]==1){fly++;if(!st[i*2+1])aw++}
 console.log(mph,'ms/tick',(Number(process.hrtime.bigint()-t0)/1e6/N).toFixed(2),'free',fly,'awake',aw,'maxh',mxh.toFixed(0),Object.entries(g).map(([k,[a,b]])=>k+' '+(100*a/b).toFixed(0)).join(' '));}
})()
