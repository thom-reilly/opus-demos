#!/bin/bash
# how loud each half second of the clip's sound is: test/levels.sh OUTDIR (after clip/rec.py)
cd "$(dirname "$0")/.."; python3 - "$1" <<'P'
import json,subprocess,sys,array,math
D=sys.argv[1];t=0;ev=[];N=json.load(open('clip/len.json'))
for n in 'abcdefg':
    ev+=[[round(t+x[0],4),*x[1:],n] for x in json.load(open(f'{D}/{n}.json'))];t+=N[n]
json.dump(ev,open('/tmp/lv.json','w'));subprocess.run(['node','clip/mix.js','/tmp/lv.json',str(t),'/tmp/lv.wav'],check=True)
f=array.array('f',open('/tmp/lv.wav.f32','rb').read());q=48000
t=0
for n in 'abcdefg':
    r=[]
    for i in range(int(N[n]*2)):
        a=f[int((t+i/2)*q)*2:int((t+i/2+.5)*q)*2];r.append('%d/%d'%(round(20*math.log10(math.sqrt(sum(x*x for x in a)/len(a))+1e-6)),round(20*math.log10(max(map(abs,a))+1e-6))))
    t+=N[n];print(n,' '.join(r))
P
