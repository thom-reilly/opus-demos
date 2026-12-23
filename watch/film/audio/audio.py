# All sound is synthesised here. Every tick is a contact event logged by the simulation, placed where the film shows it.
import numpy as np,json,os
from scipy.signal import butter,sosfilt,fftconvolve
here=os.path.dirname(os.path.abspath(__file__)); M=json.load(open(here+'/../out/meta.json')); SR=48000; FPS=M['fps']; NF=M['nf']; F=sum(NF)+M['tail']; DUR=F/FPS; N=int(DUR*SR); rng=np.random.default_rng(3)
sim=np.array(M['sim']); fr=np.arange(len(sim))*M['step']; cut=np.cumsum([0]+NF); T=cut/FPS
tick=np.zeros((N+SR*4,2)); mus=np.zeros_like(tick); fx=np.zeros_like(tick)
def add(buf,t,s,g=1.,pan=0.):
    i=int(t*SR); 
    if i<0 or i>=N: return
    s=s[:len(buf)-i]; buf[i:i+len(s),0]+=s*g*np.sqrt(.5*(1-pan)); buf[i:i+len(s),1]+=s*g*np.sqrt(.5*(1+pan))
def modal(fs,dec,amp,L): t=np.arange(int(L*SR))/SR; return sum(a*np.exp(-t/d)*np.sin(2*np.pi*f*t+p) for f,d,a,p in zip(fs,dec,amp,rng.uniform(0,6,len(fs))))
def click(speed,kind,force):
    k=speed**.30; st=min(6,speed**-.42); f0=np.array([2350,3480,5120,6900,9400,12100.])*(1.07 if kind=='B' else 1.); 
    if kind=='P': f0=f0*.62
    f0=f0*k*rng.uniform(.995,1.005,6); d=np.array([.010,.0075,.006,.004,.003,.002])*st*1.4; a=np.array([.7,1,.8,.5,.35,.2]); s=modal(f0,d,a,.10*st+.05); n=rng.normal(size=int(.004*st*SR)); n*=np.exp(-np.arange(len(n))/(.0008*st*SR)); s[:len(n)]+=n*.8
    if speed<.5: s=s+.8*modal([92*k*2,141*k*2],[.12,.08],[1,.6],.10*st+.05)
    return s*force
ev=[l.split() for l in open(here+'/../sim/events.txt')]; ev=[(float(a),b,float(c)) for a,b,c,_ in ev]
for i in range(len(NF)):
    if i<4: continue
    a,b=cut[i],(cut[i+1] if i<6 else F); m=(fr>=a)&(fr<=b-(M['step'] if i<6 else 0)); s=sim[m]; f=fr[m]
    for t,k,w in ev:
        if s[0]<=t<=s[-1] and np.ptp(s)>0:
            ff=np.interp(t,s,f); sp=float(np.interp(t,s,np.gradient(s,f)))*FPS; g={'A':.85,'B':.8,'P':.35+.35*min(1,w/60)}[k]; 
            tt=ff/FPS; far=1. if i<6 else np.interp(tt,[T[6],T[7]],[1.,.30]); 
            if tt>T[7]: far*=np.interp(tt,[T[7],T[7]+4.2],[1,.75])
            add(tick,tt,click(sp,k,g),.32*far*(1.25 if sp<.3 else 1),rng.uniform(-.12,.12))
# rotor: bearing rush and winding pawls follow the simulated speed
d=np.fromfile(here+'/../sim/full.bin',np.float32).reshape(-1,7)
for i in(1,2):
    n0,n1=int(T[i]*SR),int(T[i+1]*SR); t=np.arange(n0,n1)/SR; s=np.interp(t*FPS,fr,sim); w=np.abs(np.interp(s*20000,np.arange(len(d)),d[:,6]))/(2*np.pi); ph=np.interp(s*20000,np.arange(len(d)),np.r_[0,np.cumsum(np.abs(np.diff(d[:,0])))])/(2*np.pi)
    nz=rng.normal(size=len(t)); lo=sosfilt(butter(2,[180,900],'band',fs=SR,output='sos'),nz); hi=sosfilt(butter(2,[2500,7000],'band',fs=SR,output='sos'),nz); sw=np.sin(2*np.pi*(ph)); g=np.clip(w/3,0,1.3); env=np.minimum(1,np.minimum((t-t[0])/.08,(t[-1]-t)/.08)); x=(lo*.55*g**1.2+hi*.13*g**1.6)*env*(1 if i==1 else .6)
    fx[n0:n1,0]+=x*(.75-.35*sw)*.5; fx[n0:n1,1]+=x*(.75+.35*sw)*.5
    k=np.floor(ph*8.47*1.5); j=np.where(np.diff(k)>0)[0]
    for q in j: add(fx,t[q],modal([3100*rng.uniform(.97,1.03),5200,7900],[.004,.003,.002],[1,.7,.4],.03),.05*(1. if i==1 else 1.5),.3*np.sin(q))
