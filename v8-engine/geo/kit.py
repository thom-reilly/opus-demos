"""Solid modelling kit. Everything is a manifold3d.Manifold (closed solid), so booleans always work and the live section cut can cap it.
Colour a solid with M(solid,'iron'); after booleans each face keeps the material of the tool that made it (a bore cut by M(cyl,'machined') is machined inside a cast block)."""
import numpy as np, manifold3d as m3
from manifold3d import Manifold as MF, CrossSection as CS, FillRule
pi=np.pi
MATS=['iron','machined','steel','darksteel','chrome','alu','alu_mach','paint','paint2','brass','copper','bronze','rubber','plastic','black','ceramic','gasket','babbitt','ground','spring','red','yellow','zinc','winding','paper','glass','white','blued','jacket','oilway','inport','export']
# museum paint for the INSIDE of passages, so a cut engine explains itself: jacket = water passages (soft blue) · oilway = oil drillings and galleries (yellow) · inport = intake ports/runners (pale green-grey) · export = exhaust ports/manifold insides (burnt brown)
# iron: raw cast iron (rough) · machined: milled/turned iron or steel · steel: satin forged steel · darksteel: phosphate/black oxide · chrome · alu: cast aluminium (rough) · alu_mach: machined aluminium
# paint: the engine colour on iron castings (outside surfaces) · paint2: black satin paint · ground: mirror ground journals, bores, lifters, valve stems · spring: polished spring steel · babbitt: bearing shell grey · zinc: yellow-zinc plated · winding: enamelled copper wire
MID={n:i for i,n in enumerate(MATS)}; _src={}
def M(s,mat):
    """give a whole solid one material (call before booleans)"""
    s=s.as_original(); _src[s.original_id()]=MID[mat]; return s
def cs(pts): return CS([np.asarray(pts,float)],FillRule.NonZero)
def circle(r,x=0,y=0,n=64): return CS.circle(r,n).translate((x,y))
def rect(w,h,r=0,x=0,y=0,n=8):
    """rounded rectangle centred at x,y"""
    if r<=0: return CS.square((w,h),True).translate((x,y))
    return CS.square((w-2*r,h-2*r),True).offset(r,m3.JoinType.Round,2.,n*4).translate((x,y))
def cyl(r,h,z=0,n=64,r2=None): return MF.cylinder(h,r,-1. if r2 is None else r2,n).translate((0,0,z))
def ccyl(r,h,z=0,b=.6,n=64):
    """cylinder with chamfered ends"""
    return rev([(0,z),(r-b,z),(r,z+b),(r,z+h-b),(r-b,z+h),(0,z+h)],n)
def tube(ro,ri,h,z=0,n=64,b=0):
    if b: return rev([(ri+b,z),(ro-b,z),(ro,z+b),(ro,z+h-b),(ro-b,z+h),(ri+b,z+h),(ri,z+h-b),(ri,z+b)],n)
    return cyl(ro,h,z,n)-cyl(ri,h+2,z-1,n)
def box(x0,x1,y0,y1,z0,z1): return MF.cube((x1-x0,y1-y0,z1-z0)).translate((x0,y0,z0))
def rbox(x0,x1,y0,y1,z0,z1,r=4,b=1.):
    """box with rounded vertical edges and chamfered top and bottom"""
    return cext(rect(x1-x0,y1-y0,r,(x0+x1)/2,(y0+y1)/2),z0,z1,b)
def ext(c,z0,z1): return c.extrude(z1-z0).translate((0,0,z0))
def cext(c,z0,z1,b=.8,top=True,bot=True):
    """extrusion with chamfered edges (real parts never have razor edges)"""
    out=[]; ins=lambda d:c.offset(-d,m3.JoinType.Miter,2.)
    out.append(ext(c,z0+(b if bot else 0),z1-(b if top else 0))); k=3
    for i in range(k):
        t0,t1=i/k,(i+1)/k; # rounded edge approximated by k steps of hull-free slabs is ugly, so use a true taper per contour
    def taper(za,zb,ca,cb):
        P=[np.asarray(p) for p in ca.to_polygons()]; Q=cb
        try: return _loft(P,za,b if zb>za else -b,zb)
        except Exception: return None
    for on,za,zb in((top,z1-b,z1),(bot,z0+b,z0)):
        if on:
            t=taper(za,zb,c,None)
            if t is not None: out.append(t)
    return MF.batch_boolean(out,m3.OpType.Add)
