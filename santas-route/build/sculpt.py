# Sculpts the reindeer and the sleigh from distance fields and writes page/models.bin
# vertex, 12 bytes: pos i16x3 (1/8192 of 4 m), material u8, leg u8 | normal i8x3, shade u8
import numpy as np,struct,sys,json
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
V=lambda*a:np.array(a,float)
def cap(p,a,b,r1,r2=None):
    r2=r1 if r2 is None else r2;a,b=V(*a),V(*b);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r1+(r2-r1)*t)
def ell(p,c,r,rot=0):
    q=p-V(*c);
    if rot:c_,s_=np.cos(rot),np.sin(rot);q=np.stack([q[...,0],q[...,1]*c_-q[...,2]*s_,q[...,1]*s_+q[...,2]*c_],-1)
    r=V(*r);k=np.linalg.norm(q/r,axis=-1);g=np.linalg.norm(q/(r*r),axis=-1)+1e-9;return k*(k-1)/g
def box(p,c,h,r=.0,ry=0,rx=0):
    q=p-V(*c)
    if ry:c_,s_=np.cos(ry),np.sin(ry);q=np.stack([q[...,0]*c_-q[...,2]*s_,q[...,1],q[...,0]*s_+q[...,2]*c_],-1)
    if rx:c_,s_=np.cos(rx),np.sin(rx);q=np.stack([q[...,0],q[...,1]*c_-q[...,2]*s_,q[...,1]*s_+q[...,2]*c_],-1)
    d=np.abs(q)-V(*h)+r;return np.linalg.norm(np.maximum(d,0),axis=-1)+np.minimum(d.max(-1),0)-r
def sm(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def U(*d):
    o=d[0]
    for x in d[1:]:o=np.minimum(o,x)
    return o
def tube(p,pts,r):
    o=None;n=len(pts);rs=r if hasattr(r,'__len__') else [r]*n
    for i in range(n-1):d=cap(p,pts[i],pts[i+1],rs[i],rs[i+1]);o=d if o is None else np.minimum(o,d)
    return o
def mx(f):return lambda p:f(np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1))
def spline(P,n=8):
    P=[V(*x) for x in P];Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]];o=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]
        for t in np.linspace(0,1,n,endpoint=False):o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[P[-1]]
