"""Shared helpers for the top owner's files. Head-local frame: x along the engine from the bank centre, y=-v (outboard), z=u.
The head casting is the same on both sides (turned end for end), like the real one."""
from kit import *
from layout import *
import json
from top_iface import *
from scipy.spatial import cKDTree
HL=bank_M(1,BANK_OFF); HR=bank_M(-1,-BANK_OFF)@np.diag([-1.,-1.,1.,1.]); HM={1:HL,-1:HR}
OUT={1:np.array([0,S45,S45]),-1:np.array([0,-S45,S45])}      # along the bore, away from crank
SIDE={1:np.array([0,S45,-S45]),-1:np.array([0,-S45,-S45])}   # outboard
def ex(sd,a=1.,b=0.,d=100.,x=0.):
    """explode tuple: a along the bank axis, b outboard"""
    q=OUT[sd]*a+SIDE[sd]*b+np.array([x,0,0]);q=q/np.linalg.norm(q);return (*[round(float(t),4) for t in q],d)
def binst(M,a=1.,b=0.,d=100.,**k):
    """one head-local matrix -> both banks"""
    return [dict(M=HM[s]@M,explode=ex(s,a,b,d),**k) for s in(1,-1)]
def at(x,v,u): A=np.eye(4);A[:3,3]=(x,-v,u);return A
def loc(sd,c,k): """head-local x of a valve"""; return sd*(valve_x(c,k)-sd*BANK_OFF)
XE=[194.14,29.38,-29.38,-194.14]; XI=[147.64,75.88,-75.88,-147.64]; XC=[1.5*PITCH,.5*PITCH,-.5*PITCH,-1.5*PITCH]
XP=[1.5*PITCH-8,.5*PITCH+8,-.5*PITCH-8,-1.5*PITCH+8]
ct,st=np.cos(VALVE_TILT),np.sin(VALVE_TILT)
def vf(z,r=0.): """(u,v) at distance z along the stem, r toward the pushrod"""; return np.array([VALVE_U+z*ct-r*st,VALVE_V+z*st+r*ct])
def valve_loc(x,z=0.):
    """head-local valve frame at local x"""
    u,v=vf(z);return frame((x,-v,u),(0,-st,ct))
def stud_loc(x,z=0.):
    u,v=PIVOT+np.array([ct,st])*z;return frame((x,-v,u),(0,-st,ct))
def pr_loc(x):
    a=np.array([x,-SEAT[1],SEAT[0]]);b=np.array([x,-CUP[1],CUP[0]]);return frame(a,b-a)
PD=np.array([PLUG['dir_u'],PLUG['dir_v']]); PLUG_SEAT=21.5
def plug_loc(x,s=0.): return frame((x,-(PLUG['v']+s*PD[1]),PLUG['u']+s*PD[0]),(0,-PD[1],PD[0]))
HOLES=json.load(open('out/deck_holes.json')); HB=[(b['x'],b['v'],b['len']) for b in HOLES['bolts']]; COOLH=HOLES['coolant']['pts']; DOW=HOLES['dowels']['pts']
RAIL=312.                                   # cover rail plane: 7 mm above layout RAIL_U so the intake flange fits under the lip
DECKH=DECK+GASKET
def bolt_seat(x,v): return 300. if v>0 else (262. if v<-70 and abs(x)>50 else 287.)
DRN=[(-171.,81.5),(171.,81.5)]; DRN_R=5.
EXB=[(s*x,u) for s in(1,-1) for x,u in((194.14,291.),(217.,243.),(169.,243.),(29.38,291.),(56.,243.))]   # exhaust manifold bolts, M10 on face v=-80
def opening(grow=0.):
    """valve cover opening in (x,v), grown outward"""
    c=rect(422,109,16,0,61.5)
    for s in(1,-1): c=c-circle(19.5,s*221,62,48)
    c=c.offset(-5,m3.JoinType.Round,2.,48).offset(5+grow,m3.JoinType.Round,2.,48)
    return c
def rail_outer(): 
    c=opening(9.)
    for s in(1,-1): c=c-circle(11.6,s*219,62,48)
    return c.offset(-2,m3.JoinType.Round,2.,48).offset(2,m3.JoinType.Round,2.,48)