def _loft(P,za,b,zb):
    b=abs(b); V=[];F=[];k=0; import mapbox_earcut as ec; A=[];B=[]
    for r in P:
        r=np.asarray(r,float); d=np.linalg.norm(r-np.roll(r,1,0),axis=1); r=r[d>1e-6]; e=np.roll(r,-1,0)-r; e/=np.linalg.norm(e,axis=1,keepdims=True); nl=np.stack([-e[:,1],e[:,0]],1); n0=np.roll(nl,1,0); c=np.clip((n0*nl).sum(1),-.7,1); mt=(n0+nl)/(1+c)[:,None]; L=np.linalg.norm(mt,axis=1,keepdims=True); mt*=np.minimum(1,2/L); A.append(r);B.append(r+b*mt)
    a=np.concatenate(A);q=np.concatenate(B);n=len(a);ends=np.cumsum([len(r) for r in A]).astype(np.uint32); t=ec.triangulate_float64(a,ends).reshape(-1,3).astype(int)
    up=zb>za; pa=a[t]; ar=(pa[:,1,0]-pa[:,0,0])*(pa[:,2,1]-pa[:,0,1])-(pa[:,1,1]-pa[:,0,1])*(pa[:,2,0]-pa[:,0,0]); t[ar<0]=t[ar<0][:,::-1]
    s=[];o=0
    for r in A:
        i=np.arange(len(r)); j=(i+1)%len(r); s.append(np.concatenate([np.stack([o+i,o+j,o+n+j],1),np.stack([o+i,o+n+j,o+n+i],1)])); o+=len(r)
    s=np.concatenate(s); f=np.concatenate([t[:,::-1],t+n,s]);
    if not up: f=f[:,::-1]
    v=np.r_[np.c_[a,np.full(n,za)],np.c_[q,np.full(n,zb)]]; r=from_mesh(v,f); 
    if r.is_empty() or r.volume()<=0: raise ValueError
    return r
def rev(prof,n=96,deg=360.):
    """solid of revolution about z from a closed (r,z) profile"""
    return cs(orient(prof)).revolve(n,deg)
def orient(p):
    p=np.asarray(p,float); x,y=p[:,0],p[:,1]; return p if (x*np.roll(y,-1)-np.roll(x,-1)*y).sum()>0 else p[::-1]
def arc(cx,cy,r,a0,a1,n=12): t=np.linspace(a0,a1,n); return np.c_[cx+r*np.cos(t),cy+r*np.sin(t)]
def from_mesh(v,f,tol=0): return MF(m3.Mesh(np.asarray(v,np.float32),np.asarray(f,np.uint32)))
def union(*a): 
    a=[x for q in a for x in (q if isinstance(q,(list,tuple)) else [q])]; return MF.batch_boolean(a,m3.OpType.Add)
def cut(a,*b):
    b=[x for q in b for x in (q if isinstance(q,(list,tuple)) else [q])]; return MF.batch_boolean([a]+b,m3.OpType.Subtract) if b else a
