const {chromium}=require('playwright'),fs=require('fs');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',m=>/perform/.test(m.text())||console.log(m.text().slice(0,600)));
await p.setContent('<canvas id=c></canvas><script>'+fs.readFileSync(__dirname+'/../page/sim.js')+';window.Sim=Sim</script>');
await p.evaluate(()=>{const N=40,gl=document.getElementById('c').getContext('webgl2');gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');const s=new Sim(gl,N,true);s.dt=5;
const d=new Float32Array(s.W*s.Hh*4);for(let q=0;q<s.W*s.Hh;q++){const x=q%s.W,y=q/s.W|0,j=(y/N|0)*s.C+(x/N|0),i=x%N-20,k=y%N-20;d[q*4+1]=j>0&&j<20&&i*i+k*k<49?10:0}
gl.bindTexture(gl.TEXTURE_2D,s.V[3]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,s.W,s.Hh,gl.RGBA,gl.FLOAT,d);
const nm=t=>{const a=s.read(t);let m=0,sum=0,at=0;for(let q=0;q<a.length;q+=4){sum+=a[q];if(Math.abs(a[q])>m){m=Math.abs(a[q]);at=q/4}}const x=at%s.W,y=at/s.W|0;return m.toFixed(4)+' sum '+sum.toFixed(3)+' at '+[x%N,(y/N|0)*s.C+(x/N|0),y%N]};
s.run('div',[s.D],{V:s.V[3]});console.log('div0',nm(s.D));
for(let i=1;i<9;i++){s.cycle(0);s.run('proj',[s.V[1]],{V:s.V[3],P:s.L[0].P[0]});s.run('div',[s.V[2]],{V:s.V[1]});console.log(i,'div',nm(s.V[2]))}});await b.close()})()
