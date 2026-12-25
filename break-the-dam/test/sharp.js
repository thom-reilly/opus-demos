/* Checks the sharpness rule on made-up machines: node test/sharp.js */
const s=require('fs').readFileSync(__dirname+'/../page/main.js','utf8'),src=s.match(/let low=null,wall=0.*\n/)[0];let bad=0;
const run=(name,cost,cap,ok)=>{const sharp=new Function(src+'return sharp')();let sc=1,ft=16,w=[],sum=0,min=1;for(let f=1;f<=3000;f++){const c=cost(sc,f),t=cap?Math.ceil(c/cap-1e-6)*cap:c;w.push(t);if(f%50===0){ft=w.sort((a,b)=>a-b).slice(0,46).reduce((a,b)=>a+b)/46;w=[];sc=sharp(sc,ft)}if(f>2000){sum+=sc;min=Math.min(min,sc)}}const m=sum/1000,k=ok(m,ft);if(!k)bad++;console.log(k?'ok  ':'BAD ',name,'sharpness',m.toFixed(2),'ms',ft.toFixed(1))};
run('fast computer, 60 fps screen',q=>12*q*q,16.67,m=>m>.99);
run('fast phone held to 30 fps',q=>8,33.33,m=>m>.99);
run('held to 30 fps after a slow start',(q,f)=>f<20?50:8,33.33,m=>m>.99);
run('slow graphics card, any fps',q=>4+40*q*q,0,(m,t)=>m<.75&&t<21);
run('slow graphics card, 60 fps screen',q=>2+30*q*q,16.67,(m,t)=>m<.9&&t<21);
run('very slow graphics card',q=>10+80*q*q,0,m=>m<.62);
run('goes on battery after 20 s',(q,f)=>f<1000?8:33.3,0,m=>m>.99);
process.exit(bad)