allsd=[]
def mesh(f,lo,hi,h,mat,leg=0):
    h*=HS;lo,hi=V(*lo),V(*hi);n=np.ceil((hi-lo)/h).astype(int)+1;g=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).astype(np.float32)
    s=f(g);v,t,_,_=marching_cubes(s,0);v=v*h+lo;e=h*.6;N=np.stack([f(v+V(*(e*(i==j) for j in range(3))))-f(v-V(*(e*(i==j) for j in range(3)))) for i in range(3)],-1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    return dict(v=v,n=N,t=t.copy(),m=np.full(len(v),mat),l=leg if hasattr(leg,'__len__') else np.full(len(v),leg),f=f)
HS=float(sys.argv[2]) if len(sys.argv)>2 else 1
def pack(parts):
    v=np.concatenate([p['v'] for p in parts]);n=np.concatenate([p['n'] for p in parts]);m=np.concatenate([p['m'] for p in parts]);l=np.concatenate([p['l'] for p in parts]);o=0;T=[]
    for p in parts:T.append(p['t']+o);o+=len(p['v'])
    t=np.concatenate(T);fs=[p['f'] for p in parts]
    ao=np.zeros(len(v))
    for k,d in enumerate([.03,.07,.14,.26]):
        q=v+n*d;s=np.full(len(v),9.)
        for f in fs:s=np.minimum(s,f(q))
        ao+=np.clip((d-s)/d,0,1)*.62**k
    ao=np.clip(1-ao/1.9,0,1)
    a=np.zeros(len(v),dtype=[('p','<i2',3),('m','u1'),('l','u1'),('n','i1',3),('a','u1')]);a['p']=np.round(v*8192/4*1).astype(int);a['m']=m;a['l']=l;a['n']=np.round(n*127).astype(int);a['a']=np.round(ao*255).astype(int)
    print(len(v),'verts',len(t),'tris',v.min(0).round(2),v.max(0).round(2));return a.tobytes(),t.astype('<u4').tobytes(),len(v),len(t)*3
FUR,DARK,ANT,RED,GOLD,WHITE,SKIN,SACK,BLACK,GREEN,GLOW,WOOD,CREAM,BLUE=range(14)
def reindeer():
    P=[]
    def body(p):
        d=ell(p,(0,1.02,-.02),(.235,.27,.60),.05);d=sm(d,ell(p,(0,1.0,.40),(.215,.29,.27)),.12);d=sm(d,ell(p,(0,1.06,-.48),(.21,.24,.25)),.12)
        d=sm(d,cap(p,(0,1.12,.52),(0,1.50,.86),.165,.105),.12);d=sm(d,ell(p,(0,1.60,.98),(.095,.105,.165),.35),.06);d=sm(d,cap(p,(0,1.57,1.05),(0,1.485,1.26),.072,.052),.05)
        a=np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1);d=sm(d,ell(a,(.155,1.66,.90),(.085,.030,.045)),.03)
        d=sm(d,ell(a,(.12,.98,-.50),(.12,.21,.19)),.07);return sm(d,ell(a,(.12,.96,.42),(.105,.2,.15)),.07)
    P.append(mesh(body,(-.42,.55,-.95),(.42,1.95,1.45),.026,FUR))
    P.append(mesh(lambda p:sm(ell(p,(0,1.20,.66),(.13,.26,.13),-.5),ell(p,(0,1.08,.70),(.09,.17,.08)),.05),(-.3,.8,.4),(.3,1.6,1.0),.024,CREAM))
    P.append(mesh(lambda p:ell(p,(0,1.15,-.74),(.065,.115,.075),-.5),(-.2,.9,-.95),(.2,1.4,-.5),.02,CREAM))
    P.append(mesh(lambda p:ell(p,(0,1.492,1.30),(.042,.036,.036)),(-.1,1.4,1.2),(.1,1.6,1.4),.011,DARK))
    P.append(mesh(mx(lambda p:ell(p,(.079,1.635,1.045),(.018,.022,.022))),(-.13,1.55,.98),(.13,1.7,1.1),.009,DARK))
    def ant(p):
        q=np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1);m=spline([(.045,1.70,.93),(.13,1.86,.80),(.27,2.05,.70),(.33,2.27,.78),(.27,2.46,.96)],5);r=np.linspace(.026,.013,len(m));d=tube(q,m,r)
        for a,b in[((.10,1.80,.84),(.10,1.90,1.06)),((.22,1.98,.735),(.34,2.12,.56)),((.325,2.2,.75),(.44,2.38,.70)),((.32,2.34,.84),(.40,2.52,.94)),((.10,1.90,1.06),(.05,1.98,1.14))]:d=sm(d,cap(q,a,b,.018,.010),.02)
        return d
    P.append(mesh(ant,(-.52,1.62,.45),(.52,2.62,1.25),.0135,ANT))
    # harness
    def strap(p):
        b=body(p);z=np.abs(p[...,2]-.18)-.035;c=np.abs((p[...,2]-.60)*.75+(p[...,1]-1.18)*.65)-.035;return np.minimum(np.maximum(np.abs(b)-.018,z),np.maximum(np.abs(b)-.018,np.maximum(c,.7-p[...,1])))
    P.append(mesh(strap,(-.4,.6,.0),(.4,1.75,.95),.0145,RED))
    bl=[(.24*np.sin(a),1.03+.29*np.cos(a),.19) for a in np.linspace(-1.9,1.9,8)]+[(x,1.02+abs(x)*1.0,.80-abs(x)*.75) for x in(-.13,-.045,.045,.13)]
    P.append(mesh(lambda p:U(*[np.linalg.norm(p-V(*c),axis=-1)-.034 for c in bl]),(-.4,.6,.05),(.4,1.5,.95),.0135,GOLD))
    # legs: 1 front left, 2 front right, 3 back left, 4 back right
    for i,(x,z,back) in enumerate([(-.125,.44,0),(.125,.44,0),(-.13,-.52,1),(.13,-.52,1)]):
        if back:f=lambda p,x=x,z=z:sm(cap(p,(x,1.0,z),(x,.60,z+.05),.125,.058),cap(p,(x,.60,z+.05),(x,.10,z-.02),.050,.034),.05);kn=.60
        else:f=lambda p,x=x,z=z:sm(cap(p,(x,.98,z),(x,.56,z),.10,.052),cap(p,(x,.56,z),(x,.10,z),.046,.033),.04)
        P.append(mesh(f,(x-.17,.0,z-.22),(x+.17,1.2,z+.25),.021,FUR,i+1))
        P.append(mesh(lambda p,x=x,z=z,b=back:cap(p,(x,.10,z-.02*b),(x,.035,z+.02-.02*b),.040,.050),(x-.12,-.05,z-.15),(x+.12,.2,z+.15),.017,DARK,i+1))
    return P
