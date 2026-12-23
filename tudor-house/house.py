from core import *
import json
rnd=random.Random(7)
S16=16/12.
# ---- schedule: phases in seconds, filled by sched.py
T={}
def at(ph,f=0.,tail=.85):
    a,b=T[ph];return a+(b-a)*tail*max(0,min(1,f))
def B(name,mat,**k):
    for b in Batch.ALL:
        if b.name==name:return b
    return Batch(name,M[mat],**k)
# levels
Z_FND=1.0; Z_SILL=1.125; JD=11.25/12; FF1=Z_SILL+JD+.0625; H1=104.625/12+.375; ZP1=FF1+H1
FF2=ZP1+JD+.0625; H2=92.625/12+.375; ZP2=FF2+H2
Z_FT=-7.0; Z_LEDGE=.5
RZ=ZP2+.88      # top of main rafter plane above wall line
TH=5.5/12; TI=3.5/12
GF=1.0; GP=GF+H1; GRZ=GP+.85
EP=FF1+7.4; ERZ=EP+.65
# ---------- polygon helpers
def clip(poly,A,B_,C):
    """keep A*x+B*y>=C"""
    out=[];n=len(poly)
    for i in range(n):
        p,q=poly[i],poly[(i+1)%n];dp=A*p[0]+B_*p[1]-C;dq=A*q[0]+B_*q[1]-C
        if dp>=-1e-9:out.append(p)
        if (dp>1e-9 and dq<-1e-9) or (dp<-1e-9 and dq>1e-9):
            t=dp/(dp-dq);out.append((p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))
    return out
def area(p): return abs(sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p))))/2 if len(p)>2 else 0
def rect(a0,b0,a1,b1): return [(a0,b0),(a1,b0),(a1,b1),(a0,b1)]
def minus(r,ops):
    rs=[r]
    for o in ops:
        n=[]
        for a0,b0,a1,b1 in rs:
            c0,d0,c1,d1=max(a0,o[0]),max(b0,o[1]),min(a1,o[2]),min(b1,o[3])
            if c0>=c1-1e-6 or d0>=d1-1e-6: n.append((a0,b0,a1,b1));continue
            if a0<c0-1e-6:n.append((a0,b0,c0,b1))
            if c1<a1-1e-6:n.append((c1,b0,a1,b1))
            if b0<d0-1e-6:n.append((c0,b0,c1,d0))
            if d1<b1-1e-6:n.append((c0,d1,c1,b1))
        rs=n
    return rs
CI=1/12. # R-5 continuous insulation outboard of the OSB
# ---------- WALL
class Wall:
    def __init__(s,name,p,q,z,h,ops=(),th=TH,ext=True,gable=None,ff=None):
        s.name=name;s.p=np.array([*p,0.]);d=np.array([q[0]-p[0],q[1]-p[1],0.]);s.L=np.linalg.norm(d);s.d=d/s.L
        s.n=np.array([s.d[1],-s.d[0],0.])   # outward = right of travel; walk building counter-clockwise
        s.z=z;s.h=h;s.th=th;s.ops=[tuple(o) for o in ops];s.ext=ext;s.gable=gable
    def P(s,u,w,z): return s.p+s.d*u+s.n*(w+(CI if s.ext and w>.037 else 0))+np.array([0,0,z])
    def bx(s,b,u0,w0,z0,u1,w1,z1,**k): b.box(s.P(u0,w0,z0),s.P(u1,w1,z1),**k)
    def pr(s,b,poly,w0,w1,**k):
        if s.ext and w0<=.037<w1: w1+=CI
        b.prism([s.P(u,w0,z) for u,z in poly],s.n*(w1-w0),**k)
    def rects(s): return [(o[0],o[2],o[1],o[3]) for o in s.ops]
    def frame(s,ph,f0,f1,mat='spf'):
        b=B('frame_'+mat,mat);t0,t1=at(ph,f0),at(ph,f1);span=t1-t0
        tr=t0+span*.55;rd=max(.35,span*.45)
        up=np.cross(s.d,[0,0,1.]);an=math.pi/2*(1 if up@(-s.n)>0 else -1)*.985
        piv=s.P(0,-s.th,s.z)
        def k(f): return dict(t0=t0+span*.5*f,dur=tr+rd-(t0+span*.5*f),style='tilt',off=(tr,rd,0),pivot=piv,axis=s.d,ang=an)
        t=.125;L=s.L;z=s.z;h=s.h
        doors=[o for o in s.ops if o[2]<=z+.2]
        for r in minus((0,z,L,z+t),[(o[0],z-1,o[1],z+t) for o in doors]): s.bx(b,r[0],-s.th,r[1],r[2],0,r[3],**k(0))
        s.bx(b,0,-s.th,z+h-2*t,L,0,z+h-t,**k(.05));s.bx(b,-.0,-s.th,z+h-t,L,0,z+h,**k(1))
        us=[0.]+[i*S16-t/2 for i in range(1,int(L/S16)+1) if i*S16<L-.25]+[L-t]
        zt=z+h-2*t
        for u in us:
            hit=[o for o in s.ops if u+t>o[0]-2*t and u<o[1]+2*t]
            f=.1+.8*u/L
            if not hit: s.bx(b,u,-s.th,z+t,u+t,0,zt,**k(f))
            else:
                o=hit[0]
                if o[0]<=u+t/2<=o[1]:
                    hd=o[3]+ (.79 if o[1]-o[0]<4 else .94)
                    if zt-hd>.1:s.bx(b,u,-s.th,hd,u+t,0,zt,**k(f))
                    if o[2]>z+.3:s.bx(b,u,-s.th,z+t,u+t,0,o[2]-t,**k(f))
        for o in s.ops:
            hd=.79 if o[1]-o[0]<4 else .94;f=.1+.8*o[0]/L
            for a in (o[0]-2*t,o[1]+t): s.bx(b,a,-s.th,z+t,a+t,0,zt,**k(f))           # king
            for a in (o[0]-t,o[1]): s.bx(b,a,-s.th,z+t,a+t,0,o[3],**k(f))              # jack
            for w in (0,-.17,-s.th+.125): s.bx(b,o[0]-t,w-.125,o[3],o[1]+t,w,o[3]+hd,**k(f+.05))  # header plies
            if o[2]>z+.3: s.bx(b,o[0],-s.th,o[2]-t,o[1],0,o[2],**k(f+.05))
        # batts
        bi=B('batts','batt');e=sorted(us)
        for i in range(len(e)-1):
            a,c=e[i]+t,e[i+1]
            if c-a<.12: continue
            for r in minus((a,z+t,c,zt),[(o[0]-2*t,o[2]-t if o[2]>z+.3 else z,o[1]+2*t,o[3]+hd) for o in s.ops]):
                if s.ext and r[2]-r[0]>.1 and r[3]-r[1]>.2: s.bx(bi,r[0],-s.th+.03,r[1],r[2],-.03,r[3],t0=at('insul',.55*(s.p[0]+s.d[0]*a)/62+.1*rnd.random()),dur=.3,off=tuple(-s.n*1.2))
    def layer(s,b,ph,f0,f1,w0,w1,su=8.,sz=4.,z0=None,z1=None,brick=False,ops=None,style='drop',off=None,stag=True,poly=None,dur=.3,gapu=0.,**k):
        """sheet goods w/ openings. poly=list of halfplanes in (u,z) for gables"""
        z0=s.z if z0 is None else z0;z1=s.z+s.h if z1 is None else z1
        ops=s.rects() if ops is None else ops;row=0;z=z0
        E=(w1+(CI if w0>.037 else 0)) if s.ext and w0>=0 else 0
        while z<z1-1e-6:
            ze=min(z+sz,z1);u=-(su/2 if (stag and row%2) else 0)-E
            while u<s.L+E-1e-6:
                ue=min(u+su,s.L+E);ua=max(u,-E)
                f=f0+(f1-f0)*min(1,((z-z0)/(z1-z0)*.85+.15*max(0,ua)/s.L))
                for r in minus((ua,z,ue,ze),ops):
                    pg=rect(*r)
                    for hp in (poly or []): pg=clip(pg,*hp)
                    if area(pg)>.01:
                        kk=dict(t0=at(ph,f),dur=dur,off=tuple(s.n*2.5) if off is None else off,style=style);kk.update(k)
                        s.pr(b,pg,w0,w1,**kk)
                u+=su
            z=ze;row+=1
    def bricks(s,ph,f0,f1,z0,z1,w0=.12,ops=None,extra=()):
        b=B('bricks','brick');mo=B('mortar','mortar');ops=(s.rects() if ops is None else ops)+list(extra)
        ch=8/36.;bw=7.625/12;bh=2.25/12;n=int(round((z1-z0)/ch));w1=w0+3.625/12
        for i in range(n):
            z=z0+i*ch;f=f0+(f1-f0)*i/n;u=-(8/24. if i%2 else 0)
            for r in minus((0,z-.005,s.L,z+ch),ops): s.bx(mo,r[0],w0+.01,r[1],r[2],w1-.028,r[3],t0=at(ph,f)+.25,dur=.1,style='pop')
            while u<s.L:
                a,e=max(u,0),min(u+bw,s.L)
                for r in minus((a,z,e,z+bh),ops):
                    if r[2]-r[0]>.06 and r[3]-r[1]>.05:
                        j=rnd.uniform(-.004,.004)
                        s.bx(b,r[0],w0+j,r[1],r[2],w1+j,r[3],t0=at(ph,f+(f1-f0)/n*.9*a/s.L),dur=.22,off=(*(s.n[:2]*.7),.5))
                u+=8/12.
    def window(s,o,cols=2,rows=3,ph='windows',f=0,casing='timber',sill=True):
        u0,u1,z0,z1=o;fr=B('winframe','frame');gl=B('winglass','glass');t=at(ph,f);off=tuple(s.n*3)
        k=dict(t0=t,dur=.5,off=off);d0,d1=-.22,.06;e=.02
        u0+=e;u1-=e;z0+=e;z1-=e;fw=.13
        for r in ((u0,z0,u1,z0+fw),(u0,z1-fw,u1,z1),(u0,z0,u0+fw,z1),(u1-fw,z0,u1,z1)): s.bx(fr,r[0],d0,r[1],r[2],d1,r[3],**k)
        W=(u1-u0)/cols
        for c in range(cols):
            a,bn=u0+c*W,u0+(c+1)*W
            if c:s.bx(fr,a-.06,d0,z0,a+.06,d1,z1,**k)
            s.bx(gl,a+.1,-.07,z0+.1,bn-.1,-.055,z1-.1,**k)
            m=.03
            s.bx(fr,(a+bn)/2-m/2,-.085,z0+.1,(a+bn)/2+m/2,-.03,z1-.1,**k)
            for i in range(1,rows):
                z=z0+(z1-z0)*i/rows;s.bx(fr,a+.1,-.085,z-m/2,bn-.1,-.03,z+m/2,**k)
        # interior casing + stool
        tr=B('trimw','white');tt=at('trim',.1+.6*(s.p[0]+s.d[0]*u0)/45);wi=-s.th-.045;k=dict(t0=tt,dur=.35,off=tuple(-s.n*1.5))
        for r in ((u0-.3,z1,u1+.3,z1+.33),(u0-.3,z0,u0,z1),(u1,z0,u1+.3,z1),(u0-.35,z0-.1,u1+.35,z0),(u0-.3,z0-.4,u1+.3,z0-.1)): s.bx(tr,r[0],wi-.06,r[1],r[2],wi,r[3],**k)
        # flashing tape sequence : sill, jamb, head
        tp=B('tape','tape');w=.046
        s.bx(tp,u0-.5,.04,z0-.5,u1+.5,w,z0,t0=t-.55,dur=.15,style='pop')
        for a in (u0-.35,u1): s.bx(tp,a,.041,z0-.4,a+.35,w+.002,z1+.4,t0=t+.55,dur=.15,style='pop')
        s.bx(tp,u0-.5,.042,z1,u1+.5,w+.004,z1+.35,t0=t+.75,dur=.15,style='pop')
