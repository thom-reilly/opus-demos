"""Shared numbers, centre lines and helpers for the induction / ignition parts (owner: front, half "induction")."""
import json,os
from kit import *
from layout import *
IJ=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'out','intake_bolts.json')))
FACE=107.7                       # manifold flange face (v); 1.5 mm gasket sits between it and the head face at 106
PORTX={p['c']:p['x'] for p in IJ['ports']}; PW,PH,PU=25.,50.,272.
PLANE_A=(1,4,6,7); PLANE_B=(8,3,5,2)          # A = low level (left barrels) · B = high level (right barrels)
BX={1:27.,2:-27.}; BY=24.; TB={1:18.5,2:21.5}; VT={1:15.,2:17.}   # barrels: 1 primary (front), 2 secondary; y offset; throttle bore r; venturi throat r
def cr(P,n): return spline(P,n)
def resample(P,step=9.):
    P=np.asarray(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,d[-1],max(3,int(d[-1]/step)+1)); return np.stack([np.interp(t,d,P[:,i]) for i in range(3)],1)
def runner(c,ext=10.):
    """centre line plenum -> port face (extended `ext` past the face), list of points"""
    s=side(c); x=PORTX[c]; f=bank(s,PU,FACE,x); d=np.array([0,-s*S45,S45]); p0=f-d*ext; p1=f; p2=f+d*9
    m=1 if x>0 else -1; ax=abs(x)
    if c in PLANE_B:
        z=294.
        if c in(3,5): mid=[(m*22,-25,z),(m*(54 if m>0 else 56),-14,z),(m*(76 if m>0 else 77),18,z),(m*(93 if m>0 else 82),54,z)]
        else: mid=[(m*22,-25,z),(m*58,-27,z),(m*(88 if m>0 else 100),-38,z),(m*(ax-5),-63,z)]
        end=[(x,s*88,291.)]
    else:
        z=250.
        if c in(1,7): mid=[(m*20,25,z),(m*62,27,z),(m*(100 if m>0 else 88),38,z+1),(m*(ax-6),62,z+7)]
        else: mid=[(m*10,22,z),(m*36,-4,z),(m*(66 if m>0 else 78),-32,z+1),(m*(ax-3),-62,z+8)]
        end=[(x,s*88,272.)]
    P=np.array(mid+end+[p2,p1,p0],float); return P
def port_line(c,ext=10.,n=34): return cr(runner(c,ext),n)
def sect(P):
    """width, height, corner radius along a runner path: port shape at the face, squarer inside"""
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; q=np.clip((d[-1]-d-16)/48,0,1); q=q*q*(3-2*q); return PW+(36-PW)*q,PH+(34-PH)*q,8+(13-8)*q
def sweep(g,P,W,H,R,grow=0.):
    """distance field of a rounded-rectangle duct along P (width horizontal, height 'up')"""
    P=np.asarray(P,float);n=len(P);W,H,R=[np.broadcast_to(np.asarray(a,float),(n,)) for a in(W,H,R)]
    t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);up=np.array([0,0,1.])-t*t[:,2:3];up/=np.linalg.norm(up,axis=1,keepdims=True);b=np.cross(up,t)
    f=np.full(g.shape,60.,np.float32);ax=[g.x.ravel(),g.y.ravel(),g.z.ravel()]
    for i in range(n-1):
        m=max(W[i],H[i],W[i+1],H[i+1])/2*1.2+16;lo=np.minimum(P[i],P[i+1])-m;hi=np.maximum(P[i],P[i+1])+m;sl=[slice(int(np.searchsorted(a,l)),int(np.searchsorted(a,h))) for a,l,h in zip(ax,lo,hi)]
        X_=g.x[sl[0]]-P[i,0];Y_=g.y[:,sl[1]]-P[i,1];Z_=g.z[:,:,sl[2]]-P[i,2];d=P[i+1]-P[i];L=d@d;h=(X_*d[0]+Y_*d[1]+Z_*d[2])/L;hc=np.clip(h,0,1);ex=np.abs(h-hc)*np.sqrt(L)
        X_=X_-hc*d[0];Y_=Y_-hc*d[1];Z_=Z_-hc*d[2];BB=[b[i,k]+hc*(b[i+1,k]-b[i,k]) for k in range(3)];UU=[up[i,k]+hc*(up[i+1,k]-up[i,k]) for k in range(3)]
        p=np.abs(X_*BB[0]+Y_*BB[1]+Z_*BB[2]);q=np.abs(X_*UU[0]+Y_*UU[1]+Z_*UU[2]);w=(W[i]+hc*(W[i+1]-W[i]))/2;hh=(H[i]+hc*(H[i+1]-H[i]))/2;r=R[i]+hc*(R[i+1]-R[i])
        qx=p-w+r;qy=q-hh+r;s=np.sqrt(np.maximum(qx,0)**2+np.maximum(qy,0)**2)+np.minimum(np.maximum(qx,qy),0)-r
        s=np.where(ex>0,np.sqrt(np.maximum(s,0)**2+ex**2),s) if (ex>0).any() else s;v=f[sl[0],sl[1],sl[2]];np.minimum(v,s,out=v)
    return f-grow
