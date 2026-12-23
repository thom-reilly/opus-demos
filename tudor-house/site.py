from house import *
G={}
LVZ=21.1925
SCL=[];SCC=[];ROOFP=[(23.2,7),(30.5,7),(36,7),(25,2.3)]
def grp(fn): G[len(G)+1]=fn;return len(G)
def MT(x=0,y=0,z=0): m=np.eye(4);m[:3,3]=(x,y,z);return m
def MR(ax,a):
    c,s=math.cos(a),math.sin(a);m=np.eye(4);i,j={'x':(1,2),'y':(2,0),'z':(0,1)}[ax];m[i,i]=c;m[j,j]=c;m[i,j]=-s;m[j,i]=s;return m
HID=MT(0,0,-500)
def lerp(a,b,f): return a+(b-a)*f
def GB(name,mat,g,**k):
    b=B('%s_%s_%d'%(name,mat,g),mat,nocut=True,**k);b.group=g;return b
def bev(b,lo,hi,c=.12,ax=1,**k):
    """chamfered block"""
    (x0,y0,z0),(x1,y1,z1)=lo,hi
    if ax==1: b.prism([(x0+c,y0,z0),(x1-c,y0,z0),(x1,y0,z0+c),(x1,y0,z1-c),(x1-c,y0,z1),(x0+c,y0,z1),(x0,y0,z1-c),(x0,y0,z0+c)],(0,y1-y0,0),**k)
    else: b.prism([(x0,y0+c,z0),(x0,y1-c,z0),(x0,y1,z0+c),(x0,y1,z1-c),(x0,y1-c,z1),(x0,y0+c,z1),(x0,y0,z1-c),(x0,y0,z0+c)],(x1-x0,0,0),**k)
def wheel(g,x,y,z,r,w):
    GB('tire','rubber',g,smooth_=False).cyl((x,y-w/2,z),(x,y+w/2,z),r,22);GB('hub','galv',g).cyl((x,y-w/2-.03,z),(x,y+w/2+.03,z),r*.5,14)
def excavator(path,cycle,t0,t1,col='yellow',scale=1.):
    """path(t)->(x,y,z,yaw); cycle(t)->(swing, reach, height, curl)"""
    act=lambda t:t0<=t<=t1
    def base(t):
        if not act(t):return HID
        x,y,z,a=path(t);return MT(x,y,z)@MR('z',a)
    gb=grp(base);gh=grp(lambda t:base(t)@MR('z',cycle(t)[0]))
    L1,L2=18.,10.;PV=(2.2,.6,5.6)
    def ik(t):
        s,r,h,c=cycle(t);dx=r-PV[0];dz=h+3.6-PV[2];d=min(math.hypot(dx,dz),L1+L2-.3);a=math.atan2(dz,dx)
        A=math.acos(max(-1,min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))));E=math.acos(max(-1,min(1,(L1*L1+L2*L2-d*d)/(2*L1*L2))))
        return a+A,E-math.pi,c
    def boom(t): return base(t)@MR('z',cycle(t)[0])@MT(*PV)@MR('y',-ik(t)[0])
    def stick(t): return boom(t)@MT(L1,0,0)@MR('y',-ik(t)[1])
    gm=grp(boom);gs=grp(stick);gk=grp(lambda t:stick(t)@MT(L2,0,0)@MR('y',ik(t)[2]))
    for sy in(-1,1):
        b=GB('track','rubber',gb);y=sy*3.9
        pr=[(-6.4,.9),(-5.6,0),(5.6,0),(6.4,.9),(6.6,1.9),(5.8,2.9),(-5.8,2.9),(-6.6,1.9)]
        b.prism([(x,y-1.,z) for x,z in pr],(0,2.,0));f=GB('tf','frame',gb)
        for i in range(17): f.box((-5.6+i*.68,y-1.04,-.05),(-5.3+i*.68,y+1.04,.03));f.box((-5.6+i*.68,y-1.04,2.88),(-5.3+i*.68,y+1.04,2.98))
        for i in range(6): GB('hub','galv',gb).cyl((-4.8+i*1.9,y-1.06,1.),(-4.8+i*1.9,y+1.06,1.),.55,14)
    GB('tf','frame',gb).box((-3,-3,1.3),(3,3,3.2))
    c=GB('house',col,gh);bev(c,(-7.2,-4.4,3.5),(2.4,4.4,6.6),.25);bev(c,(-7.6,-4.2,3.7),(-4.6,4.2,7.6),.4);bev(c,(-4.6,.2,6.6),(1.5,4.3,7.4),.2)
    k=GB('cabx',col,gh);
    for x,y in((-1.6,-4.4),(-1.6,-1.6),(2.3,-1.6),(3.,-4.4),(3.,-1.6)): k.box((x,y,6.5),(x+.2,y+.2,9.9))
    k.box((-1.7,-4.5,9.8),(3.1,-1.3,10.05));GB('cg','carglass',gh).box((-1.5,-4.35,6.6),(3.05,-1.5,9.8));GB('exh','black',gh).cyl((-5.5,2.5,7.5),(-5.5,2.5,8.9),.2,10);GB('tf','frame',gh).box((-6.8,-4.45,4.),(-1.9,-4.4,5.6))
    m=GB('boom',col,gm);m.prism([(0,-.55,-.7),(8,-.55,1.1),(L1,-.55,-.4),(L1,-.55,.5),(8,-.55,3.1),(0,-.55,.8)],(0,1.1,0))
    cy_=GB('hyd','galv',gm,smooth_=True);cy_.cyl((1.5,.9,-1.4),(7.5,.9,1.6),.17,10);cy_.cyl((1.5,-.9,-1.4),(7.5,-.9,1.6),.17,10);cy_.cyl((8.6,0,3.2),(16.4,0,1.5),.2,10);GB('hydb','black',gm).cyl((8.6,0,3.2),(12.4,0,2.4),.3,10)
    s=GB('stick',col,gs);s.prism([(-2,-.45,.9),(-1.4,-.45,-.6),(L2,-.45,-.35),(L2,-.45,.35),(1,-.45,1.)],(0,.9,0));GB('hyd','galv',gs,smooth_=True).cyl((0,0,1.4),(8,0,.9),.17,10)
    q=GB('bucket','frame',gk);pf=[(0,.6),(-.4,-.6),(.3,-2.6),(1.6,-3.6),(3.2,-3.3),(3.4,-2.9),(1.8,-3.1),(.8,-2.3),(.3,-.4),(.7,.5)]
    q.prism([(x,-1.7,z) for x,z in pf],(0,3.4,0))
    for sy in(-1.7,1.58): q.prism([(0,sy,.4),(-.4,sy,-.6),(.3,sy,-2.6),(1.6,sy,-3.6),(3.2,sy,-3.3),(2.9,sy,-1.4)],(0,.12,0))
    for i in range(5):q.prism([(3.1,-1.6+i*.72,-3.35),(4.,-1.6+i*.72,-3.0),(3.2,-1.6+i*.72,-2.95)],(0,.32,0))
    return gb