# --------- ROOF PLANE
class Roof:
    def __init__(s,name,o,d,n,m,z0,a0,a1,r0,r1,zones=((),),depth=JD):
        s.name=name;s.o=np.array([*o,0.]);s.d=np.array([*d,0.]);s.nn=np.array([*n,0.]);s.m=m;s.z0=z0;s.a0,s.a1,s.r0,s.r1=a0,a1,r0,r1;s.zones=zones;s.depth=depth
        N=np.array([0,0,1.])-s.nn*m;s.N=N/np.linalg.norm(N);s.cos=1/math.sqrt(1+m*m)
    def P(s,a,r,off=0): return s.o+s.d*a+s.nn*r+np.array([0,0,s.z0+s.m*r])+s.N*off
    def polys(s,pg):
        for z in s.zones:
            q=pg
            for h in z:q=clip(q,*h)
            if area(q)>.004: yield q
    def slab(s,b,pg,o0,o1,**k):
        for q in s.polys(pg): b.prism([s.P(a,r,o0) for a,r in q],s.N*(o1-o0),**k)
    def rafters(s,ph,f0,f1,mat='spf'):
        b=B('rafters',mat,roof=True);n=int((s.a1-s.a0)/S16)+1
        for i in range(n+1):
            a=min(s.a0+.06+i*S16,s.a1-.06)
            for z in s.zones:
                pg=rect(a-.0625,s.r0,a+.0625,s.r1)
                for h in z:pg=clip(pg,*h)
                if area(pg)>.05:
                    # plumb cut at the ridge and valleys, square cut at the tail
                    mid=s.r0+.5;top=[s.P(x,r) for x,r in pg];bot=[p-(np.array([0,0,s.depth/s.cos]) if q[1]>mid else s.N*s.depth) for p,q in zip(top,pg)];k=len(pg)
                    F=[list(range(k))[::-1],list(range(k,2*k))]+[[i_,(i_+1)%k,k+(i_+1)%k,k+i_] for i_ in range(k)]
                    b.add(np.vstack([bot,top]),F,t0=at(ph,f0+(f1-f0)*i/n),dur=.4,off=(0,0,5))
    def deck(s,ph,f0,f1):
        b=B('roofdeck','osb',roof=True);st=4*s.cos;r=s.r0;i=0
        while r<s.r1-.01:
            a=s.a0-(4 if i%2 else 0)
            while a<s.a1:
                f=f0+(f1-f0)*((r-s.r0)/(s.r1-s.r0)*.85+.15*(a-s.a0)/(s.a1-s.a0))
                s.slab(b,rect(max(a,s.a0)+.005,r+.004,min(a+8,s.a1)-.005,min(r+st,s.r1)-.004),0,.045,t0=at(ph,max(0,f)),dur=.35,off=(0,0,4));a+=8
            r+=st;i+=1
    def dry(s,ph,f0,f1):
        """drip edge at eave -> ice barrier -> underlayment -> drip edge at rake"""
        g=B('dripedge','frame',roof=True);ice=B('icewater','icewater',roof=True);ul=B('underlay','underlay',roof=True);F=lambda x:at(ph,f0+(f1-f0)*x)
        L=s.a1-s.a0
        def roll(b,r0,r1,o,t,d):
            for q in s.polys(rect(s.a0,r0,s.a1,r1)):
                aa=[p[0] for p in q];p0=s.P(min(aa),r0)
                b.prism([s.P(a,r,o) for a,r in q],s.N*.006,t0=t,dur=d,style='grow',off=tuple(s.d),pivot=p0)
        s.slab(g,rect(s.a0,s.r0-.02,s.a1,s.r0+.2),.045,.049,t0=F(0),dur=.3);s.slab(g,rect(s.a0,s.r0-.025,s.a1,s.r0),-.14,.049,t0=F(0),dur=.3)
        w=3*s.cos;r=s.r0;k=0;lim=min(2.3,s.r1)
        while r<lim: roll(ice,r,min(r+w,s.r1),.05+.001*k,F(.1+.1*k),.7);r+=w*.92;k+=1
        r=lim;j=0
        while r<s.r1: roll(ul,r-.25,min(r+w,s.r1),.057+.001*j,F(.35+.45*(r-lim)/max(.1,s.r1-lim)),.6);r+=w*.9;j+=1
        for a in (s.a0,s.a1-.15): s.slab(g,rect(a,s.r0,a+.15,s.r1),.066,.07,t0=F(.92),dur=.2)
    def shingles(s,ph,f0,f1):
        b=B('shingles','shingle',roof=True);ex=5.625/12*s.cos;n=int((s.r1-s.r0)/ex)+1
        for i in range(n):
            r=s.r0-.05+i*ex;a=s.a0-.03-rnd.random()*.5
            while a<s.a1+.03:
                w=rnd.uniform(.45,1.05);e=min(a+w,s.a1+.03);th=rnd.uniform(.018,.034)
                for q in s.polys(rect(max(a,s.a0-.03),r,e-.012,min(r+ex*1.7,s.r1))):
                    k=len(q);of=[.066+.042*max(0,1-(p[1]-r)/(ex*1.7)) for p in q]
                    v=[s.P(p[0],p[1],o) for p,o in zip(q,of)]+[s.P(p[0],p[1],o+th) for p,o in zip(q,of)]
                    F=[list(range(k))[::-1],list(range(k,2*k))]+[[x,(x+1)%k,k+(x+1)%k,k+x] for x in range(k)]
                    lo=[(p[0]-a,p[1]-r,0) for p in q]*2
                    if area(q)>.012: b.add(v,F,loc=lo,t0=at(ph,f0+(f1-f0)*(i+.9*(a-s.a0)/(s.a1-s.a0))/n),dur=.2,off=tuple(s.N*.8))
                a=e
def mainroofs():
    v=4/3.
    ROOFS=[
     Roof('front',(0,0),(1,0),(0,1),1.,RZ,0,41,-1,15,zones=(((-1,0,-12),(-v,1,-4*v)),((1,0,12),(-1,0,-27),(v,1,20*v)),((1,0,27),(-1,0,-34),(-v,1,-30*v)),((1,0,34),(v,1,38*v)))),
     Roof('fl1',(0,0),(1,0),(0,1),1.,RZ,-1,0,-1,4.6),Roof('fl2',(0,0),(1,0),(0,1),1.,RZ,-1,0,11.4,15),
     Roof('back',(40,30),(-1,0),(0,-1),1.,RZ,-1,41,-1,15),
     Roof('wl',(4,0),(0,1),(1,0),v,RZ,-5,11,-1,8,zones=(((-1,v,0),),)),
     Roof('wr',(20,0),(0,1),(-1,0),v,RZ,-5,11,-1,8,zones=(((-1,v,0),),)),
     Roof('dl',(30,0),(0,1),(1,0),v,RZ,-.8,6,-.7,4,zones=(((-1,v,0),),),depth=.6),
     Roof('dr',(38,0),(0,1),(-1,0),v,RZ,-.8,6,-.7,4,zones=(((-1,v,0),),),depth=.6),
     Roof('gf',(40,4),(1,0),(0,1),10/12.,GRZ,.05,23,-1,12),
     Roof('gb',(63,28),(-1,0),(0,-1),10/12.,GRZ,0,22.95,-1,12),
     Roof('el',(20.5,-5.5),(0,1),(1,0),1.5,ERZ,-.7,5.45,-.45,3.5,depth=.6),
     Roof('er',(27.5,-5.5),(0,1),(-1,0),1.5,ERZ,-.7,5.45,-.6,3.5,depth=.6)]
    return ROOFS
