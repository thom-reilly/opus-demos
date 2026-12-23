import numpy as np, sys
from scipy.ndimage import gaussian_filter
def load(fn,w,h): return np.fromfile(fn,np.float16).astype(np.float32).reshape(h,w,3)
def tm(x):
    # filmic curve with gentle highlight roll-off and slight desaturation of hot highlights
    x=np.maximum(x,0); L=x@np.array([.2126,.7152,.0722],np.float32); 
    f=lambda v:(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14)
    k=np.clip((L-1.2)/6,0,1)[...,None]*.7; x=x*(1-k)+L[...,None]*k; return np.clip(f(x*.62),0,1)
def grade(x,exp=1.,bloom=.055,seed=0,grain=.012,vig=.28):
    h,w=x.shape[:2]; x=x*exp; b=0
    y=np.minimum(x,40.); s=h/1080.
    for sg,wt in((2.5,.45),(9,.3),(34,.17),(110,.08)): b=b+wt*gaussian_filter(y,(sg*s,sg*s,0),truncate=3)
    x=x*(1-bloom)+b*bloom
    Y,X=np.mgrid[0:h,0:w]; r2=((X-w/2)**2+(Y-h/2)**2)/((w/2)**2+(h/2)**2); x=x*(1-vig*r2**1.3)[...,None]
    o=tm(x); o=np.where(o<.0031308,12.92*o,1.055*o**(1/2.4)-.055)
    if grain: g=np.random.default_rng(seed).normal(size=(h,w)).astype(np.float32); g=gaussian_filter(g,.6*max(s,.6)); g/=g.std(); o=o+(g*grain*(.35+.65*(1-np.abs(2*o.mean(-1)-1))))[...,None]
    return np.clip(o,0,1)
if __name__=='__main__':
    from PIL import Image
    d,w,h,e=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4])
    for i in map(int,sys.argv[6:]): Image.fromarray((grade(load(f'{d}/f{i:05d}.half',w,h),e)*255+.5).astype(np.uint8)).save(f'{sys.argv[5]}{i}.png')