def xv(c): """2D (x,v) section -> head-local (x,y=-v)"""; return c.mirror((0,1))
def loft(C,X2,Hw,Hh,p=None,n=44):
    """tube through centres C with half width along ~x and half height square to it; p = squareness exponent per station (2 round, 6 boxy)"""
    C=np.asarray(C,float);t=np.gradient(C,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);X2=np.broadcast_to(np.asarray(X2,float),C.shape);B=X2-t*(t*X2).sum(1)[:,None];B/=np.linalg.norm(B,axis=1,keepdims=True);N=np.cross(t,B);a=np.linspace(0,2*pi,n,endpoint=False);V=[]
    for i in range(len(C)):
        q=2./p[i];ca,sa=np.cos(a),np.sin(a);V.append(C[i]+(Hw[i]*np.sign(ca)*np.abs(ca)**q)[:,None]*B[i]+(Hh[i]*np.sign(sa)*np.abs(sa)**q)[:,None]*N[i])
    V=np.concatenate(V);F=[];j=np.arange(n);k=(j+1)%n;m=len(C)
    for i in range(m-1): o=i*n;F+=[np.stack([o+j,o+k,o+n+k],1),np.stack([o+j,o+n+k,o+n+j],1)]
    c0=len(V);V=np.r_[V,[C[0]],[C[-1]]];o=(m-1)*n;F+=[np.stack([k,j,np.full(n,c0)],1),np.stack([o+j,o+k,np.full(n,c0+1)],1)];s=from_mesh(V,np.concatenate(F));return s if s.volume()>0 else from_mesh(V,np.concatenate(F)[:,::-1])
def interp(keys,n):
    """smooth multi-column interpolation of key rows by chord length of the first 3 columns"""
    from scipy.interpolate import PchipInterpolator,CubicSpline
    k=np.asarray(keys,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(k[:,:3],axis=0),axis=1))];t=np.linspace(0,d[-1],n);return np.c_[CubicSpline(d,k[:,:3])(t),PchipInterpolator(d,k[:,3:])(t)]
def surf_pts(s,step=1.5):
    """dense surface samples of a solid, for distance fields"""
    g=s.refine_to_length(step).to_mesh();return np.asarray(g.vert_properties)[:,:3]
def dist_to(g,s,maxd=16.):
    """signed distance (negative inside) from grid g to solid s, clipped at maxd"""
    P=surf_pts(s);lo,hi=P.min(0)-maxd,P.max(0)+maxd;out=np.full(g.shape,maxd,np.float32);ix=[slice(max(0,int((lo[i]-g.o[i])/g.h)),int((hi[i]-g.o[i])/g.h)+2) for i in range(3)]
    ax=[a.ravel()[q] for a,q in zip((g.x,g.y,g.z),ix)];Q=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);tr=cKDTree(P);d,i=tr.query(Q,distance_upper_bound=maxd,workers=2);d=np.minimum(d,maxd)
    # sign from nearest surface normal
    m=s.refine_to_length(1.5).calculate_normals(0,180.).to_mesh();VP=np.asarray(m.vert_properties);tr2=cKDTree(VP[:,:3]);f=np.isfinite(d)&(d<maxd);dd,j=tr2.query(Q[f],workers=2);sg=((Q[f]-VP[j,:3])*VP[j,3:6]).sum(1);d2=d.copy();d2[f]=np.where(sg<0,-dd,dd);out[tuple(ix)]=d2.reshape([len(a) for a in ax]);return out
# ---------------------------------------------------------------- gas passages (used by the casting, the flow lines and the manifolds)
IN_KEYS=[ # u,v at the port axis; x shift toward the pair centre; half w, half h; squareness
 (*vf(4.),0,21.5,21.5,2.),(*vf(12.),0,21.2,21.2,2.),(258.8,10.6,0,20.3,20.3,2.),(265.,20.5,.4,18.4,18.2,2.3),(267.8,33,1.8,15.6,18.,2.8),(268.6,47,6.,13.2,18.,3.2),(270,62,11.8,12.5,19.5,3.8),(271.4,78,17.8,12.2,22.6,4.4),(272,92,21.3,12.3,24.6,5.),(272,100,21.68,12.5,25.,5.5),(272,108,21.68,12.5,25.,5.5)]
