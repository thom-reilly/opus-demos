import json,subprocess,sys
import os;os.makedirs('out',exist_ok=True);D,O=sys.argv[1:3];L=[('a',3.8),('b',4.8),('c',7.6),('d',5.2),('e',3.2)];t=0;ev=[]
for n,d in L:
    ev+=[[round(t+a[0],3),*a[1:]] for a in json.load(open(f'{D}/{n}.json')) if a[0]<d];t+=d
ev+=[[0.1,'thunder',.6],[16.3,'thunder',1]];ev.sort(key=lambda a:a[0]);json.dump(ev,open('out/ev.json','w'));print(len(ev),t)
subprocess.run(['node',__file__.replace('cut.py','mix.js'),'out/ev.json',str(t),'out/mix.wav'],check=True)
if O!='-':
    f=''.join(f'[{i}:v]setpts=PTS-STARTPTS[v{i}];' for i in range(len(L)))+''.join(f'[v{i}]' for i in range(len(L)))+f'concat=n={len(L)}:v=1:a=0[v]'
    subprocess.run(['ffmpeg','-y','-loglevel','error',*sum((['-i',f'{D}/{n}.mp4'] for n,_ in L),[]),'-i','out/mix.wav','-filter_complex',f,'-map','[v]','-map',f'{len(L)}:a','-af',f'loudnorm=I=-15:TP=-1.5:LRA=11,afade=out:st={t-.7}:d=0.7','-c:v','libx264','-preset','medium','-crf','18','-maxrate','24M','-bufsize','40M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',O],check=True)
subprocess.run('ffmpeg -hide_banner -i out/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -12',shell=True)