# ------------------ openings
def O(c,w,sill,head): return (c-w/2,c+w/2,sill,head)
F1W=lambda c,w:O(c,w,FF1+2.6,FF1+7.6)
F2W=lambda c,w,s=2.4:O(c,w,FF2+s,FF2+6.9)
def walls():
    W={}
    def w(n,p,q,z,h,ops=(),**k): W[n]=Wall(n,p,q,z,h,ops,**k)
    # first floor, counter-clockwise (outward to the right of travel)
    w('1fa',(0,0),(4,0),FF1,H1)
    w('1wl',(4,0),(4,-4),FF1,H1)
    w('1wf',(4,-4),(20,-4),FF1,H1,[F1W(8,8.4)])
    w('1wr',(20,-4),(20,0),FF1,H1)
    w('1fb',(20,0),(40,0),FF1,H1,[(1.,7.,FF1,FF1+7.4),O(13.5,6.4,FF1+3.0,FF1+7.6)])
    w('1r',(40,0),(40,30),FF1,H1,[(17.5,20.5,FF1,FF1+6.85)])
    w('1b',(40,30),(0,30),FF1,H1,[O(8,3,FF1+3,FF1+7.6),(17,23,FF1,FF1+6.9),F1W(32,6.4)])
    w('1l',(0,30),(0,0),FF1,H1,[F1W(7,5.6)])
    w('ef',(20.5,-5.5),(27.5,-5.5),FF1,EP-FF1,[(1.7,5.3,FF1,FF1+6.95)])
    w('el',(20.5,-4),(20.5,-5.5),FF1,EP-FF1);w('er',(27.5,-5.5),(27.5,0),FF1,EP-FF1,[O(2.6,1.6,FF1+3,FF1+6.6)])
    w('gf',(40,4),(62,4),GF,H1,[(1.2,10.2,GF-.5,GF+7.6),(11.8,20.8,GF-.5,GF+7.6)])
    w('gr',(62,4),(62,28),GF,H1,[O(7,3,GF+3.4,GF+7.4),O(17,3,GF+3.4,GF+7.4)])
    w('gb',(62,28),(40,28),GF,H1,[(3,6,GF,GF+6.85),O(14,3,GF+3.4,GF+7.4)])
    # second floor
    w('2fa',(0,0),(4,0),FF2,H2);w('2wl',(4,0),(4,-4),FF2,H2)
    w('2wf',(4,-4),(20,-4),FF2,H2,[F2W(8,6.4)])
    w('2wr',(20,-4),(20,0),FF2,H2)
    w('2fb',(20,0),(40,0),FF2,H2,[O(5.4,2.6,FF2+3.6,FF2+6.9),F2W(14,4.6)])
    w('2r',(40,0),(40,30),FF2,H2,[F2W(8,3)]);w('2b',(40,30),(0,30),FF2,H2,[F2W(7,5.2),O(17.5,2.6,FF2+3.6,FF2+6.9),F2W(26,5.2),F2W(35,3)])
    w('2l',(0,30),(0,0),FF2,H2,[F2W(8,5.2),O(28,2,FF2+3,FF2+6.9)])
    return W
E1=['1b','1l','1r','1wf','1fa','1wl','1wr','1fb','ef','el','er','gb','gr','gf'];E2=['2b','2l','2r','2wf','2fa','2wl','2wr','2fb']
INT1=[('i1',(18.5,2.5),(18.5,15),[]),('i2',(26,0),(26,15),[(3,9,FF1,FF1+7)]),('i3',(0,15),(18.5,15),[(10,16,FF1,FF1+7)]),('i4',(22,15),(40,15),[(12.4,15.2,FF1,FF1+6.9)]),('i5',(14,15),(14,30),[(3,11,FF1,FF1+7)]),('i6',(29,15),(29,30),[(2,4.7,FF1,FF1+6.9)]),('i7',(29,22),(40,22),[(6,8.7,FF1,FF1+6.9)])]
INT2=[('j1',(18.3,0),(18.3,15),[(1,3.7,FF2,FF2+6.8)]),('j2',(22.3,0),(22.3,15),[(11,13.7,FF2,FF2+6.8)]),('j3',(29.5,0),(29.5,15),[]),('j4',(0,15),(18.3,15),[]),('j5',(22.3,15),(40,15),[(9,11.7,FF2,FF2+6.8)]),('j6',(14,18.5),(14,30),[]),('j7',(26,18.5),(26,30),[]),('j8',(0,18.5),(40,18.5),[(10,12.7,FF2,FF2+6.8),(16,18.7,FF2,FF2+6.8),(30,32.7,FF2,FF2+6.8)])]
# gables: wall, half width, pitch, z0(top plate), centre u
def gables(W): return [(W['2l'],15,1.,ZP2,30,(14,16,ZP2+5,ZP2+8.5)),(W['2r'],15,1.,ZP2,30,(14,16,ZP2+5,ZP2+8.5)),(W['2wf'],8,4/3.,ZP2,16,(7.1,8.9,ZP2+2.6,ZP2+5.6)),(Wall('dg',(30,0),(38,0),ZP2,5),4,4/3.,ZP2,8,None),(W['gr'],12,10/12.,GP,24,(10.7,13.3,GP+2,GP+5.2)),(W['ef'],3.5,1.5,EP,7,None)]
def slab_rects():  # floor deck outlines (x0,y0,x1,y1)
    return [(0,0,40,30),(4,-4,20,0)]
def deck(z,ph,f0,f1,hole=None,b=None,sh=.0625):
    b=B('subfloor','ply');i=0;y=-4.
    while y<30:
        x=-(4 if i%2 else 0)
        while x<40:
            for R in slab_rects():
                c=(max(x,R[0]),max(y,R[1]),min(x+8,R[2]),min(y+4,R[3]))
                if c[0]<c[2]-.01 and c[1]<c[3]-.01:
                    for r in minus(c,[hole] if hole else []): b.box((r[0]+.005,r[1]+.005,z-sh),(r[2]-.005,r[3]-.005,z),t0=at(ph,f0+(f1-f0)*((y+4)/34*.85+x/40*.12)),dur=.35,off=(0,0,4))
            x+=8
        y+=4;i+=1
def joists(z,ph,f0,f1,hole=None):
    b=B('joists','spf');n=31;t=.125
    for y0,y1 in ((0,15),(15,30)):
        for i in range(n):
            x=min(i*S16,40-t);f=f0+(f1-f0)*(x/40*.45+(.45 if y0 else 0));ya,yb=y0+(t if y0==0 else -.25),y1-(t if y1==30 else -.25)
            o=.125 if y0 else 0
            if hole and y0==0 and hole[0]-.1<x<hole[2]: yb=hole[1]
            b.box((x+o,ya,z),(x+o+t,yb,z+JD),t0=at(ph,f),dur=.35,off=(0,0,4))
            if i<n-1 and not (hole and hole[0]-1.4<x<hole[2]): b.box((x+t+.3,(y0+y1)/2-.06,z+.1),(x+S16,(y0+y1)/2,z+JD-.1),t0=at(ph,f+.05),dur=.2)
    for i in range(13): b.box((4+i*S16-(.12 if i==12 else 0),-4+t,z),(4+i*S16+t-(.12 if i==12 else 0),1,z+JD),t0=at(ph,f0+(f1-f0)*(.9+.05*i/12)),dur=.3)
    for a,c in (((0,0),(4,.125)),((20,0),(40,.125)),((4,-4),(20,-3.875)),((0,29.875),(40,30)),((4,0),(4.125,-4)),((19.875,0),(20,-4))): b.box((*a,z),(*c,z+JD),t0=at(ph,f0),dur=.4)
    if hole:
        for y in (hole[1]-.25,hole[1]-.125): b.box((hole[0]-.1,y,z),(hole[2]+.1,y+.125,z+JD),t0=at(ph,f0+(f1-f0)*.6),dur=.3)
        for x in (hole[0]-.25,hole[2]+.05): b.box((x,.125,z),(x+.125,15,z+JD),t0=at(ph,f0+(f1-f0)*.62),dur=.3)
STAIR=(18.75,4.2,22.1,15.)
# -------------------------------------------------- FOUNDATION
FW=[ # centre polylines of foundation walls: (p,q,zbot footing top,ztop)
 ((0,0),(4,0),Z_FT),((4,0),(4,-4),Z_FT),((4,-4),(20,-4),Z_FT),((20,-4),(20,0),Z_FT),((20,0),(40,0),Z_FT),((40,0),(40,30),Z_FT),((40,30),(0,30),Z_FT),((0,30),(0,0),Z_FT),
 ((20.5,-4),(20.5,-5.5),Z_FT),((20.5,-5.5),(27.5,-5.5),Z_FT),((27.5,-5.5),(27.5,0),Z_FT),
 ((40,4),(45,4),Z_FT),((45,4),(48,4),-5.2),((48,4),(62,4),-3.4),((62,4),(62,28),-3.4),((62,28),(48,28),-3.4),((48,28),(45,28),-5.2),((45,28),(40,28),Z_FT)]
