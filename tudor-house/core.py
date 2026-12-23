import numpy as np, math, random
FT=0.3048; IN=FT/12
INF=1e9
def ease(p): 
    p=np.clip(p,0,1); return 1-(1-p)**3
def smooth(p):
    p=np.clip(p,0,1); return p*p*(3-2*p)
BOXF=np.array([[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
class Batch:
    """many pieces in one mesh, each with its own build animation. units: feet in, metres out"""
    ALL=[]
    def __init__(s,name,mat,smooth_=False,roof=False,nocut=False,cut_below=None,collection=None):
        s.name=name;s.mat=mat;s.smooth=smooth_;s.roof=roof;s.nocut=nocut
        s.V=[];s.F=[];s.L=[];s.n=0;s.pid=[];s.P=[];s.fmat=[];s.rng=np.random.default_rng(abs(hash_(name))%2**32)
        s.group=0;s.sm=smooth_
        Batch.ALL.append(s)
    def add(s,verts,faces,t0=-INF,dur=.35,off=(0,0,3),style='drop',tout=INF,loc=None,axis=None,ang=0,pivot=None,rnd=None,dout=.3,cy=None):
        """verts Nx3 feet. styles: drop(off vec), grow(off = axis unit*len scale from pivot), pop, tilt(hinge pivot,axis,ang)"""
        v=np.asarray(verts,float); k=len(s.P)
        r=s.rng.random() if rnd is None else rnd
        c=v.mean(0)
        if loc is None:
            d=v.max(0)-v.min(0); order=np.argsort(-d); loc=(v-c)[:,order]
        loc=np.asarray(loc,float)+np.array([r*317.3%97,r*911.7%89,r*533.1%83])
        s.V.append(v); s.L.append(loc); s.pid.append(np.full(len(v),k))
        for f in faces: s.F.append([i+s.n for i in f])
        s.n+=len(v)
        s.P.append((t0,dur,tout,{'drop':0,'grow':1,'pop':2,'tilt':3}[style],*off,*(c if pivot is None else pivot),*((0,0,1) if axis is None else axis),ang,r,c[1] if cy is None else cy,dout,c[0],c[2]))
    def box(s,a,b,**k):
        a=np.asarray(a,float);b=np.asarray(b,float);lo=np.minimum(a,b);hi=np.maximum(a,b)
        x0,y0,z0=lo;x1,y1,z1=hi
        s.add([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],BOXF,**k)
    def beam(s,p,q,w,h,up=(0,0,1),**k):
        """box section w (side) x h (up) from p to q, centred"""
        p=np.asarray(p,float);q=np.asarray(q,float);d=q-p;L=np.linalg.norm(d);d/=L
        up=np.asarray(up,float);side=np.cross(d,up);side/=np.linalg.norm(side);u=np.cross(side,d)
        vs=[];lc=[]
        for e,pt in ((0,p),(1,q)):
            for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)):
                vs.append(pt+side*a*w/2+u*b*h/2);lc.append([e*L,b*h/2,a*w/2])
        s.add(vs,BOXF_Q,loc=lc,**k)
    def prism(s,poly,vec,**k):
        """extrude polygon (Nx3) along vec"""
        p=np.asarray(poly,float);n=len(p);v=np.vstack([p,p+np.asarray(vec,float)])
        F=[list(range(n))[::-1],list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]
        s.add(v,F,**k)
    def cyl(s,p,q,r,n=10,r2=None,cap=True,**k):
        p=np.asarray(p,float);q=np.asarray(q,float);d=q-p;L=np.linalg.norm(d);d=d/L
        a=np.array([0,0,1.]) if abs(d[2])<.9 else np.array([1.,0,0]);u=np.cross(d,a);u/=np.linalg.norm(u);w=np.cross(d,u)
        r2=r if r2 is None else r2
        th=np.arange(n)*2*math.pi/n;c=np.outer(np.cos(th),u)+np.outer(np.sin(th),w)
        v=np.vstack([p+c*r,q+c*r2]);F=[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]
        if cap:F+=[list(range(n))[::-1],list(range(n,2*n))]
        lc=np.vstack([np.c_[np.zeros(n),np.cos(th)*r,np.sin(th)*r],np.c_[np.full(n,L),np.cos(th)*r2,np.sin(th)*r2]])
        s.add(v,F,loc=lc,**k)
    def path(s,pts,r,n=8,t0=-INF,dur=.35,seq=True,**k):
        """pipe polyline; segments appear in sequence"""
        pts=[np.asarray(p,float) for p in pts];m=len(pts)-1
        L=[np.linalg.norm(pts[i+1]-pts[i]) for i in range(m)];T=sum(L);a=0
        for i in range(m):
            d=(pts[i+1]-pts[i])/L[i]
            s.cyl(pts[i]-d*r*.8*(i>0),pts[i+1]+d*r*.8*(i<m-1),r,n,t0=t0+(dur*a/T if seq else 0),dur=max(.05,dur*L[i]/T) if seq else dur,style='grow',off=tuple(d),pivot=pts[i],**k);a+=L[i]
    def export(s):
        V=np.vstack(s.V).astype(np.float32);L=np.vstack(s.L).astype(np.float32);pid=np.concatenate(s.pid).astype(np.uint32)
        tri=[]
        for f in s.F:
            for i in range(1,len(f)-1): tri.append((f[0],f[i],f[i+1]))
        T=np.array(tri,np.uint32)
        N=np.zeros((len(V),4),np.int8)
        if s.sm:
            n=np.zeros((len(V),3));fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
            for i in range(3):np.add.at(n,T[:,i],fn)
            n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;N[:,:3]=np.round(n*127);N[:,3]=127
        P=np.array(s.P,np.float64);n=len(P);D=np.zeros((n,20),np.float32)
        big=lambda x:np.clip(x,-1e6,1e6)
        D[:,0]=big(P[:,0]);D[:,1]=np.maximum(P[:,1],1e-3);D[:,2]=big(P[:,2]);D[:,3]=P[:,3]
        D[:,4:7]=P[:,4:7];D[:,7]=P[:,13];D[:,8:11]=P[:,7:10];D[:,11]=P[:,14];D[:,12:15]=P[:,10:13];D[:,15]=P[:,16]
        D[:,16]=P[:,17];D[:,17]=P[:,15];D[:,18]=P[:,18]
        D[:,19]=s.mat+(256 if s.roof else 0)+(512 if s.nocut else 0)+1024*s.group
        return V,L,N,pid,T,D
BOXF_Q=np.array([[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])

def hash_(x):
    h=5381
    for c in x:h=(h*33+ord(c))&0xffffffff
    return h
# materials: kind,colA,colB,rough,metal,var,bump,bscale,spec,coat,gs,emit
MATS=[];M={}
def _m(n,kind,a,b,rough,metal=0,var=.08,bump=0,bs=40,spec=.5,coat=0,gs=1,emit=0):
    M[n]=len(MATS);MATS.append([*a,kind,*b,rough,metal,var,bump,bs,spec,coat,gs,emit])
def simple(n,col,rough=.6,metal=0.,var=.08,bump=0.,bs=40,spec=.5,coat=0.,emit=0.): _m(n,0,col,col,rough,metal,var,bump,bs,spec,coat,1,emit)
def wood(n,a,b,rough=.65,gs=1.,var=.18,bump=.15,spec=.35,coat=0.): _m(n,1,a,b,rough,0,var,bump,1,spec,coat,gs)
def materials():
    wood('spf',(.60,.40,.215),(.42,.25,.11))
    wood('pt',(.42,.40,.20),(.27,.26,.11))
    wood('ply',(.54,.37,.20),(.39,.24,.11),gs=.5)
    wood('formply',(.42,.27,.13),(.25,.15,.07),gs=.4,rough=.4)
    wood('timber',(.058,.036,.022),(.022,.013,.008),rough=.6,bump=.5,var=.12)
    wood('oakfloor',(.46,.27,.13),(.27,.14,.06),rough=.32,var=.22,bump=.05,coat=.3)
    wood('doorwood',(.23,.10,.04),(.10,.04,.015),rough=.35,coat=.4,bump=.25)
    wood('cab',(.052,.095,.085),(.045,.082,.075),rough=.38,var=.02,bump=.02)
    wood('plank',(.55,.42,.27),(.36,.25,.14))
    wood('cedar',(.40,.21,.10),(.26,.12,.05))
    _m('osb',2,(.54,.36,.185),(.33,.19,.085),.75)
    _m('conc',3,(.21,.205,.19),(.29,.285,.27),.85,bump=.2);_m('concwet',3,(.19,.19,.18),(.26,.26,.245),.25);_m('slab',3,(.24,.235,.22),(.32,.315,.30),.75,bump=.1)
    _m('brick',4,(.33,.115,.062),(.17,.052,.032),.9,bump=.5)
    simple('mortar',(.50,.47,.42),.95,var=.0,bump=.6,bs=120,spec=.2)
    simple('mortarst',(.33,.31,.275),.95,var=.0,bump=.6,bs=120,spec=.2);simple('stonee',(.47,.42,.34),.85,var=.30,bump=.6,bs=28,spec=.25);simple('stone',(.50,.46,.39),.85,var=.13,bump=.5,bs=28,spec=.25)
    simple('block',(.36,.36,.35),.95,var=.06,bump=.7,bs=90)
    _m('scratch',5,(.36,.35,.33),(.29,.28,.26),.95,bump=1,gs=2);_m('brown',5,(.45,.43,.39),(.37,.35,.32),.95,bump=.5);_m('stucco',5,(.78,.73,.63),(.68,.63,.53),.95,bump=.6)
    _m('shingle',6,(.10,.09,.082),(.036,.036,.04),.95,bump=.6)
    simple('bronze',(.07,.055,.045),.6,var=.05);simple('paintwhite',(.80,.79,.76),.6,var=.0);simple('wrb',(.50,.53,.55),.42,var=.02,bump=.18,bs=7)
    simple('tape',(.10,.25,.42),.4,var=.03)
    simple('icewater',(.035,.037,.04),.42,var=.1,bump=.3,bs=60)
    simple('underlay',(.14,.155,.17),.65,var=.05,bump=.2,bs=10)
    simple('membrane',(.016,.016,.018),.32,var=.05,bump=.4,bs=8)
    simple('drainboard',(.045,.05,.055),.5,var=.05,bump=.5,bs=60)
    simple('xps',(.50,.20,.26),.7,var=.05,bump=.1)
    simple('poly',(.38,.43,.47),.16,var=.02,bump=.35,bs=5)
    simple('fabric',(.27,.28,.29),.9,var=.05,bump=.3)
    simple('steel',(.35,.36,.37),.38,1.,var=.1)
    simple('galv',(.62,.64,.66),.36,1.,var=.08)
    simple('primer',(.28,.06,.04),.55,var=.06)
    simple('rebar',(.23,.11,.06),.7,.6,var=.25)
    simple('copper',(.72,.33,.19),.28,1.)
    simple('pvc',(.86,.86,.84),.3,var=.02)
    simple('drainpipe',(.03,.03,.032),.45)
    simple('pexr',(.62,.04,.03),.35,var=.03);simple('pexb',(.03,.10,.50),.35,var=.03)
    simple('nmy',(.80,.62,.06),.4,var=.03);simple('nmw',(.82,.82,.78),.4,var=.03);simple('nmo',(.80,.28,.05),.4,var=.03)
    simple('bluebox',(.04,.14,.42),.4);simple('panelgrey',(.42,.43,.44),.45)
    simple('duct',(.60,.62,.64),.33,1.,var=.08,bump=.1,bs=3);simple('flex',(.42,.43,.45),.35,.7,bump=.5,bs=30)
    simple('batt',(.80,.47,.50),.97,var=.06,bump=1.,bs=26,spec=.1)
    simple('blown',(.50,.485,.46),.98,var=.04,bump=1.,bs=30,spec=.1)
    simple('foam',(.80,.66,.38),.8,bump=.6)
    simple('gyp',(.66,.655,.63),.85,var=.02);simple('mud',(.86,.855,.84),.85,var=.02)
    simple('paintwarm',(.76,.715,.635),.6,var=.0);simple('paintblue',(.50,.58,.60),.6,var=.0);simple('paintgreen',(.56,.605,.53),.6,var=.0);simple('white',(.85,.845,.82),.38,var=.01)
    simple('quartz',(.84,.83,.81),.12,var=.02);simple('stainless',(.62,.62,.61),.24,1.,var=.03)
    simple('tilew',(.80,.82,.81),.1,var=.05);simple('tilef',(.30,.32,.34),.3,var=.12);simple('porcelain',(.88,.88,.87),.06,var=0)
    simple('brass',(.75,.52,.22),.25,1.,var=.02);simple('black',(.012,.012,.013),.4,var=.02);simple('rubber',(.02,.02,.021),.8,bump=.3)
    simple('frame',(.018,.018,.02),.35,var=.02)
    simple('yellow',(.72,.36,.02),.35,var=.04,coat=.4);simple('truckw',(.78,.78,.76),.3,var=.02,coat=.5);simple('truckr',(.36,.03,.025),.3,coat=.5);simple('green',(.03,.16,.10),.45);simple('blueplastic',(.04,.16,.33),.45)
    simple('hivis',(.75,.86,.04),.8,var=.05,emit=.1);simple('orange',(.85,.18,.02),.6);simple('jean',(.05,.075,.13),.9,var=.3);simple('skin',(.45,.27,.18),.6,var=.3);simple('hat',(.82,.82,.80),.3,var=.05);simple('cloth',(.30,.29,.27),.95,var=.15,bump=.6,bs=200);simple('cloth2',(.09,.14,.18),.95,var=.1,bump=.6,bs=200);simple('rug',(.42,.20,.15),.98,var=.1,bump=.8,bs=150)
    simple('asphalt',(.045,.045,.047),.9,var=.0,bump=.8,bs=260);simple('paver',(.34,.30,.26),.85,var=.25,bump=.5,bs=60);simple('gravel',(.27,.255,.235),.95,var=.35,bump=1.,bs=60);simple('mulch',(.075,.04,.022),.95,var=.4,bump=1.,bs=60)
    simple('silt',(.02,.02,.022),.8,bump=.4);simple('stake',(.62,.45,.26),.8,var=.2);simple('pink',(.95,.08,.35),.5)
    simple('mesh',(.45,.45,.44),.4,1.)
    _m('glass',7,(.9,.95,1),(.8,.8,.8),.02);_m('lampwarm',8,(1,.72,.42),(1,.72,.42),.5,emit=1);_m('led',8,(1,.86,.68),(1,.86,.68),.5,emit=1);_m('leaf',9,(.07,.13,.025),(.16,.2,.04),.6);_m('bark',0,(.12,.09,.065),(.1,.1,.1),.95,var=.2,bump=1,bs=30);_m('terracotta',0,(.42,.17,.09),(.4,.2,.1),.85,var=.1,bump=.3);_m('headlight',8,(1,.95,.85),(1,1,1),.5,emit=.4)
