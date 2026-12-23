# a boot in dry leaves: a dull heel, then many separate brittle breaks. Every break is a scrap of noise, never a tone, because a short ringing tone is what a drop of water sounds like.
import numpy as np
from scipy.signal import butter, sosfilt
SR=32000
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo/(SR/2),min(hi/(SR/2),.98)],'band',output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),output='sos'),x)
def snap(g,big):
    d=g.uniform(.0005,.0016)*(1+2.2*big); n=int(d*7*SR)+8; q=np.arange(n)/SR; lo=g.uniform(900,2600)*(1-.45*big); x=bp(g.normal(size=n+64),lo,lo*g.uniform(2.4,4.2),1)[64:]; return x/(np.abs(x).max()+1e-9)*np.exp(-q/d)*(1-np.exp(-q/.00006))
def press(g,n,span,shape=1.5,dur=.5):
    o=np.zeros(int(dur*SR)); t=np.minimum(g.gamma(shape,span/shape,n),dur-.06)
    for a in t:
        big=float(g.random()<.12); x=snap(g,big); v=min(1.6,10**g.normal(-.75,.36))*(1.7 if big else 1); i=int(a*SR); k=min(len(x),len(o)-i); o[i:i+k]+=x[:k]*v
    return o
def boot(g,P):
    D=.62; o=np.zeros(int(D*SR)); q=np.arange(int(.12*SR))/SR
    th=lp(g.normal(size=len(q)+200),P['tf'],2)[200:]; th=th/np.abs(th).max()*np.exp(-q/.020)*(1-np.exp(-q/.0025)); o[:len(q)]+=th*P['thump']
    h=press(g,int(P['n']*.55),P['span']*.8); o[:len(h)]+=h
    toe=int(g.uniform(.085,.13)*SR); h=press(g,P['n'],P['span'],1.9); k=min(len(h),len(o)-toe); o[toe:toe+k]+=h[:k]*.8
    if P.get('rus'):  # leaves sliding over each other: hundreds of tiny scrapes that swell and fade with the foot
        m=int(P.get('rn',420)); r=np.zeros(len(o)); w=P.get('rw',.17)
        for a in np.clip(np.concatenate([g.normal(.055,.030,m//3),g.normal(.055+w,.060,m-m//3)]),.004,D-.05):
            n=int(g.uniform(.0015,.005)*SR); f=g.uniform(1500,5200); x=bp(g.normal(size=n+64),f,f*1.9,1)[64:]*np.hanning(n); i=int(a*SR); r[i:i+n]+=x/(np.abs(x).max()+1e-9)*10**g.normal(-.35,.25)
        o+=r*P['rus']
    o=lp(o,P['top'],1); o[-900:]*=np.linspace(1,0,900); return o/np.abs(o).max()*.85
def log(g):  # on a fallen log or a low branch: a knock of wood and a few flakes
    o=np.zeros(int(.4*SR)); q=np.arange(int(.2*SR))/SR; x=bp(g.normal(size=len(q)),90,420,1); o[:len(q)]+=x/np.abs(x).max()*np.exp(-q/.028)*(1-np.exp(-q/.0012)); h=press(g,14,.05,1.3,.35); o[:len(h)]+=h*.30; o[-600:]*=np.linspace(1,0,600); return o/np.abs(o).max()*.85