def T(s,x=0,y=0,z=0): return s.translate((x,y,z))
def Rx(s,a): return s.rotate((a*180/pi,0,0))
def Ry(s,a): return s.rotate((0,a*180/pi,0))
def Rz(s,a): return s.rotate((0,0,a*180/pi))
def along_x(s): """z axis -> +x axis (keeps y; x -> -z)"""; return s.rotate((0,90,0))
def X(s,mat4): return s.transform(np.asarray(mat4,float)[:3,:4])
def frame(o,z,x=(1,0,0)):
    """4x4 with local z along `z`, local x as near as possible to `x`, origin o"""
    z=np.asarray(z,float);z/=np.linalg.norm(z);x=np.asarray(x,float);x=x-z*(x@z)
    if np.linalg.norm(x)<1e-6: x=np.array([0,1.,0]);x=x-z*(x@z)
    x/=np.linalg.norm(x);A=np.eye(4);A[:3,0]=x;A[:3,1]=np.cross(z,x);A[:3,2]=z;A[:3,3]=o;return A
def crank_M(a,x=0,z0=0):
    """4x4 for a part modelled about the X axis pointing up (+z): turn it to crank-style angle a (up toward +Y)"""
    A=np.eye(4);c,s=np.cos(a),np.sin(a);A[1:3,1:3]=[[c,s],[-s,c]];A[0,3]=x;A[2,3]=z0;return A
def pipe(path,r,n=20,ri=None,closed=False,round_ends=False):
    """tube swept along a polyline / smooth path of 3D points (use spline() first for curves). r may be an array per point. ri: hollow inner radius"""
    P=np.asarray(path,float);R=np.broadcast_to(np.asarray(r,float),(len(P),));t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)
    u=np.cross(t[0],[0,0,1.]);u=u if np.linalg.norm(u)>.1 else np.cross(t[0],[0,1.,0]);u/=np.linalg.norm(u);U=[u]
    for i in range(1,len(P)): u=U[-1]-t[i]*(U[-1]@t[i]);U.append(u/np.linalg.norm(u))
    U=np.array(U);W=np.cross(t,U);a=np.linspace(0,2*pi,n,endpoint=False)
    def sweep(R,ext=0):
        Q=P.copy(); 
        if ext: Q[0]-=t[0]*ext;Q[-1]+=t[-1]*ext
        v=(Q[:,None]+R[:,None,None]*(np.cos(a)[None,:,None]*U[:,None]+np.sin(a)[None,:,None]*W[:,None])).reshape(-1,3);F=[];j=np.arange(n);k=(j+1)%n
        for i in range(len(P)-1): o=i*n;F+=[np.stack([o+j,o+k,o+n+k],1),np.stack([o+j,o+n+k,o+n+j],1)]
        c0,c1=len(v),len(v)+1;v=np.r_[v,[Q[0]],[Q[-1]]];o=(len(P)-1)*n;F+=[np.stack([k,j,np.full(n,c0)],1),np.stack([o+j,o+k,np.full(n,c1)],1)];s=from_mesh(v,np.concatenate(F));return s
    s=sweep(R)
    if ri is not None: s=s-sweep(np.broadcast_to(np.asarray(ri,float),(len(P),)),.5)
    return s
def spline(pts,n=40):
    from scipy.interpolate import CubicSpline
    p=np.asarray(pts,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1)**.5)];return CubicSpline(d,p)(np.linspace(0,d[-1],n))
def coil(r,wire,h,turns,n=14,seg=26,flat=1.2,z=0):
    """closed-and-ground compression spring, seat at z, height h"""
    k=int(turns*seg);t=np.linspace(0,1,k);a=t*turns*2*pi;f=np.clip(t*turns/flat,0,1);g=np.clip((1-t)*turns/flat,0,1);w=np.minimum(f,g);w=.18+.82*w;q=np.cumsum(w);q=(q-q[0])/(q[-1]-q[0]);Z=wire*.55+q*(h-wire*1.1);s=pipe(np.c_[r*np.cos(a),r*np.sin(a),Z],wire,n);return T(s.trim_by_plane((0,0,1),0.).trim_by_plane((0,0,-1),-h),0,0,z)
