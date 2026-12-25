# Turns the hand formula into triangles, and cuts out the patch of fingertip that you zoom into. Writes ../page/hand.bin and hand.json
import numpy as np,json,time
from multiprocessing import Pool
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates,gaussian_filter,binary_dilation
from PIL import Image
from handshape import *
t0=time.time();V=1.25;lo=np.array([-92.,-118.,-34.]);hi=np.array([64.,204.,44.]);n=((hi-lo)/V).astype(int)
def slab(i):
    a=np.arange(n[1])*V+lo[1];b=np.arange(n[2])*V+lo[2];g=np.stack(np.meshgrid([lo[0]+i*V],a,b,indexing='ij'),-1);return sdf(g)[0].astype(np.float32)
def many(f,p):
    with Pool(4) as q:return np.concatenate(q.map(f,np.array_split(p,16)))
def nrm(p,e=.7):
    g=np.stack([sdf(p+np.eye(3)[i]*e)-sdf(p-np.eye(3)[i]*e) for i in range(3)],-1);return g/np.linalg.norm(g,axis=1)[:,None]
def snap(p):
    for _ in range(3):p=p-nrm(p)*sdf(p)[:,None]*.9
    return p
def extra(p):
    N=nrm(p);ao=np.ones(len(p));w=0
    rs=np.random.default_rng(2);d=rs.normal(size=(28,3));d/=np.linalg.norm(d,axis=1)[:,None];o=np.zeros(len(p))
    for v in d:
        u=v+N*1.02;u/=np.linalg.norm(u,axis=1)[:,None];b=np.ones(len(p))
        for h in(2.5,6,13,26):b=np.minimum(b,np.clip(sdf(p+N*.3+u*h)/(h*.42),0,1))
        o+=b
    th=np.zeros(len(p))
    for h in(2,4,6,8,10,13,17,22):th+=np.clip(-sdf(p-N*h)/2,0,1)/8
    return np.column_stack([N,o/28,th])
if __name__=='__main__':
    with Pool(4) as q:vol=np.stack(q.map(slab,range(n[0]),8))
    v,f,_,_=marching_cubes(vol,0,spacing=(V,)*3);v=v+lo;v=many(snap,v);X=many(extra,v);f=f[:,::-1] if np.mean(np.einsum('ij,ij->i',np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),X[f[:,0],:3]))<0 else f
    print(len(v),'corners',len(f),'triangles',round(time.time()-t0),'s');assert len(v)<65536
    Z=np.load('work/skin.npz');S=12;X0,Y1=-92.,200.;R,C=Z['ridge'],Z['cr'];H,W=R.shape
    m=np.zeros((H,W),bool);ix=((v[:,0]-X0)*S).astype(int);iy=((Y1-v[:,1])*S).astype(int);k=(ix>0)&(ix<W)&(iy>0)&(iy<H);m[iy[k],ix[k]]=1;m=binary_dilation(m,iterations=14);w=gaussian_filter(m.astype(np.float32),5)
    yy=Y1-(np.arange(H)+.5)/S;w=w*np.clip((yy-2)/14,0,1)[:,None]
    Image.fromarray(np.clip(127.5+110*R*w*np.clip(1-C*1.6,0,1),0,255).astype(np.uint8)).save('../page/ridges.webp',quality=50,method=6)
    # the fingertip patch
    def samp(A,x,y,o=3):return map_coordinates(A,[(Y1-np.asarray(y))*S-.5,(np.asarray(x)-X0)*S-.5],order=o,mode='nearest')
    c=Z['tip']+np.array([.3,1.9]);g=np.stack(np.meshgrid(np.linspace(-.6,.6,49),np.linspace(-.6,.6,49)),-1)+c;h=samp(R,g[...,0],g[...,1])-.25*np.hypot(*(np.moveaxis(g,-1,0)-c[:,None,None]));q=g[np.unravel_index(h.argmax(),h.shape)]
    def ray(x,y):
        p=np.stack([x,y,np.full_like(x,60.)],-1)
        for _ in range(60):p[...,2]-=sdf(p)*.9
        return p
    F0=ray(np.array([q[0]]),np.array([q[1]]));N=nrm(F0,2.5)[0];T=np.cross([0,1,0],N);T/=np.linalg.norm(T);B=np.cross(N,T);F0=F0[0];print('focus',F0,N)
    def base(a,b):  # height of the smooth fingertip over its own tangent plane, straight along N
        p=F0+a[...,None]*T+b[...,None]*B+N*4
        for _ in range(60):p=p-N*np.clip(sdf(p),-1,1)[...,None]*.85
        return (p-F0)@N,p
    K=96;E=11.;u=np.linspace(-E,E,K);a,b=np.meshgrid(u,u);bh,_=base(a,b);bh=np.maximum(np.nan_to_num(bh,nan=-9),-9);print('edge drop',bh[K//2,0],bh[0,K//2],bh[-1,K//2])
    M=440;u=np.linspace(-E,E,M);a,b=np.meshgrid(u,u);hz=map_coordinates(bh,[(b+E)/(2*E)*(K-1),(a+E)/(2*E)*(K-1)],order=3,mode='nearest');P=F0+a[...,None]*T+b[...,None]*B+hz[...,None]*N
    rt=samp(R,P[...,0],P[...,1])*np.clip(1-samp(C,P[...,0],P[...,1],1)*1.6,0,1);ct=samp(C,P[...,0],P[...,1],1)
    rs=np.random.default_rng(4);por=[(0.,0.)];px=2*E/(M-1);cand=np.argwhere(rt>.86)
    for j in rs.permutation(len(cand)):
        y,x=cand[j];s=(-E+x*px,-E+y*px)
        if s[0]**2+s[1]**2>64 or min((s[0]-o[0])**2+(s[1]-o[1])**2 for o in por)<rs.uniform(.42,.62)**2:continue
        por.append(s)
    por=np.array(por);por[1:]+=rs.normal(0,.02,(len(por)-1,2));print(len(por),'pores')
    q16=lambda z,a,b:np.clip((z-a)/(b-a)*65535,0,65535).astype('<u2')
    parts={'pos':q16(v,lo,hi),'nrm':np.round(X*np.array([127,127,127,127,127])).astype(np.int8)[:, :],'idx':f.astype('<u2'),'base':bh.astype('<f4'),'rid':np.clip(127.5+120*rt,0,255).astype(np.uint8),'line':np.clip(ct*255,0,255).astype(np.uint8),'pore':por.astype('<f4')}
    out=b'';J={'lo':lo.tolist(),'hi':hi.tolist(),'focus':F0.tolist(),'N':N.tolist(),'T':T.tolist(),'B':B.tolist(),'E':E,'K':K,'M':M,'map':[X0,64.,-24.,Y1],'at':{}}
    for k_,a_ in parts.items():
        out+=b'\0'*(-len(out)%4);J['at'][k_]=[len(out),int(a_.size)];out+=a_.tobytes()
    open('../page/hand.bin','wb').write(out);json.dump(J,open('../page/hand.json','w'));print(len(out),'bytes',round(time.time()-t0),'s')
