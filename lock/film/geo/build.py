# Every part of the padlock, as code. x = key axis, z = pin axis, y = away from the viewer. Millimetres.
import numpy as np, struct, sys, json, os
from manifold3d import Manifold as Mf, Mesh as MMesh, CrossSection as CS
from mesh import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
R=6.35; X0=5; P=3.96; SEAT=-1.05; ROOM=17.3; DL=4.6; LIP=.8; WAIST=1.6; CUT=.42; TAPER=.46; RP=1.45; LEN=44
# material ids, shared by both renderers
BRASS,SECT,BORE,PLUG,PSECT,KEYP,DRV,CHROME,SPRING,PICK,GRIP,CAM,STONE,WRENCH,INK=30,31,32,33,34,35,36,37,38,39,40,41,18,42,43
S=128
KEYL=[5.9,6.65,5.45,6.3,5.7]
def cyl(r,a,b,ax='z',c=(0,0),r2=None,n=None):
    n=n or S; n=min(n,S)
    m=Mf.cylinder(b-a,r,r if r2 is None else r2,n)
    if ax=='z': return m.translate([c[0],c[1],a])
    if ax=='x': return m.rotate([0,90,0]).translate([a,c[0],c[1]])   # c=(y,z)
    return m.rotate([-90,0,0]).translate([c[0],a,c[1]])
def box(a,b): a=np.array(a,float);b=np.array(b,float); return Mf.cube(list(b-a)).translate(list(a))
def rrect(w,h,r,n=24): return CS.square([w-2*r,h-2*r],True).offset(r,circular_segments=n*4) if hasattr(CS.square([1,1]),'offset') else None
def rbody(x0,x1,z0,z1,y,rc,f):
    pts=[]
    for k in range(9):
        a=k/8*pi/2; ins=f*(1-np.cos(a)); yy=y-f+f*np.sin(a)
        for cx,cz,q in((x1-rc,z1-rc,0),(x0+rc,z1-rc,1),(x0+rc,z0+rc,2),(x1-rc,z0+rc,3)):
            t=(q+np.linspace(0,1,25))*pi/2; r=rc-ins
            for s in(-1,1): pts.append(np.c_[cx+r*np.cos(t),np.full(25,s*yy),cz+r*np.sin(t)])
    return Mf.hull_points(np.concatenate(pts))
def crease(m,matf,ang=32,mesh=None,maxe=None):
    """flat triangles from the solid, normals averaged only across soft edges"""
    q=m.to_mesh(); V=np.asarray(q.vert_properties)[:,:3].astype(float); T=np.asarray(q.tri_verts).astype(int)
    if maxe:
        for _ in range(16): # split long edges at their midpoints so light can vary across big flat faces
            e=np.stack([V[T[:,(i+1)%3]]-V[T[:,i]] for i in range(3)],1); l=np.linalg.norm(e,axis=2); k=l.argmax(1); bad=l.max(1)>maxe
            if not bad.any(): break
            t=T[bad]; kk=k[bad]; a=t[np.arange(len(t)),kk]; b=t[np.arange(len(t)),(kk+1)%3]; c=t[np.arange(len(t)),(kk+2)%3]
            key=np.sort(np.c_[a,b],1); u,inv=np.unique(key,axis=0,return_inverse=True); mid=(V[u[:,0]]+V[u[:,1]])/2; mi=len(V)+inv.ravel(); V=np.r_[V,mid]
            T=np.r_[T[~bad],np.c_[a,mi,c],np.c_[mi,b,c]]
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); ar=np.linalg.norm(n,axis=1); keep=ar>1e-9; T=T[keep];n=n[keep]/ar[keep][:,None];ar=ar[keep]
    from scipy.spatial import cKDTree
    pv=np.round(V[T].reshape(-1,3),4); _,vid=np.unique(pv,axis=0,return_inverse=True); vid=vid.ravel(); fid=np.repeat(np.arange(len(T)),3); o=np.argsort(vid,kind='stable'); N=np.zeros((len(vid),3)); cs=np.cos(ang*pi/180)
    b=np.r_[0,np.flatnonzero(np.diff(vid[o]))+1,len(o)]
    for i in range(len(b)-1):
        c=o[b[i]:b[i+1]]; f=fid[c]; nn=n[f]; w=ar[f]; 
        d=nn@nn.T>cs; N[c]=(d*w[None])@nn
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12); cen=V[T].mean(1); mats=matf(cen,n); M=mesh or Mesh()
    vv=V[T].reshape(-1,3); a=np.c_[np.round(vv,5),np.round(N,3)]; u,ix,inv=np.unique(a,axis=0,return_index=True,return_inverse=True); M.add(vv[ix],N[ix],inv.reshape(-1,3),mats); return M