def foundation():
    fc=B('footing','conc');fw=B('fwall','conc');wet=B('wetconc','concwet');ff=B('footforms','plank');fp=B('wallforms','formply');wl=B('walers','steel');rb=B('rebar','rebar');ab=B('anchors','galv')
    N=len(FW)
    for i,(p,q,zb) in enumerate(FW):
        w=Wall('f%d'%i,p,q,zb,1,ext=False);L=w.L;f=i/N
        z0,z1=zb-(1. if zb<-6 else .83),zb;c=-.27  # wall centre offset
        o,n=c+1.,c-1.
        for s_ in (o,n-.125): w.bx(ff,-1 if s_>0 else 1,s_,z0,L+1 if s_>0 else L-1,s_+.125,z1,t0=at('footings',.02+.25*f),dur=.35,tout=at('footings',.93+.05*f),off=(0,0,3))
        for s_ in (c-.3,c+.3): w.bx(rb,-.7,s_-.021,z0+.27,L+.7,s_+.021,z0+.312,t0=at('footings',.3+.2*f),dur=.3)
        u=0
        while u<L: w.bx(rb,u,c-.02,z0+.3,u+.04,c+.02,zb+2.,t0=at('footings',.38+.2*f),dur=.25);u+=4
        w.bx(fc,-1,n,z0,L+1,o,z1-.02,t0=at('footings',.55+.3*f),dur=.7,style='grow',off=tuple(w.d),pivot=w.P(-1,0,z0))
        # wall: lower full width with brick ledge, upper 8in stem
        lo,li=.54,-.83
        t=at('fwalls',.02+.2*f)
        u=0.
        while u<L-.01:
            e=min(u+2,L)
            for s_,o_ in ((lo+.006,3),(li-.07,-3)):
                w.bx(fp,u+.01,s_,zb,e-.01,s_+.062,Z_FND+.1,t0=t+.4*rnd.random(),dur=.35,off=tuple(w.n*o_+np.array([0,0,3])),tout=at('fwalls',.74+.08*rnd.random()),cy=0)
            u+=2
        for zz in np.arange(zb+1,Z_FND,2.2):
            for s_ in (lo+.07,li-.17): w.bx(wl,0,s_,zz,L,s_+.1,zz+.25,t0=t+.5,dur=.3,tout=at('fwalls',.73))
        for zz in np.arange(zb+.7,Z_FND-.2,2.): w.bx(rb,0,-.2,zz,L,-.16,zz+.042,t0=at('fwalls',.0+.15*f),dur=.3)
        u=.5
        while u<L: w.bx(rb,u,-.2,zb,u+.042,-.16,Z_FND-.2,t0=at('fwalls',.0+.17*f),dur=.3);u+=2.67
        k=dict(t0=at('fwalls',.36+.22*f),dur=1.1,style='grow',off=(0,0,1),pivot=w.P(0,0,zb))
        ga=(1.2,20.8) if False else None
        ops=[]
        if p[1]==4==q[1] and p[0]>=40: ops=[(max(0,a-p[0]),Z_FND-.52,min(L,e-p[0]),3) for a,e in((41.2,50.2),(51.8,60.8)) if a<q[0] and e>p[0]]
        for r in minus((0,zb,L,Z_LEDGE),[] ): w.bx(fw,r[0]-(.0),li,r[1],r[2],lo,r[3],**k)
        for r in minus((0,Z_LEDGE,L,Z_FND),ops): w.bx(fw,r[0],-.83,r[1],r[2],-.16+.16,r[3],**k)
        # anchor bolts : 6 ft max, within 12in of ends
        m=max(1,math.ceil((L-1.5)/5.));
        for j in range(m+1):
            a=.75+(L-1.5)*j/m
            if any(o_[0]-.3<a<o_[2]+.3 for o_ in ops): continue
            w.pr(ab,[(a-.03,Z_FND-.55),(a+.03,Z_FND-.55),(a+.03,Z_FND+.27),(a-.03,Z_FND+.27)],-.24,-.18,t0=at('fwalls',.62+.05*f),dur=.3)
            w.bx(ab,a-.1,-.33,Z_SILL,a+.1,-.13,Z_SILL+.02,t0=at('floor1',.22),dur=.2);w.bx(ab,a-.05,-.26,Z_SILL+.02,a+.05,-.16,Z_SILL+.08,t0=at('floor1',.23),dur=.2)
        # sill seal + PT sill
        for r in minus((0,0,L,1),[(o_[0],-1,o_[2],2) for o_ in ops]):
            w.bx(B('sillseal','poly'),r[0],-.46,Z_FND,r[2],0,Z_FND+.02,t0=at('floor1',.02+.08*f),dur=.3)
            w.bx(B('sill','pt'),r[0],-.46,Z_FND+.02,r[2],0,Z_SILL,t0=at('floor1',.08+.1*f),dur=.3)
        # waterproofing on basement walls
        if i<8:
            w.bx(B('membrane','membrane'),-.46 if i in(0,2,5,6,7) else 0,lo,zb,L+.46,lo+.012,-.05,t0=at('drain',.0+.25*f),dur=.7,style='grow',off=tuple(w.d),pivot=w.P(0,0,zb))
            u=0
            while u<L: w.bx(B('drainboard','drainboard'),u,lo+.012,zb+.1,min(u+4,L)-.02,lo+.05,-.1,t0=at('drain',.33+.3*(i+u/L)/8),dur=.3,off=tuple(w.n*3));u+=4
            w.pr(B('footdrain','drainpipe',smooth_=True),[(-1.8 if i in(0,2,5,6,7) else 1.4,0)]*0 or rect(0,0,.01,.01),0,.01) if False else None
            B('footdrain','drainpipe',smooth_=True).cyl(w.P(-1.6 if i not in(1,3,4) else 1.2,1.35,Z_FT-.6),w.P(L+1.6 if i not in(0,3) else L-1.,1.35,Z_FT-.6),.18,14,t0=at('drain',.45+.1*f),dur=.4)
            st=B('drainstone','gravel');u=-1.8
            r_=np.random.default_rng(i)
            for _ in range(int(L*38)):
                a=r_.uniform(-1.8,L+1.8) if i not in(1,3) else r_.uniform(0,L);ww=r_.uniform(.8,2.);zz=Z_FT-1+.75*r_.random()**.6+ .25;sz=r_.uniform(.05,.11)
                c=w.P(a,ww,zz);st.add(c+(ICO+r_.uniform(-.25,.25,ICO.shape))*sz,ICOF,t0=at('drain',.62+.22*(f+a/L/8)),dur=.3,off=(0,0,2))
            w.bx(B('fabric','fabric'),-1.8 if i not in(1,3,4) else 1,.55,Z_FT+.02,L+1.8 if i not in(0,3) else L-1,2.05,Z_FT+.05,t0=at('drain',.88+.08*f),dur=.4,style='grow',off=tuple(w.d),pivot=w.P(0,0,0))
    # chimney pad
    fc.box((-4,4,-8),(-1,12,-6.8),t0=at('footings',.8),dur=.6,style='grow',off=(0,0,1),pivot=(-2,8,-8));fw.box((-2.9,5,-6.8),(-.46,11,.5),t0=at('fwalls',.5),dur=1.,style='grow',off=(0,0,1),pivot=(-2,8,-6.8))
    # column pads
    for x in COLS: fc.box((x-1.25,13.75,-8),(x+1.25,16.25,-7),t0=at('footings',.8),dur=.5,style='grow',off=(0,0,1),pivot=(x,15,-8))
    # under slab: gravel, pipes, poly, wwm, slab
    ip=[(.83,.83,39.17,29.17),(4.83,-3.17,19.17,.83)]
    for j,(a,c,d,e) in enumerate(ip):
        for i in range(8):
            x0=a+(d-a)*i/8;x1=a+(d-a)*(i+1)/8
            B('base','gravel').box((x0,c,-7.75),(x1,e,Z_FT-.0),t0=at('slab',.12+.2*i/8),dur=.35,style='grow',off=(0,0,1),pivot=(x0,c,-7.75))
            B('poly','poly').box((x0,c,Z_FT),(x1+.0,e,Z_FT+.008),t0=at('slab',.38+.14*i/8),dur=.3,style='grow',off=(1,0,0),pivot=(x0,c,0))
            B('slab','slab').box((x0,c,Z_FT+.008),(x1,e,Z_FT+.33),t0=at('slab',.66+.22*i/8),dur=.45,style='grow',off=(1,0,0),pivot=(x0,c,-7))
        ws=B('mesh','mesh')
        for x in np.arange(a+.2,d,.5 if False else 1.): ws.box((x,c+.1,Z_FT+.15),(x+.02,e-.1,Z_FT+.17),t0=at('slab',.54+.1*(x-a)/(d-a)),dur=.2)
        for y in np.arange(c+.2,e,1.): ws.box((a+.1,y,Z_FT+.15),(d-.1,y+.02,Z_FT+.17),t0=at('slab',.57),dur=.2)
    dp=B('underslabpipe','pvc',smooth_=True);k=dict(t0=at('slab',0),dur=1.)
    dp.path([(27,14.2,-5),(27,14.2,-7.35),(27,20,-7.4),(38,20,-7.5),(38,34,-7.6)],.17,12,**k);dp.path([(12,22,-6.4),(12,22,-7.35),(27,22,-7.45)],.125,12,**k)
    rd=B('radon','pvc',smooth_=True);rd.path([(16,16.2,-7.4),(30,16.2,-7.4)],.17,12,**k);rd.path([(30.5,16.2,-7.4),(30.5,16.2,38.)],.125,12,t0=at('slab',.3),dur=.5,tout=INF) if False else rd.path([(30.5,16.2,-7.4),(30.5,16.2,-5.5)],.125,12,t0=at('slab',.1),dur=.4)
    rd.path([(30.5,16.2,-5.5),(30.5,16.2,37.6)],.125,12,t0=at('plumb',.1),dur=1.2)
    # garage slab
    for i in range(4): B('gslab','slab').box((40+22*i/4+(.0 if i else .46),4.0,.1),(40+22*(i+1)/4-(.0 if i<3 else .83),27.2,.5),t0=at('garslab',.1+.6*i/4),dur=.6,style='grow',off=(1,0,0),pivot=(40+22*i/4,4,0))