def gear(N,m,w,bore=0,helix=0.,pa=20*pi/180,z=0,shift=0,clear=.25,back=.04):
    """involute spur/helical gear, tooth centred on +x at z=0"""
    rp=m*N/2;rb=rp*np.cos(pa);ra=rp+m*(1+shift);rf=max(rp-m*(1+clear),rb*.8);inv=lambda r:np.sqrt(np.maximum((r/rb)**2-1,0))-np.arccos(np.minimum(rb/r,1));half=pi/2/N-back/N;P=[]
    r=np.linspace(max(rb,rf),ra,7);h=half+inv(rp)-inv(r);L=[(rf,-h[0]-.15*half)]+[(q,-x) for q,x in zip(r,h)]
    for i in range(N): a=i*2*pi/N;P+=[(q*np.cos(a+x),q*np.sin(a+x)) for q,x in L]+[(q*np.cos(a-x),q*np.sin(a-x)) for q,x in L[::-1]]
    c=cs(P);c=c-circle(bore) if bore else c;return MF.extrude(c,w,max(0,int(abs(helix)*w/rp/.05)),w*np.tan(helix)/rp*180/pi).translate((0,0,z))
def sprocket(N,p,w,roller=3.1,bore=0,z=0):
    R=p/2/np.sin(pi/N);c=circle(R+roller*.95,n=N*6);t=[circle(roller,R*np.cos((i+.5)*2*pi/N),R*np.sin((i+.5)*2*pi/N),16) for i in range(N)]
    t+=[cs([((R+q)*np.cos((i+.5)*2*pi/N+s*(roller/R+e)),(R+q)*np.sin((i+.5)*2*pi/N+s*(roller/R+e))) for q,s,e in((0,-1,0),(0,1,0),(roller*1.2,1,.35*pi/N),(roller*1.2,-1,.35*pi/N))]) for i in range(N)]
    c=c-CS.batch_boolean(t,m3.OpType.Add);c=c-circle(bore) if bore else c;return ext(c,z,z+w)
def hexhead(af,h,z=0,washer=0):
    """bolt head / nut blank, chamfered like a real one, across-flats af"""
    r=af/np.sqrt(3);s=ext(CS.circle(r,6),z,z+h)^rev([(0,z-1),(r*1.2,z-1),(r*1.2,z+h-r*.18),(af/2*.94,z+h),(0,z+h)],48)
    return s+ccyl(washer,1.6,z-1.6+.2,.3,40) if washer else s
def bolt(d,L,af=None,hh=None,thread=18,washer=0,mat='darksteel',flange=False):
    """bolt pointing down -z from the head seat at z=0; visible thread as shallow rings"""
    af=af or d*1.5;hh=hh or d*.65;p=max(1.25,d*.16);n=min(int(thread/p),18);b=[(0,-L),(d*.4,-L)]
    zt=np.linspace(-L+.6,-L+thread,2*n+1);prof=b+[(d/2 if i%2 else d/2*.87,q) for i,q in enumerate(zt)]+[(d/2,-L+thread+.5),(d/2,.5),(0,.5)]
    s=rev(prof,28)+hexhead(af,hh,1.6*(washer>0),0)
    if washer or flange: s=s+ccyl(washer or af*.72,1.8,0,.35,40)
    return M(s,mat)
def nut(d,h=None,af=None,mat='darksteel'): af=af or d*1.5;h=h or d*.85;return M(hexhead(af,h)-cyl(d/2,h+2,-1,28),mat)
def polar(s,n,a0=0,axis='z',step=None):
    f={'x':Rx,'y':Ry,'z':Rz}[axis];return [f(s,a0+(step or 2*pi/n)*i) for i in range(n)]
