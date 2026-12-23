eval(require('fs').readFileSync(__dirname+'/../src/world.js','utf8')+';globalThis.W=makeWorld()');
let prev=null;const out=[];
for(let s=0;s<940;s+=2){const c=W.cx(s),f=W.floorY(s);const m=new Map();for(let x=-60;x<=60;x+=2)for(let h=2;h<=44;h+=2){const X=Math.round((c+x)/2)*2,Y=Math.round((f+h)/2)*2;if(W.field(X,Y,-s)>3.2)m.set(X+','+Y,[X,Y])}
let r;if(!prev)r=m;else{r=new Map();const q=[];for(const[k,v]of m)if(prev.has(k)){r.set(k,v);q.push(v)}while(q.length){const[x,y]=q.pop();for(const[a,b]of[[2,0],[-2,0],[0,2],[0,-2]]){const k=(x+a)+','+(y+b);if(m.has(k)&&!r.has(k)){r.set(k,m.get(k));q.push(m.get(k))}}}}
out.push([s,r.size]);if(!r.size){console.log('BLOCKED',s);break}prev=r}
console.log(out.filter(o=>o[1]<150).map(o=>o.join(':')).join(' '),'min',Math.min(...out.map(o=>o[1])))
