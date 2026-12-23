from house import *
c1=ZP1-.042;c2=ZP2-.042
def rooms():
    e=.46
    return [ # name,x0,x1,y0,y1,z0,zc,paint,sides,floor
     ('living',e,18.21,e,15,FF1,ZP1,'paintwarm','WENS','oak'),('bay1',4.46,19.54,-3.54,e,FF1,ZP1,'paintwarm','WES','oak'),('foyer',18.5,25.71,e,15,FF1,ZP1,'paintwarm','WEN','oak'),('kitchen',26,40-e,e,15,FF1,ZP1,'white','WENS','oak'),
     ('dining',e,13.71,15.29,30-e,FF1,ZP1,'paintgreen','WENS','oak'),('family',14,28.71,15.29,30-e,FF1,ZP1,'paintwarm','WENS','oak'),('powder',29,40-e,15.29,22,FF1,ZP1,'paintblue','WENS','tile'),('mud',29,40-e,22.29,30-e,FF1,ZP1,'white','WENS','tile'),
     ('primary',e,18.0,e,15,FF2,ZP2,'paintblue','WENS','oak'),('bay2',4.46,19.54,-3.54,e,FF2,ZP2,'paintblue','WES','oak'),('landing',18.3,22.0,e,15,FF2,ZP2,'paintwarm','WES','oak'),('bath',22.3,29.21,e,15,FF2,ZP2,'white','WENS','tile'),('bed2',29.5,40-e,e,15,FF2,ZP2,'paintgreen','WENS','oak'),
     ('hall',e,40-e,15.29,18.5,FF2,ZP2,'paintwarm','WENS','oak'),('bed3',e,13.71,18.79,30-e,FF2,ZP2,'paintwarm','WENS','oak'),('pbath',14,25.71,18.79,30-e,FF2,ZP2,'white','WENS','tile'),('bed4',26,40-e,18.79,30-e,FF2,ZP2,'paintblue','WENS','oak')]
def allops(W):
    L=[]
    for w in list(W.values())+[Wall(n,p,q,FF1,H1,o,th=TI,ext=False) for n,p,q,o in INT1]+[Wall(n,p,q,FF2,H2,o,th=TI,ext=False) for n,p,q,o in INT2]:
        for o in w.ops:
            a,b=w.P(o[0],0,0),w.P(o[1],0,0);ax=0 if abs(w.d[0])>.5 else 1
            L.append((ax,a[1-ax],min(a[ax],b[ax]),max(a[ax],b[ax]),o[2],o[3]))
    L.append((0,15,18.6,21.95,FF1,ZP1));L.append((0,15,18.4,22.2,FF2,ZP2))
    L.append((0,0,4.46,19.54,FF1,ZP1));L.append((0,0,4.46,19.54,FF2,ZP2))
    return L
