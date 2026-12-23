"""Helpers for parts_access*.py. Front accessories are modelled as a front-view drawing: local (a,b,c) = world (Y, Z, X), so c is world X."""
from kit import *
from layout import *
import json
FV=lambda x,y,z:frame((x,y,z),(1,0,0),(0,1,0))      # local z=+X, x=+Y, y=+Z
RV=lambda x,y,z:frame((x,y,z),(-1,0,0),(0,1,0))     # local z=-X, x=+Y, y=-Z
def bb(s): return np.array(s.bounding_box()).reshape(2,3)
def reg(key,s,label,info,axis=(0,0),c0=None,center=False,view=FV,inst=None,**k):
    """s modelled in (Y-axis[0], Z-axis[1], X) (or c=-X for view RV). Shifts the local origin to the part's middle along c. inst: list of extra 4x4 (applied in local shifted frame) or dicts with key 'at'"""
    s=s.simplify(.03);b=bb(s);m=b.mean(0);c=m[2] if c0 is None else c0;o=np.array([m[0] if center else 0,m[1] if center else 0,c]);s=s.translate(tuple(-o))
    sg=1 if view is FV else -1
    B=view(sg*o[2],axis[0]+o[0],axis[1]+sg*o[1])
    I=[]
    for q in (inst or [{}]):
        q=dict(q);A=q.pop('at',np.eye(4));q['M']=B@A;I.append(q)
    part(key,s,label,info,inst=I,**k)
def rotz(a,p=(0,0,0)): A=np.eye(4);c,s=np.cos(a),np.sin(a);A[:2,:2]=[[c,-s],[s,c]];A[:3,3]=p;return A
def move(x=0,y=0,z=0): A=np.eye(4);A[:3,3]=(x,y,z);return A
def slab(P,N,t):
    """closed sheet from a grid of centre points P[i,j] and unit normals N[i,j], thickness t (scalar or grid)"""
    n,m=P.shape[:2];t=np.broadcast_to(t,(n,m))[...,None]/2;V=np.r_[(P+N*t).reshape(-1,3),(P-N*t).reshape(-1,3)];K=n*m;id=lambda i,j,s:s*K+i*m+j;F=[]
    for i in range(n-1):
        for j in range(m-1): F+=[(id(i,j,0),id(i+1,j,0),id(i+1,j+1,0)),(id(i,j,0),id(i+1,j+1,0),id(i,j+1,0)),(id(i,j,1),id(i+1,j+1,1),id(i+1,j,1)),(id(i,j,1),id(i,j+1,1),id(i+1,j+1,1))]
    rim=[(i,0) for i in range(n)]+[(n-1,j) for j in range(1,m)]+[(i,m-1) for i in range(n-2,-1,-1)]+[(0,j) for j in range(m-2,0,-1)]
    for a,b in zip(rim,rim[1:]+rim[:1]): F+=[(id(*a,0),id(*a,1),id(*b,1)),(id(*a,0),id(*b,1),id(*b,0))]
    F=np.array(F);s=from_mesh(V,F)
    if s.is_empty() or s.volume()<=0: s=from_mesh(V,F[:,::-1])
    assert not s.is_empty() and s.volume()>0;return s
def gridnormals(P):
    a=np.gradient(P,axis=0);b=np.gradient(P,axis=1);n=np.cross(a,b);return n/np.linalg.norm(n,axis=-1,keepdims=True)
TV=np.tan(18*D); HT=5.9; TOP=1.6; BOT=6.6     # V belt section: half width at the top, top above and bottom below the pitch line
def groove_w(dr): return HT+(dr-TOP)*TV+.12    # half width of the groove dr above the pitch line
def vrim(p,lip,t=2.6,cx=BELT_X,deep=8.6,n=72):
    """pressed V rim: solid ring with the groove cut in, outside follows the groove"""
    r0=p-deep;w0=groove_w(-deep);wl=groove_w(lip)
    out=[(r0-t,cx-w0+.4),(r0-t,cx+w0-.4),(r0-t+1,cx+w0+t*.8),(p+lip-.6,cx+wl+t),(p+lip,cx+wl+t-.6),(p+lip,cx+wl+.5),(p+lip-.5,cx+wl),(r0+.8,cx+w0+.2),(r0,cx+w0-.6)]
    mir=[(r,2*cx-c) for r,c in out[2:][::-1]]
    return rev(out+mir,n)
