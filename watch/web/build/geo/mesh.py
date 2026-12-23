import numpy as np, mapbox_earcut as ec
from shapely.geometry import Polygon, MultiPolygon, Point, LineString, box
from shapely.ops import unary_union
from shapely import affinity
pi=np.pi
TOL=.0035
class Mesh:
    def __init__(s): s.v=[];s.n=[];s.t=[];s.m=[];s.k=0
    def add(s,v,n,t,m):
        v=np.asarray(v,float).reshape(-1,3);n=np.asarray(n,float).reshape(-1,3);t=np.asarray(t,int).reshape(-1,3)
        n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
        s.v.append(v);s.n.append(n);s.t.append(t+s.k);s.m.append(np.full(len(t),m) if np.isscalar(m) else np.asarray(m));s.k+=len(v);return s
    def merge(s,o,M=None):
        v,n,t,m=o.arr()
        if M is not None: v=v@M[:3,:3].T+M[:3,3]; n=n@M[:3,:3].T
        return s.add(v,n,t,m)
    def arr(s): return np.concatenate(s.v),np.concatenate(s.n),np.concatenate(s.t),np.concatenate(s.m)
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [q for q in g.geoms if q.geom_type=='Polygon' and q.area>1e-6]
def clean(r,eps=1e-5):
    r=np.asarray(r)[:-1]; d=np.linalg.norm(r-np.roll(r,1,0),axis=1); return r[d>eps]
def ring_offset(r,b):
    e=np.roll(r,-1,0)-r; e/=np.linalg.norm(e,axis=1,keepdims=True); nl=np.stack([-e[:,1],e[:,0]],1) # left normal of outgoing edge
    n0=np.roll(nl,1,0); c=np.clip((n0*nl).sum(1),-.8,1); mt=(n0+nl)/(1+c)[:,None]; L=np.linalg.norm(mt,axis=1,keepdims=True); mt*=np.minimum(1,2.2/L)
    return r+b*mt, -nl, -n0, c
def cap(rings,z,up,mesh,mat):
    pts=np.concatenate(rings); ends=np.cumsum([len(r) for r in rings]).astype(np.uint32); t=ec.triangulate_float64(pts,ends).reshape(-1,3)
    mesh.add(np.c_[pts,np.full(len(pts),z)],np.tile([0,0,1. if up else -1.],(len(pts),1)),t,mat)
def strip(mesh,a,za,b,zb,no,ni,c,mat,nza,nzb,sm=.8):
    # a,b rings; no/ni = outward normal of outgoing / incoming edge at vertex. smooth when edges nearly align
    N=len(a); j=(np.arange(N)+1)%N; s=(c>sm)[:,None]; avg=no+ni; avg/=np.maximum(np.linalg.norm(avg,axis=1,keepdims=True),1e-9)
    n0=np.where(s,avg,no); n1=np.where(s,avg,ni)[j]
    V=np.stack([np.c_[a,np.full(N,za)],np.c_[a[j],np.full(N,za)],np.c_[b[j],np.full(N,zb)],np.c_[b,np.full(N,zb)]],1)
    def nn(n,z): return np.c_[n*np.sqrt(max(0,1-z*z)),np.full(N,z)]
    Nn=np.stack([nn(n0,nza),nn(n1,nza),nn(n1,nzb),nn(n0,nzb)],1); k=np.arange(N)[:,None]*4
    mesh.add(V,Nn,np.concatenate([k+[0,1,2],k+[0,2,3]]),mat)
def ext(g,z0,z1,b=0.03,top=0,side=23,bev=0,mesh=None,bot=None,bb=None):
    """extrude with hand-bevelled (chamfered) edges, both faces"""
    M=mesh or Mesh(); bot=top if bot is None else bot; bb=b if bb is None else bb
    for p in polys(g):
        from shapely.geometry.polygon import orient
        p=orient(p.simplify(TOL),1.); R=[clean(p.exterior.coords)]+[clean(i.coords) for i in p.interiors]; R=[r for r in R if len(r)>2]
        T=[];B=[]
        for r in R:
            i1,no,ni,c=ring_offset(r,b); i0,_,_,_=ring_offset(r,bb); T.append(i1);B.append(i0)
            strip(M,r,z0+bb,r,z1-b,no,ni,c,side,0,0)
            if b>0: strip(M,r,z1-b,i1,z1,no,ni,c,bev,.67,.75)
            if bb>0: strip(M,r,z0+bb,i0,z0,no,ni,c,bev,-.67,-.75)
        cap(T,z1,True,M,top); cap(B,z0,False,M,bot)
    return M
