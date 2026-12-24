# usage: cut.py DIR OUT.mp4  - after join.sh: adds the page's own sound, played offline, to DIR/film.mp4
import json,os,subprocess,sys
D,O=sys.argv[1:3];H=os.path.dirname(os.path.abspath(__file__));t=0;ev=[]
for n in 'abcdefghijk':
    e=json.load(open(f'{D}/{n}.json'));ev+=[[round(t+x[0],4),*x[1:],n] for x in e];t+=len(e)/60
W=os.path.join(D,'mix');json.dump(ev,open(W+'.json','w'));subprocess.run(['node',H+'/mix.js',W+'.json',str(t),W+'.wav'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',D+'/film.mp4','-i',W+'.wav','-map','0:v','-map','1:a','-c:v','copy','-af',f'loudnorm=I=-17:TP=-3:LRA=11,aresample=48000,alimiter=limit=.68:level=0,afade=out:st={t-.8}:d=0.8','-c:a','aac','-b:a','256k','-movflags','+faststart',O],check=True);print(round(t,2),'s')
