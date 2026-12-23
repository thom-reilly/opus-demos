import numpy as np
from layout import *
names=open('names.txt').read().split() if __import__('os').path.exists('names.txt') else []
N=dict(BAR=72,CP=12,CW=80,TP=10,TW=75,FP=10,FW=80,EP=8,RAT=72,XP=7,XW=63,UP=7,UW=63,VP=7,VW=30,ROT=254,CAN=14,MWH=42,MP=12,HW=48)
class Sim:
    def __init__(s,fn): s.d=np.fromfile(fn,np.float32).reshape(-1,7).astype(np.float64); s.fs=20000.
    def __call__(s,t):
        x=np.clip(t*s.fs,0,len(s.d)-1.001); i=int(x); f=x-i; return s.d[i]*(1-f)+s.d[i+1]*f
def dirn(a,b): return np.arctan2(b[1]-a[1],b[0]-a[0])
def mesh_(thA,NA,NB,a,b): ph=dirn(a,b); return ph+pi+pi/NB-(thA-ph)*NA/NB
def mat(p,a): c,s=np.cos(a),np.sin(a); return [c,-s,0,p[0],s,c,0,p[1],0,0,1,0]
CK=B+4.28*np.array([np.cos(75*D),np.sin(75*D)])
def _click():
    al=np.linspace(-pi,pi,14401); tip=np.stack([CK[0]+1.29*np.cos(al)+.075*np.sin(al),CK[1]+1.29*np.sin(al)-.075*np.cos(al)],1); r=np.hypot(*(tip-B).T); th=np.unwrap(np.arctan2(*(tip-B).T[::-1])); 
    o=[]
    for R in(3.17,3.34):
        k=np.where(np.diff(np.sign(r-R))!=0)[0]; k=[j for j in k if ((np.arctan2(tip[j,1]-B[1],tip[j,0]-B[0])-75*D+pi)%(2*pi)-pi)>0]; o.append(al[k[0]])
    return o
CKA=_click()
E0=(ESC_DIR-90)*D
def hand_angles():
    best=None
    for m in np.arange(7,11.0,.01):
        am=pi/2-m*6*D; ah=pi/2-(10+m/60)*30*D; w=mesh_(am,14,42,O,MW); h=mesh_(w,12,48,MW,O); e=((h-ah)/(2*pi/48)+.5)%1-.5
        if best is None or abs(e)<best[0]: best=(abs(e),m,am,ah)
    return best
HA_=hand_angles()
def pose(sim,t):
    phi,wind,the,thp,b,run,_=sim(t); r={}
    e=-the+E0; f=mesh_(e,8,80,E,F); th=mesh_(f,10,75,F,T); c=mesh_(th,10,80,T,O); ba=mesh_(c,12,72,O,B)
    s0=sim.d[0]; e_0=-s0[2]+E0; f0=mesh_(e_0,8,80,E,F); c0=mesh_(mesh_(f0,10,75,F,T),10,80,T,O)
    mn=HA_[2]+(c-c0); w=mesh_(mn,14,42,O,MW); hh=HA_[3]+(mn-HA_[2])/12
    ra=wind*2*pi; x=mesh_(ra,72,7,B,X); u=mesh_(x,63,7,X,U); v1l=mesh_(u,63,7,U,V1); v2l=mesh_(u,63,7,U,V2)
    pr=dirn(O,V1); v1u=pr+(phi-pr)*254/30; v2u=mesh_(v1u,30,30,V1,V2)
    fr=(ra/(2*pi/72))%1; ck=CKA[0]+(CKA[1]-CKA[0])*(fr**.8 if fr<.93 else 1-(fr-.93)/.07)
    P=dict(barrel=(B,ba),ratchet=(B,ra),center=(O,c),third=(T,th),fourth=(F,f),escape=(E,e),pallet=(PAL,-thp+E0),balance=(W,-b+E0),X=(X,x),U=(U,u),V1u=(V1,v1u),V1l=(V1,v1l),V2u=(V2,v2u),V2l=(V2,v2l),click=(CK,ck),rotor=(O,phi),minute=(O,mn),hour=(O,hh),minwheel=(MW,w),second=(F,f-f0+pi/2-(37*6)*D))
    X_=[mat(*P[n]) if n in P else mat((0,0),0) for n in names]+[mat(W,0),mat(B,ba)]
    return X_,-b,wind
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