COLS=[8,16,24,32]
_p=(1+5**.5)/2
ICO=np.array([(-1,_p,0),(1,_p,0),(-1,-_p,0),(1,-_p,0),(0,-1,_p),(0,1,_p),(0,-1,-_p),(0,1,-_p),(_p,0,-1),(_p,0,1),(-_p,0,-1),(-_p,0,1)])/1.9
ICOF=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
def framing(W):
    # girder + lally columns
    g=B('girder','primer');zb=Z_SILL-.02
    for a,c in ((-.3,14),(14,28),(28,40.3)):
        k=dict(t0=at('floor1',.24+.05*a/40),dur=.5,off=(0,0,6))
        g.box((a,14.67,zb-.05),(c-.02,15.33,zb),**k);g.box((a,14.67,zb-.85),(c-.02,15.33,zb-.8),**k);g.box((a,14.975,zb-.82),(c-.02,15.025,zb-.03),**k)
    B('nailer','spf').box((0,14.75,zb-.0),(40,15.25,zb+.02),t0=at('floor1',.33),dur=.3)
    for x in COLS: B('lally','primer',smooth_=True).cyl((x,15,-6.67),(x,15,zb-.85),.146,16,t0=at('floor1',.3),dur=.3)
    joists(Z_SILL,'floor1',.36,.72,(18.75,4.2,22.1,15));deck(FF1,'floor1',.72,1.,STAIR)
    n=len(E1)
    for i,k in enumerate(E1): W[k].frame('walls1',.02+.72*i/n,.02+.72*i/n+.2)
    for i,(nm,p,q,ops) in enumerate(INT1): Wall(nm,p,q,FF1,H1,ops,th=TI,ext=False).frame('walls1',.74+.02*i,.9+.013*i)
    joists(ZP1,'floor2',.0,.42,STAIR);deck(FF2,'floor2',.42,.62,STAIR)
    n=len(E2)
    for i,k in enumerate(E2): W[k].frame('floor2',.62+.25*i/n,.62+.25*i/n+.12)
    for i,(nm,p,q,ops) in enumerate(INT2): Wall(nm,p,q,FF2,H2,ops,th=TI,ext=False).frame('floor2',.86+.008*i,.97)
    # LVL flush beam where wing opens to main
    for z in (ZP1,ZP2): B('lvl','ply').box((4,-.15,z-.95),(20,.15,z),t0=at('walls1' if z<15 else 'floor2',.9),dur=.4)
    # ceiling joists
    cj=B('ceiljoists','spf')
    for i in range(31):
        x=min(i*S16,39.87)
        cj.box((x,.3,ZP2),(x+.125,15.3,ZP2+.77),t0=at('roof',.0+.12*i/31),dur=.35,off=(0,0,4));cj.box((x+.125,14.7,ZP2),(x+.25,29.7,ZP2+.77),t0=at('roof',.05+.12*i/31),dur=.35,off=(0,0,4))
    for i in range(13): cj.box((4+i*S16-.0,-3.8,ZP2),(4.12+i*S16-(.12 if i==12 else 0),0.6,ZP2+.77),t0=at('roof',.15),dur=.3)
    R=mainroofs();rg=B('ridge','ply',roof=True)
    pk=RZ+15-.05
    rg.box((-1,14.93,pk-1.33),(41,15.07,pk),t0=at('roof',.2),dur=.6,off=(0,0,7),cy=20)
    rg.box((11.93,-5,RZ+10.67-1.3),(12.07,10.6,RZ+10.62),t0=at('roof',.52),dur=.5,off=(0,0,6))
    rg.box((33.93,-.8,RZ+5.33-.9),(34.07,5.3,RZ+5.28),t0=at('roof',.72),dur=.4)
    rg.box((23.93,-6.2,ERZ+5.25-.9),(24.07,0,ERZ+5.2),t0=at('roof',.8),dur=.4)
    rg.box((40.05,15.93,GRZ+10-1.2),(63,16.07,GRZ+9.95),t0=at('roof',.8),dur=.5,off=(0,0,6),cy=20)
    iv={'front':(.3,.5),'fl1':(.3,.32),'fl2':(.3,.32),'back':(.24,.44),'wl':(.56,.7),'wr':(.58,.72),'dl':(.75,.8),'dr':(.76,.81),'gf':(.84,.94),'gb':(.86,.96),'el':(.83,.87),'er':(.84,.88)}
    for r in R:r.rafters('roof',*iv[r.name])
    vb=B('valley','ply',roof=True)
    for a,b in (((4,0),(12,10.67)),((20,0),(12,10.67)),((30,0),(34,5.33)),((38,0),(34,5.33))): vb.beam((a[0],a[1],RZ-.62),(b[0],b[1],RZ+b[1]-.62),.146,.95,t0=at('roof',.54 if b[1]>6 else .73),dur=.4,off=(0,0,5))
    # collar ties every other rafter + hurricane ties
    ct=B('collar','spf',roof=True);ht=B('hties','galv')
    for i in range(1,31,3): ct.box((i*S16-.2,4.6+6.2,RZ+10.1),(i*S16-.075,30-10.8,RZ+10.55),t0=at('roof',.5+.05*i/31),dur=.3,cy=20)
    for i in range(31):
        x=min(i*S16+.15,39.6)
        for y in ((29.96,30.0),): ht.box((x,y[0],ZP2-.35),(x+.12,y[1]+.01,ZP2+.45),t0=at('roof',.46+.06*i/31),dur=.2,off=(0,1,0))
        if x<4 or x>20: ht.box((x,-.02,ZP2-.35),(x+.12,.03,ZP2+.45),t0=at('roof',.5+.06*i/31),dur=.2,off=(0,-1,0))
    # gable studs
    gs=B('gablestuds','spf')
    for gi,(w,hw,m,zp,L,o) in enumerate(gables(W)):
        c=L/2;u=S16
        h0=.3
        while u<L-.1:
            top=zp+h0+(hw-abs(u-c))*m-.55
            if o and o[0]-.1<u<o[1]+.05:
                w.bx(gs,u,-.46,zp,u+.125,0,o[2],t0=at('roof',.62+.3*u/L),dur=.3);w.bx(gs,u,-.46,o[3],u+.125,0,max(o[3]+.1,top),t0=at('roof',.62+.3*u/L),dur=.3)
            elif top>zp+.1: w.bx(gs,u,-.46,zp,u+.125,0,top,t0=at('roof',.62+.3*u/L),dur=.3)
            u+=S16
    # stairs : 16 risers @ 7.5in, 15 treads @ 10in
    def flight(x0,x1,ystart,z0,z1,ph,f):
        n=16;r=(z1-z0)/n;g=10/12.;st=B('stairs','spf');tr=B('treads','oakfloor');rs=B('risers','white')
        for x in (x0,x1-.12,(x0+x1)/2): st.prism([(x,ystart,z0-.0),(x,ystart+.9,z0),(x,ystart+(n-1)*g,z1-1.3),(x,ystart+(n-1)*g,z1-.1),(x,ystart,z0+.45)],(.12,0,0),t0=at(ph,f),dur=.5,off=(0,0,4))
        for i in range(n-1):
            z=z0+(i+1)*r;y=ystart+i*g
            B('roughtreads','ply').box((x0,y,z-.16),(x1,y+g,z-.09),t0=at(ph,f+.05),dur=.3)
            tr.box((x0,y-.09,z-.09),(x1,y+g,z),t0=at('floors',.6+.3*i/n),dur=.3);rs.box((x0,y-.02,z-r),(x1,y+.0,z-.09),t0=at('floors',.6+.3*i/n),dur=.3)
        return r,g
    flight(18.62,22.0,2.6,FF1,FF2,'floor2',.45);flight(18.62,22.,2.6,-6.67,FF1,'floor1',.95)
    return R