def lining(W):
    AO=allops(W);gy=B('gyp','gyp');mu=B('mud','mud')
    for ri,(nm,x0,x1,y0,y1,z0,zc,col,sides,fl) in enumerate(rooms()):
        f=(ri%7)/7*.45+(0 if z0<5 else .12);h=zc-z0
        S={'W':((x0,y0),(x0,y1),(1,0)),'E':((x1,y0),(x1,y1),(-1,0)),'N':((x0,y1),(x1,y1),(0,-1)),'S':((x0,y0),(x1,y0),(0,1))}
        for sd in sides:
            p,q,inn=S[sd];ax=0 if sd in 'NS' else 1;L=q[ax]-p[ax];pos=p[1-ax];inn=np.array([*inn,0.])
            ops=[(o[2]-p[ax],o[4],o[3]-p[ax],o[5]) for o in AO if o[0]==ax and abs(o[1]-pos)<.62 and o[5]>z0 and o[4]<zc]
            def sheet(b,r,w0,w1,**k):
                a=np.array([0,0,r[1]],float);c=np.array([0,0,r[3]],float);a[ax]=p[ax]+r[0];c[ax]=p[ax]+r[2];a[1-ax]=c[1-ax]=pos
                b.box(a+inn*w0,c+inn*w1,**k)
            z=z0;row=0
            while z<zc-.05:
                ze=min(z+4.02 if h<8.5 else z+4.56,zc-.04);u=-(6 if row%2 else 0)
                while u<L:
                    for r in minus((max(u,0),z,min(u+12,L),ze),ops): sheet(gy,(r[0]+.004,r[1]+.004,r[2]-.004,r[3]-.004),0,.042,t0=at('drywall',.15+f+.12*row+.03*rnd.random()),dur=.35,off=tuple(inn*2.5))
                    if u>0:
                        for r in minus((u-.25,z,u+.25,ze),ops): sheet(mu,r,.042,.0435,t0=at('drywall',.72+.2*rnd.random()),dur=.35,style='grow',off=(0,0,1),pivot=(p[0],p[1],z))
                    u+=12
                if row:
                    for r in minus((0,z-.3,L,z+.3),ops): sheet(mu,r,.042,.0435,t0=at('drywall',.7+.15*rnd.random()),dur=.4,style='grow',off=tuple(np.eye(3)[ax]),pivot=(p[0],p[1],0))
                z=ze+.0;row+=1
                if ze>=zc-.05:break
            for r in minus((0,z0,L,zc-.042),ops):
                n=max(1,int((r[2]-r[0])/2))
                for i in range(n): sheet(B('paint_'+col,'paintwhite' if col=='white' else col),(r[0]+(r[2]-r[0])*i/n,r[1],r[0]+(r[2]-r[0])*(i+1)/n,r[3]),.042,.046,t0=at('paint',.1+.6*(ri%7)/7+.25*i/n),dur=.5,style='grow',off=(0,0,1),pivot=(0,0,z0))
            # base + crown
            tr=B('trimw','white')
            for r in minus((0,z0,L,z0+.5),[(o[0]-.3,z0-1,o[2]+.3,o[3]) for o in ops if o[1]<z0+.4]): sheet(tr,r,.046,.1,t0=at('trim',.35+.5*rnd.random()),dur=.3,off=tuple(inn))
            sheet(tr,(0,zc-.4,L,zc-.045),.046,.17,t0=at('trim',.2+.4*rnd.random()),dur=.3,off=(0,0,-1.5))
            for o in ops:   # door casing
                if o[1]<z0+.2 and o[2]-o[0]<4:
                    for r in ((o[0]-.33,z0,o[0],o[3]+.33),(o[2],z0,o[2]+.33,o[3]+.33),(o[0]-.33,o[3],o[2]+.33,o[3]+.36)): sheet(tr,r,.044,.12,t0=at('trim',.1+.3*rnd.random()),dur=.3,off=tuple(inn))
        # ceiling
        hole=(18.5,4.0,22.3,15.3) if nm=='foyer' else None
        yy=y0;row=0
        while yy<y1-.01:
            xx=x0-(6 if row%2 else 0);ye=min(yy+4,y1)
            while xx<x1:
                for r in minus((max(xx,x0),yy,min(xx+12,x1),ye),[hole] if hole else []): gy.box((r[0]+.004,r[1]+.004,zc-.042),(r[2]-.004,r[3]-.004,zc),t0=(at('insul',.60+.10*f+.01*row) if z0>8 else at('drywall',f*.6+.02*row)),dur=.35,off=(0,0,-2.5))
                xx+=12
            yy+=4;row+=1
        for r in minus((x0,y0,x1,y1),[hole] if hole else []): B('paint_white','paintwhite').box((r[0],r[1],zc-.045),(r[2],r[3],zc-.042),t0=at('paint',.05+.2*(ri%7)/7),dur=.6,style='grow',off=(1,0,0),pivot=(r[0],0,0))
        # floors
        hole=STAIR if nm in('landing','foyer') and z0>5 else None
        if fl=='oak':
            b=B('oak','oakfloor');w=5/12.;n=int((y1-y0)/w)+1
            for i in range(n):
                x=x0-rnd.random()*3;ya=y0+i*w;yb=min(ya+w-.006,y1)
                if ya>=y1-.02:continue
                while x<x1:
                    l=rnd.uniform(2.5,7);
                    for r in minus((max(x,x0),ya,min(x+l-.006,x1),yb),[hole] if hole else []):
                        if r[2]-r[0]>.05:b.box((r[0],r[1],z0),(r[2],r[3],z0+.0625),t0=at('floors',.05+.6*(1-i/n)+.1*(x-x0)/20),dur=.22,off=(0,-1.5,.3))
                    x+=l
        else:
            b=B('tilefl','tilef');s_=1.
            for i in range(int((x1-x0)/s_)+1):
                for j in range(int((y1-y0)/s_)+1):
                    a=(x0+i*s_,y0+j*s_);c=(min(a[0]+s_-.02,x1),min(a[1]+s_-.02,y1))
                    if c[0]>a[0]+.05 and c[1]>a[1]+.05:b.box((*a,z0),(*c,z0+.05),t0=at('floors',.02+.5*(i+j)/22),dur=.2,off=(0,0,1))
            B('grout','mortar').box((x0,y0,z0),(x1,y1,z0+.04),t0=at('floors',.0),dur=.5)
