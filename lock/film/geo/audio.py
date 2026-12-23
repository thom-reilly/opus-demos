# Every click is a contact the simulation reported, at the moment the film shows it. Under it, a low pad.
import numpy as np,json,base64,os
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
M=json.load(open('meta.json')); To=json.load(open('tones.json')); SR=48000; DUR=M['dur']; N=int(DUR*SR); rng=np.random.default_rng(5); dry=np.zeros((N+SR*4,2)); mus=np.zeros_like(dry)
REF=dict(stack=40,pick=14,seat=14,ledge=60,over=25,bind=50,open=300,stop=600); G=dict(stack=.10,pick=.14,seat=.16,ledge=.55,over=.18,bind=.5,open=.8,stop=1.15)
def add(b,t,s,g,pan=0):
    i=int(t*SR)
    if i<0 or i>=N: return
    s=s[:len(b)-i]; b[i:i+len(s),0]+=s*g*np.sqrt(.5*(1-pan)); b[i:i+len(s),1]+=s*g*np.sqrt(.5*(1+pan))
for e in M['ev']:
    s=np.frombuffer(base64.b64decode(To[e['k']+str(e['i'])]),np.float32); r=max(.16,min(1,e['r'])); p=r**.38 # slowed clicks ring lower and longer
    if p<.97: x=np.arange(0,len(s)-1,p); s=np.interp(x,np.arange(len(s)),s)
    add(dry,e['t'],s,G[e['k']]*min(1.4,(e['v']/REF[e['k']])**.6)*.8,(e['i']-2)*.15)
def note(m): return 440*2**((m-69)/12)
def pad(m,a,b,g,h=6,at=.8,re=1.2):
    t=np.arange(int((b-a+re)*SR))/SR; e=np.clip(t/at,0,1)**1.5*np.clip((b-a+re-t)/re,0,1)**1.5
    for c in(0,1):
        o=sum(np.sin(2*np.pi*note(m+d*(1 if c else .7))*k*t+rng.uniform(0,6))/k**1.9 for d in(-.06,0,.05) for k in range(1,h+1)); i=int(a*SR); o=(o*e)[:len(mus)-i]; mus[i:i+len(o),c]+=o*g
def sub(t0,g,f0=70,f1=36,L=2.): t=np.arange(int(L*SR))/SR; f=f1+(f0-f1)*np.exp(-t/.10); add(mus,t0,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.6)*np.minimum(1,t/.004),g)
f2,fo=M['f2'],M['fo']; sets=[e['t'] for e in M['ev'] if e['k']=='ledge']
pad(38,0,f2-.35,.030); pad(45,.6,f2-.4,.018); pad(50,1.6,f2-.4,.014)
pad(38,f2+.9,fo-.25,.034,8,.9,.25); pad(53,sets[2],fo-.25,.016,6,.5,.25); pad(57,sets[3],fo-.25,.016,6,.4,.25)
for m,g in((26,.05),(38,.045),(45,.026),(54,.020),(57,.018),(62,.016),(66,.010)): pad(m,fo+.05,DUR-1.2,g,8,.12,1.1)
sub(sets[0],.10); sub(f2,.42,60,30,2.4); [sub(s,.12) for s in sets[2:4]]; sub(fo+.05,.55,80,37,2.6)
L=1.5; t=np.arange(int(L*SR))/SR; w=sosfilt(butter(2,[500,3600],'band',fs=SR,output='sos'),rng.normal(size=len(t)))*np.sin(np.pi*t/L)**2*.035; add(mus,.85,w,1.,-.2) # the front lifting away
def verb(x,L,w,lp):
    n=int(L*SR); e=np.exp(-np.arange(n)/SR*6.9/L); o=np.zeros_like(x)
    for c in(0,1): ir=sosfilt(butter(1,lp,'low',fs=SR,output='sos'),rng.normal(size=n))*e; ir/=np.sqrt((ir**2).sum()); o[:,c]=fftconvolve(np.r_[np.zeros(600),x[:-600,c]],ir)[:len(x)]
    return o*w
mix=(dry+verb(dry,.9,.16,7000)+mus*.9+verb(mus,2.6,.3,3500))[:N]; tt=np.arange(N)/SR; mix*=(np.clip(tt/.05,0,1)*np.clip((DUR-tt)/.7,0,1))[:,None]; mix=sosfilt(butter(2,28,'high',fs=SR,output='sos'),mix,axis=0); mix/=np.percentile(np.abs(mix),99.97)/.82; mix=np.tanh(mix*1.55)*.93; wavfile.write('audio.wav',SR,(mix*32767).astype(np.int16))
print('peaks per half second',[round(float(np.abs(mix[int(a*SR):int((a+.5)*SR)]).max()),2) for a in np.arange(0,DUR-.5,.5)])
