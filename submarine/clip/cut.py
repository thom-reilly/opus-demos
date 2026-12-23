import json,subprocess,sys
D=sys.argv[1];L=[('title',2.2),('reef',3.6),('wreck',3.3),('whale',3.6),('arch',3.8),('glimpse',6),('ping',5.6),('eye',6.1),('coil',5.2),('chase',5.6),('finale',5.6)]
X={'coil':[[.03,'call',1,6,1]],'glimpse':[[.4,'call',.55,5,.8]],'ping':[[0,'tension',1]],'eye':[[0,'tension',0]],'chase':[[0,'tension',2.4]],'finale':[[0,'tension',0],[.05,'end']],'wreck':[[.8,'creak']]}
t=0;ev=[]
for n,d in L:
    e=json.load(open(f'{D}/{n}.json'))+X.get(n,[])
    ev+=[[round(t+a[0],3),*a[1:]] for a in e if a[0]<d];print(f'{t:5.1f} {n}',[a[:2] for a in e if a[1]!='engine']);t+=d
ev.sort(key=lambda a:a[0]);json.dump(ev,open('ev.json','w'));print('total',t)
subprocess.run(['node','mix.js','ev.json',str(t),'mix.wav'],check=True)
subprocess.run('ffmpeg -hide_banner -i mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -14',shell=True)
if len(sys.argv)>2:
    f=''.join(f'[{i}:v]trim=0:{d},setpts=PTS-STARTPTS[v{i}];' for i,(n,d) in enumerate(L))+''.join(f'[v{i}]' for i in range(len(L)))+f'concat=n={len(L)}:v=1:a=0,fade=out:st={t-.8}:d=0.8[v]'
    subprocess.run(['ffmpeg','-y','-loglevel','error',*sum((['-i',f'{D}/{n}.mp4'] for n,_ in L),[]),'-i','mix.wav','-filter_complex',f,'-map','[v]','-map',f'{len(L)}:a','-af',f'{sys.argv[3] if len(sys.argv)>3 else "anull"},alimiter=limit=.84:level=0,afade=out:st={t-1.2}:d=1.2','-c:v','libx264','-preset','slow','-crf','17','-maxrate','24M','-bufsize','40M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',sys.argv[2]],check=True)