def mep():
    # HVAC
    d=B('ducts','duct');ap=B('appliance','panelgrey');fx=B('flex','flex',smooth_=True);F=lambda f:dict(t0=at('hvac',f),dur=.5)
    ap.box((19,18.5,-6.6),(21,21,-1.6),**F(0));d.box((19.1,18.6,-1.6),(20.9,20.9,-.9),**F(.1));B('ironwork','black').box((19.2,18.45,-5.5),(20.8,18.5,-3.),**F(.1))
    zt=Z_SILL-.95
    for i in range(7): d.box((3+i*5,17.2,zt-.75),(3+i*5+4.96,18.8,zt+.05),t0=at('hvac',.12+.3*i/7),dur=.4,off=(0,0,-2))
    for i,x in enumerate((3.1,9.8,28.4,36.4)):   # stack risers in the bearing wall to upstairs
        d.box((x,15.03,zt),(x+.9,15.27,FF2+.9),t0=at('hvac',.42+.06*i),dur=.7,style='grow',off=(0,0,1),pivot=(x,15,zt));d.box((x,15.03,zt-.3),(x+.9,17.3,zt+.0),t0=at('hvac',.4+.06*i),dur=.3)
    for i,(x,y) in enumerate(((2.5,2),(8,-2),(15,-2),(30,2),(37,2),(6,28),(21,28),(35,28))):
        fx.path([(x+.3,17 if y<15 else 19,zt-.3),(x+.3,(y+(17 if y<15 else 19))/2,zt-.05),(x+.3,y,zt-.0)],.27,12,t0=at('hvac',.6+.04*i),dur=.5);d.box((x-.2,y-.2,zt-.1),(x+.8,y+.2,FF1+.02),t0=at('hvac',.7+.03*i),dur=.3)
    for x in (12.6,): d.box((x,15.0,FF1+7),(x+2,15.3,ZP1),**F(.8))
    at_=ZP2+1.9;fx.path([(25,12,ZP2),(25,12,at_),(25,24,at_),(25,30.5,at_-1.2)],.17,10,t0=at('hvac',.85),dur=.5)
    B('condenser','panelgrey').box((8,33,.2),(10.8,35.8,3.),t0=at('fixt',.3),dur=.4);B('ironwork','black').cyl((9.4,34.4,3.),(9.4,34.4,3.05),1.2,24,t0=at('fixt',.35),dur=.3);B('conc2','conc').box((7.6,32.6,-.1),(11.2,36.2,.2),t0=at('fixt',.2),dur=.3)
    # PLUMBING dwv
    v=B('dwv','pvc',smooth_=True);G=lambda f,d=.5:dict(t0=at('plumb',f),dur=d)
    v.path([(27,15.15,-5),(27,15.15,FF2+8),(27,15.6,ZP2+1.5),(27,17.5,ZP2+1.6),(27,17.5,RZ+14.)],.19,14,**G(.05,1.4))
    z2=ZP1+.35
    v.path([(24.2,13.6,FF2-.02),(24.2,13.6,z2),(27,14.6,z2-.1),(27,15.1,z2-.3)],.18,12,**G(.3));v.path([(27.9,10.8,FF2),(27.9,10.8,z2+.05),(27,12,z2),(27,14.4,z2-.05)],.12,10,**G(.35))
    v.path([(28.9,5,FF2+1.6),(28.9,5,z2+.1),(27,7,z2+.08),(27,12,z2)],.11,10,**G(.4));v.path([(33,9,FF1+1.2),(33,9,-.2),(27,13,-.4),(27,15,-.6)],.13,10,**G(.45));v.path([(28.9,5,FF2+1.6),(28.9,5,FF2+7.6),(27.3,15.15,FF2+7.7)],.10,10,**G(.5))
    for x,z in ((3,1),(33,1)): pass
    # water heater, supplies
    wh=B('tank','white',smooth_=True);wh.cyl((24.5,20,-6.5),(24.5,20,-1.8),.9,24,**G(.4));B('copper','copper',smooth_=True).path([(24.2,20,-1.8),(24.2,20,-.4),(24.2,15.4,-.4)],.07,8,**G(.5))
    r=B('pexr','pexr',smooth_=True);bl=B('pexb','pexb',smooth_=True)
    for b,o in ((r,0),(bl,.22)):
        b.path([(24.2+o,20,-.8),(24.2+o,16,-.8),(28.2+o,15.12,-.8),(28.2+o,15.12,FF2-.4),(28.2+o,14.9,FF2+.5),(28.2+o,14.9,FF2+3)],.06,8,**G(.55,1.));b.path([(28.2+o,15.12,-.7),(33+o,14,-.6),(33+o,9.2,-.6),(33+o,9.2,FF1+2.2)],.06,8,**G(.65,.8))
        b.path([(28.2+o,15.1,FF2-.35),(28.95,14.6-o,FF2-.35),(28.95,5.4-o,FF2-.35),(28.95,5.4-o,FF2+2)],.06,8,**G(.7,.8));b.path([(24.2+o,16,-.8),(29+o,18,-.8),(31+o,18,-.8),(31+o,18,FF1+2)],.06,8,**G(.75,.6))
    # ELECTRICAL
    p=B('elpanel','panelgrey');p.box((38.7,20,-3.9),(39.1,21.3,-.9),t0=at('elec',.0),dur=.4);B('meter','panelgrey',smooth_=True).cyl((40.6,29,4.6),(41.1,29,4.6),.35,18,t0=at('elec',.05),dur=.3)
    bx=B('bluebox','bluebox');E=lambda f,d=.5:dict(t0=at('elec',f),dur=d)
    y=B('nmy','nmy',smooth_=True);w=B('nmw','nmw',smooth_=True);o=B('nmo','nmo',smooth_=True)
    i=0
    for fl,z,xs in ((1,FF1,((1,17),(27,39.3))),(2,FF2,((1,17.5),(23,28.5),(30,39.3)))):
        for a,c in xs:
            x=a;pts=[(38.6,19.9,-1.2),(38.6,16,-.9),(a if fl==1 else c,15.6,-.9),(a if fl==1 else c,15.14,-.9),(a if fl==1 else c,15.14,z+2.1)]
            q=[(a,15.14,z+2.1),(c,15.14,z+2.1)] if fl==1 else [(c,15.14,z+2.1),(a,15.14,z+2.1)]
            (y if fl==1 else w).path(pts+q[1:],.048,6,**E(.08+.1*i,1.2))
            n=max(2,math.ceil((c-a)/6)+1)
            for j in range(n):
                xx=a+.3+(c-a-.6)*j/(n-1);bx.box((xx-.1,15.0,z+1.05),(xx+.1,15.2,z+1.4),t0=at('elec',.15+.1*i+.02*j),dur=.25,off=(0,-1.5,0));(y if fl==1 else w).path([(xx,15.14,z+2.1),(xx,15.14,z+1.4)],.044,6,t0=at('elec',.3+.1*i),dur=.25)
            i+=1
        # side wall runs, boxes & switches
        for xw,ya,yb in ((-0.23+.4,1,14.5),(39.77-.0,1,14.5)):
            y.path([(xw,yb,z+2.1),(xw,ya,z+2.1)],.044,6,**E(.4+.1*fl,.7))
            for yy in(2,7.5,13): bx.box((xw-.1,yy-.1,z+1.05),(xw+.1,yy+.1,z+1.4),t0=at('elec',.45+.1*fl),dur=.25)
        for xx in((17.6,25.9,27.6) if fl==1 else (17.3,22.6,30.2)): bx.box((xx-.1,14.98,z+3.85),(xx+.1,15.2,z+4.2),t0=at('elec',.5),dur=.25)
        zc=(ZP1 if fl==1 else ZP2)
        for xx,yy in(((9,6),(33,6),(33,10),(24,6)) if fl==1 else((9,6),(34.7,7),(26,7),(20,16.8))):
            bx.cyl((xx,yy,zc+.02),(xx,yy,zc+.2),.17,12,t0=at('elec',.6),dur=.25);w.path([(xx,yy,zc+.15),(xx,15.1,zc+.35),(xx,15.14,zc-.4)],.044,6,**E(.62,.6))
    o.path([(38.6,20,-1.),(38.6,16,-.8),(32.2,15.4,-.8),(32.2,15.14,FF1+.8)],.06,6,**E(.75,.6))
    # attic insulation 17in blown, baffles
    bl=B('blownin','blown')
    for i in range(20):
        for j in range(8): bl.box((i*2,.6+j*3.6,ZP2+.0),(i*2+2,.6+j*3.6+3.6,ZP2+1.42+rnd.uniform(-.06,.06)),t0=at('insul',.74+.2*(i+j*.5)/24),dur=.5,style='grow',off=(0,0,1),pivot=(0,0,ZP2))
    rf=B('rimfoam','foam')
    for z in(Z_SILL,ZP1):
        for i in range(30): rf.box((i*S16+.13,29.6,z+.02),(i*S16+1.3,29.86,z+JD-.02),t0=at('insul',.02+.2*i/30),dur=.3,style='pop')
    bw=B('bsmtins','xps')
    for i in range(10): bw.box((.84+i*3.83,28.95,-6.6),(.84+i*3.83+3.8,29.16,.95),t0=at('insul',.1+.02*i),dur=.3,off=(0,-2,0))
