from paths import FILM, WORK, PAGE
import sys, numpy as np, json, base64, subprocess, os
from scipy.signal import fftconvolve, resample_poly
S=FILM+'/src/audio.py'; s=open(S).read(); s=s[:s.index('GAIN = 1.75')]; g_={'__name__':'x','__file__':S}; sys.argv=['x',WORK+'/x.wav']; exec(s,g_); globals().update({k:v for k,v in g_.items() if not k.startswith('__')})
D=PAGE+'/snd/'; os.makedirs(D,exist_ok=True); R=[]
def pcm(name,x,peak=.9):
    x=resample_poly(x,2,3); x=x/np.abs(x).max()*peak; n=len(x); x[-200:]*=np.linspace(1,0,200); R.append(dict(n=name,r=32000,b=base64.b64encode((x*32767).astype('<i2').tobytes()).decode()))
g=rng(9)
for i in range(6): pcm(f'claw{i}',claws(g),.8)
for i in range(5): pcm(f'moss{i}',moss(g),.8)
for i in range(6): pcm(f'leaf{i}',crunch(g,1.)[:int(.36*SR)],.8)
for i in range(3): pcm(f'nut{i}',shell(g,True),.9)
z=np.linspace(0,1,int(1.1*SR)); pcm('rustle',rustle(1.1,g)*(1-z)**1.6*ss(0,.03,z),.7)
x=np.zeros(int(.7*SR)); q=np.arange(int(.5*SR))/SR; f=58+92*np.exp(-q/.035); put(x,0,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-q/.085),1.); put(x,0,burst(.3,90,900,g,.001,.035),.3); put(x,0,burst(.2,900,6000,g,.001,.014),.1); [put(x,a,claws(g,1.3),.4) for a in (0,.02,.05)]; pcm('land',x,.95)
json.dump(R,open(PAGE+'/data/steps.json','w'),separators=(',',':')); print('steps MB',os.path.getsize(PAGE+'/data/steps.json')/1e6)
def mp3(name,x,kb,peak=.8):
    x=np.atleast_2d(x.T).T; x=x/np.abs(x).max()*peak; p=subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar','48000','-ac',str(x.shape[1]),'-i','-','-b:a',f'{kb}k','-ar','44100',D+name],input=x.astype('<f4').tobytes()); assert p.returncode==0
def loop(x,L,F=3): L=int(L*SR); F=int(F*SR); w=ss(0,1,np.linspace(0,1,F))[:,None]; y=x[:L].copy(); y[:F]=x[:F]*np.sqrt(w)+x[L:L+F]*np.sqrt(1-w); return np.concatenate([y,y[:2*SR]])
A=ambience(); TA=TAU; mp3('wind.mp3',loop(A,26),88)
# night: soft crickets
m=int(14*SR); o=np.zeros((m,2)); 
for c in range(5):
    p=g.uniform(-.8,.8); f0=g.uniform(4100,5200); at=g.uniform(0,.6); rate=g.uniform(.5,.95); lev=g.uniform(.2,1)
    while at<13.8:
        for k in range(3): n=int(.026*SR); q=np.linspace(0,1,n); i=int((at+k*.043)*SR); y=np.sin(2*np.pi*f0*np.arange(n)/SR)*np.sin(np.pi*q)**.7*lev; e=min(n,m-i); o[i:i+e,0]+=y[:e]*np.sqrt((1-p)/2); o[i:i+e,1]+=y[:e]*np.sqrt((1+p)/2)
        at+=rate*g.uniform(.93,1.09)
o=o*.9+conv(np.pad(o,((0,N-m),(0,0))),FAR)[:m]*.35; mp3('crickets.mp3',loop(o,11,2),64,.6)
def owl(g): return [(0,note(690,760,.72,40,.10)),(3.0,note(720,735,.10,0,.1)*.55),(3.22,note(730,745,.12,0,.1)*.5),(3.5,note(760,690,1.15,55,.12,.55)*.95)]
def song(name,fn,seed,wet=.9):
    g=rng(seed); p=fn(g); d=max(a+len(x)/SR for a,x in p); o=np.zeros(int((d+1.1)*SR)); [put(o,a,x) for a,x in p]; w=fftconvolve(o,FAR.mean(1))[:len(o)]; w*=np.abs(o).max()/np.abs(w).max(); y=o*.55+w*wet*.6; y[-4000:]*=np.linspace(1,0,4000); mp3(name+'.mp3',y,56,.85)
for nm,fn,k in (('robin',robin,3),('tit',tit,2),('chaffinch',chaffinch,1),('goldcrest',goldcrest,1),('nuthatch',nuthatch,1),('pigeon',pigeon,1),('drum',drum,1),('owl',owl,1)):
    for i in range(k): song(f'{nm}{i}',fn,300+i*7)
os.system('ls -la '+D+' | awk "{print \\$5,\\$9}"')