BEV=.10
def halves(solid,matf,cutmat,maxe):
    """back half with a bevelled section face, and the front half that lifts away"""
    big=200; back=solid^box((-big,BEV,-big),(big,big,big)); front=solid^box((-big,-big,-big),(big,0,big))
    B=crease(back,matf,maxe=maxe); F=crease(front,lambda c,n:np.where((n[:,1]>.99)&(c[:,1]>-1e-3),cutmat,matf(c,n)),maxe=maxe)
    sec=solid.rotate([-90,0,0]).slice(-BEV) # (x,z) of the section
    g=Polygon()
    for p in sec.to_polygons(): 
        q=Polygon(np.asarray(p)); g=g.symmetric_difference(q.buffer(0))
    M=ext(g,0,BEV,b=BEV,top=cutmat,side=cutmat,bev=cutmat,bb=0)
    # ext builds in xy with the top at +z: map (x,y,z)->(x, BEV-z, y)
    s=Mesh(); v,n,t,k=M.arr(); v=np.c_[v[:,0],BEV-v[:,2],v[:,1]]; n=np.c_[n[:,0],-n[:,2],n[:,1]]
    low=(np.abs(n[t].mean(1)[:,1]-1)<.01); t=t[~low]; k=k[~low]
    return B,F,(v,n,t,k)
def subdiv(v,n,t,k,maxe):
    for _ in range(18):
        l=np.stack([np.linalg.norm(v[t[:,(i+1)%3]]-v[t[:,i]],axis=1) for i in range(3)],1); q=l.argmax(1); bad=l.max(1)>maxe
        if not bad.any(): break
        T=t[bad]; r=np.arange(len(T)); kk=q[bad]; a,b,c=T[r,kk],T[r,(kk+1)%3],T[r,(kk+2)%3]; key=np.sort(np.c_[a,b],1); u,inv=np.unique(key,axis=0,return_inverse=True); mi=len(v)+inv.ravel(); v=np.r_[v,(v[u[:,0]]+v[u[:,1]])/2]; nn=n[u[:,0]]+n[u[:,1]]; n=np.r_[n,nn/np.linalg.norm(nn,axis=1,keepdims=True)]; t=np.r_[t[~bad],np.c_[a,mi,c],np.c_[mi,b,c]]; k=np.r_[k[~bad],k[bad],k[bad]]
    return v,n,t,k
