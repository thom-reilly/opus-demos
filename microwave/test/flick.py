# finds sudden brightness jumps in a shot: python3 test/flick.py FILE.mp4 ...
import subprocess,sys
for f in sys.argv[1:]:
    t=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-vf','scale=480:-1,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-','-f','null','-'],capture_output=True,text=True).stdout
    a=[float(l.split('=')[1]) for l in t.splitlines() if 'YAVG' in l];d=sorted(((abs(a[i]*2-a[i-1]-a[i+1]),i) for i in range(1,len(a)-1)),reverse=True)[:3];print(f,len(a),'frames, brightness %.0f to %.0f'%(min(a),max(a)),'worst jumps',[(round(x,2),i) for x,i in d])