def truck(path,t0,t1,kind='mixer',drum=True):
    act=lambda t:t0<=t<=t1
    def base(t):
        if not act(t):return HID
        x,y,z,a=path(t);return MT(x,y,z)@MR('z',a)
    g=grp(base);col='truckw' if kind!='dump' else 'truckr'
    f=GB('chassis','frame',g);f.box((-13,-1.6,2.5),(12.4,-1.2,3.4));f.box((-13,1.2,2.5),(12.4,1.6,3.4))
    for x in(9,-5.,-9.4):
        for y in((-3.4,3.4) if x>0 else (-3.4,-2.3,2.3,3.4)): wheel(g,x,y,1.75,1.75,.95)
    c=GB('cab',col,g);c.prism([(5.6,-3.9,3.2),(12.6,-3.9,3.2),(12.8,-3.9,5.8),(11.6,-3.9,9.4),(6.,-3.9,9.6),(5.6,-3.9,9.2)],(0,7.8,0))
    gl=GB('cg','carglass',g);gl.prism([(12.83,-3.4,6.),(12.83,3.4,6.),(11.72,3.4,9.1),(11.72,-3.4,9.1)],(.03,0,.01))
    for y in(-3.93,3.9): gl.prism([(7.2,y,6.1),(12.1,y,6.1),(11.2,y,9.),(7.2,y,9.)],(0,.03,0))
    GB('grille','black',g).box((12.6,-2.2,3.4),(12.85,2.2,5.2));f.box((12.4,-4,1.6),(13.1,4,2.9))
    for y in(-3.2,2.5): GB('hl','headlight',g).box((12.75,y,3.6),(12.9,y+.7,4.2))
    for y in(-4.3,4.3): GB('mir','black',g).box((11.4,y-.15,6.4),(11.6,y+.15,8.))
    for y in(-3.4,3.4): GB('exh','galv',g,smooth_=True).cyl((5.2,y,3.),(5.2,y,10.8),.22,12)
    if kind=='mixer':
        def dr(t): return base(t)@MT(-4.5,0,7.6)@MR('y',.2)@MR('x',t*3.)
        gd=grp(dr);d=GB('drum','truckw',gd,smooth_=True);pr=[(-8.,1.6),(-6,2.9),(-1.5,4.1),(3,4.1),(6.6,3.),(8.6,1.6)]
        for (x0,r0),(x1,r1) in zip(pr[:-1],pr[1:]): d.cyl((x0,0,0),(x1,0,0),r0,28,r2=r1,cap=False)
        d.cyl((8.5,0,0),(8.7,0,0),1.6,28);st=GB('stripe','truckr',gd)
        for i in range(3):
            a0=i*2*math.pi/3
            for j in range(9):
                x0,x1=-5+j*1.05,-5+(j+1)*1.05;a=a0+j*.28;R=lambda x:np.interp(x,[p[0] for p in pr],[p[1] for p in pr])+.04
                st.add([(x0,R(x0)*math.cos(a),R(x0)*math.sin(a)),(x1,R(x1)*math.cos(a+.28),R(x1)*math.sin(a+.28)),(x1,R(x1)*math.cos(a+.7),R(x1)*math.sin(a+.7)),(x0,R(x0)*math.cos(a+.42),R(x0)*math.sin(a+.42))],[[0,1,2,3]])
        f.box((-12.6,-2.6,3.4),(-11.6,-2.2,8.4));f.box((-12.6,2.2,3.4),(-11.6,2.6,8.4));f.prism([(-14.6,-1.4,9.4),(-14.6,1.4,9.4),(-11.8,.8,8.4),(-11.8,-.8,8.4)],(0,0,.15))
        GB('chute','galv',g).beam((-13.2,0,7.6),(-22,0,3.4),1.7,.12);GB('chute','galv',g).beam((-13.2,.8,7.9),(-22,.8,3.7),.08,.6);GB('chute','galv',g).beam((-13.2,-.8,7.9),(-22,-.8,3.7),.08,.6)
    elif kind=='dump':
        b=GB('bed','truckr',g)
        b.box((-13.5,-4.,4.2),(5,4.,4.5));b.box((-13.5,-4.1,4.2),(5,-3.85,8.2));b.box((-13.5,3.85,4.2),(5,4.1,8.2));b.box((4.7,-4,4.2),(5,4,9));b.box((-13.6,-4,4.4),(-13.4,4,8.))
        for i in range(7): b.box((-13+i*2.9,-4.3,4.3),(-12.7+i*2.9,4.3,8.1))
        GB('load','soil',g).prism([(-13,-3.8,8),(-13,3.8,8),(4.5,3.8,8),(4.5,-3.8,8)],(0,0,.1));s=GB('load','soil',g);s.add([(-13,-3.8,8),(4.5,-3.8,8),(4.5,3.8,8),(-13,3.8,8),(-9,-.8,9.6),(1,-.8,9.8),(1,.8,9.7),(-9,.8,9.5)],BOXF)
    return g,base