names=[];Ms=[]
def part(n,m): names.append(n);Ms.append(m)
def mk(v,n,t,k): return Mesh().add(v,n,t,k)
def join(a,b): return a.add(*b)
XI=[X0+P*i for i in range(5)]
def build(web):
    global names,Ms,S; me=2.4 if web else None; S=60 if web else 128; names=[];Ms=[]
    body=rbody(0,LEN,-22,22,10,5,1.6)
    cut=cyl(R+.05,-1,26,'x')+cyl(R+1.1,-1,.5,'x',r2=R+.05)+cyl(7,25.9,36,'x')+cyl(3.3,-13.2,13.2,'z',(31,0))+cyl(4.15,24.5,50,'x',(0,15))+cyl(4.15,12,50,'x',(0,-15))
    for z in(15,-15): cut+=cyl(4.15,LEN-.5,LEN+.6,'x',(0,z),r2=5.3)
    for x in XI: cut+=cyl(1.5,0,ROOM,'z',(x,0),n=72)+cyl(1.5,ROOM,ROOM+.75,'z',(x,0),r2=.05,n=72)
    # engraving on the closed face
    txt=Polygon(); L,w=text_poly('OPUS 5.6',4.2,weight='bold',spacing=.10)
    for g,x,_ in L: txt=txt.union(affinity.translate(g,x-w/2+22,0))
    eng=Mf()
    for p in polys(txt.buffer(0)):
        from shapely.geometry.polygon import orient; p=orient(p,1.); rings=[np.asarray(p.exterior.coords)[:-1]]+[np.asarray(i.coords)[:-1] for i in p.interiors]; eng+=CS(rings).extrude(.6)
    eng=eng.rotate([90,0,0]).translate([0,-9.6,-2.6]) # into the front face
    solid=body-cut-eng
    def bm(c,n):
        dx=np.maximum(np.abs(c[:,0]-LEN/2)-(LEN/2-5),0); dz=np.maximum(np.abs(c[:,2])-17,0); o=np.where((np.abs(c[:,1])>8.3)|(np.hypot(dx,dz)>3.3),BRASS,BORE)
        ink=(c[:,1]<-9.3)&(np.abs(n[:,1])<.5)&(np.abs(c[:,2])<5)&(np.abs(c[:,0]-22)<19)|(np.abs(c[:,1]+9.6)<.02)&(np.abs(c[:,2])<5)&(np.abs(c[:,0]-22)<19); o[ink]=INK; return o
    B,F,sec=halves(solid,bm,SECT,me)
    if web: sec=subdiv(*sec,me)
    part('body',join(B,sec)); part('bodyF',F)
    # plug
    key=Polygon([(-1.1,-5.7),(1.1,-5.7),(1.1,-3.3),(.45,-2.9),(.45,-2.3),(1.1,-1.9),(1.1,3.1),(-1.1,3.1),(-1.1,.6),(-.5,.2),(-.5,-.4),(-1.1,-.8)]).buffer(.12,quad_segs=5).buffer(-.12,quad_segs=5)
    from shapely.geometry.polygon import orient; key=orient(key,1.); kw=CS([np.asarray(key.exterior.coords)[:-1]]).extrude(40).rotate([90,0,90]).translate([-3,0,0]) # (y,z) section along x
    pl=cyl(R-.03,.4,25,'x')+cyl(R-.45,-.0,.4,'x',r2=R-.03)+cyl(3,25,28,'x',n=6)
    pl-=kw^box((-5,-9,-9),(24.2,9,9))
    for x in XI: pl-=cyl(1.5,SEAT+1.03,9,'z',(x,0),n=72)+cyl(.47,SEAT,SEAT+1.03,'z',(x,0),r2=1.5,n=72)
    def pm(c,n): r=np.hypot(c[:,1],c[:,2]); return np.where((r>R-.5)|(c[:,0]<.45)&(np.abs(n[:,0])>.3),PLUG,np.where((np.abs(n[:,2])<.75)&(np.abs(c[:,1])<1.13)|(c[:,2]<-5.6)|(np.abs(c[:,2]-3.1)<.03),46,45))
    B,F,sec=halves(pl,pm,PSECT,me)
    if web: sec=subdiv(*sec,me)
    part('plug',join(B,sec)); part('plugF',F)
    # actuator with two pockets that swing round to the balls
    c=cyl(6.35,28.05,34.6,'x')-cyl(3.1,20,30,'x')
    t=Mf.revolve(CS.circle(3.32,96).translate([7.82,0]),240,44).rotate([0,0,-22]).rotate([0,90,0]) # an arc of tube about the key axis, centred on -z
    for s in(1,-1):
        c-=t.rotate([90*s,0,0]).translate([31,0,0])
        for a in(-22,22): c-=Mf.sphere(3.32,96).translate([31,s*7.82*np.cos(a*pi/180),s*7.82*np.sin(a*pi/180)])
    part('cam',crease(c,lambda c,n:np.full(len(c),CAM),maxe=me))
    q=Mf.sphere(3.175,96); part('ball0',crease(q,lambda c,n:np.full(len(c),CHROME),60)); part('ball1',part_copy())
    # shackle: a bent bar with a notch for each ball
    r=3.9; path=[(x,-15.) for x in np.linspace(27.4,54,10)]+[(54+15*np.sin(a),-15*np.cos(a)) for a in np.linspace(0,pi,66)[1:-1]]+[(x,15.) for x in np.linspace(54,25,10)]; path=np.array(path); tg=np.gradient(path,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True)
    rad=np.full(len(path),r); rs=[];n=72
    th=np.arange(n)/n*2*pi; ring=lambda p,t,rr:np.c_[p[0]-t[1]*rr*np.cos(th),rr*np.sin(th),p[1]+t[0]*rr*np.cos(th)]
    rs=[ring(path[0]-tg[0]*0,tg[0],r-.7),ring(path[0]+tg[0]*.7,tg[0],r)]+[ring(path[i],tg[i],r) for i in range(1,len(path)-1)]+[ring(path[-1]-tg[-1]*.7,tg[-1],r),ring(path[-1],tg[-1],r-.7)]
    V=np.concatenate(rs+[[[path[0][0],0,path[0][1]]],[[path[-1][0],0,path[-1][1]]]]); m=len(rs); T=[]
    for i in range(m-1):
        for j in range(n): a,b,c_,d=i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j; T+=[(a,b,c_),(a,c_,d)]
    for j in range(n): T+=[(m*n,(j+1)%n,j),(m*n+1,(m-1)*n+j,(m-1)*n+(j+1)%n)]
    sh=Mf(MMesh(np.array(V,np.float32),np.array(T,np.uint32)))
    if sh.volume()<0 or sh.is_empty(): sh=Mf(MMesh(np.array(V,np.float32),np.array(T,np.uint32)[:,::-1].copy()))
    assert not sh.is_empty(),sh.status()
    for s in(1,-1): sh-=Mf.sphere(3.4,96).translate([31,0,s*9.5])
    part('shackle',crease(sh,lambda c,n:np.full(len(c),CHROME),35))
    # springs
    def coil(L,turns,rc,w,n=14,ns=26,flat=1):
        t=np.linspace(0,1,int(turns*ns)+1); u=t*turns; pitch=np.clip((u-.8)/(turns-1.6),0,1); z=w+(L-2*w)*(pitch*.88+.06*np.clip(u/.8,0,1)+.06*np.clip((u-turns+.8)/.8,0,1)); a=u*2*pi; C=np.c_[rc*np.cos(a),rc*np.sin(a),z]; T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.c_[np.cos(a),np.sin(a),0*a]; N-=T*(N*T).sum(1,keepdims=True);N/=np.linalg.norm(N,axis=1,keepdims=True);B=np.cross(T,N); f=np.arange(n)/n*2*pi
        nn=N[:,None]*np.cos(f)[None,:,None]+B[:,None]*np.sin(f)[None,:,None]; v=C[:,None]+w*nn; i=np.arange(len(t)-1)[:,None]*n; j=np.arange(n)[None]; j2=(j+1)%n; q=np.stack([i+j,i+j2,i+n+j2,i+n+j],-1).reshape(-1,4); tr=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); return mk(v.reshape(-1,3),nn.reshape(-1,3),tr,SPRING)
    part('spring',coil(8.,8,1.14,.17)) # unit length 8, scaled along z to the simulated length
    v,n_,t,k=coil(14.6,6,2.7,.42).arr(); part('heel',mk(np.c_[v[:,2],v[:,0],v[:,1]],np.c_[n_[:,2],n_[:,0],n_[:,1]],t,k))
    # pins. key pin: tip at z=0, base length 5, the shader or the film stretches the barrel
    r=RP; f=.45
    kp=lambda L:rev([(0,0),(f-.1,0),(f,.04),(r-.05,r-f-.02+.0),(r,r-f+.05),(r,L-.12),(r-.12,L),(0,L)],KEYP,96)
    if web: part('keypin',kp(5.))
    else:
        for i,L in enumerate(KEYL): part('key%d'%i,kp(L))
    part('driver',rev([(0,0),(r-.1,0),(r,.1),(r,DL-.12),(r-.12,DL),(0,DL)],DRV,96)); w=r-CUT
    part('spool',rev([(0,0),(r-.06,0),(r,.06),(r,LIP-TAPER),(w,LIP),(w,LIP+WAIST),(r,LIP+WAIST+TAPER),(r,DL-.12),(r-.12,DL),(0,DL)],DRV,96,sm=.95))
    # pick: spring steel hook, tip top at the origin, and its grip
    a=np.linspace(0,1,24); ctr=[(-80,-4.0),(-2.4,-4.0)]+[(-2.4+1.85*np.sin(x*pi/2),-4.0+1.9*(1-np.cos(x*pi/2))) for x in a[1:]]+[(-.42,-1.2),(-.36,-.5)]
    sh=unary_union([LineString([ctr[i],ctr[i+1]]).buffer(.62-.17*np.clip((ctr[i][0]+2.4)/2,0,1),quad_segs=12) for i in range(len(ctr)-1)]).buffer(.05).buffer(-.05)
    def flat(g,y,b,mt,tm=None): v,n,t,k=ext(g,-y,y,b=b,top=mt,side=mt,bev=mt if tm is None else tm).arr(); return np.c_[v[:,0],-v[:,2],v[:,1]],np.c_[n[:,0],-n[:,2],n[:,1]],t,k
    M=Mesh(); M.add(*flat(sh,.3,.08,PICK)); 
    gr=Polygon([(-37,-5.6),(-36,-6.6),(-52,-8.4),(-90,-9.2),(-128,-8.2),(-132,-4.0),(-128,.4),(-90,1.2),(-52,.4),(-36,-1.4),(-35.4,-2.4)]).buffer(2,quad_segs=12).buffer(-3.4,quad_segs=12).buffer(1.8,quad_segs=12); 
    M.add(*flat(gr,2.1,.7,GRIP))
    for x in(-50,-84,-118): M.add(*flat(Point(x,-4.).buffer(1.5,quad_segs=16),2.2,.12,CHROME))
    part('pick',M)
    # wrench: a flat strip bent at a right angle; blade in the top of the keyway, arm straight up
    M=Mesh(); prof=[(4.,1.7),(-1.9,1.7)]+[(-1.9-1.6*np.sin(x*pi/2),1.7+1.6*(1-np.cos(x*pi/2))) for x in a[1:]]+[(-3.5,58.)]
    M.add(*flat(LineString(prof).buffer(.55,cap_style=2,join_style=1,quad_segs=8),.75,.10,WRENCH)); part('wrench',M)
    if not web:
        M=Mesh(); M.add([(-900,-900,-22.),(900,-900,-22.),(900,900,-22.),(-900,900,-22.)],[(0,0,1)]*4,[(0,1,2),(0,2,3)],STONE); M.add([(-900,170,-22.),(900,170,-22.),(900,170,500.),(-900,170,500.)],[(0,-1,0)]*4,[(0,1,2),(0,2,3)],44); part('stone',M)