def text(s,size,bold=True):
    """flat letters as a CrossSection, centred"""
    from matplotlib.textpath import TextPath;from matplotlib.font_manager import FontProperties
    p=TextPath((0,0),s,size=size,prop=FontProperties(family='DejaVu Sans',weight='bold' if bold else 'normal'));P=[q[:-1] if np.allclose(q[0],q[-1]) else q for q in p.to_polygons(closed_only=True)];P=[q for q in P if len(q)>2]
    c=CS([np.asarray(q,float) for q in P],FillRule.EvenOdd).simplify(size*.006);b=c.bounds();return c.translate((-(b[0]+b[2])/2,-(b[1]+b[3])/2))
def local(s,F): return X(s,np.linalg.inv(F))
def flow(name,**k):
    """write one flow into a private json; flows_induction.json merges them all"""
    def r(a): return [[round(float(v),1) for v in p] for p in a]
    k['paths']=[r(p) for p in k['paths']];p='out/_flow_%s.json'%name;json.dump({name:k},open(p,'w'));merge()
def merge():
    import glob;o={}
    for p in sorted(glob.glob('out/_flow_*.json')):
        try:o.update(json.load(open(p)))
        except Exception: pass
    json.dump(o,open('out/flows_induction.json.tmp%d'%os.getpid(),'w'));os.replace('out/flows_induction.json.tmp%d'%os.getpid(),'out/flows_induction.json')
from kit import _weld
def solidify(g,f,tol=.2,blur=1.,tri=None):
    """mesh a field: slight blur (hides facets of the swept ducts), full marching cubes, then manifold-safe decimation to a triangle target"""
    from scipy.ndimage import gaussian_filter
    f=np.clip(np.broadcast_to(f,g.shape),-4*g.h,4*g.h).astype(np.float32)
    if blur: f=gaussian_filter(f,blur)
    s=g.solid(f,1.); p=s.decompose()
    if len(p)>1: s=max(p,key=lambda q:q.volume())
    if tri:
        import fast_simplification as fs
        m=s.to_mesh();v=np.asarray(m.vert_properties)[:,:3].astype(np.float32);t=np.asarray(m.tri_verts).astype(np.int32);n=len(t)
        for ag in(5,3,2,1):
            try:
                a,b=fs.simplify(v,t,target_reduction=max(0,1-tri/n),agg=ag);k=from_mesh(*_weld(a,b))
                if not k.is_empty() and k.volume()>.9*s.volume(): print('   decimated',n,'->',k.num_tri(),'agg',ag,flush=True);return k
            except Exception as e: print('   agg',ag,'failed',str(e)[:60])
    return s.simplify(tol)
_part=part
TOL={}
def part(key,solid,*a,**k):
    """kit.part with a decimation pass first (tolerance in mm), to stay inside the triangle budget"""
    t=k.pop('tol',.09)
    return _part(key,solid.simplify(t) if t else solid,*a,**k)
# ---- leaner versions of the kit primitives (segment counts scaled down; smooth normals hide it) and a lighter bolt
import kit as _k
LEAN=.64
def _n(n): return n if n<=8 else max(8,int(round(n*LEAN/2))*2)
def cyl(r,h,z=0,n=64,r2=None): return _k.cyl(r,h,z,_n(n),r2)
def ccyl(r,h,z=0,b=.6,n=64): return _k.ccyl(r,h,z,b,_n(n))
def tube(ro,ri,h,z=0,n=64,b=0): return _k.tube(ro,ri,h,z,_n(n),b)
def rev(p,n=96,deg=360.): return _k.rev(p,_n(n),deg)
def circle(r,x=0,y=0,n=64): return _k.circle(r,x,y,_n(n))
def rect(w,h,r=0,x=0,y=0,n=5): return _k.rect(w,h,r,x,y,n)
def rbox(x0,x1,y0,y1,z0,z1,r=4,b=1.): return cext(rect(x1-x0,y1-y0,r,(x0+x1)/2,(y0+y1)/2,3 if r<3 else 5),z0,z1,b)
def coil(r,wire,h,turns,n=14,seg=26,flat=1.2,z=0): return _k.coil(r,wire,h,turns,max(6,int(n*.8)),max(12,int(seg*.8)),flat,z)
def bolt(d,L,af=None,hh=None,thread=18,washer=0,mat='darksteel',flange=False):
    af=af or d*1.5;hh=hh or d*.65;p=max(1.5,d*.2);n=max(3,min(int(thread/p),9));zt=np.linspace(-L+.8,-L+thread,2*n+1)
    s=_k.rev([(0,-L),(d*.38,-L)]+[(d/2 if i%2 else d/2*.86,q) for i,q in enumerate(zt)]+[(d/2,-L+thread+.6),(d/2,.5),(0,.5)],16);r=af/np.sqrt(3)
    s=s+(ext(CS.circle(r,6),0,hh)^_k.rev([(0,-1),(r*1.2,-1),(r*1.2,hh-r*.18),(af/2*.94,hh),(0,hh)],24))
    return M(s+_k.ccyl(washer,1.8,-1.7,.35,24) if washer else s,mat)
