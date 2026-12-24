# turns the baker's output into what the page loads: three pictures (flat surfaces), one binary (curved ones), and which lamps matter where
# usage: pack.py DIR OUTDIR [quality]
import sys,numpy as np,json,base64,gzip
from PIL import Image
D,O=sys.argv[1:3];q=int(sys.argv[3]) if len(sys.argv)>3 else 90
nv,nt,nr,nc,nl,W,H=map(int,open(D+'/meta.txt').read().split());N=W*H+nv;L=np.fromfile(D+'/light.bin',np.float32).reshape(N,15,3);ok=np.fromfile(D+'/ok.bin',np.uint8).astype(bool);ch=np.fromfile(D+'/charts.bin',np.float32).reshape(nc,18);run=np.fromfile(D+'/run.bin',np.int32);isq=np.fromfile(D+'/isq.bin',np.uint8)
A=np.zeros((N,3),np.float32);S=np.zeros((N,3),np.float32);M=np.zeros((N,3),np.float32);lum=np.array([.3,.55,.15],np.float32)
def order(e):
    o=[int(i) for i in np.argsort(-e)[:4]]
    return [i if e[i]>1e-5 else 14 for i in o]
def blur(a,ok,n=1):
    # inside one patch: fill hidden points from neighbours, then a small blur
    h,w=ok.shape;a=a.reshape(h,w,-1);m=ok.astype(np.float32)[...,None];a=a*m
    def conv(x):
        p=np.pad(x,((1,1),(1,1),(0,0)));p=p[:-2]+2*p[1:-1]+p[2:];p=p[:,:-2]+2*p[:,1:-1]+p[:,2:];return p/16
    for _ in range(n):
        x,y=conv(a),conv(m);a=np.where(y>1e-4,x/np.maximum(y,1e-4),0);m=(y>1e-4).astype(np.float32);a=a*m
    for _ in range(12):
        if m.all():break
        x,y=conv(a),conv(m);f=(m<.5)&(y>1e-4);a=np.where(f,x/np.maximum(y,1e-4),a);m=np.where(f,1,m)
    return a
def smooth(b,n):
    # wide blur that stops where the light really changes (shadow edges)
    h,w=b.shape[:2];ref=(b@lum).sum(2)
    for it in range(n):
        d=1<<it;S0=b*.25;W0=np.full((h,w),.25,np.float32);r=(b@lum).sum(2)
        for dy in(-d,0,d):
            for dx in(-d,0,d):
                if not dx and not dy:continue
                y=np.clip(np.arange(h)+dy,0,h-1)[:,None];x=np.clip(np.arange(w)+dx,0,w-1)[None];n_=b[y,x];q=r[y,x];ww=(.125 if dx==0 or dy==0 else .0625)*np.exp(-np.abs(q-r)/(SIG*(r+.05)));S0=S0+n_*ww[...,None,None];W0=W0+ww
        b=S0/W0[...,None,None]
    return b
SIG=float(__import__('os').environ.get('SIG','.12'))
G=[]
im=L[:W*H].reshape(H,W,15,3);okk=ok[:W*H].reshape(H,W);iA=A[:W*H].reshape(H,W,3);iS=S[:W*H].reshape(H,W,3);iM=M[:W*H].reshape(H,W,3)
for c in ch:
    w,h,x,y=map(int,c[12:16]);p=im[y:y+h,x:x+w];k=okk[y:y+h,x:x+w]
    if not k.any():G.append([14]*4);continue
    b=blur(p.reshape(h,w,45),k,1).reshape(h,w,15,3);b=smooth(b,4 if min(w,h)>12 else 2 if min(w,h)>4 else 1).astype(np.float32);e=(b[:,:,:14]@lum).mean((0,1));g=order(e);G.append(g)
    b=np.concatenate([b,],2);z=lambda i:b[:,:,i] if i<14 else np.zeros((h,w,3),np.float32)
    iA[y:y+h,x:x+w]=z(g[0]);iS[y:y+h,x:x+w]=b[:,:,14]
    for j in range(3):iM[y:y+h,x:x+w,j]=z(g[j+1])@lum