def intake_path(xi,n=36):
    """head-local rows x,y,z,hw,hh,p from valve to face"""
    s=np.sign(xi);d=s if abs(xi)<PAIR else -s
    return interp([(xi+d*k[2],-k[1],k[0],*k[3:]) for k in IN_KEYS],n)
def intake_port(xi,m=36,n=44): r=intake_path(xi,m);return loft(r[:,:3],(1,0,0),r[:,3],r[:,4],r[:,5],n)
EX_KEYS=[(*vf(4.),16.4),(*vf(12.),16.2),(259.5,8.6,15.8),(267,3.5,15.3),(270.4,-8,14.8),(270.4,-22,14.8),(268.,-40,15.2),(264.6,-58,16),(262,-72,16.5),(262,-84,16.5)]
def exhaust_path(xe,n=30): return interp([(xe,-k[1],k[0],k[2]) for k in EX_KEYS],n)
def exhaust_port(xe,h=1.3):
    r=exhaust_path(0.);g=Grid((-22,22),(-22,84),(238,292),h);f=sd_path(g.x,g.y,g.z,r[:,:3],r[:,3])
    zc=np.interp(g.y.ravel(),r[8:,1],r[8:,2])[None,:,None].astype(np.float32);b=np.clip((g.y-30)/40,0,1);w=15.4+1.6*b;hh=15+b;q=sd_box(g.x,0*g.y,g.z-zc,w,1e3,hh,10.5)
    f=f*(1-b)+q*b;f=np.maximum(f,g.y-83.);return T(g.solid(f,.3),xe)
# ---- combustion chamber: wedge, roof plane through both valve faces, plug on the outboard wall
def chamber(sx,h=1.25):
    """solid in head-local coords about the cylinder axis; sx=+1: exhaust valve toward +x"""
    g=Grid((-52,52),(-50,48),(222,274),h);V=-g.y;U=g.z;zt=(U-VALVE_U)*ct+(V-VALVE_V)*st;rt=-(U-VALVE_U)*st+(V-VALVE_V)*ct;x=g.x*sx
    ci=np.sqrt((x+20)**2+rt**2)-IN_R-2.2;ce=np.sqrt((x-26.5)**2+rt**2)-EX_R-2.2
    lobe=np.sqrt((x+4)**2*.8+(V+19)**2)-22.
    f=smin(smin(ci,ce,7.),lobe,16.);f=smax(f,np.sqrt(g.x**2+V**2)-50.2,5.);f=smax(f,zt-.8,5.);f=smax(f,-(V+38.5),6.);f=np.maximum(f,U*0+223-U)
    return g.solid(f,.3)
def decim(s,target,tol=.05):
    """quadric decimation that keeps trying until the result is a valid closed solid"""
    import fast_simplification as fs
    s=s.simplify(tol);v0=s.volume()
    for _ in range(12):
        n=s.num_tri()
        if n<=target*1.08: break
        g=s.to_mesh();v=np.asarray(g.vert_properties)[:,:3].astype(np.float32);t=np.asarray(g.tri_verts).astype(np.int32);ok=False
        for r in(target/n,(target/n)**.5,(target/n)**.3,.85,.93):
            for agg in(7,5,3):
                a,b=fs.simplify(v,t,target_reduction=1-r,agg=agg)
                try:
                    k=from_mesh(*_weld2(a,b))
                    if not k.is_empty() and abs(k.volume()/v0-1)<.004: ok=True;break
                except Exception: pass
            if ok: break
        if not ok: break
        s=k.simplify(.01)
    return s
def _weld2(v,f):
    f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];return v,f
COVER_BOLTS=[(q,w) for q in(PITCH,-PITCH) for w in(121.2,1.8)]    # valve cover screws (x,v)
CAPX=150.;CAPV=62.                                               # the two round openings in each cover
COVER_TOP=389.