# ---- organic castings: signed distance fields, blended with smooth-min, meshed once, then machined with booleans
class Grid:
    """sample grid. g=Grid((x0,x1),(y0,y1),(z0,z1),step); build float32 fields with g.x,g.y,g.z (broadcast arrays); g.solid(field)"""
    def __init__(s,X,Y,Z,h=2.):
        s.h=h;s.o=np.array([X[0],Y[0],Z[0]],float);a=[np.arange(q[0],q[1]+h,h,dtype=np.float32) for q in(X,Y,Z)];s.x=a[0][:,None,None];s.y=a[1][None,:,None];s.z=a[2][None,None,:];s.shape=tuple(len(q) for q in a)
    def solid(s,f,ratio=.35,smooth=True):
        """field<0 is inside. ratio = share of triangles kept after decimation"""
        from skimage.measure import marching_cubes;import fast_simplification as fs
        f=np.broadcast_to(f,s.shape).astype(np.float32).copy();f=np.clip(f,-3*s.h,3*s.h)
        for ax in range(3):
            q=np.moveaxis(f,ax,0);q[0]=np.maximum(q[0],s.h*.5);q[-1]=np.maximum(q[-1],s.h*.5)
        v,t,_,_=marching_cubes(f,0.,spacing=(s.h,)*3);v=v+s.o
        for r in(ratio,min(1,ratio*1.8),1.):
            a,b=(v,t) if r>=1 else fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-r,agg=3)
            for g in(b,b[:,::-1]):
                try: 
                    k=from_mesh(*_weld(a,g))
                    if not k.is_empty() and k.volume()>0: return k
                except Exception: pass
        raise ValueError('field did not mesh to a closed solid')
def _weld(v,f):
    v=np.asarray(v,np.float32);u,i=np.unique(np.round(v,4),axis=0,return_inverse=True);f=i.reshape(-1)[f];k=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);return u,f[k]
def smin(a,b,k=8.): h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k=8.): return -smin(-a,-b,k)
def sd_box(x,y,z,hx,hy,hz,r=0):
    qx,qy,qz=np.abs(x)-hx+r,np.abs(y)-hy+r,np.abs(z)-hz+r;return np.sqrt(np.maximum(qx,0)**2+np.maximum(qy,0)**2+np.maximum(qz,0)**2)+np.minimum(np.maximum(qx,np.maximum(qy,qz)),0)-r
def sd_seg(x,y,z,a,b,ra,rb=None):
    """capsule from a to b, radius ra -> rb"""
    a=np.asarray(a,np.float32);d=np.asarray(b,np.float32)-a;L=float(d@d);h=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/L,0,1);rb=ra if rb is None else rb;return np.sqrt((x-a[0]-h*d[0])**2+(y-a[1]-h*d[1])**2+(z-a[2]-h*d[2])**2)-(ra+(rb-ra)*h)
def sd_path(x,y,z,P,R):
    """smooth tube through many points (use spline()); R scalar or per point"""
    R=np.broadcast_to(R,(len(P),));f=None
    for i in range(len(P)-1): q=sd_seg(x,y,z,P[i],P[i+1],float(R[i]),float(R[i+1]));f=q if f is None else np.minimum(f,q)
    return f
# ---- finishing: material ids and crease-split normals
def finish(s,crease=38.,simplify=.01):
    if simplify: s=s.simplify(simplify)
    g=s.to_mesh();v=np.asarray(g.vert_properties)[:,:3].astype(np.float64);t=np.asarray(g.tri_verts).astype(np.int64);ri=np.asarray(g.run_index)//3;ids=np.asarray(g.run_original_id);mat=np.zeros(len(t),np.uint8)
    for a,b,i in zip(ri[:-1],ri[1:],ids): mat[a:b]=_src.get(int(i),MID['steel'])
    v,inv=np.unique(np.round(v,4),axis=0,return_inverse=True);t=inv.reshape(-1)[t];ok=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]);t=t[ok];mat=mat[ok];return creased(v,t,mat,crease)