def part_copy(): return Mesh().add(*Ms[-1].arr())
def write(fn):
    vb=[];ib=[];mb=[];mt=[];vo=to=0
    for m in Ms: v,n,t,k=m.arr(); vb.append(np.c_[v,n]);ib.append(t);mb.append(k);mt.append((vo,to,len(v),len(t)));vo+=len(v);to+=len(t)
    f=open(fn,'wb'); f.write(struct.pack('<4I',0x57544348,vo,to,len(Ms))); np.concatenate(vb).astype('<f4').tofile(f);np.concatenate(ib).astype('<u4').tofile(f);np.concatenate(mb).astype('<u4').tofile(f);np.array(mt,'<u4').tofile(f);np.ones(len(Ms),'<u4').tofile(f)
    for _ in range(2): f.write(struct.pack('<2I2f3fI',2,2,0,1,0,1e-4,1e-4,0)); np.full((2,2,2),-900,np.float32).tofile(f) # the renderer's two spring slots, unused here
    f.close(); print(fn,'verts',vo,'tris',to,{n:m[3] for n,m in zip(names,mt)})
if __name__=='__main__':
    for web in((True,False) if len(sys.argv)<2 else (sys.argv[1]=='web',)):
        build(web)
        if not web:
            from_=dict(zip(names,Ms)); order=['body','bodyF','plug','plugF','cam','ball0','ball1','shackle']+['spring%d'%i for i in range(5)]+['heel']+['key%d'%i for i in range(5)]+['driver%d'%i for i in range(5)]+['pick','wrench','stone']
            Ms=[from_[n[:-1]] if n[:-1] in('spring','driver') else from_[n] for n in order]; names=order
        write('web.bin' if web else 'film.bin'); json.dump(names,open('names_web.json' if web else 'names.json','w'))
