# cut.py DIR FILM OUT : adds sound to the joined film, from the events each shot wrote (DIR/a.json ...)
import json,subprocess,sys,os
D,F,O=sys.argv[1:4];L=[('a',4.6),('b',6.4),('c',4.8),('d',3.0),('e',5.6),('h',3.6),('f',6.6),('g',4.0)];t=0;ev=[]
for n,d in L:ev+=[[round(t+a[0],3),*a[1:]] for a in json.load(open(f'{D}/{n}.json')) if a[0]<d];t+=d
ev.sort(key=lambda a:a[0]);json.dump(ev,open('/tmp/ev.json','w'));print(len(ev),'sounds',round(t,2),'s')
subprocess.run(['node',os.path.dirname(os.path.abspath(__file__))+'/mix.js','/tmp/ev.json',str(t),'/tmp/mix.wav'],check=True)
if F!='-':subprocess.run(['ffmpeg','-y','-loglevel','error','-i',F,'-i','/tmp/mix.wav','-map','0:v','-map','1:a','-af',f'loudnorm=I=-15.5:TP=-3:LRA=11,aresample=48000,alimiter=limit=.68:level=0,afade=out:st={t-.9}:d=0.9','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-shortest','-movflags','+faststart',O],check=True)
subprocess.run('ffmpeg -hide_banner -i /tmp/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -12',shell=True)