def pump(path,target,t0,t1):
    """truck mounted concrete boom pump, 3 section boom solved to reach target(t)"""
    g,base=truck(path,t0,t1,'pump');b=GB('deck','truckr',g);b.box((-13,-3.6,3.4),(4.6,3.6,4.6));b.box((-13,-3.,4.6),(-9.5,3.,7.))
    for sx in(-9,4):
        for sy in(-1,1): GB('outr','yellow',g).box((sx,sy*3.5,3.2),(sx+.8,sy*10.5,4.));GB('outr','galv',g).box((sx+.1,sy*10-.4 ,.2),(sx+.7,sy*10+.4,3.4));GB('outr','plank',g).box((sx-.8,sy*10-1.2,0),(sx+1.6,sy*10+1.2,.25))
    A,Bq,C=26.,24.,22.;piv=np.array([2.,0,9.])
    def sol(t):
        w=np.linalg.inv(base(t) if t0<=t<=t1 else np.eye(4))@np.array([*target(t),1.]);d=w[:3]-piv;yaw=math.atan2(d[1],d[0]);r=math.hypot(d[0],d[1]);h=d[2]+11.
        r3,h3=r-C*math.cos(.25)*1.,h+C*math.sin(.25)
        D=min(math.hypot(r3,h3),A+Bq-.5);D=max(D,4.);a=math.atan2(h3,r3);q=math.acos(max(-1,min(1,(A*A+D*D-Bq*Bq)/(2*A*D))));e=math.acos(max(-1,min(1,(A*A+Bq*Bq-D*D)/(2*A*Bq))));a1=a+q;a2=a1+e-math.pi
        return yaw,a1,a2,-.25
    R=lambda t:(base(t)@MT(*piv)@MR('z',sol(t)[0])) if t0<=t<=t1 else HID
    s1=lambda t:R(t)@MR('y',-sol(t)[1]) if t0<=t<=t1 else HID
    s2=lambda t:s1(t)@MT(A,0,0)@MR('y',sol(t)[1]-sol(t)[2]) if t0<=t<=t1 else HID
    s3=lambda t:s2(t)@MT(Bq,0,0)@MR('y',sol(t)[2]-sol(t)[3]) if t0<=t<=t1 else HID
    s4=lambda t:s3(t)@MT(C,0,0)@MR('y',sol(t)[3]) if t0<=t<=t1 else HID
    GB('turret','truckr',g).cyl((2,0,4),(2,0,9),1.2,16)
    for fn,L,w in((s1,A,1.1),(s2,Bq,.9),(s3,C,.7)):
        gg=grp(fn);GB('bm','truckw',gg).prism([(0,-w/2,-w*.6),(L,-w/2,-w*.4),(L,-w/2,w*.4),(0,-w/2,w*.6)],(0,w,0));GB('bmj','truckr',gg).cyl((0,-w*.8,0),(0,w*.8,0),w*.75,14);GB('pp','galv',gg,smooth_=True).cyl((0,w*.8,.1),(L,w*.8,.1),.24,10)
    gg=grp(s4);GB('hose','rubber',gg,smooth_=True).cyl((0,0,0),(0,0,-11),.27,12)
# ---------- people
def person(g,pose,vest='hivis',hat='hat',tool=None):
    sk=GB('p','skin',g,smooth_=True);v=GB('p',vest,g,smooth_=True);j=GB('p','jean',g,smooth_=True);bt=GB('p','doorwood',g);h=GB('p',hat,g,smooth_=True);cl=GB('p','cloth2',g,smooth_=True)
    P={'stand':dict(hip=3.05,lean=.05,kl=(.25,.1),kr=(-.2,-.1),al=(.5,1.1),ar=(1.2,1.9)),
       'walk':dict(hip=3.0,lean=.12,kl=(.55,.15),kr=(-.45,-.85),al=(-.5,.1),ar=(.55,1.)),
       'reach':dict(hip=3.05,lean=.05,kl=(.2,.0),kr=(-.25,-.2),al=(2.2,2.7),ar=(2.0,2.8)),
       'kneel':dict(hip=1.65,lean=.45,kl=(1.5,.0),kr=(.15,-1.5),al=(.7,1.1),ar=(.9,1.5)),
       'bend':dict(hip=2.9,lean=1.0,kl=(.35,-.1),kr=(-.05,-.35),al=(.2,.5),ar=(.3,.8))}[pose]
    def limb(b,p,a,L,r0,r1):
        q=(p[0]+math.sin(a)*L,p[1],p[2]-math.cos(a)*L);b.cyl(p,q,r0,10,r2=r1);return q
    hp=(0,0,P['hip'])
    for s,k in((.27,'kl'),(-.27,'kr')):
        q=limb(j,(0,s,hp[2]),P[k][0],1.45,.31,.23);f=limb(j,q,P[k][1],1.4,.22,.16);bt.box((f[0]-.25,f[1]-.17,f[2]-.2),(f[0]+.6,f[1]+.17,f[2]+.12))
    L=P['lean'];up=(math.sin(L),0,math.cos(L));at_=lambda d,y=0:(up[0]*d,y,hp[2]+up[2]*d)
    j.cyl(at_(-.15),at_(.2),.40,14,r2=.44);v.cyl(at_(.1),at_(.9),.45,14,r2=.52);v.cyl(at_(.9),at_(1.62),.52,14,r2=.50);v.cyl(at_(1.62),at_(1.85),.50,14,r2=.22)
    st=GB('p','white',g);st.cyl(at_(.55),at_(.7),.505,14,r2=.515)
    for s,k in((.62,'al'),(-.62,'ar')):
        q=limb(cl,at_(1.6,s),P[k][0],1.02,.19,.15);f=limb(sk,q,P[k][1],.9,.13,.1);sk.cyl((f[0]-.1,f[1],f[2]),(f[0]+.18,f[1],f[2]),.13,8)
    n=at_(1.8);sk.cyl(n,at_(2.05),.17,10);sk.cyl(at_(2.0),at_(2.25),.24,12,r2=.32);sk.cyl(at_(2.25),at_(2.55),.32,12,r2=.30)
    h.cyl(at_(2.48),at_(2.53),.47,16,r2=.43);h.cyl(at_(2.53),at_(2.75),.39,16,r2=.3);h.cyl(at_(2.75),at_(2.86),.3,16,r2=.1)
    if tool=='board': GB('p','spf',g).box((-4,-.75,4.75),(5,-.3,4.9))
    if tool=='hammer': GB('p','plank',g).cyl((f[0]+.1,f[1],f[2]-.1),(f[0]+.5,f[1],f[2]+.8),.05,6)
