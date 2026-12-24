import json,subprocess,sys
D,O=sys.argv[1:3];L=[('a',4.4),('b',8.8),('c',5.2),('d',5.6),('e',4.2),('f',4.0),('g',4.4)];t=0;ev=[];LOOPS={'shower','faucet','fill','burst','drain','furnace','blower','dryer','washer','kettle','pour'}
for n,d in L:
    e=[a for a in json.load(open(f'{D}/{n}.json')) if a[0]<d];on={a[2] for a in e if a[1]=='lvl' and a[0]<.05};ev+=[[round(t,3),'lvl',k,0,0] for k in LOOPS-on]+[[round(t+a[0],3),*a[1:]] for a in e];t+=d
ev.sort(key=lambda a:a[0]);json.dump(ev,open('/tmp/ev.json','w'));print(len(ev),t)
subprocess.run(['node',__file__.replace('cut.py','mix.js'),'/tmp/ev.json',str(t),'/tmp/mix.wav'],check=True)
if O!='-':
    f=''.join(f'[{i}:v]trim=0:{L[i][1]},setpts=PTS-STARTPTS[v{i}];' for i in range(len(L)))+''.join(f'[v{i}]' for i in range(len(L)))+f'concat=n={len(L)}:v=1:a=0[v]'
    subprocess.run(['ffmpeg','-y','-loglevel','error',*sum((['-i',f'{D}/{n}.mp4'] for n,_ in L),[]),'-i','/tmp/mix.wav','-filter_complex',f,'-map','[v]','-map',f'{len(L)}:a','-af',f'loudnorm=I=-15.5:TP=-3:LRA=11,aresample=48000,alimiter=limit=.68:level=0,afade=out:st={t-.7}:d=0.7','-c:v','libx264','-preset','fast','-crf','17','-maxrate','21M','-bufsize','40M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',O],check=True)
subprocess.run('ffmpeg -hide_banner -i /tmp/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -12',shell=True)