def shell(W,R):
    sh=B('sheathing','osb');wr=B('wrb','wrb')
    allw=E1+E2
    for i,k in enumerate(allw):
        w=W[k];z0=Z_SILL-.05 if k in E1 and k[0]=='1' or k in('ef','el','er') else (GF+.02 if k in E1 else ZP1);f=.0+.3*(i%14)/14+(0 if k in E1 else .3)
        w.layer(sh,'sheath',f*.8,f*.8+.3,0,.0365,z0=z0)
        w.layer(B('ci','xps'),'sheath',f*.8+.12,f*.8+.42,.0365,.0365+CI,z0=z0) if False else None
        ciw=Wall(w.name,w.p[:2],(w.p+w.d*w.L)[:2],w.z,w.h,w.ops,ext=False);ciw.ext=False;ciw.layer(B('ci','xps'),'sheath',min(.6,f*.8+.2),min(1,f*.8+.5),.0365,.0365+CI,su=8,sz=4,z0=z0)
        w.layer(wr,'wrb',f*.5,f*.5+.35,.0375,.0415,su=60,sz=9.1,z0=z0,style='grow',off=tuple(w.d),pivot=w.P(0,0,0),dur=.9,stag=False)
        # taped seams
        if k in E1[:4]+E2[:4]: 
            for r in minus((0,z0+8.6,w.L,z0+8.75),w.rects()): w.bx(B('seams','tape'),r[0],.041,r[1],r[2],.0425,r[3],t0=at('wrb',.75),dur=.3,style='grow',off=tuple(w.d),pivot=w.P(0,0,0))
    for gi,(w,hw,m,zp,L,o) in enumerate(gables(W)):
        top=zp+.75;c=L/2;hp=[(m,-1,m*(c-hw)-top),(-m,-1,-m*(c+hw)-top)]
        ops=[(o[0],o[2],o[1],o[3])] if o else []
        w.layer(sh,'sheath',.7,.95,0,.0365,z0=zp,z1=top+hw*m,ops=ops,poly=hp)
        ciw=Wall('c',w.p[:2],(w.p+w.d*w.L)[:2],w.z,w.h,ext=False);ciw.layer(B('ci','xps'),'sheath',.8,1.,.0365,.0365+CI,z0=zp,z1=top+hw*m,ops=ops,poly=hp)
        w.layer(wr,'wrb',.5,.7,.0375,.0415,su=60,sz=9.1,z0=zp,z1=top+hw*m,ops=ops,poly=hp,style='grow',off=tuple(w.d),pivot=w.P(0,0,0),dur=.8)
    iv={'back':0,'front':.12,'fl1':.12,'fl2':.12,'wl':.35,'wr':.4,'dl':.5,'dr':.52,'gf':.3,'gb':.2,'el':.5,'er':.5}
    for r in R:
        a=iv[r.name];r.deck('roofdeck',a,min(1,a+.5));r.dry('roofdry',a*.4,.8+a*.3 if r.name in('front','back') else .95);r.shingles('shingle',a*.6,min(.93,a*.6+.6))
    # valley metal, ridge caps/vent
    vm=B('valleymetal','bronze',roof=True);t=at('roofdry',.5);cap=B('shingles','shingle',roof=True)
    main={r.name:r for r in R}
    F=main['front']
    for n,c,hw in (('wl',12,8),('dl',34,4)):
        for sgn in (-1,1):
            pts=[]
            d=np.array([-sgn*hw,hw*4/3.]);d/=np.linalg.norm(d);nn=np.array([-d[1],d[0]])
            p0=np.array([c+sgn*(hw+.7),-.95]);p1=np.array([c,hw*4/3.-.1])
            side=nn if (nn[1]>0) else -nn
            pg=[tuple(p0),tuple(p1),tuple(p1+side*.45),tuple(p0+side*.45)]
            vm.prism([F.P(a,r,.12) for a,r in pg],F.N*.01,t0=t,dur=.4,cy=F.P(*pg[0])[1])
    def ridge(p,q,m,f):
        p=np.array(p,float);q=np.array(q,float);L=np.linalg.norm(q-p);d=(q-p)/L;s=np.cross(d,[0,0,1.]);n=int(L/.47)
        B('ridgevent','black',roof=True).beam(p-np.array([0,0,.06]),q-np.array([0,0,.06]),.5,.06,t0=at('shingle',f),dur=.5,cy=p[1]+(9 if abs(d[0])>.5 else 0))
        for i in range(n):
            a=p+d*(i*.47);e=a+d*.75
            for g in (1,-1):
                v=np.array([-s*g*.0+(0,0,.06),s*g*.5+np.array([0,0,.06-.5*m])]);
                pg=[a+v[0]+(0,0,.04),e+v[0],e+v[1],a+v[1]+(0,0,.04)]
                cap.prism(pg,(0,0,.03),t0=at('shingle',f+.05+(.98-f-.05)*i/n),dur=.2,off=(0,0,.8),cy=p[1]+(9 if abs(d[0])>.5 else 0))
    ridge((-1,15,RZ+15.08),(41,15,RZ+15.08),1.,.82);ridge((12,-5,RZ+10.77),(12,10.6,RZ+10.77),4/3.,.8);ridge((34,-.8,RZ+5.43),(34,5.2,RZ+5.43),4/3.,.8);ridge((24,-6.2,ERZ+5.35),(24,-.05,ERZ+5.35),1.5,.75);ridge((40.1,16,GRZ+10.1),(63,16,GRZ+10.1),10/12.,.8)
    # step flashing garage/entry to wall
    sf=B('stepflash','galv')
    for r,x in ((main['gf'],0.06),(main['gb'],22.93)):
        i=-1.
        while i<12: a=r.P(x,i,.12);sf.box(a-np.array([.0,0,.0]),a+np.array([.03,.55*r.nn[1],.42+.4]),t0=at('shingle',.3+.5*(i+1)/13),dur=.2,off=(0,0,1));i+=.55
def bargeboards(W,R):
    """dark timber fascia, barge boards, soffits"""
    b=B('barge','timber',roof=True);so=B('soffit','cedar',roof=True)
    for r in R:
        if r.name.startswith('fl'):continue
        t=at('fascia',.1)
        for q in ((r.a0,r.a1),):
            for z in r.zones:
                pg=rect(q[0],r.r0-.09,q[1],r.r0)
                for h in z:pg=clip(pg,*h)
                if area(pg)>.02: b.prism([r.P(a,x,-.62) for a,x in pg],r.N*.655,t0=t,dur=.4,off=(0,0,-1.5))
        r.slab(so,rect(r.a0,r.r0,r.a1,-.17),-.64,-.6,t0=t+.3,dur=.4,off=(0,0,-1.5))
    def rake(r,aa,out):
        a=aa+(-.13 if out<0 else 0)
        k=r.r1
        b.prism([r.P(a,r.r0-.05,-1.0),r.P(a,k,-1.0),r.P(a,k,.05),r.P(a,r.r0-.05,.05)],tuple(r.d*.13),t0=at('fascia',.4),dur=.45,off=(0,0,-2))
        b.prism([r.P(a+out*.06,r.r0-.05,-.12),r.P(a+out*.06,k,-.12),r.P(a+out*.06,k,.06),r.P(a+out*.06,r.r0-.05,.06)],tuple(r.d*.13),t0=at('fascia',.5),dur=.45,off=(0,0,-2))
        w=abs(r.a0) if r.a0<0 else 1
        lo,hi=(aa,aa+w*.9) if out<0 else (aa-w*.9,aa)
        r.slab(so,rect(lo,r.r0,hi,r.r1),-.1,-.05,t0=at('fascia',.35),dur=.4,off=(0,0,-1.5))
    D={r.name:r for r in R}
    rake(D['front'],41,1);rake(D['back'],-1,-1);rake(D['back'],41,1)
    rake(D['fl1'],-1,-1);rake(D['fl2'],-1,-1)
    for n in('wl','wr'):rake(D[n],-5,-1)
    for n in('dl','dr'):rake(D[n],-.8,-1)
    for n in('el','er'):rake(D[n],-.7,-1)
    rake(D['gf'],23,1);rake(D['gb'],0,-1)