def rev(prof,mats,seg=128,mesh=None,axis='z',a0=0,a1=2*pi,sm=.85):
    """surface of revolution; profile (r,z) ordered so that outward is to the right of travel direction"""
    if a1-a0>6: seg=max(14,int(min(seg*.6,150)))
    M=mesh or Mesh(); P=np.asarray(prof,float); d=np.diff(P,axis=0); d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9); n=np.stack([d[:,1],-d[:,0]],1); th=np.linspace(a0,a1,seg+1); c,s=np.cos(th),np.sin(th)
    for i in range(len(P)-1):
        if np.linalg.norm(P[i+1]-P[i])<1e-7: continue
        na=n[i]; nb=n[i]
        if i>0 and n[i-1]@n[i]>sm: na=n[i]+n[i-1]
        if i<len(n)-1 and n[i+1]@n[i]>sm: nb=n[i]+n[i+1]
        V=[];N=[]
        for (q,m) in((P[i],na),(P[i+1],nb)): V.append(np.c_[q[0]*c,q[0]*s,np.full(seg+1,q[1])]);N.append(np.c_[m[0]*c,m[0]*s,np.full(seg+1,m[1])])
        k=np.arange(seg)[:,None]; t=np.concatenate([k+[0,1,seg+2],k+[0,seg+2,seg+1]]); M.add(np.concatenate(V),np.concatenate(N),t,mats[i] if hasattr(mats,'__len__') else mats)
    return M
def disc(x,y,r,n=64): return Point(x,y).buffer(r,quad_segs=n//4)
def line(pts,w): return LineString(pts).buffer(w,quad_segs=16)
def smooth(g,r): return g.buffer(r,quad_segs=16).buffer(-2*r,quad_segs=16).buffer(r,quad_segs=16)
def gear_outline(N,m,kind='w'):
    rp=m*N/2; P=[]; tp=pi*m/2*(.93 if kind=='w' else .80); ad=1.30*m if kind=='w' else .85*m; de=1.35*m; pitch=2*pi/N
    for i in range(N):
        a=i*pitch; h=tp/2/rp; hr=h*(.92 if kind=='w' else .80)
        rr=rp-de; L=[(rr,-pitch/2)] if kind=='w' else [(rr+.05*m,-pitch/2)]
        L+=[(rr+.02*m,-hr-(pitch/2-hr)*.55),(rr+.28*m,-hr),(rp,-h)]
        for u in (.3,.55,.75,.9): L.append((rp+ad*u,-h*np.sqrt(max(0,1-u**2.0))*(1 if u<.9 else .95)))
        L.append((rp+ad,0)); L+=[(r,-x) for r,x in L[-2:0:-1]]
        P+=[(r*np.cos(a+x),r*np.sin(a+x)) for r,x in L]
    return Polygon(P).buffer(0)
def crossed(g,ri,rh,n,w,rot=0,fil=.12,taper=.0):
    """cut spokes: windows between hub rh and rim ri"""
    ring=disc(0,0,ri,160).difference(disc(0,0,rh))
    for k in range(n):
        a=rot+k*2*pi/n; c,s=np.cos(a),np.sin(a); w0=w*(1+taper); q=Polygon([(c*0-s*w0/2,s*0+c*w0/2),(c*ri*1.2-s*w/2,s*ri*1.2+c*w/2),(c*ri*1.2+s*w/2,s*ri*1.2-c*w/2),(s*w0/2,-c*w0/2)]); ring=ring.difference(q)
    ring=ring.buffer(-fil,quad_segs=8).buffer(fil,quad_segs=8); return g.difference(ring)
def Tr(x=0,y=0,z=0,a=0):
    M=np.eye(4);c,s=np.cos(a),np.sin(a);M[:2,:2]=[[c,-s],[s,c]];M[:3,3]=[x,y,z];return M
def text_poly(s,h,font='DejaVu Sans',weight='normal',spacing=0):
    from matplotlib.textpath import TextPath; from matplotlib.font_manager import FontProperties
    fp=FontProperties(family=font,weight=weight); x=0;out=[]
    for ch in s:
        g=Polygon()
        for p in ([] if ch==' ' else TextPath((0,0),ch,size=100,prop=fp).to_polygons(closed_only=True)):
            if len(p)>3: g=g.symmetric_difference(Polygon(p).buffer(0))
        w=TextPath((0,0),ch+'|',size=100,prop=fp).get_extents().x1-TextPath((0,0),'|',size=100,prop=fp).get_extents().x1
        out.append((affinity.scale(g,h/73,h/73,origin=(0,0)),x,w*h/73)); x+=w*h/73+spacing*h
    return out,x-spacing*h