def finish(W):
    C=lambda f,d=.4,**k:dict(t0=at('cab',f),dur=d,**k);X=lambda f,d=.4,**k:dict(t0=at('fixt',f),dur=d,**k)
    cb=B('cab','cab');wh=B('trimw','white');qz=B('quartz','quartz');br=B('brass','brass');ss=B('stainless','stainless');bk=B('ironwork','black');led=B('led','led');ti=B('tilew','tilew')
    z=FF1+.0625;yb=14.95
    def doors(x0,x1,z0,z1,y,n,f,b=None):
        b=b or cb
        for i in range(n):
            a=x0+(x1-x0)*i/n+.02;e=x0+(x1-x0)*(i+1)/n-.02
            b.box((a,y-.06,z0+.02),(e,y,z1-.02),**C(f+.05));
            for r in((a,z0+.02,a+.2,z1-.02),(e-.2,z0+.02,e,z1-.02),(a,z0+.02,e,z0+.22),(a,z1-.22,e,z1-.02)): b.box((r[0],y-.09,r[1]),(r[2],y-.05,r[3]),**C(f+.05))
            br.box((e-.13 if i%2==0 else a+.1,y-.16,(z0+z1)/2-.2),(e-.1 if i%2==0 else a+.13,y-.09,(z0+z1)/2+.2),**C(f+.15))
    # kitchen back run
    for a,c,n in((29.4,31.4,1),(33.9,39.3,3)):
        cb.box((a,yb-2,z+.33),(c,yb,z+2.87),**C(.05));bk.box((a,yb-1.8,z),(c,yb,z+.33),**C(.05));doors(a,c,z+.33,z+2.87,yb-2,n,.1);qz.box((a-.02,yb-2.1,z+2.87),(c+.02,yb,z+3.),**C(.45))
        cb.box((a,yb-1.1,z+4.5),(c,yb,z+7.6),**C(.25,off=(0,-2,0)));doors(a,c,z+4.5,z+7.6,yb-1.1,n,.3)
    cb.box((26.2,yb-2.2,z+6.2),(29.4,yb,z+7.6),**C(.2));cb.box((26.1,yb-2.4,z),(26.25,yb,z+7.6),**C(.2));ss.box((26.3,yb-2.5,z+.1),(29.3,yb-.1,z+6.1),**X(.05));bk.box((27.79,yb-2.52,z+.15),(27.81,yb-2.49,z+6.),**X(.05));ss.box((27.65,yb-2.62,z+2.2),(27.7,yb-2.5,z+4.8),**X(.1));ss.box((27.9,yb-2.62,z+2.2),(27.95,yb-2.5,z+4.8),**X(.1))
    ss.box((31.42,yb-2.12,z+.1),(33.88,yb-.05,z+3.02),**X(.1));bk.box((31.7,yb-2.15,z+.9),(33.6,yb-2.1,z+2.),**X(.1));ss.cyl((31.7,yb-2.25,z+2.25),(33.6,yb-2.25,z+2.25),.03,8,**X(.12));bk.box((31.5,yb-2,z+3.02),(33.8,yb-.2,z+3.06),**X(.12))
    for i in range(5): bk.cyl((31.8+i*.42,yb-2.2,z+2.65),(31.8+i*.42,yb-2.12,z+2.65),.06,10,**X(.12))
    ss.prism([(31.4,yb-1.7,z+5.6),(33.9,yb-1.7,z+5.6),(33.9,yb-.05,z+5.6),(31.4,yb-.05,z+5.6)],(0,0,.25),**X(.15));B('hood','stucco').prism([(31.4,yb-1.6,z+5.85),(31.4,yb-.05,z+5.85),(31.4,yb-.05,ZP1-.05),(31.4,yb-.8,ZP1-.05)],(2.5,0,0),**C(.35))
    for i in range(9):
        for j in range(26):
            a=29.4+j*.5-(.25 if i%2 else 0);e=min(a+.49,39.3);a=max(a,29.4)
            if e>a and z+3+i*.25<z+(5.6 if 31.4<a<33.8 else 4.5): ti.box((a,yb-.03,z+3.01+i*.25),(e,yb,z+3.24+i*.25),t0=at('cab',.55+.2*(i+j/26)/9),dur=.2,off=(0,-1,0))
    # island
    cb.box((29.8,6.7,z),(36.2,9.2,z+2.87),**C(.4));doors(29.8,36.2,z+.2,z+2.87,6.7,4,.42);qz.box((29.4,6.1,z+2.87),(36.6,9.5,z+3.02),**C(.55));ss.cyl((33,8.9,z+3),(33,8.9,z+4.2),.04,8,**X(.2));ss.cyl((33,8.9,z+4.2),(33,8.3,z+4.1),.035,8,**X(.2))
    st=B('stools','doorwood')
    for x in(30.8,33,35.2):
        st.box((x-.6,4.9,z+2.),(x+.6,6.0,z+2.15),t0=at('furn',.3),dur=.4)
        for a in(-.5,.5):
            for c in(5,5.9): bk.box((x+a-.04,c-.04,z),(x+a+.04,c+.04,z+2),t0=at('furn',.3),dur=.4)
        bk.cyl((x,7.8,ZP1-.05),(x,7.8,z+6.6),.02,6,**X(.3));br.cyl((x,7.8,z+6.),(x,7.8,z+6.65),.42,20,r2=.12,**X(.32));led.cyl((x,7.8,z+5.97),(x,7.8,z+6.0),.34,16,**X(.34))
    # recessed cans, smoke alarms, outlets
    for fl,zc,L in((1,ZP1,((4,4),(4,11),(14,4),(14,11),(28,3),(37,3),(28,12),(37,12),(24,4))),(2,ZP2,((4,4),(14,4),(14,11),(4,11),(25,4),(27,12),(32,3),(37.5,11)))):
        for x,y in L: wh.cyl((x,y,zc-.06),(x,y,zc-.045),.3,18,**X(.4));led.cyl((x,y,zc-.065),(x,y,zc-.06),.22,18,**X(.42))
        for x,y in(((16.5,13),) if fl==1 else((9,13.8),(31,13),(20,17))): wh.cyl((x,y,zc-.15),(x,y,zc-.045),.24,18,**X(.5))
    for zf,xs in((FF1,(1.4,7,16.6)),(FF2,(1.4,17,30.4,39))):
        for x in xs: wh.box((x-.11,14.93,zf+1.05),(x+.11,14.955,zf+1.45),**X(.45))
    # living: fireplace, beams, furniture
    s=B('ashlar2','stone');x=.5;S=lambda f,**k:dict(t0=at('cab',f),dur=.4,**k)
    s.box((x,5.6,z),(x+.9,6.8,z+4.3),**S(.1));s.box((x,9.2,z),(x+.9,10.4,z+4.3),**S(.1));s.box((x,5.6,z+3.2),(x+.9,10.4,z+4.3),**S(.15));s.box((x,5.2,z-.02),(x+2.2,10.8,z+.12),**S(.05));bk.box((x,6.8,z+.1),(x+.1,9.2,z+3.2),**S(.1));s.box((x,6.1,z+4.3),(x+.6,9.9,ZP1-.05),**S(.2));B('mantel','timber').box((x,5.2,z+4.3),(x+1.3,10.8,z+4.85),**S(.3))
    B('fire','lampwarm').box((x+.3,7.4,z+.4),(x+.5,8.6,z+1.1),t0=at('furn',.9),dur=.3,style='pop')
    for y in(-1,2.6,6.2,9.8,13.2): B('beams','doorwood').box((.5 if y>0 else 4.5,y-.25,ZP1-.62),(18.2,y+.25,ZP1-.045),t0=at('trim',.05+.02*y),dur=.4,off=(0,0,-2))
    fu=lambda f:dict(t0=at('furn',f),dur=.45)
    c=B('sofa','cloth');rg=B('rug','rug')
    rg.box((3,3.2,z),(13,12.6,z+.04),**fu(.05))
    c.box((11.2,3.9,z+.3),(14.2,11.9,z+1.4),**fu(.15));c.box((13.3,3.9,z+1.4),(14.2,11.9,z+2.9),**fu(.15))
    for y in(3.4,11.8): c.box((11.2,y,z+.3),(14.2,y+.6,z+2.1),**fu(.15))
    c2_=B('cush','cloth2')
    for i in range(3): c.box((11.15,4.05+i*2.6,z+1.4),(13.3,6.6+i*2.6,z+1.75),**fu(.17))
    for yy in(4.2,10.3): c2_.beam((12.9,yy,z+2.3),(12.9,yy+1.2,z+2.3),.4,1.1,up=(.35,0,1),**fu(.2))
    B('ctable','oakfloor').box((6.4,5.9,z+1.15),(8.8,10.1,z+1.3),**fu(.2))
    for a in(6.5,8.6):
        for b in(6.1,9.8):bk.box((a,b,z),(a+.12,b+.12,z+1.15),**fu(.2))
    B('art','cloth2').box((3.4,14.9,z+4.0),(8.2,14.94,z+7),**fu(.4));bk.box((3.3,14.93,z+3.9),(8.3,14.95,z+7.1),**fu(.4))
    for xx,yy,zz in((17.2,13.6,z),(1.7,13.6,FF2+.06),(15.3,13.6,FF2+.06),(38.6,13.8,FF2+.06)):
        bk.cyl((xx,yy,zz),(xx,yy,zz+4.),.04,8,**fu(.35));B('shade','cloth').cyl((xx,yy,zz+3.7),(xx,yy,zz+4.7),.62,20,r2=.45,cap=False,**fu(.36));B('bulb','lampwarm').cyl((xx,yy,zz+3.9),(xx,yy,zz+4.4),.2,10,**fu(.36))
    # beds
    z=FF2+.0625
    for x0,w_,hb in((5.2,6.6,'doorwood'),(33,5.,'cab')):
        B('headb_'+hb,hb).box((x0-.2,14.6,z),(x0+w_+.2,14.9,z+4.4),**fu(.5));B('headb_'+hb,hb).box((x0,8,z+.3),(x0+w_,14.6,z+1.),**fu(.5));B('linen','white').box((x0+.02,8.05,z+1.),(x0+w_-.02,14.6,z+1.95),**fu(.55));(c2_ if hb=='cab' else c).box((x0-.08,7.95,z+.75),(x0+w_+.08,11.8,z+2.05),**fu(.6))
        for i in range(2): B('linen','white').beam((x0+.4+i*w_/2,13.7,z+2.25),(x0+w_/2-.3+i*w_/2,13.7,z+2.25),1.3,.5,up=(0,-.5,1),**fu(.62))
        rg.box((x0-1.6,6,z),(x0+w_+1.6,12.5,z+.04),**fu(.48))
    # bath
    po=B('porcelain','porcelain')
    po.box((26.7,9.9,z),(29.15,14.95,z+.25),**X(.0));
    for r in((26.7,9.9,29.15,10.2),(26.7,14.65,29.15,14.95),(26.7,9.9,26.95,14.95),(28.9,9.9,29.15,14.95)): po.box((r[0],r[1],z),(r[2],r[3],z+1.6),**X(.0))
    for i in range(22):
        for j in range(5):
            a=26.7+j*.5-(.25 if i%2 else 0);e=min(a+.49,29.15);a=max(a,26.7)
            if e>a:ti.box((a,14.92,z+1.6+i*.25),(e,14.95,z+1.84+i*.25),t0=at('cab',.3+.4*i/22),dur=.2,off=(0,-1,0))
    for i in range(22):
        for j in range(10): ti.box((29.13,9.95+j*.5,z+1.6+i*.25),(29.16,10.44+j*.5,z+1.84+i*.25),t0=at('cab',.3+.4*i/22),dur=.2,off=(-1,0,0))
    br.cyl((28.9,14.85,z+6.6),(28.3,14.5,z+6.5),.04,8,**X(.2));br.cyl((28.3,14.5,z+6.5),(28.3,14.5,z+6.4),.3,16,**X(.2))
    po.box((23.7,14.2,z+1.2),(24.9,14.95,z+2.6),**X(.15));po.cyl((24.3,13.6,z),(24.3,13.6,z+1.25),.45,20,r2=.62,**X(.15));po.cyl((24.3,13.5,z+1.25),(24.3,13.5,z+1.36),.66,24,**X(.15))
    cb.box((27.3,3,z+.3),(29.15,7.5,z+2.8),**C(.6));qz.box((27.2,2.9,z+2.8),(29.17,7.6,z+2.93),**C(.7));B('mirror','stainless').box((29.12,3.4,z+3.6),(29.16,7.1,z+6.8),**X(.3));br.cyl((28.9,5.2,z+2.9),(28.9,5.2,z+3.5),.04,8,**X(.25))
    # interior doors
    for (nm,p,q,ops),zz in [(i,FF1) for i in INT1]+[(j,FF2) for j in INT2]:
        w=Wall(nm,p,q,zz,8,ops,th=TI,ext=False)
        for o_ in ops:
            if o_[1]-o_[0]<3.2:
                w.bx(wh,o_[0]+.03,-.2,o_[2]+.05,o_[1]-.03,-.08,o_[3]-.03,t0=at('trim',.5),dur=.4,off=tuple(w.n*2))
                for a,b_ in((.5,3.2),(3.7,6.3)):
                    for s_ in(-.21,-.085):w.bx(wh,o_[0]+.4,s_,o_[2]+a,o_[1]-.4,s_+.015,o_[2]+b_,t0=at('trim',.55),dur=.4,off=tuple(w.n*2))
                w.bx(br,o_[1]-.3,-.32,o_[2]+3,o_[1]-.2,.04,o_[2]+3.1,t0=at('trim',.6),dur=.4,off=tuple(w.n*2))
    # stair rail (34-38in handrail, balusters < 4in)
    r=(FF2-FF1)/16
    for i in range(15):
        zz=FF1+(i+1)*r;y=2.6+i*10/12.
        for k_ in(.15,.55): wh.box((22.02-.09,y+k_,zz),(22.02,y+k_+.08,zz+2.9+k_*.75),t0=at('trim',.6+.02*i),dur=.3)
    B('rail','doorwood').beam((21.97,2.5,FF1+r+2.95),(21.97,2.6+14.6*10/12,FF1+15.6*r+2.98),.2,.18,t0=at('trim',.92),dur=.4);B('rail','doorwood').box((21.8,2.3,FF1),(22.15,2.62,FF1+4.),t0=at('trim',.6),dur=.3)
    # exterior lanterns
    for x,y,zz in((21.2,-6.1,FF1+6.6),(26.8,-6.1,FF1+6.6),(40.75,3.35,7.2),(51,3.35,7.2),(61.3,3.35,7.2)):
        bk.box((x-.05,y-.02,zz+.5),(x+.05,y+.22,zz+.6),**X(.6));bk.box((x-.24,y-.3,zz+.45),(x+.24,y+.12,zz+.52),**X(.6));bk.box((x-.2,y-.26,zz-.5),(x+.2,y+.08,zz-.45),**X(.6))
        for a in(-.2,.17):
            for b in(-.26,.05): bk.box((x+a,y+b,zz-.5),(x+a+.03,y+b+.03,zz+.45),**X(.6))
        B('lantern','lampwarm').box((x-.07,y-.16,zz-.3),(x+.07,y-.02,zz+.1),**X(.6))
