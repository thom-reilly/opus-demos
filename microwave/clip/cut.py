# usage: cut.py DIR OUT.mp4  - after join.sh: adds the page's own sound, played offline, to DIR/film.mp4
import json,os,subprocess,sys
D,O=sys.argv[1:3];H=os.path.dirname(os.path.abspath(__file__));t=0;ev=[];N=json.load(open(H+'/len.json'))
for n in sorted(N):
    c,l=N[n];e=json.load(open(f'{D}/{n}.json'));ev+=[[round(t+x[0]-c,4),*x[1:],n] for x in e if x[0]>=c];t+=l-c
W=os.path.join(D,'mix');json.dump(ev,open(W+'.json','w'));subprocess.run(['node',H+'/mix.js',W+'.json',str(t),W+'.wav'],check=True)
import re
m=subprocess.run(['ffmpeg','-hide_banner','-i',W+'.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;G=round(-15.5-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',m)[-1]),1)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',D+'/film.mp4','-i',W+'.wav','-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={G}dB,alimiter=limit=.68:level=0,afade=out:st={t-.8}:d=0.8','-c:a','aac','-b:a','256k','-movflags','+faststart',O],check=True);print(round(t,2),'s')