def sleigh():
    P=[]
    # side outline of the body, z forward / y up
    top=spline([(-1.28,1.72),(-1.22,1.62),(-1.05,1.42),(-.80,1.24),(-.45,1.08),(0,.98),(.45,.98),(.78,1.10),(1.02,1.32),(1.18,1.52)],8);bot=spline([(1.20,1.50),(1.16,1.18),(1.0,.86),(.70,.62),(.2,.52),(-.5,.52),(-1.0,.60),(-1.28,.86),(-1.40,1.25),(-1.34,1.70)],8)
    poly=np.array([(a[0],a[1]) for a in top+bot])
    def side(z,y):
        d=np.full(z.shape,1e9);s=np.ones(z.shape);n=len(poly)
        for i in range(n):
            a,b=poly[i],poly[i-1];ex,ey=b-a;wx,wy=z-a[0],y-a[1];t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12),0,1);d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2);c1=y>=a[1];c2=y<b[1];c3=ex*wy>ey*wx;s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
        return s*np.sqrt(d)
    W=lambda y:.56+.13*np.clip((y-.5)/1.0,0,1)
    def shell(p):
        x=np.abs(p[...,0]);d=side(p[...,2],p[...,1]);w=W(p[...,1]);o=np.maximum(d,x-w);inn=np.maximum(np.maximum(-(p[...,1]-.62),x-w+.055),np.abs(p[...,2]+.02)-1.06-.12*(p[...,1]-.6));inn=np.maximum(inn,d-.6);return np.maximum(o,-inn)*.8
    P.append(mesh(shell,(-.78,.42,-1.5),(.78,1.85,1.32),.026,RED))
    rim=[(W(a[1]),a[1]+.008,a[0]) for a in top];P.append(mesh(mx(lambda p:tube(p,rim,.030)),(-.78,.9,-1.4),(.78,1.85,1.32),.021,GOLD))
    curl=lambda c,r,a0,a1,z0,x:[(x,c[1]+r*(1-.62*t)*np.sin(a0+(a1-a0)*t),c[0]+r*(1-.62*t)*np.cos(a0+(a1-a0)*t)) for t in np.linspace(0,1,14)]
    sc=curl((.18,.80),.17,0,7.5,0,.655)+[] ;sc2=curl((-.45,.80),.17,3.14,-4.4,0,.655);sc3=curl((-.98,1.02),.20,0,7.5,0,.665)
    P.append(mesh(mx(lambda p:U(tube(p,sc,.017),tube(p,sc2,.017),tube(p,sc3,.018))),(-.75,.55,-1.3),(.75,1.3,.5),.0155,GOLD))
    ru=spline([(.50,.13,-1.55),(.50,.10,-1.1),(.50,.10,0),(.50,.10,.9),(.50,.17,1.35),(.50,.42,1.68),(.50,.72,1.70),(.50,.88,1.50),(.50,.80,1.34),(.50,.70,1.40)],6)
    P.append(mesh(mx(lambda p:U(tube(p,ru,.034))),(-.62,-.0,-1.65),(.62,1.0,1.85),.022,GOLD))
    star=lambda p:np.maximum(np.minimum.reduce([ell(p,(.0,1.02,-1.395-.0),(.045+.21*(k%2==0),.045+.21*(k%2==1),.045)) for k in range(2)]+[cap(p,(-.10,.92,-1.385),(.10,1.12,-1.40),.022),cap(p,(.10,.92,-1.385),(-.10,1.12,-1.40),.022)]),-9)
    P.append(mesh(star,(-.32,.72,-1.48),(.32,1.32,-1.30),.0135,GOLD));bk=[(W(1.70),1.70,-1.335),(W(1.25),1.25,-1.405),(W(.88),.88,-1.30),(W(.62),.62,-1.03),(0,.62,-1.03)]
    P.append(mesh(mx(lambda p:U(tube(p,spline(bk[:4],5),.022),tube(p,[(0,1.715,-1.31),(W(1.7),1.715,-1.31)],.032),tube(p,bk[3:],.020))),(-.78,.5,-1.5),(.78,1.8,-.95),.019,GOLD))
    st=lambda p:U(cap(p,(.50,.10,-.85),(.46,.58,-.70),.026),cap(p,(.50,.10,-.45),(.46,.56,-.60),.026),cap(p,(.50,.10,.35),(.46,.56,.50),.026),cap(p,(.50,.10,.78),(.46,.62,.62),.026));P.append(mesh(mx(st),(-.62,.0,-1.0),(.62,.75,.95),.020,GOLD))
    P.append(mesh(lambda p:U(box(p,(0,.92,.02),(.50,.07,.24),.05),box(p,(0,1.20,-.22),(.50,.30,.06),.05,0,.12)),(-.6,.75,-.45),(.6,1.6,.4),.024,WOOD))
    # sack
    def sack(p):
        d=ell(p,(0,1.42,-.78),(.56,.62,.46));d=sm(d,ell(p,(.05,1.85,-.74),(.42,.40,.36)),.2);d=sm(d,cap(p,(.08,2.1,-.72),(.13,2.36,-.70),.20,.10),.14);d=sm(d,ell(p,(.16,2.46,-.68),(.19,.09,.17)),.05);a=np.arctan2(p[...,2]+.74,p[...,0]-.08)
        return d+.020*np.sin(a*9+p[...,1]*5)*np.clip((p[...,1]-1.3)/1.0,0,1)+.012*np.sin(p[...,0]*13+p[...,1]*9)
    P.append(mesh(sack,(-.72,.8,-1.35),(.72,2.65,-.2),.030,SACK));P.append(mesh(lambda p:np.maximum(np.abs(np.linalg.norm((p-V(.115,0,-.705))[...,[0,2]],axis=-1)-.135)-.03,np.abs(p[...,1]-2.27)-.028),(-.12,2.2,-.95),(.35,2.35,-.45),.0135,GOLD))
    gf=[((-.40,1.86,-.62),.17,.4,.2,GREEN),((.44,1.78,-.95),.15,-.5,.3,BLUE),((-.36,1.74,-1.12),.14,.9,.1,WHITE),((.47,1.66,-.55),.13,.3,-.3,RED)]
    for c,s,ry,rx,m in gf:
        P.append(mesh(lambda p:box(p,c,(s,s,s),.015,ry,rx),V(*c)-s*1.8,V(*c)+s*1.8,.022,m));rm=GOLD if m!=WHITE else RED
        P.append(mesh(lambda p:U(box(p,c,(s*1.03,s*1.03,s*.16),.004,ry,rx),box(p,c,(s*.16,s*1.03,s*1.03),.004,ry,rx),ell(p,(c[0]-.045,c[1]+s*1.12,c[2]),(.06,.04,.03)),ell(p,(c[0]+.045,c[1]+s*1.12,c[2]),(.06,.04,.03))),V(*c)-s*1.9,V(*c)+s*1.9,.0165,rm))
    # Santa, on the bench, facing forward
    coat=lambda p:sm(sm(ell(p,(0,1.34,.06),(.36,.40,.33)),ell(p,(0,1.62,.04),(.31,.24,.25)),.12),mx(lambda q:cap(q,(.30,1.66,.05),(.40,1.42,.28),.115,.10))(p),.07)
    coat2=lambda p:sm(coat(p),mx(lambda q:cap(q,(.40,1.42,.28),(.20,1.40,.58),.10,.085))(p),.05)
    P.append(mesh(coat2,(-.58,.85,-.36),(.58,1.95,.75),.024,RED));legs=mx(lambda p:cap(p,(.17,1.05,.2),(.20,1.02,.55),.13,.11));P.append(mesh(legs,(-.36,.85,.0),(.36,1.25,.72),.026,RED))
    P.append(mesh(mx(lambda p:U(cap(p,(.20,1.0,.60),(.20,.72,.66),.105,.10),cap(p,(.20,.72,.66),(.20,.70,.80),.09,.085))),(-.36,.55,.45),(.36,1.15,.95),.024,BLACK))
    P.append(mesh(lambda p:np.maximum(np.abs(coat(p))-.022,np.abs(p[...,1]-1.27)-.045),(-.45,1.15,-.36),(.45,1.4,.5),.018,BLACK));P.append(mesh(lambda p:np.maximum(box(p,(0,1.27,.40),(.075,.065,.03),.01),-box(p,(0,1.27,.42),(.045,.036,.06))),(-.12,1.15,.3),(.12,1.4,.5),.012,GOLD))
    P.append(mesh(mx(lambda p:cap(p,(.225,1.405,.545),(.205,1.40,.575),.112,.105)),(-.38,1.25,.4),(.38,1.55,.72),.019,WHITE));P.append(mesh(mx(lambda p:sm(ell(p,(.18,1.40,.66),(.075,.07,.085)),ell(p,(.13,1.44,.66),(.03,.05,.04)),.03)),(-.3,1.28,.5),(.3,1.55,.8),.017,BLACK))
    P.append(mesh(lambda p:sm(ell(p,(0,1.98,.10),(.165,.19,.175)),ell(p,(0,1.97,.285),(.036,.034,.04)),.02),(-.24,1.7,-.12),(.24,2.25,.38),.019,SKIN))
    P.append(mesh(mx(lambda p:ell(p,(.062,2.02,.257),(.016,.02,.014))),(-.1,1.98,.22),(.1,2.06,.29),.008,DARK))
    def beard(p):
        d=sm(ell(p,(0,1.80,.21),(.17,.20,.115)),ell(p,(0,1.66,.25),(.11,.17,.085)),.07);q=np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1);d=sm(d,ell(q,(.14,1.93,.12),(.055,.13,.11)),.05);d=sm(d,ell(q,(.065,1.915,.275),(.075,.032,.04)),.02);d=np.maximum(d,-ell(p,(0,2.0,.30),(.10,.075,.12)))
        return d+.010*np.sin(p[...,0]*52+np.sin(p[...,1]*22)*1.5)*np.clip((1.95-p[...,1])*6,0,1)
    P.append(mesh(beard,(-.26,1.42,-.05),(.26,2.12,.42),.0165,WHITE));P.append(mesh(lambda p:ell(p,(0,1.96,-.02),(.17,.16,.13)),(-.25,1.75,-.2),(.25,2.2,.15),.022,WHITE))
    def fur(p):q=p-V(0,2.105,.085);r=np.hypot(q[...,0],q[...,2]*.96);return np.hypot(r-.170,q[...,1])-.052+.007*np.sin(p[...,0]*70)*np.sin(p[...,2]*70)
    P.append(mesh(fur,(-.27,2.02,-.18),(.27,2.19,.35),.0165,WHITE));hat=spline([(0,2.12,.07),(0,2.28,.03),(.02,2.42,-.07),(.05,2.44,-.22),(.07,2.34,-.34)],5);P.append(mesh(lambda p:tube(p,hat,np.linspace(.175,.045,len(hat))),(-.24,1.98,-.46),(.24,2.62,.32),.021,RED));P.append(mesh(lambda p:np.linalg.norm(p-V(.075,2.27,-.38),axis=-1)-.075+.005*np.sin(p[...,0]*90)*np.sin(p[...,1]*90),(-.03,2.15,-.5),(.2,2.4,-.26),.0145,WHITE))
    co=lambda p:np.hypot(np.hypot(p[...,0],p[...,2]-.05)-.20,p[...,1]-1.80)-.05;P.append(mesh(co,(-.28,1.72,-.24),(.28,1.88,.34),.019,WHITE))
    # lanterns on the front
    P.append(mesh(mx(lambda p:U(box(p,(.66,1.62,1.10),(.055,.012,.055)),box(p,(.66,1.42,1.10),(.055,.012,.055)),*[cap(p,(.66+a,1.42,1.10+b),(.66+a,1.62,1.10+b),.008) for a in(-.045,.045) for b in(-.045,.045)],cap(p,(.66,1.63,1.10),(.66,1.70,1.10),.012),cap(p,(.62,1.33,1.06),(.66,1.42,1.10),.014))),(-.75,1.28,1.0),(.75,1.75,1.2),.0105,GOLD))
    P.append(mesh(mx(lambda p:ell(p,(.66,1.51,1.10),(.034,.055,.034))),(-.72,1.43,1.04),(.72,1.59,1.16),.012,GLOW));return P
def nose():return[mesh(lambda p:np.linalg.norm(p-V(0,1.497,1.325),axis=-1)-.062,(-.1,1.4,1.22),(.1,1.6,1.42),.013,GLOW)]
def gift():
    b=.5;return[mesh(lambda p:box(p,(0,0,0),(b,b,b),.04),(-.7,-.7,-.7),(.7,.7,.7),.11,RED),mesh(lambda p:U(box(p,(0,0,0),(.52,.52,.09),.01),box(p,(0,0,0),(.09,.52,.52),.01),ell(p,(-.17,.60,0),(.2,.13,.09)),ell(p,(.17,.60,0),(.2,.13,.09))),(-.7,-.7,-.7),(.7,.85,.7),.062,GOLD)]
out=b'';hd=[]
for n,f in(('deer',reindeer),('sleigh',sleigh),('nose',nose),('gift',gift)):a,t,nv,ni=pack(f());hd.append((nv,ni));out+=a+t
open(sys.argv[1],'wb').write(struct.pack('<8I',*[x for h in hd for x in h])+out);print(len(out)/1e6,'MB')
