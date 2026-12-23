# grade, captions and sound. usage: film.py W H rawdir out.mp4 [crf]
import sys,json,os,subprocess,numpy as np
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageFilter
here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here); from grade import *
import matplotlib; FONT=matplotlib.get_data_path()+'/fonts/ttf/DejaVuSans-Bold.ttf'
W,H=int(sys.argv[1]),int(sys.argv[2]); RAW,OUT=sys.argv[3:5]; CRF=sys.argv[5] if len(sys.argv)>5 else '17'; M=json.load(open(here+'/../geo/meta.json')); _c={}
def ss(x,a,b): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)
def cap(i):
    if i not in _c:
        s,_,b=M['caps'][i]; big=b>90 or len(s)<8; f=ImageFont.truetype(FONT,int((92 if big else 74)*H/1080)); im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); w=d.textlength(s,font=f); p=((W-w)/2,H*(.80 if big else .835)); d.text(p,s,font=f,fill=255); a=np.asarray(im,np.float32)/255; sh=np.asarray(im.filter(ImageFilter.GaussianBlur(18*H/1080)),np.float32)/255; _c[i]=(a,np.clip(sh*1.9,0,.72))
    return _c[i]
def make(k):
    t=k/M['fps']; im=grade(load(f'{RAW}/f{k:05d}.half',W,H),1.5,seed=k,grain=.009)
    for i,(s,a,b) in enumerate(M['caps']):
        v=ss(t,a,a+.22)*(1-ss(t,b-.2,b))
        if v>0: c,sh=cap(i); im=im*(1-sh*v)[...,None]; im=im*(1-c*v)[...,None]+(c*v)[...,None]*np.array([.975,.95,.90],np.float32)
    return (np.clip(im,0,1)*65535+.5).astype('<u2').tobytes()
if __name__=='__main__':
    N=min(M['n'],int(os.environ.get('N',10**6))); ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb48le','-s',f'{W}x{H}','-r',str(M['fps']),'-i','-','-i',here+'/../geo/audio.wav','-c:v','libx264','-crf',CRF,'-preset','slow','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',OUT],stdin=subprocess.PIPE)
    with Pool(int(os.environ.get('NW',6))) as p:
        for b in p.imap(make,range(N)): ff.stdin.write(b)
    ff.stdin.close(); ff.wait(); print('done',OUT,os.path.getsize(OUT))