def crew(S,T):
    """time-lapse crews: hold a spot for a beat, then hurry to the next one"""
    fl=lambda z:(lambda x0,y0,x1,y1:(x0,y0,x1,y1,z))
    g=.0;D=lambda z:[(2,2,17,13,z),(27,2,38,13,z),(2,17,13,28,z),(27,17,38,28,z),(15,17,25,28,z),(6,-3,18,1,z)]
    out=[(-9,-14,40,-9,g),(42,-8,60,0,g),(-14,0,-6,28,g)]
    A={'site':[(-10,-10,50,40,g)],'dig':[(48,-16,62,-8,g),(-16,-14,-12,0,g)],'footings':[(2,2,38,28,-8),(6,-3,18,2,-8)],'fwalls':[(3,3,37,27,-8),(-14,-22,34,-18,g)],'drain':[(4,4,38,27,-8),(28,-3.4,39,-2.2,-8)],'slab':[(3,3,37,27,-7)],
       'floor1':D(FF1)[:5],'backfill':[(-14,-20,30,-16,g)],'walls1':D(FF1),'floor2':D(FF2),'roof':D(FF2)[:5]+[(-9,-14,40,-9,g)],'sheath':out,'chimney':[(-10,2,-6,14,g)]+out[:1],'roofing':out,'windows':out,'brick':out,'stucco':out,'grounds':[(-10,-30,38,-9,g),(64,-10,70,20,g)]}
    poses=[('stand',None),('walk','board'),('kneel','hammer'),('reach','hammer'),('bend',None),('walk',None),('stand','hammer'),('kneel',None),('reach',None)]
    ALLK=[]
    def where(K,t):
        c=None
        for a,p in K:
            if a>t:break
            c=p
        return c
    for i,(ps,tl) in enumerate(poses):
        r=random.Random(100+i);keys=[]
        for sh,(a,b) in S.items():
            if sh not in A: keys.append((a,None));continue
            if sh in('site','dig','backfill','grounds') and i>8: keys.append((a,None));continue
            if sh in('site','dig','backfill','grounds') and i in(1,2,3): keys.append((a,None));continue
            t=a+ (r.random()*1.2+ (.0 if sh not in('floor1',) else (b-a)*.72))
            if t>a: keys.append((a,None))
            while t<b-.2:
                oth=[p_ for K in ALLK for p_ in(where(K,t),where(K,t+.9)) if p_ is not None];best=None
                for _ in range(14):
                    if sh=='roofing' and i%2==0 and i//2<len(ROOFP):
                        x_,y_=ROOFP[i//2];p=(x_+r.uniform(-.35,.35),y_-1.05,LVZ+y_+.42)
                    elif sh=='chimney' and i in(2,3):
                        lvl=SCC[min(len(SCC)-1,int((t-a)/(b-a)*len(SCC)))];p=(r.uniform(lvl[0]+.6,lvl[2]-.6),r.uniform(lvl[1]+1,lvl[3]-1),lvl[4])
                    elif sh in('brick','stucco') and i%2==0:
                        lvl=SCL[r.randrange(len(SCL))];p=(r.uniform(lvl[0],lvl[2]),r.uniform(lvl[1],lvl[3]),lvl[4])
                    else:
                        q=A[sh][r.randrange(len(A[sh]))];p=(r.uniform(q[0],q[2]),r.uniform(q[1],q[3]),q[4])
                    dd=min([math.dist(p,o_[:3]) for o_ in oth]+[12.])
                    if best is None or dd>best[0]:best=(dd,p)
                p=best[1]
                keys.append((t,(*p,math.pi/2+r.uniform(-.25,.25) if sh=='roofing' and i%2==0 and i//2<len(ROOFP) else r.uniform(-.4,.4) if sh=='chimney' and i in(2,3) else r.uniform(0,6.28))));t+=r.uniform(.5,1.3)
        keys.sort(key=lambda k:k[0]);ALLK.append(keys)
        import bisect
        ts=[k[0] for k in keys]
        def fn(t,keys=keys,ts=ts):
            j=bisect.bisect_right(ts,t)-1
            if j<0 or keys[j][1] is None:return HID
            p=keys[j][1];q=keys[j-1][1] if j else None;f=(t-ts[j])/.16
            if q is not None and f<1 and abs(q[2]-p[2])<1: p=tuple(lerp(q[k],p[k],float(smooth(f))) for k in range(3))+(math.atan2(p[1]-q[1],p[0]-q[0]),)
            return MT(p[0],p[1],p[2])@MR('z',p[3])
        g_=grp(fn);person(g_,ps,['hivis','orange'][i%3==0],['hat','yellow','hat','truckr'][i%4],tl)

def scaffold(T,S_):
    b=B('scaf','galv',nocut=False,smooth_=True);p=B('scafpl','plank');t0=T['brick'][0]-.2;t1=T['timber'][1]
    def run(o,d,n,bays,lifts,t0=t0,t1=t1,SCL=SCL,st=.5):
        o=np.array(o,float);d=np.array(d,float);n=np.array(n,float)
        for l in range(lifts):
            z=l*6.4;k=lambda i:dict(t0=t0+st*l+.08*i,dur=.3,off=(0,0,4),tout=t1-.25*l+.02*i)
            for i in range(bays+1):
                for s in(0,3.2):
                    q=o+d*i*7+n*s;b.cyl((q[0],q[1],z),(q[0],q[1],z+6.4),.07,8,**k(i))
                for h in(1.2,3.,4.8,6.2): a=o+d*i*7;c=a+n*3.2;b.cyl((a[0],a[1],z+h),(c[0],c[1],z+h),.055,6,**k(i))
                if l==lifts-1: q=o+d*i*7+n*3.2;b.cyl((q[0],q[1],z+6.4),(q[0],q[1],z+10.),.06,8,**k(i))
                if i<bays:
                    a=o+d*i*7;c=a+d*7
                    for s in(0,3.2): b.cyl((*(a+n*s)[:2],z+.8),(*(c+n*s)[:2],z+5.6),.04,6,**k(i));b.cyl((*(a+n*s)[:2],z+5.6),(*(c+n*s)[:2],z+.8),.04,6,**k(i))
                    if True:
                        b.cyl((*(a+n*3.2)[:2],z+6.4+3.5),(*(c+n*3.2)[:2],z+6.4+3.5),.05,6,**k(i)) 
                        for j in range(3): e=a+n*(.55+j*1.02);v=n*.42;pp=[e-v,c+n*(.55+j*1.02)-v,c+n*(.55+j*1.02)+v,e+v];p.prism([(q[0],q[1],z+6.4) for q in pp],(0,0,.13),**k(i))
            e0=o+n*.6;e1=o+d*bays*7+n*2.6;SCL.append((min(e0[0],e1[0]),min(e0[1],e1[1]),max(e0[0],e1[0]),max(e0[1],e1[1]),z+6.55))
    run((2.2,-6.4,0),(1,0,0),(0,-1,0),2,3);run((29.5,-2.2,0),(1,0,0),(0,-1,0),1,3);run((-5.6,13.,0),(0,1,0),(-1,0,0),2,3)
    a_,b_=S_['chimney'];run((-3.7,1.,0),(0,1,0),(-1,0,0),2,5,t0=a_-.1,t1=b_+.6,SCL=SCC,st=(b_-a_)*.16)
    # roof jacks, planks and lifelines for the roofers
    pl=B('roofpl','plank');jk=B('roofjk','galv');rp=B('lifeline','pink',smooth_=True);a_,b_=S_['roofing'];r0=a_+(b_-a_)*.2;r1=b_-.5
    for x0,x1,y in((18.5,38.5,7),(22.3,27.6,2.3)):
        z=LVZ+y;x=x0
        while x<x1-.1:
            e=min(x+10,x1);pl.box((x+.02,y-1.35,z+.3),(e-.02,y-.45,z+.42),t0=r0,dur=.35,off=(0,0,3),tout=r1);x=e
        for i in range(int((x1-x0)/4)+1): xx=x0+.4+i*(x1-x0-.8)/int((x1-x0)/4);jk.beam((xx,y-1.35,z+.27),(xx,y-.05,z+.27),.12,.05,t0=r0-.1,dur=.3,tout=r1);jk.beam((xx,y-1.3,z+.25),(xx,y-1.2,z-1.02),.12,.05,t0=r0-.1,dur=.3,tout=r1)
    for x,y in ROOFP: rp.cyl((x,14.6,LVZ+14.6+.3),(x,y-.55,LVZ+y+3.),.035,6,t0=r0+.1,dur=.3,tout=r1)
def props(T,S):
    r=random.Random(3);nc=dict(nocut=True)
    st=B('stakes','stake',**nc);pk=B('flags','pink',**nc);ln=B('string','hivis',**nc);a=T['site'][0];e=S['dig'][0]
    # corner stakes, offset batter boards and string lines
    cs=[(0,0),(4,0),(4,-4),(20,-4),(20,0),(40,0),(40,4),(62,4),(62,28),(40,28),(40,30),(0,30)]
    for i,(x,y) in enumerate(cs):
        t=at('site',.45+.03*i);st.box((x-.08,y-.08,-.3),(x+.08,y+.08,2.6),t0=t,dur=.25,tout=e+.8);pk.prism([(x+.08,y,2.55),(x+1.,y,2.4),(x+.08,y,2.1)],(0,.02,0),t0=t+.1,dur=.2,tout=e+.8)
    for i in range(len(cs)):
        p,q=cs[i],cs[(i+1)%len(cs)];ln.beam((*p,1.6),(*q,1.6),.05,.05,t0=at('site',.78+.015*i),dur=.35,tout=e+.7,style='grow',off=tuple(np.array([q[0]-p[0],q[1]-p[1],0.])/math.dist(p,q)),pivot=(*p,1.6))
    # silt fence & stone construction entrance
    sf=B('siltf','silt',**nc);pts=[(-34,-44),(-34,66),(84,66),(84,-44)];end=T['lawn'][0]
    k=0
    for p,q in zip(pts[:-1],pts[1:]):
        L=math.dist(p,q);n=int(L/7)
        for i in range(n):
            f=lambda u:(p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u);c,d=f(i/n),f((i+1)/n);zz=lambda c:nat(*c)
            sf.add([(*c,zz(c)-.3),(*d,zz(d)-.3),(*d,zz(d)+2.4),(*c,zz(c)+2.4)],[[0,1,2,3]],t0=at('site',.02+.4*k/46),dur=.3,off=(0,0,-2),tout=end+.02*k);st.box((c[0]-.07,c[1]-.07,zz(c)-.3),(c[0]+.07,c[1]+.07,zz(c)+3.),t0=at('site',.02+.4*k/46),dur=.2,tout=end+.02*k);k+=1
    # material drops
    def stack(x,y,w,l,h,mat,t0,t1,n=6,rot=False,cours=None):
        b=B('stk_'+mat,mat,**nc);c=cours or .125
        for i in range(int(h/c)):
            for j in range(n):
                a,d=(x+w*j/n+.01,y),(x+w*(j+1)/n-.01,y+l)
                if rot:a,d=(x,y+w*j/n+.01),(x+l,y+w*(j+1)/n-.01)
                b.box((*a,.25+i*c+.004),(*d,.25+(i+1)*c-.002),t0=t0+.002*i,dur=.4,off=(0,0,6),tout=t0+(t1-t0)*(1-i/(h/c))*.97+.4 if t1<900 else t1)
        B('stk_dun','plank',**nc).box((x,y+l*.2,0) if not rot else (x+l*.2,y,0),(x+w,y+l*.2+.3,.25) if not rot else (x+l*.2+.3,y+w,.25),t0=t0,dur=.3,tout=t1+.5)
    stack(-26,-22,5,16,3,'spf',S['floor1'][0]-.5,S['roof'][1],8);stack(-19,-22,4,8,2.6,'ply',S['floor1'][0]-.4,S['floor2'][1],1,cours=.0625);stack(-26,-3,4,8,3.6,'osb',S['walls1'][1]-1,S['sheath'][1],1,cours=.045);stack(-19,-3,5,14,2.4,'spf',S['walls1'][0]-.5,S['roof'][1],8)
    for i in range(5): stack(-28+i*4.6,14,3.4,3.4,3.3,'brick',S['chimney'][0]-.5,S['brick'][1]-.5+i*.02,5,cours=.22)
    stack(66,16,3.5,8,3,'shingle',S['chimney'][0]-.3,S['roofing'][1],2,cours=.25)
    du=B('dumpster','green',**nc);tt=dict(t0=S['floor1'][0]-.6,dur=.5,tout=T['drive'][0]);x,y=66,-14
    du.box((x,y,.4),(x+7.6,y+22,.7),**tt)
    for q in((x,y,x+.25,y+22),(x+7.35,y,x+7.6,y+22),(x,y,x+7.6,y+.25),(x,y+21.75,x+7.6,y+22)):du.box((q[0],q[1],.4),(q[2],q[3],5.6),**tt)
    for i in range(12):du.box((x-.2,y+i*1.95,.4),(x+7.8,y+i*1.95+.25,5.5),**tt)
    ds=B('debris','spf',**nc)
    for i in range(60): p=np.array([x+r.uniform(1,6.5),y+r.uniform(1.5,20),r.uniform(3,5.6)]);d=np.array([r.uniform(-1,1),r.uniform(-1.4,1.4),r.uniform(-.25,.35)]);ds.beam(p-d,p+d,.3,.12,t0=S['walls1'][0]+i*.6,dur=.3,off=(0,0,3),tout=T['drive'][0])
    pj=B('porta','blueplastic',**nc);tj=dict(t0=S['dig'][0]-.8,dur=.4,tout=T['drive'][0]);pj.box((-31,-34,.2),(-27.2,-30.2,7.),**tj);B('porta2','white',**nc).prism([(-31.2,-34.2,7.),(-27.,-34.2,7.),(-27.,-30.,7.),(-31.2,-30.,7.)],(0,0,.5),**tj);B('porta2','white',**nc).box((-30.6,-34.06,.5),(-27.6,-34.,6.5),**tj)
    pp=B('tpole','stake',**nc);pp.box((72,-36,0),(72.4,-35.6,11),t0=at('site',.8),dur=.4,tout=T['drive'][0]);B('tpanel','panelgrey',**nc).box((71.7,-36.3,3.5),(72.7,-36,5.2),t0=at('site',.85),dur=.4,tout=T['drive'][0])
    # finished planting beds, path lights, mailbox
    ml=B('mailbox','black',**nc);ml.box((37.6,-53,0),(38,-52.6,3.6),t0=at('plant',.8),dur=.4);ml.box((37.3,-53.6,3.4),(38.3,-51.8,4.5),t0=at('plant',.82),dur=.4)
    for i in range(6):
        x,y=walkpt((i+.5)/6);x+=2.6 if i%2 else -2.6;ml.cyl((x,y,0),(x,y,1.5),.05,8,t0=at('plant',.6+.05*i),dur=.3);ml.cyl((x,y,1.5),(x,y,1.62),.28,14,r2=.05,t0=at('plant',.6+.05*i),dur=.3);B('lantern','lampwarm').cyl((x,y,1.32),(x,y,1.5),.1,10,t0=at('plant',.6+.05*i),dur=.3)
    # entry stoop : bluestone, 3 risers under 7.75in
    s=B('stoop','stone');
    for i in range(3): s.box((20.6-i*.6,-9.4-i*1.05,-.2),(27.4+i*.6,-6.15,FF1-.05-(i+1)*.52+.0),t0=at('plant',.02+.05*i),dur=.4,off=(0,0,3))
    s.box((20.4,-9.6,FF1-.65),(27.6,-6.1,FF1-.45),t0=at('plant',.18),dur=.4,off=(0,0,3))
def walkpt(f):   # front walk centreline, from drive to stoop
    P=[np.array(p,float) for p in((41,-22),(30,-24),(24,-22),(24,-11.5))];a=(1-f);v=a**3*P[0]+3*a*a*f*P[1]+3*a*f*f*P[2]+f**3*P[3];return v
def nat(x,y):
    d=max(0,max(-20-x,x-75,-40-y,y-50));return .9*math.sin(x*.021+1)*math.sin(y*.027)*min(1,d/40)*2.+min(1,max(0,(y-60)/160))*14
def trees():
    """instanced vegetation meshes: verts(x,y,z,nx,ny,nz,kind,phase)"""
    out={}
    def tree(seed,H,leaves,spread,lsize,depth=4,conif=False):
        r=np.random.default_rng(seed);V=[];F=[];tips=[]
        def tube(p,q,a,b,n):
            i0=len(V);d=q-p;d/=np.linalg.norm(d)+1e-9;u=np.cross(d,[.3,.9,.2]);u/=np.linalg.norm(u);w=np.cross(d,u)
            for pt,rad in((p,a),(q,b)):
                for k in range(n): c=math.cos(k*2*math.pi/n)*u+math.sin(k*2*math.pi/n)*w;V.append((*(pt+c*rad),*c,0,0))
            for k in range(n): F.append((i0+k,i0+(k+1)%n,i0+n+(k+1)%n));F.append((i0+k,i0+n+(k+1)%n,i0+n+k))
        def leaf(c,s,out_):
            n=r.normal(size=3)+out_*.6+np.array([0,0,.5]);n/=np.linalg.norm(n);u=np.cross(n,r.normal(size=3));u/=np.linalg.norm(u);w=np.cross(n,u);i0=len(V);ph=r.random();nn=out_*.75+n*.45;nn/=np.linalg.norm(nn)
            for a,b in((-1,0),(0,-.55),(1,0),(0,.55)): V.append((*(c+u*a*s+w*b*s),*nn,1,ph))
            F.append((i0,i0+1,i0+2));F.append((i0,i0+2,i0+3))
        if conif:
            tube(np.zeros(3),np.array([0,0,H*.97]),H*.018,.05,7);per=max(3,leaves//900);n=leaves
            for i in range(n):
                f=r.random()**.75;z=H*(.07+.92*(1-f)) if False else H*(1-.93*f);rad=(H-z)*.24*(1+.12*math.sin(z*2.6))*(.35+.65*r.random()**.5);a=r.random()*6.283;c=np.array([math.cos(a)*rad,math.sin(a)*rad,z-rad*.28]);leaf(c,lsize,np.array([math.cos(a),math.sin(a),.25]))
        else:
            def br(p,d,L,rad,k):
                q=p+d*L*.5+r.normal(size=3)*L*.05;e=q+(d+np.array([0,0,.12]))*L*.5;tube(p,q,rad,rad*.82,7 if k<2 else 5);tube(q,e,rad*.82,rad*.62,7 if k<2 else 5)
                if k>=depth-1: tips.append(e);tips.append(q)
                if k<depth:
                    for i in range(3 if k else 5):
                        a=r.random()*6.283 if k else i*1.256+r.random()*.6;sp=spread*(.75+.5*r.random());u=np.cross(d,[.31,.2,.93]);u/=np.linalg.norm(u);w=np.cross(d,u);nd=d*math.cos(sp)+(u*math.cos(a)+w*math.sin(a))*math.sin(sp);nd[2]+=.12;nd/=np.linalg.norm(nd);br(e if i or not k else q,nd,L*(.70+.16*r.random()),rad*.58,k+1)
            br(np.zeros(3),np.array([0,0,1.]),H*.30,H*.017,0)
            T=np.array(tips);c0=T.mean(0)
            for i in range(leaves):
                t=T[r.integers(len(T))]+r.normal(size=3)*H*.030;o=(t-c0)/np.linalg.norm(t-c0);leaf(t,lsize*(.7+.6*r.random()),o)
        return np.array(V,np.float32),np.array(F,np.uint32)
    out['oak']=tree(1,46,5200,.62,.62);out['maple']=tree(2,40,5200,.55,.58);out['spruce']=tree(5,52,4200,.5,.95,conif=True)
    out['oakL']=tree(1,46,900,.62,1.5,3);out['mapleL']=tree(2,40,900,.55,1.4,3);out['spruceL']=tree(5,52,800,.5,2.1,conif=True)
    # boxwood + hydrangea ball
    r=np.random.default_rng(9);V=[];F=[]
    for i in range(1100):
        d=r.normal(size=3);d[2]=abs(d[2])*.9;d/=np.linalg.norm(d);c=d*(1.35+r.random()*.18)*np.array([1,1,1.05]);n=r.normal(size=3);u=np.cross(d+n*.4,[.2,.3,.9]);u/=np.linalg.norm(u);w=np.cross(d,u);i0=len(V);ph=r.random()
        for a,b in((-1,0),(0,-.6),(1,0),(0,.6)):V.append((*(c+u*a*.13+w*b*.13+d*.04*a),*d,2,ph))
        F+= [(i0,i0+1,i0+2),(i0,i0+2,i0+3)]
    out['shrub']=(np.array(V,np.float32),np.array(F,np.uint32))
    V=[];F=[];bl=700
    for i in range(bl):
        x,y=r.random(2)*4;a=r.random()*6.283;h=.17+.14*r.random();w=.018;l=r.normal(size=2)*.07;i0=len(V);c,s=math.cos(a)*w,math.sin(a)*w;ph=r.random()
        for p in((x-c,y-s,0),(x+c,y+s,0),(x+l[0]*.5+c*.7,y+l[1]*.5+s*.7,h*.6),(x+l[0]*.5-c*.7,y+l[1]*.5-s*.7,h*.6),(x+l[0]*1.4,y+l[1]*1.4,h)):V.append((*p,-l[0]*2,-l[1]*2,1,3,ph))
        F+=[(i0,i0+1,i0+2),(i0,i0+2,i0+3),(i0+3,i0+2,i0+4)]
    out['grass']=(np.array(V,np.float32),np.array(F,np.uint32))
    return out
def instances(T,S):
    """name -> list of (x,y,z,yaw,scale,rnd,t0,tout)"""
    r=random.Random(11);I={k:[] for k in('oak','maple','spruce','oakL','mapleL','spruceL','shrub','grass')}
    def far(x,y): return not(-46<x<96 and -52<y<70)
    n=0
    while n<470:   # woods behind and to the sides, thinner across the street
        x,y=r.uniform(-230,290),r.uniform(-190,300)
        if not far(x,y) or -92<y<-46: continue
        if y<-92 and r.random()<.55: continue
        if y<-46 and abs(x-25)<150: continue
        d=max(-46-x,x-96,y-70,-46-y);near=d<38 and y>-46;k=r.choice(['oak','maple','maple','oak','spruce'])
        I[k+('' if near else 'L')].append((x,y,nat(x,y)-.3,r.random()*6.28,r.uniform(.75,1.25),r.random(),-1e6,1e6));n+=1
    n=0
    while n<170:   # understorey along the wood edge
        x,y=r.uniform(-75,125),r.uniform(-44,100);d=max(-46-x,x-96,y-70)
        if not 0<d<26: continue
        I['shrub'].append((x,y,nat(x,y)-.2,r.random()*6,r.uniform(1.4,3.4),r.random(),-1e6,1e6));n+=1
    for x,y,k,s in((-24,44,'oak',1.05),(76,40,'maple',1.),(-30,56,'maple',.8),(81,22,'oak',.85),(20,58,'maple',1.1),(50,60,'spruce',.9)): I[k].append((x,y,0,r.random()*6,s,r.random(),-1e6,1e6))   # protected trees that stay
    for i,(x,y,k,s) in enumerate(((8,12,'oak',.7),(30,22,'maple',.65),(52,14,'spruce',.6),(18,-8,'maple',.5),(46,34,'oak',.6),(-8,24,'spruce',.5),(60,-6,'maple',.45))): I[k].append((x,y,0,r.random()*6,s,r.random(),-1e6,at('site',.05+.05*i)))
    # new planting
    P=lambda f:at('plant',f)
    for i in range(9): I['shrub'].append((1.2 if i<2 else 4.6+ (i-2)*2.35,(-2.6 if i<2 else -6.6),.1,r.random()*6,r.uniform(.8,1.),r.random(),P(.25+.04*i),1e6))
    for i in range(5): I['shrub'].append((29.6+i*2.3,-2.6,.1,r.random()*6,r.uniform(.85,1.05),r.random(),P(.45+.04*i),1e6))
    for i in range(12): I['shrub'].append((-3.5-r.random(),13+i*1.6,.1,r.random()*6,r.uniform(.7,1.),r.random(),P(.5+.02*i),1e6))
    for i in range(16):
        x=5+i*.95 if i<8 else 28.6+(i-8)*1.35;I['shrub'].append((x,-8.6 if i<8 else -4.6,.05,r.random()*6,.42,r.random(),P(.6+.02*i),1e6))
    I['maple'].append((-23,-7,0,1.,.42,.93,P(.55),1e6));I['oak'].append((74,3,0,2.,.36,.4,P(.65),1e6));I['spruce'].append((-14,6,0,0,.26,.5,P(.6),1e6))
    for i in range(-14,34):
        for j in range(-16,24):
            x,y=i*4.-0,j*4.
            if -70<y<-56:continue
            I['grass'].append((x,y,0,0,1,r.random(),-1e6,1e6))
    return I
def equipment(T,S):
    # excavator digs west to east, dumping in a truck, then backfills
    a,b=S['dig'];N=10
    def path(t):
        f=np.clip((t-T['dig'][0])/(T['dig'][1]-T['dig'][0]),0,1);return (lerp(-2,52,f),36.,0,-math.pi/2) if False else (lerp(8,66,f),13.,0,math.pi)
    def cyc(t):
        c=1.15;p=((t-a)/c)%1.
        K=[(0,0,20,-6,-.4),(.22,0,13,-7.5,.9),(.38,0,14,3,1.5),(.58,-1.75,18,6.5,1.5),(.7,-1.75,19,6.5,-.7),(.95,0,21,1,-.6),(1,0,20,-6,-.4)]
        for u,v in zip(K[:-1],K[1:]):
            if u[0]<=p<=v[0]:
                f=float(smooth((p-u[0])/(v[0]-u[0])));return tuple(lerp(u[i],v[i],f) for i in range(1,5))
    excavator(path,cyc,a-.01,b-.01)
    truck(lambda t:(path(t)[0]+2.,31.5+0*t,0,0) if False else (path(t)[0]+3,33.,0,math.pi),a-.01,b-.01,'dump')
    a2,b2=S['backfill']
    def path2(t): f=(t-a2)/(b2-a2);return (-17.,lerp(28,-8,f),0,0.)
    def cyc2(t):
        p=((t-a2)/1.1)%1.;s=math.sin(p*2*math.pi);return (.9*s,15+4*math.cos(p*6.283),-1.5+3.5*abs(math.cos(p*math.pi)),.4+.9*math.sin(p*6.283))
    excavator(path2,cyc2,a2-.01,b2-.01)
    # concrete: pump truck plus mixer
    def rim(t,ph,z,per=4.):
        a,b=T[ph];f=np.clip((t-a)/(b-a),0,1);P=[(2,2),(12,-3.6),(30,0),(40,8),(40,28),(20,30),(0,28),(0,8)];n=len(P);u=((f*1.9)%1)*n;i=int(u)%n;w=u-int(u);p,q=P[i],P[(i+1)%n];return (lerp(p[0],q[0],w),lerp(p[1],q[1],w),z)
    for sh,ph,z in(('footings','footings',-6.),('fwalls','fwalls',2.)):
        a,b=S[sh];A=lerp(a,b,.38);E_=lerp(a,b,.74)
        def pt(t,A=A,E_=E_): d=max(0,1-(t-A)/.7)+max(0,(t-E_+.6)/.6);return (-18-d*55,-24.,0,0.)
        pump(pt,lambda t,ph=ph,z=z:rim(t,ph,z),A,E_)
        truck(lambda t,A=A,E_=E_:(-50-max(0,1-(t-A)/.7)*60-max(0,(t-E_+.6)/.6)*60,-24.,0,math.pi),A,E_,'mixer')
    a,b=S['slab'];A,E_=lerp(a,b,.6),b-.01
    def pt(t): d=max(0,1-(t-A)/.7);return (-18-d*55,-24.,0,0.)
    pump(pt,lambda t:(lerp(3,37,np.clip((t-A)/(E_-A),0,1)),15+10*math.sin(t*5),-6.),A,E_)
    truck(lambda t:(-50-max(0,1-(t-A)/.7)*60,-24.,0,math.pi),A,E_,'mixer')
    a,b=T['garslab'];truck(lambda t:(51,-24.5-max(0,1-(t-a+.5)/.7)*50,0,-math.pi/2),a-.5,b+.05,'mixer')
    # telehandler set steel / lumber
    def tele(sh,f0,f1,path,z0,z1,load):
        a,b=S[sh];A,E_=lerp(a,b,f0),lerp(a,b,f1);act=lambda t:A<=t<=E_
        base=lambda t:(MT(*path)@MR('z',path_a)) if act(t) else HID
        path_a=0. if sh!='x' else 0
        ext=lambda t:.5-.5*math.cos((t-A)*3.6);g=grp(base);y=GB('tb','yellow',g);bev(y,(-8,-3.4,2.),(8,3.4,4.8),.3);
        for x in(-5.6,5.6):
            for s in(-3.6,3.6):wheel(g,x,s,2.1,2.1,1.3)
        GB('cg','carglass',g).box((-3,-3.3,4.8),(1.6,-.9,8.4))
        for x,yy in((-3.1,-3.4),(-3.1,-1.),(1.5,-3.4),(1.5,-1.)):y.box((x,yy,4.8),(x+.2,yy+.2,8.5))
        y.box((-3.2,-3.5,8.4),(1.8,-.8,8.7))
        an=lambda t:lerp(.15,1.0,ext(t));bm=lambda t:base(t)@MT(-6,1.2,6.4)@MR('y',-an(t));g1=grp(bm);GB('tb','yellow',g1).box((0,-.7,-.8),(17,.7,.8))
        s2=lambda t:bm(t)@MT(8+10*ext(t),0,0);g2=grp(s2);GB('tb2','galv',g2).box((0,-.5,-.6),(13,.5,.6));s3=lambda t:s2(t)@MT(13,0,0)@MR('y',an(t));g3=grp(s3);GB('fk','black',g3).box((0,-2.4,-1.4),(.4,2.4,2.));
        for s in(-1.4,1.):GB('fk','black',g3).box((.3,s,-1.4),(4.4,s+.4,-1.2))
        for i in range(8):
            for j in range(9):GB('ld',load,g3).box((.5+j*.45,-5,-1.2+i*.14),(.5+j*.45+.42,5,-1.07+i*.14))
    tele('floor2',.0,.55,(-19,8.,0),0,0,'spf');tele('roof',.1,.6,(-20,10.,0),0,0,'spf');tele('sheath',.0,.6,(-20,20.,0),0,0,'osb')
def export_groups(total,fps=48):
    n=int(total*fps)+2;out=np.zeros((len(G)+1,n,12),np.float32);out[0,:]=np.eye(4)[:3].ravel()
    for g,f in G.items():
        prev=None
        for i in range(n):
            out[g,i]=f(i/fps)[:3].ravel()
    return out