def cladding(W):
    zt=Z_LEDGE+51*8/36.
    # brick, first floor
    order=['1b','1l','1r','1wf','1fa','1wl','1wr','1fb','gb','gr','gf']
    Zg=Z_LEDGE+43*8/36.
    for i,k in enumerate(order):
        w=W[k];ops=list(w.rects());ex=[]
        if k=='1r': ex=[(4-.4,-9,28.4,40)] and [(3.6,-9,28.4,GRZ+30)]
        if k=='1fb': ex=[(.0,-9,7.96,EP+.9)]
        if k=='1l': ex=[(19,-9,25,99)]
        if k=='1wr':ex=[(0,-9,4,EP+.0)]
        ext=[]
        for o in w.ops:   # soldier course heads + rowlock sills
            if o[0]<1.2 and k=='1fb':continue
            ext.append((o[0]-.33,o[3],o[1]+.33,o[3]+.667))
            sold=B('bricks','brick');u=o[0]-.33
            while u<o[1]+.3: w.bx(sold,u,.115,o[3]+.01,u+.19,.45,o[3]+.645,t0=at('brick',.05+.85*(o[3]-.5)/12+.03*(u-o[0])/6),dur=.25,off=tuple(w.n));u+=8/36.
            w.bx(B('mortar','mortar'),o[0]-.33,.13,o[3],o[1]+.33,.41,o[3]+.667,t0=at('brick',.1+.85*(o[3]-.5)/12),dur=.2,style='pop')
            w.bx(B('lintel','frame'),o[0]-.4,.12,o[3]-.02,o[1]+.4,.40,o[3]+.008,t0=at('brick',.03+.85*(o[3]-.5)/12),dur=.3)
            if o[2]>w.z+.3:
                u=o[0]-.1;ext.append((o[0]-.1,o[2]-.3,o[1]+.1,o[2]))
                while u<o[1]+.05: w.pr(sold,[(u,o[2]-.3),(u+.19,o[2]-.3),(u+.19,o[2]-.02),(u,o[2]-.02)],.06,.53,t0=at('brick',.03+.85*(o[2]-.5)/12),dur=.25,off=tuple(w.n));u+=8/36.
                w.bx(B('mortar','mortar'),o[0]-.1,.13,o[2]-.3,o[1]+.1,.49,o[2]-.04,t0=at('brick',.05+.85*(o[2]-.5)/12),dur=.2,style='pop')
        # extend outward corners so bricks lap
        sv=(w.p.copy(),w.L);e0=.50 if k in('1b','1l','1r','1wf','1fa','1wl','gb','gr','gf') and k not in('1wl','1fa','gf') else 0;
        sh_=dict(e0=e0)
        w.p=w.p-w.d*e0;w.L=w.L+e0+0.
        mv=lambda q:[(a+e0,b,c+e0,d) for a,b,c,d in q]
        w.bricks('brick',.02,.9,Z_LEDGE,Zg if k[0]=='g' else zt,ops=mv(ops),extra=mv(ex+ext))
        w.p,w.L=sv
        if k[0]=='1' :
            # flashing + weeps at base
            fl=B('baseflash','membrane')
            for r in minus((0,Z_LEDGE-.01,w.L,Z_LEDGE+.02),ex): w.bx(fl,r[0],.03,r[1],r[2],.44,r[1]+.012,t0=at('brick',0),dur=.3);w.bx(fl,r[0],.045,r[1],r[2],.052,r[1]+.67,t0=at('brick',0),dur=.3)
        # ties : 16in x 16in-ish => <2.67 sf
        ti=B('ties','galv')
        for zz in np.arange(Z_LEDGE+1.33,zt-.5,1.333):
            for u in np.arange(.4,w.L,2.):
                if not any(o[0]<u<o[2] and o[1]<zz<o[3] for o in ops+ex): w.bx(ti,u,.045,zz-.01,u+.07,.3,zz+.0,t0=at('brick',-.0+.9*(zz-.6)/12),dur=.15)
    # entry in limestone
    for k in('ef','er','el'):
        w=W[k];zz=Z_LEDGE;row=0;b=B('ashlar','stonee')
        extra=[(1.7,6.9+FF1,5.3,FF1+7.7)] if k=='ef' else []
        while zz<EP:
            h=[.62,.42,.5][row%3];u=-(.7 if row%2 else 0)-(.42 if k!='el' else 0)
            while u<w.L+(.42 if k=='ef' else 0):
                l=rnd.uniform(.9,1.7);e=min(u+l,w.L+(.42 if k=='ef' else 0))
                for r in minus((max(u,-.42 if k!='el' else 0),zz,e,min(zz+h,EP)),w.rects()+extra):
                    if r[2]-r[0]>.1: w.bx(b,r[0]+.012,.06,r[1]+.012,r[2]-.012,.42+rnd.uniform(-.015,.02),r[3]-.012,t0=at('brick',.1+.8*(zz-.5)/9),dur=.3,off=tuple(w.n))
                u=e
            zz+=h;row+=1
        for r in minus((-.38 if k!='el' else 0,Z_LEDGE,w.L+(.38 if k=='ef' else 0),EP),w.rects()): w.bx(B('mortarst','mortarst'),r[0],.05,r[1],r[2],.395,r[3],t0=at('brick',.3),dur=2.,style='grow',off=(0,0,1),pivot=w.P(0,0,Z_LEDGE))
    # entry gable stone
    w=W['ef'];m=1.5
    for i in range(13):
        z=EP+i*.42;hwz=3.55-(z-ERZ+.35)/m
        if hwz>.15:
            u=3.5-hwz-.0
            while u<3.5+hwz:
                e=min(u+rnd.uniform(.8,1.5),3.5+hwz);pg=clip(clip(rect(u+.012,z+.012,e-.012,z+.41),m,-1,m*(-.0)-(ERZ-.45)),-m,-1,-m*7-(ERZ-.45))
                if area(pg)>.03:w.pr(B('ashlar','stonee'),pg,.06,.42,t0=at('brick',.9+.05*i/13),dur=.3,off=tuple(w.n))
                u=e
    w.pr(B('mortarst','mortarst'),[(0,EP),(7,EP),(3.5,ERZ+4.8)],.05,.39,t0=at('brick',.94),dur=.4,style='pop')
    # arched stone surround
    ar=B('ashlar','stonee');cx=3.5;zs=FF1+5.6
    for i in range(11):
        a0,a1=math.pi*i/11,math.pi*(i+1)/11;pg=[(cx+r*math.cos(a),zs+r*math.sin(a)*.86) for r,a in ((1.62,a0),(2.35,a0),(2.35,a1),(1.62,a1))]
        w.pr(ar,pg,.1,.56,t0=at('brick',.75+.1*i/11),dur=.3,off=tuple(w.n))
    for sx in(-1,1):
        for i in range(6): w.bx(ar,cx+sx*1.62,.1,FF1-.1+i*.95,cx+sx*(2.35 if i%2 else 2.6),.56,FF1+.84+i*.95,t0=at('brick',.4+.05*i),dur=.3,off=tuple(w.n))
    # spandrel above arch
    for i in range(12):
        a0=math.pi*i/12;a1=math.pi*(i+1)/12;w.pr(ar,[(cx+1.62*math.cos(a0),zs+1.62*math.sin(a0)*.86),(cx+1.62*math.cos(a0),FF1+7.75),(cx+1.62*math.cos(a1),FF1+7.75),(cx+1.62*math.cos(a1),zs+1.62*math.sin(a1)*.86)],.05,.4,t0=at('brick',.85),dur=.3)
    # ---- stucco + timbers, second floor & gables
    fz=[(W[k],ZP1+.6,ZP2,[],0) for k in E2]
    def coats(w,z0,z1,ops,poly,f):
        b=B('lath','mesh')
        w.layer(b,'lath',f,f+.5,.043,.046,su=8,sz=2.25,z0=z0,z1=z1,ops=ops,poly=poly,dur=.25)
        for mat,ph,d in (('scratch','scratch',.03),('brown','brown',.06),('stucco','finish',.073)):
            w.layer(B('c_'+mat,mat),ph,f*.8,f*.8+.6,.0425,.0425+d,su=4,sz=3,z0=z0,z1=z1,ops=ops,poly=poly,style='grow',off=(0,0,1),dur=.4,pivot=None,stag=False)
    for i,k in enumerate(E2): coats(W[k],zt+.0,ZP2,W[k].rects(),None,.35*i/8)
    G=gables(W)
    for w,hw,m,zp,L,o in G[:5]:
        top=zp+.45;c=L/2;hp=[(m,-1,m*(c-hw)-top),(-m,-1,-m*(c+hw)-top)];coats(w,zp if w.name!='gr' else Zg,top+hw*m,[(o[0],o[2],o[1],o[3])] if o else [],hp,.4)
    tb=B('timbers','timber')
    def T_(w,poly,f,d0=.05,d1=.2): 
        j=rnd.uniform(-.012,.012);w.pr(tb,poly,d0,d1+j,t0=at('timber',f),dur=.35,off=tuple(w.n*2))
    def V(w,u,z0,z1,f,wd=.55,ops=()): 
        for r in minus((u-wd/2,z0,u+wd/2,z1),ops):
            if r[3]-r[1]>.1 and r[2]-r[0]>.05:T_(w,rect(*r),f)
    def H_(w,u0,u1,z,f,wd=.6,d1=.215): T_(w,rect(u0,z,u1,z+wd),f,d1=d1)
    def D_(w,a,b,f,wd=.5):
        a=np.array(a,float);b=np.array(b,float);d=b-a;d/=np.linalg.norm(d);n=np.array([-d[1],d[0]])*wd/2;T_(w,[tuple(a-n),tuple(b-n),tuple(b+n),tuple(a+n)],f,d1=.185)
    for i,k in enumerate(E2):
        w=W[k];L=w.L;ops=w.rects();f=.05+.4*i/8
        e=.2
        # bressummer band covering brick cap, sits proud on corbels
        w.bx(tb,-.0 if k in('2wl','2fb','2fa') else -.52,.04,zt-.02,L+(.52 if k not in('2wr','2fa','2fb') else 0),.56,zt+.75,t0=at('timber',.0+.02*i),dur=.4,off=tuple(w.n*2))
        H_(w,-e*(k not in('2fb','2wl')),L+e*(k not in('2wr','2fa')),ZP2-.45,f+.02,.55)
        T_(w,rect(-.2,zt+.75,.45,ZP2),f);T_(w,rect(L-.45,zt+.75,L+.2,ZP2),f)
        for o in w.ops:
            for a in (o[0]-.27,o[1]+.27):V(w,a,zt+.75,ZP2,f+.05,ops=[])
            H_(w,o[0],o[1],o[2]-.45,f+.06,.45);H_(w,o[0],o[1],o[3],f+.06,.45)
        cuts=[0.2]+sorted([a for o in w.ops for a in (o[0]-.27,o[1]+.27)])+[L-.2]
        for a,b in zip(cuts[:-1],cuts[1:]):
            isop=any(o[0]-.3<=a and b<=o[1]+.3 for o in w.ops);g=b-a
            if isop:
                o=[o for o in w.ops if o[0]-.3<=a and b<=o[1]+.3][0];n=max(1,round(g/2.))
                for j in range(1,n):V(w,a+g*j/n,zt+.75,o[2]-.4,f+.1,.4)
            elif g>2.2:
                n=max(1,round(g/2.6))
                for j in range(1,n):V(w,a+g*j/n,zt+.75,ZP2-.4,f+.1,.45)
                if g>4.: D_(w,(a+.3,zt+.9),(a+g/n-.25,ZP2-.55),f+.15);D_(w,(b-.3,zt+.9),(b-g/n+.25,ZP2-.55),f+.15)
        for u in np.arange(1,L,3.) : w.pr(tb,[(u-.2,zt-.85),(u+.2,zt-.85),(u+.2,zt),(u-.2,zt)],.42,.62,t0=at('timber',.5),dur=.3,off=tuple(w.n)) if k in('2wf','2fb') else None
    for w,hw,m,zp,L,o in G[:5]:
        c=L/2;top=lambda u:zp+.35+(hw-abs(u-c))*m;z0=zp if w.name!='gr' else Zg;f=.45
        H_(w,c-hw,c+hw,z0-.02,f,.6)
        zz=z0+ (hw*m)*.45
        n=int(hw/1.7);us=[c+ (j)*hw/ (n+.35) for j in range(-n,n+1)]
        for u in us:
            if o and o[0]-.3<u<o[1]+.3: 
                for r in ((z0+.5,o[2]-.4),(o[3]+.4,top(u))):
                    if r[1]-r[0]>.2:T_(w,[(u-.22,r[0]),(u+.22,r[0]),(u+.22,min(r[1],top(u+.22))),(u-.22,min(r[1],top(u-.22)))],f+.1)
            elif top(u)-z0>1: T_(w,[(u-.24,z0+.5),(u+.24,z0+.5),(u+.24,top(u+.24)),(u-.24,top(u-.24))],f+.1)
        if o:
            for a in(o[0]-.23,o[1]+.23):V(w,a,z0+.5,min(top(a)-.2,o[3]+1.2),f+.12,.45)
            H_(w,o[0]-.4,o[1]+.4,o[2]-.45,f+.13,.45);H_(w,o[0]-.4,o[1]+.4,o[3],f+.13,.45)
        else: H_(w,c-hw*.55,c+hw*.55,zp+.3+hw*m*.42,f+.13,.45)
        for sgn in(-1,1):
            r=hw*.62;pts=[(c+sgn*(hw*.88),z0+.6),(c+sgn*(hw*.72),z0+hw*m*.10+.3),(c+sgn*hw*.5,z0+hw*m*.42)]
            if hw>7: D_(w,(c+sgn*hw*.74,z0+.55),(c+sgn*hw*.40,z0+hw*m*.52),f+.18,.42)
    for r_ in range(1): pass