def creased(v,t,mat,crease=38.):
    p=v[t];e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0];fn=np.cross(e1,e2);ar=np.linalg.norm(fn,axis=1);fn=fn/np.maximum(ar,1e-12)[:,None]
    ang=np.zeros((len(t),3))
    for k in range(3): a,b=p[:,(k+1)%3]-p[:,k],p[:,(k+2)%3]-p[:,k];c=(a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-12);ang[:,k]=np.arccos(np.clip(c,-1,1))
    cv=t.reshape(-1);cf=np.repeat(np.arange(len(t)),3);w=ang.reshape(-1);o=np.argsort(cv,kind='stable');cv,cf,w=cv[o],cf[o],w[o];st=np.r_[0,np.flatnonzero(np.diff(cv))+1,len(cv)];cnt=np.diff(st);gi=np.repeat(np.arange(len(cnt)),cnt)
    N=np.zeros((len(cv),3));cc=np.cos(crease*pi/180);n_=cnt[gi];tot=n_.sum();ch=np.r_[0,np.cumsum(n_)];B=4_000_000;i0=0
    while i0<len(cv):
        i1=max(i0+1,int(np.searchsorted(ch,ch[i0]+B,'right'))-1);r=np.arange(i0,i1);k=n_[r];a=np.repeat(r,k);b=np.repeat(st[gi[r]],k)+(np.arange(k.sum())-np.repeat(np.r_[0,np.cumsum(k)[:-1]],k));ok=(fn[cf[a]]*fn[cf[b]]).sum(1)>cc;a,b=a[ok],b[ok]
        for d in range(3): N[:,d]+=np.bincount(a,fn[cf[b],d]*w[b],len(cv))
        i0=i1
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);nq=np.round(N*127).astype(np.int8);key=np.c_[cv,nq,mat[cf]].astype(np.int64);u,inv=np.unique(key,axis=0,return_inverse=True);idx=np.empty(len(cv),np.int64);idx[o]=inv.reshape(-1)
    return dict(v=v[u[:,0]].astype(np.float32),n=u[:,1:4].astype(np.int8),m=u[:,4].astype(np.uint8),t=idx.reshape(-1,3).astype(np.uint32))
# ---- registry
PARTS={}
def part(key,solid,label,info,inst=None,anim='static',cut='whole',sys='',explode=(0,0,1,100),order=.5,crease=38.,tags=None):
    """Register one mesh and all its copies.
    key    unique id, e.g. 'piston'
    label  what people call it; info: 1-3 short sentences a beginner understands: what it does, plus one surprising real number or fact. Plain words.
    inst   list of dict(M=4x4 local->world rest matrix at crank angle 0, optional c=cylinder 1..8, k='I'/'E', explode=(..), order=..., label=...). Default: one at identity.
    anim   see SPEC.md
    cut    'clip'  castings and covers: sliced by the section plane (must be a closed solid) | 'whole' fixed parts: shown whole, vanish when their centre is on the removed side | 'keep' moving internals: always whole
    sys    space separated system names: air fuel spark exhaust oil coolant valvetrain bottom structure drive electric
    explode (dx,dy,dz,distance_mm) direction in WORLD axes and how far it travels when the engine is fully pulled apart
    order  0..1 when it leaves during the pull-apart (0 = first off, outermost; 1 = last)"""
    assert key not in PARTS,key; mesh=finish(solid,crease) if not isinstance(solid,dict) else solid
    I=[]
    for q in (inst or [dict(M=np.eye(4))]):
        q=dict(q);q['M']=[round(float(x),5) for x in np.asarray(q['M'],float)[:3,:4].ravel()];I.append(q)
    PARTS[key]=dict(mesh=mesh,label=label,info=info,inst=I,anim=anim,cut=cut,sys=sys,explode=[float(x) for x in explode],order=float(order),tags=tags or {},vol=0 if isinstance(solid,dict) else float(solid.volume()));print(f"{key:22s} {len(mesh['t']):7d} tris x{len(I)}",flush=True)
def save(name):
    import pickle,os;os.makedirs('out',exist_ok=True);pickle.dump(PARTS,open(f'out/{name}.pkl','wb'));print(name,'unique tris',sum(len(p['mesh']['t']) for p in PARTS.values()),'drawn',sum(len(p['mesh']['t'])*len(p['inst']) for p in PARTS.values()))
