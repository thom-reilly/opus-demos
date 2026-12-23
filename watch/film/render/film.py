# grade, captions and the closing reveal. usage: film.py W H rawdir wiredir outmp4 [f0 f1] [workers]
import sys,json,os,subprocess,numpy as np
from multiprocessing import Pool
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from grade import *
A=sys.argv; W,H=int(A[1]),int(A[2]); RAW,WIRE,OUT=A[3:6]; here=os.path.dirname(os.path.abspath(__file__)); M=json.load(open(here+'/../out/meta.json')); NF=M['nf']; TOT=sum(NF); TAIL=M['tail']; F0=int(A[6]) if len(A)>6 else 0; F1=int(A[7]) if len(A)>7 else TOT+TAIL; NW=int(A[8]) if len(A)>8 else 7
CUT=np.cumsum([0]+NF)
def ss(x,a,b): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
CAP=json.load(open(here+'/caps/caps.json')); _c={}
def cap(i):
    if i not in _c: im=Image.open(f'{here}/caps/c{i}.png').resize((W,H),Image.LANCZOS); _c[i]=np.asarray(im,np.float32)/255
    return _c[i]
_m=[None]
def mask():
    if _m[0] is None: im=Image.open(here+'/caps/code.png').convert('L'); s=H/1080; _m[0]=np.asarray(im.resize((W,int(im.height*s)),Image.LANCZOS),np.float32)/255
    return _m[0]
def expo(f):
    i=min(int(np.searchsorted(CUT,f,'right')-1),len(NF)-1); return M['exp'][i]
def make(f):
    h=load(f'{RAW}/f{f:05d}.half',W,H); e=expo(f); t=f/M['fps']; 
    fade=ss(t,.0,.9); im=grade(h,e*fade,seed=f)
    k=f-TOT
    if k>=0:
        x=(np.arange(W)+.5)/W; y=(np.arange(H)+.5)/H; w_=load(f'{WIRE}/f{f:05d}.half',W,H); s=k/M['fps']
        d=(x[None]*.82+y[:,None]*.18); p1=-.12+1.24*ss(s,.15,1.75); p2=-.12+1.24*ss(s,1.35,2.95)
        L=im@np.array([.21,.72,.07],np.float32); line=w_[...,0]; face=w_[...,1]; hue=(w_[...,2]*7)%1
        wc=np.stack([.55+.25*hue,.82+.0*hue,1.-.1*hue],-1); wire=(line*(.25+.75*face)*.95)[...,None]*wc+np.array([.010,.018,.03])+im*.10
        g=gaussian_filter(h*e,(3*H/1080,3*H/1080,0)); g=tm(g*1.7)**.55; mm=mask(); off=int(s*26*H/1080)%(mm.shape[0]-H); m=mm[off:off+H]
        code=g*1.6*m[...,None]+.04*m[...,None]*np.array([.6,.8,1.])+g*.10
        a1=np.clip((p1-d)/.006,0,1)[...,None]; a2=np.clip((p2-d)/.006,0,1)[...,None]
        im=im*(1-a1)+wire*a1; im=im*(1-a2)+code*a2
        for p in(p1,p2): q=np.exp(-((d-p)/.0022)**2)*.9+np.exp(-((d-p)/.02)**2)*.12; im=im+q[...,None]*np.array([.75,.9,1.])
        im=np.clip(im,0,1); dim=ss(s,3.0,3.5)*.72
        if dim>0:
            c=1-dim*np.exp(-((y-.5)/.13)**2)[:,None]; im=im*c[...,None]
    for i,(a,b) in enumerate(CAP):
        v=ss(t,a,a+.5)*(1-ss(t,b-.45,b)) if b<900 else ss(t,a,a+.6)
        if v>0: c=cap(i); al=c[...,3:]*v; im=im*(1-al)+c[...,:3]*al
    return (np.clip(im,0,1)*65535+.5).astype('<u2').tobytes()
if __name__=='__main__':
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb48le','-s',f'{W}x{H}','-r',str(M['fps']),'-i','-']+(['-ss',str(F0/M['fps']),'-i',os.environ['AUDIO']] if 'AUDIO' in os.environ else [])+['-c:v','libx264','-crf',os.environ.get('CRF','15'),'-preset','slow','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',OUT],stdin=subprocess.PIPE)
    with Pool(NW) as p:
        for i,b in enumerate(p.imap(make,range(F0,F1),chunksize=1)): ff.stdin.write(b)
    ff.stdin.close(); ff.wait(); print('done',OUT)