def chimney():
    b=B('chimbrick','brick');mo=B('chimmortar','mortar');ch=8/36.
    def ring(x0,y0,x1,y1,z,t,i):
        bw=7.625/12;bh=2.25/12;d=3.625/12
        for (p,q) in (((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))):
            w=Wall('c',p,q,z,ch);u=-(.333 if i%2 else 0)
            while u<w.L-.02:
                a,e=max(0,u),min(w.L-.31,u+bw)
                if e-a>.05:w.bx(b,a,-d,z,e,rnd.uniform(-.004,.004),z+bh,t0=t+.15*u/w.L,dur=.2,off=(0,0,1))
                u+=.667
        mo.box((x0+.03,y0+.03,z-.03),(x1-.03,y1-.03,z+ch-.01),t0=t+.12,dur=.1,style='pop')
    z=Z_LEDGE;top=RZ+15+3.2;n=int((top-z)/ch)
    for i in range(n):
        zz=z+i*ch;f=i/n;t=at('chimney',.02+.85*f)
        s=0 if zz<14 else min(1.3,(zz-14)*.45)   # shoulders
        o=.08 if i in(n-3,n-2) else (.16 if i==n-1 else (.0))
        ring(-2.9+s*.25-o,5+s-o,-.05+(.0 if zz<RZ+5 else 0)+o*.0,11-s+o,zz,t,i)
    B('chimcap','conc').box((-2.85,6.1,top-.02),(.05,9.9,top+.3),t0=at('chimney',.9),dur=.3)
    for y in (7.2,8.8): B('flue','terracotta' if 'terracotta' in M else 'brick',smooth_=False).cyl((-1.4,y,top+.25),(-1.4,y,top+1.9),.42,20,r2=.36,t0=at('chimney',.93),dur=.4)
    B('chimflash','copper').box((-.02,5.9,RZ+5.6),(.08,10.1,RZ+10.5),t0=at('roofdry',.9),dur=.3) if False else None
def openings(W):
    i=0;tot=26
    spec={'1wf':[(4,4)],'1fb':[None,(3,4)],'1r':[None],'1b':[(1,4),'slider',(3,4)],'1l':[(2,4)],'er':[(1,3)],'gr':[(1,3),(1,3)],'gb':[None,(1,3)],'2wf':[(3,4)],'2fb':[(1,3),(2,4)],'2r':[(1,4)],'2b':[(2,4),(1,3),(2,4),(1,4)],'2l':[(2,4),(1,3)]}
    for k,l in spec.items():
        for o,sp in zip(W[k].ops,l):
            if sp is None: continue
            f=i/tot;i+=1
            if sp=='slider': W[k].window(o,3,4,f=f)
            else: W[k].window(o,*sp,f=f)
    for w,hw,m,zp,L,o in gables(W):
        if o: w.window(o,2,3,f=i/tot);i+=1
    # front door : arched plank look
    w=W['ef'];d=B('doors','doorwood');u0,u1=1.75,5.25;z=FF1+.05;t=at('windows',.75);off=tuple(w.n*3);n=6;zs=FF1+5.5
    for j in range(n):
        a=u0+(u1-u0)*j/n;e=u0+(u1-u0)*(j+1)/n;tp=lambda u:min(FF1+6.9,zs+math.sqrt(max(0,1.75**2-(u-3.5)**2))*.84)
        w.pr(d,[(a+.008,z),(e-.008,z),(e-.008,tp(e-.008)),((a+e)/2,tp((a+e)/2)),(a+.008,tp(a+.008))],-.1,.04,t0=t,dur=.5,off=off)
    ir=B('ironwork','black')
    for zz in(1.2,4.7): w.bx(ir,1.85,.04,FF1+zz,4.6,.06,FF1+zz+.16,t0=t+.2,dur=.5,off=off)
    w.bx(ir,4.85,.04,FF1+3,4.98,.16,FF1+4,t0=t+.3,dur=.4,off=off);w.bx(B('winglass','glass'),3.1,.041,FF1+5,3.9,.05,FF1+6,t0=t,dur=.5,off=off);w.bx(ir,3.05,.042,FF1+4.95,3.95,.055,FF1+5.05,t0=t,dur=.5,off=off)
    # garage doors carriage style
    w=W['gf'];gd=B('garagedoors','doorwood');gi=B('ironwork','black')
    for o in w.ops:
        t=at('windows',.85);n=4;h=(o[3]-GF+.5)/n;zb=GF-.5
        for i_ in range(n):
            k=dict(t0=t+.12*i_,dur=.4,off=(0,0,-3))
            w.bx(gd,o[0],-.3,zb+i_*h+.01,o[1],-.18,zb+(i_+1)*h-.01,**k)
        for j in range(5):
            u=o[0]+(o[1]-o[0])*j/4;w.bx(gd,max(o[0],u-.18),-.2,zb,min(o[1],u+.18),-.13,o[3],t0=t+.5,dur=.3)
        for zz in(zb,zb+h*3-.15,o[3]-.35):w.bx(gd,o[0],-.2,zz,o[1],-.125,zz+.35,t0=t+.5,dur=.3)
        for j in range(4):
            a=o[0]+(o[1]-o[0])*(j+.09)/4;e=o[0]+(o[1]-o[0])*(j+.91)/4;w.bx(B('winglass','glass'),a,-.178,zb+3*h+.25,e,-.17,o[3]-.4,t0=t+.5,dur=.3);w.bx(gi,(a+e)/2-.02,-.17,zb+3*h+.2,(a+e)/2+.02,-.15,o[3]-.35,t0=t+.5,dur=.3)
        for u in(o[0]+.1,o[1]-1.6):
            for zz in(zb+.7,zb+h*2.5):w.bx(gi,u,-.125,zz,u+1.5,-.1,zz+.14,t0=t+.6,dur=.3)
    for k,o in(('1r',W['1r'].ops[0]),('gb',W['gb'].ops[0])):
        W[k].bx(B('doorsw','white'),o[0]+.04,-.25,o[2]+.03,o[1]-.04,-.1,o[3]-.04,t0=at('windows',.8),dur=.4)
    # gutters
    gu=B('gutter','frame')
    for a,c in (((-0.,-1.1,RZ-1.22),(2.9,-1.1,RZ-1.22)),((21.1,-1.1,RZ-1.22),(29.2,-1.1,RZ-1.22)),((38.8,-1.1,RZ-1.22),(41,-1.1,RZ-1.22)),((-1,31.1,RZ-1.22),(41,31.1,RZ-1.22)),((40.2,2.9,GRZ-1.05),(63,2.9,GRZ-1.05)),((41,29.1,GRZ-1.05),(63,29.1,GRZ-1.05))):
        gu.box((a[0],a[1]-.2*np.sign(a[1]-10)*-1,a[2]),(c[0],c[1]+.0,c[2]+.38),t0=at('fascia',.8),dur=.4,off=(0,0,-2))
    for x,y,zt,zb in((21.0,-.62,RZ-1.2,.3),(39.6,-.62,RZ-1.2,.3),(-.3,-.62,RZ-1.2,.3),(62.6,3.3,GRZ-1,.3)): gu.box((x-.12,y-.1,zb),(x+.12,y+.12,zt),t0=at('fascia',.9),dur=.4)
