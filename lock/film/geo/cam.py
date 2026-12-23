# camera, softbox and frame helpers
import numpy as np
D=np.pi/180
def look(p,tgt,fov,ap=0.,foc=None,roll=0.,blade=.2):
    p=np.array(p,float);tgt=np.array(tgt,float); f=tgt-p; dist=np.linalg.norm(f); f/=dist; up=np.array([0,0,1.]) if abs(f[2])<.985 else np.array([0,1.,0]); r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); c,s=np.cos(roll),np.sin(roll); r,u=r*c+u*s,u*c-r*s
    fo=dist if foc is None else (np.dot(np.array(foc)-p,f) if np.ndim(foc) else foc)
    return [*p,0,*r,0,*u,0,*f,np.tan(fov*D/2),ap,fo,blade,1.]
def box_(c,tgt,w,h,rgb,soft=.35,roll=0.):
    """softbox: centre, aimed at tgt, half sizes, radiance"""
    c=np.array(c,float); n=np.array(tgt,float)-c; n/=np.linalg.norm(n); up=np.array([0,0,1.]) if abs(n[2])<.95 else np.array([0,1.,0]); u=np.cross(up,n); u/=np.linalg.norm(u); v=np.cross(n,u); cc,s=np.cos(roll),np.sin(roll); u,v=u*cc+v*s,v*cc-u*s
    return [*c,*(u*w),*(v*h),*rgb,soft,0,0,0] if 0 else [*c,*(u*w),*(v*h),rgb[0],rgb[1],rgb[2],soft,0,0,0]
def frame(ns,cams,states,lights,env=(.012,.014,.018),envcam=0.,clampv=60.,showl=0.):
    o=[]
    for c,(X_,h,w) in zip(cams,states): o+=list(c)+[h,w]
    L=np.zeros((8,16)); 
    for i,l in enumerate(lights): L[i]=l
    o+=[len(lights),*env,envcam,clampv,showl,0,0,*L.ravel()]
    a=np.array(o,np.float32); return np.concatenate([a]+[np.array(X_,np.float32).ravel() for X_,_,_ in states])
def write(fn,frames,ns): 
    with open(fn,'wb') as f:
        np.array([1,len(frames),ns,len(names)+2],np.uint32).tofile(f)
        for fr in frames: fr.tofile(f)