RG=[]
vl=L[W*H:].copy()
# curved shapes: share between points in the same place, then smooth along the mesh
pos=np.fromfile(D+'/pos.bin',np.float32).reshape(nv,3);nrm=np.fromfile(D+'/nrm.bin',np.float32).reshape(nv,3);idx=np.fromfile(D+'/idx.bin',np.uint32).reshape(nt,3).astype(np.int64)
cv=np.nonzero(isq==0)[0];key=np.concatenate([np.round(pos[cv]*2000),np.round(nrm[cv]*4),run[cv][:,None]],1).astype(np.int64);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();nu=inv.max()+1
u=np.full(nv,-1);u[cv]=inv;w=ok[W*H+cv].astype(np.float32);sw=np.bincount(inv,w,nu)
X=np.stack([np.bincount(inv,w*vl[cv].reshape(len(cv),45)[:,k],nu) for k in range(45)],1)/np.maximum(sw,1e-6)[:,None];X=X.astype(np.float32);good=(sw>0).astype(np.float32)
PN=np.zeros((nu,3),np.float32);PN[inv]=nrm[cv];PP=np.zeros((nu,3),np.float32);PP[inv]=pos[cv]
t=idx[isq[idx[:,0]]==0];e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);e=np.unique(np.sort(u[e],1),axis=0);e=e[e[:,0]!=e[:,1]];a,b=e[:,0],e[:,1]
ew=np.clip((PN[a]*PN[b]).sum(1),0,1)**6*np.exp(-np.linalg.norm(PP[a]-PP[b],axis=1)/.12)
for _ in range(3):
    ws=np.bincount(a,ew*good[b],nu)+np.bincount(b,ew*good[a],nu);k=1.2*good+1e-6;Y=np.stack([np.bincount(a,ew*good[b]*X[b,c],nu)+np.bincount(b,ew*good[a]*X[a,c],nu) for c in range(45)],1);X=((X*k[:,None]+Y)/(ws+k)[:,None]).astype(np.float32);good=((good>0)|(ws>1e-3)).astype(np.float32)
vl[cv]=X[inv].reshape(len(cv),15,3)
for r in range(nr):
    s=np.nonzero((run==r)&(isq==0))[0]
    if len(s)==0:RG.append([14]*4);continue
    b=vl[s]
    e=(b[:,:14]@lum).mean(0);g=order(e);RG.append(g);z=lambda i:b[:,i] if i<14 else np.zeros((len(s),3),np.float32);A[W*H+s]=z(g[0]);S[W*H+s]=b[:,14]
    for j in range(3):M[W*H+s,j]=z(g[j+1])@lum
enc=lambda x:np.clip(np.sqrt(x/(1+x))*255+.5,0,255).astype(np.uint8)
for n,a in (('a',iA),('s',iS),('m',iM)):Image.fromarray(enc(a)).save(f'{O}/light-{n}.webp',quality=q,method=6,exact=True)
v=np.nonzero(isq==0)[0]+W*H;B=np.concatenate([enc(A[v]),enc(S[v]),enc(M[v])],1)  # n x 9
raw=B.T.astype(np.int16);d=np.diff(raw,axis=1,prepend=0).astype(np.uint8).tobytes()
z=gzip.compress(d,9);json.dump({'w':W,'h':H,'n':len(v),'charts':''.join(chr(97+i) for g in G for i in g),'runs':''.join(chr(97+i) for g in RG for i in g),'light':base64.b64encode(z).decode()},open(O+'/light.json','w'))
import os;print({f:os.path.getsize(O+'/'+f) for f in ('light-a.webp','light-s.webp','light-m.webp','light.json')})