def screw(d,L,af=None,hh=None,slot=False,mat='zinc'):
    """small round head screw, head on +z"""
    r=d*.95;h=hh or d*.55;s=rev([(0,-L),(d/2-.4,-L),(d/2,-L+.5),(d/2,.2),(0,.2)],16)+rev([(0,0),(r,0),(r,h*.45),(r*.8,h*.85),(r*.4,h),(0,h)],20);return M(cut(s,box(-r*2,r*2,-.5,.5,h*.55,h+1)) if slot else s,mat)
def jload(f): return json.load(open(f))
def cast(g,f,n=20000,sig=.8):
    """mesh a field, quadric-decimate to about n triangles, retrying until the result is a closed solid"""
    from skimage.measure import marching_cubes;import fast_simplification as fs;from scipy.ndimage import gaussian_filter
    f=np.clip(np.broadcast_to(f,g.shape),-4*g.h,4*g.h).astype(np.float32);f=gaussian_filter(f,sig) if sig else f.copy()
    for ax in range(3): q=np.moveaxis(f,ax,0);q[0]=np.maximum(q[0],g.h*.5);q[-1]=np.maximum(q[-1],g.h*.5)
    v,t,_,_=marching_cubes(f,0.,spacing=(g.h,)*3);v=v+g.o;import kit
    for k in(1,1.1,1.25,1.45,1.8,2.4):
        for ag in(5,7,4,3,8):
            if n*k>=len(t): continue
            a,b=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-n*k/len(t),agg=ag)
            for q in(b,b[:,::-1]):
                s=from_mesh(a,q)
                if s.is_empty(): s=from_mesh(*kit._weld(a,q))
                if s.num_tri()<n*2 and not s.is_empty() and s.volume()>0: print('cast',len(t),'->',s.num_tri());return s
    print('cast: no decimation worked');return g.solid(f,1.).as_original().simplify(.15)
def bolt(d,L,af=None,hh=None,thread=14,washer=0,mat='darksteel',sg=12):
    """same look as kit.bolt with fewer triangles"""
    af=af or d*1.5;hh=hh or d*.65;p=2.;n=max(2,min(int(thread/p),5));zt=np.linspace(-L+.6,-L+thread,2*n+1);pr=[(0,-L),(d*.4,-L)]+[(d/2 if i%2 else d/2*.87,q) for i,q in enumerate(zt)]+[(d/2,.5),(0,.5)]
    r=af/np.sqrt(3);z=1.6*(washer>0);h=ext(CS.circle(r,6),z,z+hh)^rev([(0,z-1),(r*1.2,z-1),(r*1.2,z+hh-r*.18),(af/2*.94,z+hh),(0,z+hh)],18)
    s=rev(pr,sg)+h
    if washer: s=s+ccyl(washer,1.8,0,.35,20)
    return M(s,mat)
def hexhead(af,h,z=0,washer=0):
    r=af/np.sqrt(3);return ext(CS.circle(r,6),z,z+h)^rev([(0,z-1),(r*1.2,z-1),(r*1.2,z+h-r*.18),(af/2*.94,z+h),(0,z+h)],18)
def nut(d,h=None,af=None,mat='darksteel'): af=af or d*1.5;h=h or d*.85;return M(hexhead(af,h)-cyl(d/2,h+2,-1,16),mat)
import kit as _k
def setex(key,v,order=None):
    """override: total travel vector in mm"""
    n=float(np.linalg.norm(v));p=_k.PARTS[key];p['explode']=[round(float(x)/max(n,1e-9),5) for x in v]+[round(n,1)]
    if order is not None: p['order']=float(order)
def normex():
    for k,p in _k.PARTS.items():
        d=np.array(p['explode'][:3]);n=np.linalg.norm(d)
        if n>0: p['explode'][:3]=[round(float(x),5) for x in d/n]