# music: 75 bpm so that the watch's five beats a second land on sixteenth notes
def note(m): return 440*2**((m-69)/12)
def pad(m,t0,L,g,br=6,att=1.2,rel=1.6):
    t=np.arange(int((L+rel)*SR))/SR; e=np.clip(t/att,0,1)**1.5*np.clip((L+rel-t)/rel,0,1)**1.5; o=np.zeros((len(t),2))
    for c in(0,1):
        for det in(-.06,.0,.055):
            f=note(m+det*(1 if c else .8)); p=rng.uniform(0,6); 
            for h in range(1,br+1): o[:,c]+=np.sin(2*np.pi*f*h*t+p*h+.4*np.sin(2*np.pi*.17*t+c+h))/h**1.9
    i=int(t0*SR); o=o[:max(0,len(mus)-i)]; mus[i:i+len(o)]+=o*(e[:len(o),None])*g
def bell(m,t0,g,pan=0): t=np.arange(int(3.2*SR))/SR; f=note(m); s=(np.sin(2*np.pi*f*t)*np.exp(-t/1.1)+.45*np.sin(2*np.pi*2.0*f*t)*np.exp(-t/.6)+.18*np.sin(2*np.pi*3.01*f*t)*np.exp(-t/.3)+.06*np.sin(2*np.pi*5.4*f*t)*np.exp(-t/.10))*np.minimum(1,t/.004); add(mus,t0,s,g,pan)
def sub(t0,g,f0=62,f1=34,L=2.2): t=np.arange(int(L*SR))/SR; f=f1+(f0-f1)*np.exp(-t/.12); add(mus,t0,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.7)*np.minimum(1,t/.004),g)
pad(26,0,T[4]+.5,.036,10,2.5); pad(38,.8,T[4]-.8,.032,7,2.5); pad(45,T[1],T[4]-T[1],.022,6,2); pad(50,T[2],T[4]-T[2],.020,6,2); pad(53,T[3],T[4]-T[3],.022,6,1.5)
start=np.interp(16.6186,sim[(fr>=cut[4])&(fr<cut[5]-1)],fr[(fr>=cut[4])&(fr<cut[5]-1)])/FPS
# riser into the first tick, then near silence
L=T[4]-T[3]; t=np.arange(int(L*SR))/SR; nz=rng.normal(size=len(t)); r=sosfilt(butter(2,[300,2400],'band',fs=SR,output='sos'),nz)*(t/L)**3*.16*np.clip((L-t)/.05,0,1); add(fx,T[3],r,1.)
sub(start,.42); 
pad(38,start+.3,T[5]-start-.5,.034,6,2.5); pad(57,start+2.5,T[5]-start-2.9,.016,5,2.5)
Q=.8; b0=T[5]; bar=3.2 # D minor -> B flat -> F -> C, resolving to D major at the reveal
prog=[(38,[62,65,69]),(34,[62,65,70]),(41,[60,65,69]),(36,[60,64,67]),(38,[62,66,69])]
for k,(b,ch) in enumerate(prog):
    t0=b0+k*bar; L=bar if k<4 else DUR-t0-1.2
    pad(b,t0,L-.1,.050,8,.35,1.); pad(b+12,t0,L-.1,.026,6,.5,1.)
    for m in ch: pad(m,t0,L-.1,.0125*(1+.18*k),7,.9,1.1)
    if k>=2: pad(ch[-1]+12,t0,L-.1,.007*(k-1),5,1.2,1.2)
    seq=[ch[0]+12,ch[2]+12,ch[1]+12,ch[2]+12]*4
    for j in range(8 if k<4 else 10):
        if j%8 in(0,2,3,5,6): bell(seq[j]+(12 if j%4==3 else 0),t0+j*Q/2,.030+.006*k,.35*np.sin(j*1.7+k))
    sub(t0,.16+.03*k)
# reveal sweeps
for t0 in(T[7]+.15,T[7]+1.35):
    L=1.6; t=np.arange(int(L*SR))/SR; nz=rng.normal(size=len(t)); s=sosfilt(butter(2,[3000,9000],'band',fs=SR,output='sos'),nz)*np.sin(np.pi*t/L)**2*.05; i=int(t0*SR); p=t/L; fx[i:i+len(s),0]+=s*np.cos(p*np.pi/2); fx[i:i+len(s),1]+=s*np.sin(p*np.pi/2)
def verb(x,L,w,lp,pre=.012):
    n=int(L*SR); e=np.exp(-np.arange(n)/SR*6.9/L); o=np.zeros_like(x)
    for c in(0,1): ir=sosfilt(butter(1,lp,'low',fs=SR,output='sos'),rng.normal(size=n))*e; ir/=np.sqrt((ir**2).sum()); o[:,c]=fftconvolve(np.r_[np.zeros(int(pre*SR)),x[:-int(pre*SR),c]],ir)[:len(x)]
    return o*w
mix=tick+verb(tick,1.1,.16,6000)+fx+verb(fx,1.6,.18,5000)+mus*.85+verb(mus,3.2,.34,3500); mix=mix[:N]; tt=np.arange(N)/SR; mix*=(np.clip(tt/.4,0,1)*np.clip((DUR-tt)/.9,0,1))[:,None]
mix=sosfilt(butter(2,28,'high',fs=SR,output='sos'),mix,axis=0); mix/=np.percentile(np.abs(mix),99.97)/.80; mix=np.tanh(mix*1.05)*.93
from scipy.io import wavfile; wavfile.write(here+'/../out/audio.wav',SR,(mix*32767).astype(np.int16)); print('audio',DUR,'start tick at',start,'rms',[round(float(np.sqrt((mix[int(a*SR):int(b*SR)]**2).mean())),3) for a,b in zip(T[:-1],T[1:])])
