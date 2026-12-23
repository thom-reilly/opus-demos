"""Oil pan, baffle, gasket, pump, pickup, filter, dipstick, and out/flows_bottom.json"""
from kit import *
from layout import *
from parts_bottom_sdf import field_normals
from parts_bottom_lib import dish
from parts_bottom_iface import *
from parts_bottom_deck import COOL
RAILX=[-236.,-184.,-128.,-72.,-16.,40.,96.,152.,206.,236.]; PUMPB=[(-219.,20.)]   # same as the block
RT=PAN_Z-.95; PM=2.55;PN=9;GD=(-243.,-30.);GI=(-243.+PM*PN,-30.);GZ=(-109.,-83.)
_part=part
def part(key,s,*a,**k):
    return _part(key,s if isinstance(s,dict) else s.simplify(.05),*a,**k)
def T_(x,y,z): A=np.eye(4);A[:3,3]=(x,y,z);return A
def pan():
    g=Grid((-272,240),(-110,110),(-206,-58),2.5);x,y,z=g.x,g.y,g.z
    def shp(o):
        a=sd_box(x+16.5,y,z+77,247.5-o,101-o,35-o,13);b=sd_box(x+163,y,z+130,101-o,101-o-.0*z,66-o,16)
        f=smin(a,b,26)
        top=np.maximum(np.maximum(np.maximum(-264.+o-x,x-231+o),np.abs(y)-101+o),np.maximum(z-20,-92-z));f=np.minimum(f,top)   # straight walls up to the rail
        for q in(-222,-190,-158,-126,-94): f=f+3.2*np.exp(-((x-q)/7)**2)*np.clip((78-np.abs(y))/12,0,1)*(z<-160)          # pressed stiffening grooves
        for q in(0,40,80,120,160,200): f=f+3.2*np.exp(-((x-q)/7)**2)*np.clip((78-np.abs(y))/12,0,1)*((z<-95)&(x>-40))
        return smax(f,-264.+o-x,3)
    A=shp(0.);B=shp(1.8);cutz=lambda f,h:np.maximum(f,z-h)
    o=M(g.solid(np.maximum(A,z-(RT-.4)),1.).simplify(.45),'paint');i=M(g.solid(np.maximum(B,z+59),1.).simplify(.45),'steel')
    R=lambda d,r:rect(511-2*d,239-2*d,r,-8.5,0)
    fl=M(cext(R(0,8),RT-2,RT,.4),'paint');lip=M(ext(R(0,8)-R(1.6,6.4),RT-6.5,RT-1),'paint')
    plug=(-120.,-101.,-172.)
    s=union(o,fl,lip,M(X(cyl(13,4,-2,32),frame(plug,(0,-1,0))),'paint'));wn=M(X(ccyl(11,8,-9.5,.6,32),frame(plug,(0,-1,0))),'steel')
    t=[i]+[M(T(cyl(3.9,20,RT-10,14),q,k*111.5),'steel') for q in RAILX for k in(1,-1)]
    s=union(cut(s,t),wn)-M(X(cyl(6.1,30,-15,20),frame(plug,(0,-1,0))),'machined')
    me=field_normals(finish(s.simplify(.15),32),g,dict(paint=(A,1),steel=(B,-1)),far=1.3)
    G=ext(rect(510,238,8,-8.5,0)-rect(490,196,6,-16.5+1.2,0),PAN_Z-.9,PAN_Z-.05)-union([T(cyl(3.9,20,PAN_Z-10,14),q,k*111.5) for q in RAILX for k in(1,-1)])
    return me,M(G,'gasket'),plug
def pump():
    c=np.array([(GD[0]+GI[0])/2,-30.]);z0,z1=GZ
    g=Grid((-262,-196),(-60,36),(-116,-58),1.25);x,y,z=g.x,g.y,g.z
    d=np.sqrt(np.maximum(np.abs(x-c[0])-PM*PN/2,0)**2+(y+30)**2)-17.3
    b=smax(d,np.maximum(-112.-z,z+76),2)
    for yy in(-47.,-14.): b=smin(b,smax(np.sqrt((x-c[0])**2+(y-yy)**2)-9.5,np.maximum(-112.-z,z+80),2),5)     # inlet and outlet pockets
    b=smin(b,smax(np.sqrt((x-GD[0])**2+(y+30)**2)-9.5,np.maximum(-90-z,z+61),2),5)     # shaft tower
    fl=None
    for q in PUMPB+[(-218.,0.)]:
        e=np.sqrt((x-q[0])**2+(y-q[1])**2)-10.5;fl=e if fl is None else smin(fl,e,18)
    fl=smin(fl,np.sqrt((x-GD[0])**2+(y+30)**2)-9.5,10);b=smin(b,smax(fl,np.maximum(-72.5-z,z+61),2),5)
    b=smin(b,sd_seg(x,y,z,(-231,-13,-92),(-218,0,-66),9,9),7)
    b=smin(b,smax(np.sqrt((x-c[0])**2+(z+92)**2)-9.2,np.maximum(-20-y,y-31),2),5)   # relief valve barrel
    b=np.maximum(b,x*0-(x+260.4));b=smax(b,-np.maximum(np.sqrt(y*y+z*z)-81.3,-211.6-x),2);B=M(g.solid(b,1.).simplify(.2),'iron')
    t=[M(box(-300,-150,-90,90,PAN_Z-.12,0),'machined'),M(box(-300,-150,-90,90,-130,z0-.1),'machined')]
    for q in(GD,GI): t.append(M(T(cyl(PM*(PN/2+1)+.12,z1-z0+.2,z0-.15,48),*q),'machined'))
    t+=[M(T(cyl(5.1,60,z1-1,28),*GD),'machined'),M(T(cyl(4.6,12,z1-1,24),*GI),'machined')]
    t+=[M(T(cyl(6.2,22,z0-.15,24),c[0],-46.),'oilway'),M(T(cyl(6.2,22,z0-.15,24),c[0],-14.),'oilway'),M(X(cyl(4.6,40,0,18),frame((-231.5,-13.5,-90),(13.5,13.5,28))),'oilway')]
    t+=[M(T(cyl(3.4,60,-100,18),*p),'machined') for p in PUMPB]
    t+=[M(X(cyl(5.2,50,0,28),frame((c[0],-14,-92),(0,1,0))),'oilway'),M(X(cyl(3,20,0,16),frame((c[0],8,-92),(0,0,-1))),'oilway'),M(X(cyl(1.1,30,-15,10),frame((c[0],27.5,-92),(0,0,1))),'machined')]
    cb=[(-257.,-30.),(c[0]+24.,-30.)];cbolts=[(c[0]-12.,-49.6),(c[0]+13.,-49.6),(c[0]-13.,-10.6),(c[0]+13.,-10.6)]
    t+=[M(T(cyl(2.6,14,z0-1,12),*p),'machined') for p in cbolts]
    # ears for the cover screws
    ears=union([T(cyl(5.2,14,z0-.1,20),*p) for p in cbolts]);B=cut(union(B,M(ears,'iron')),t);B=max(B.decompose(),key=lambda p:p.volume());me=field_normals(finish(B.simplify(.08),32),g,dict(iron=(b,1)),far=.8)
    oc=CS.batch_boolean([CS.batch_hull([circle(17.2,*GD,40),circle(17.2,*GI,40)])]+[circle(9.4,c[0],q,28) for q in(-47.,-14.)]+[circle(5.2,*p,20) for p in cbolts],m3.OpType.Add).offset(-1.5,m3.JoinType.Round,2.,24).offset(1.5,m3.JoinType.Round,2.,24)
    cv=union(M(cext(oc,z0-4.2,z0-.25,.7),'iron'),M(T(cyl(10.2,8,z0-11,32),c[0],-46.),'iron'))-M(T(cyl(8.05,30,z0-20,32),c[0],-46.),'machined')-union([T(cyl(2.9,20,z0-10,12),*p) for p in cbolts])
    G=gear(PN,PM,z1-z0-.15,0,z=z0+.08)
    dr=union(M(G,'steel'),M(ccyl(5.,z1+22.5-(z0+.1),z0+.1,.5,28),'ground'),M(T(rbox(-3.9,3.9,-1.3,1.3,0,4,.4,.3),0,0,z1+22),'steel'))
    idl=union(M(G,'steel'),M(ccyl(4.5,z1+10-(z0+.1),z0+.1,.5,28),'ground'))
    return me,cv,dr,idl,cbolts,c
def main():
    p,ga,plug=pan();OIL='oil bottom'
    part('oil_pan',p,'Oil pan','A pressed steel tray that holds about 4 litres of oil. The deep end keeps the pump\'s pickup under the surface even when the car brakes or climbs.',cut='clip',sys=OIL,order=.7,explode=(0,0,-1,540))
    part('oil_pan_gasket',ga,'Oil pan gasket','A thin cork gasket between the pan and the block. It fills tiny gaps so the oil stays in.',cut='clip',sys=OIL,order=.71,explode=(0,0,-1,475))
    part('oil_pan_bolt',bolt(7.4,16,10,4.6,6,washer=6.1),'Oil pan bolt','Twenty small bolts around the rim. Overtightening them squashes the gasket and causes the very leak they should prevent.',inst=[dict(M=frame((q,k*111.5,RT-2.05),(0,0,-1))) for q in RAILX for k in(1,-1)],sys=OIL,order=.68,explode=(0,0,-1,600))
    pl=union(bolt(12,17,19,9,8),M(cyl(12.,1.7,-1.72,36)-cyl(6.2,9,-5,20),'copper'))
    part('drain_plug',pl,'Oil drain plug','Undo this and all the oil runs out. That is the first step of an oil change. The soft copper washer seals it.',inst=[dict(M=frame(np.array(plug)+(0,-3.9,0),(0,-1,0)))],sys=OIL,order=.66,explode=(0,-1,0,110))
    # baffle
    b=rect(176,190,8,-162,0)-rect(74,74,8,-228,-28)-circle(12,-216,68,24);b=b+rect(170,6,0,-162,0)*0 if 0 else b
    sl=[rect(6,44,3,-190+q*24,yy,4) for q in range(5) for yy in(-52,52,0) if not(yy<=0 and q<1)]
    ba=M(ext(b-CS.batch_boolean(sl,m3.OpType.Add),-126,-124.4),'steel')
    lo=[M(X(ext(CS([arc(0,0,5,0,pi,8)],FillRule.NonZero)-CS([arc(0,-.0,3.8,0,pi,8)],FillRule.NonZero),-21,21),np.array([[1,0,0,-190+q*24-1],[0,0,1,yy],[0,1,0,-124.5],[0,0,0,1]],float).__matmul__(np.diag([1.,1,-1,1]))),'steel') for q in range(5) for yy in(-52,52,0) if not(yy<=0 and q<1)]
    rim=M(ext(rect(176,190,8,-162,0)-rect(173,187,6.5,-162,0),-134,-125),'steel')
    part('oil_baffle',union(ba,rim,*lo),'Oil pan baffle','A slotted shelf that stops the oil from sloshing up into the spinning crankshaft. Without it the crank whips the oil into foam and wastes power.',cut='clip',sys=OIL,order=.72,explode=(0,0,-1,425))
    me,cv,dr,idl,cb,c=pump();z0,z1=GZ
    txt='Two small gears squeeze oil through the engine. At speed it moves around 20 litres a minute, enough to send all the oil in the pan round several times.'
    part('oil_pump',me,'Oil pump housing',txt,cut='clip',sys='oil',order=.75,explode=(0,0,-1,250))
    part('oil_pump_cover',cv,'Oil pump cover','Closes the gear chamber. The gap between it and the gears is less than a tenth of a millimetre, or the oil would just leak back.',cut='clip',sys='oil',order=.74,explode=(0,0,-1,345))
    part('oil_pump_cover_bolt',bolt(5,12,8,3.6,5),'Pump cover screw','Holds the pump cover on.',inst=[dict(M=frame((*q,z0-4.35),(0,0,-1))) for q in cb],sys='oil',order=.73,explode=(0,0,-1,375))
    part('oil_pump_drive_gear',dr,'Oil pump drive gear','Turned by the distributor above it, at half engine speed. Oil rides around the outside in the pockets between the teeth, not through the middle.',inst=[dict(M=T_(*GD,0))],anim='spin',cut='keep',tags=dict(ratio=-.5),sys='oil',order=.745,explode=(0,0,-1,300))
    part('oil_pump_idler_gear',idl,'Oil pump idler gear','Driven by its neighbour. Where the two gears mesh, the pockets close up and the oil has nowhere to go but out.',inst=[dict(M=T_(*GI,0))],anim='spin',cut='keep',tags=dict(ratio=.5),sys='oil',order=.745,explode=(0,0,-1,300))
    E=dict(sys='oil',cut='whole',order=.745,explode=(0,0,-1,250));F=frame((c[0],-14,-92),(0,1,0))
    part('relief_valve',X(M(rev([(0,12),(4,12),(5.05,13),(5.05,25),(3.9,25),(3.9,15.5),(0,15.5)],32),'ground'),F),'Oil pressure relief valve','A sliding plug held shut by a spring. When oil pressure passes about 4 bar it is pushed back and lets the extra oil out, which protects the filter and seals.',**E)
    part('relief_spring',X(M(coil(3,.65,24.5,8,8,14),'spring'),F@T_(0,0,15.7)),'Relief valve spring','This spring alone decides how high the oil pressure can go.',**E)
    part('relief_pin',M(X(union(cyl(1.,18,-9,12)),frame((c[0],27.5,-92),(0,0,1))),'steel'),'Relief valve pin','Keeps the relief spring in place.',**E)
    part('oil_pump_bolt',bolt(6.4,22,11,5,5,flange=True),'Oil pump bolt','One single bolt holds the whole pump up against the rear main bearing cap.',inst=[dict(M=frame((*q,-72.7),(0,0,-1))) for q in PUMPB],sys='oil',order=.73,explode=(0,0,-1,300))
    # driveshaft: slot at the bottom, tongue under the distributor at the top
    zb=z1+22.7;sh=M(rev([(0,zb),(4.4,zb),(4.9,zb+.6),(4.9,zb+12),(4.3,zb+14),(4.3,72),(4.9,74),(4.9,87.6),(4.2,88.4),(0,88.4)],28),'steel')+M(rbox(-4.6,4.6,-1.45,1.45,88,92.4,.5,.4),'steel')-M(box(-9,9,-1.45,1.45,zb-1,zb+4.6),'steel')
    part('oil_pump_shaft',sh,'Oil pump drive shaft','A thin rod that runs from the bottom of the distributor down to the pump. If it snaps, oil pressure is gone in a second.',inst=[dict(M=T_(*GD,0))],anim='spin',cut='keep',tags=dict(ratio=-.5),sys='oil drive',order=.75,explode=(0,0,-1,200))
    # pickup
    PK=spline([(c[0],-46,-113),(c[0],-46,-126),(-226,-44,-143),(-205,-36,-160),(-180,-26,-168),(-160,-20,-170),(-150,-18,-174)],22);tb=M(pipe(PK,8.,16,6.6),'steel')
    S=(-148.,-18.);bell=M(T(rev([(8,-171),(9,-171.6),(24,-173.2),(33,-176),(35,-178),(35,-184),(33.2,-184),(33.2,-178.8),(31.8,-177.5),(23,-174.8),(0,-173.3),(0,-171)],48),*S),'steel')
    tb=union(tb,bell)-M(pipe(PK,6.6,16),'steel')
    q=[rect(3.6,3.6,0,a*5.2,b*5.2) for a in range(-6,7) for b in range(-6,7) if np.hypot(a,b)*5.2<27.5]
    scr=M(T(ext(circle(33.1,n=48)-CS.batch_boolean(q,m3.OpType.Add),-183.4,-182.6),*S),'brass');lug=M(rbox(-219,-205,-49,-31,-117.2,-113.4,3,.4),'steel')
    part('oil_pickup',tb,'Oil pickup tube','The pump drinks through this tube. Its mouth sits about 10 mm off the bottom of the pan, low enough to stay covered but high enough to miss the sludge.',cut='clip',sys='oil',order=.73,explode=(0,0,-1,385))
    part('oil_screen',scr,'Pickup screen','A coarse mesh that keeps bits of gasket and metal out of the pump. The fine cleaning is left to the filter.',cut='whole',sys='oil',order=.725,explode=(0,0,-1,405))
    # filter
    f=FILT;Z=f['z'];at=lambda s:s;H=dict(inst=[dict(M=T_(f['x'],f['y'],Z))],order=.35);ex=dict(explode=(0,.8,-.6,190))
    z=-134
    fl=[(46.2,-3.4),(47,-4.2),(47,-7),(46.2,-9),(46.2,-100)]+[(46.2-(1-np.cos(t))*13,-100-np.sin(t)*24) for t in np.linspace(.15,pi/2,8)]+[(20,-126),(18,-124.5),(0,-124.5)]
    inn=[(q[0]-.9 if q[0]>1 else 0,q[1]+(.9 if i>4 else 0)) for i,q in enumerate(fl)]
    can=M(rev([(0,-3.4)]+fl,56),'white')-M(rev([(0,-2)]+[(45.3,-2)]+inn[2:],56),'steel')
    fluted=[T(cyl(3.2,20,-124,16),49.*np.cos(a),49.*np.sin(a)) for a in np.linspace(0,2*pi,14,endpoint=False)]
    can=can-M(union(fluted),'white') if 0 else can
    part('oil_filter_can',can,'Oil filter','A throwaway steel can full of folded paper. All the oil is pushed through it before it reaches the bearings. It is changed with the oil.',cut='clip',sys='oil',**H,**ex)
    pt=M(rev([(10.2,-9.5),(12.5,-9.5),(12.5,-5.5),(45.2,-5.5),(45.2,-1.8),(39.6,-1.8),(39.6,-3.2),(32.4,-3.2),(32.4,-1.8),(10.2,-1.8)],64),'zinc')-union([T(cyl(3.4,20,-14,16),24*np.cos(a),24*np.sin(a)) for a in np.linspace(0,2*pi,8,endpoint=False)])
    rg=union(M(rev([(33,-3.1),(39,-3.1),(39,-.3),(38,-.05),(34,-.05),(33,-.3)],64),'rubber'),M(rev([(13,-11.),(31,-7.2),(31,-6.),(13,-9.6)],56),'rubber'))
    part('oil_filter_plate',pt,'Filter base plate','Dirty oil enters through the ring of small holes. Clean oil leaves through the threaded hole in the middle.',cut='clip',sys='oil',**H,**ex)
    part('oil_filter_seals',rg,'Filter seals','The outer ring seals the filter to the engine. The rubber flap inside stops the oil draining out overnight, so the bearings get oil straight away at start-up.',cut='clip',sys='oil',**H,**ex)
    n=50;P=[]
    for i in range(n): a=i*2*pi/n;e=pi/n;P+=[(21.5*np.cos(a-e*.42),21.5*np.sin(a-e*.42)),(21.5*np.cos(a+e*.42),21.5*np.sin(a+e*.42)),(41*np.cos(a+e*.62),41*np.sin(a+e*.62)),(41*np.cos(a+e*1.38),41*np.sin(a+e*1.38))]
    o_=cs(P);pp=o_-cs([(q[0]*(1-(.9 if np.hypot(*q)>30 else 0)/np.hypot(*q)),q[1]*(1-(.9 if np.hypot(*q)>30 else 0)/np.hypot(*q))) for q in P]).offset(-.42,m3.JoinType.Miter,2.)
    part('oil_filter_paper',M(ext(pp,-102,-16),'paper'),'Filter paper','About 50 folds pack a strip of paper more than 2 metres long into the can. It catches grit down to roughly a quarter of the width of a hair.',cut='clip',sys='oil',**H,**ex)
    hs=[]
    for k,zz in enumerate(np.arange(-96,-18,17)):
        for i in range(6): a=(i+.5*(k%2))*pi/3;hs.append(X(cyl(2.4,8,0,10),frame((15*np.cos(a),15*np.sin(a),zz),(np.cos(a),np.sin(a),0))))
    co=union(M(tube(18.6,17.6,87,-103,40),'steel')-union(hs),M(rev([(17.6,-15.9),(17.6,-14.4),(42,-14.4),(42,-18),(41.2,-18),(41.2,-15.9)],56),'steel'),M(rev([(0,-102.1),(41.2,-102.1),(41.2,-100),(42,-100),(42,-103.6),(9,-103.6),(9,-105),(0,-105)],56),'steel'))
    co=union(co,M(tube(17.6,12.8,3.2,-14.4,40),'steel'))
    part('oil_filter_core',co,'Filter core tube','A pierced steel tube that keeps the paper from collapsing inward under the oil pressure.',cut='clip',sys='oil',**H,**ex)
    part('oil_filter_spring',M(T(coil(11,1.4,17.6,3,8,20,z=0),0,0,-122.8),'spring'),'Filter spring','Presses the paper element up against its seal.',cut='whole',sys='oil',**H,**ex)
    nz=np.linspace(-12,-1,15);nip=M(rev([(6.1,-13)]+[(10.05 if i%2 else 9.2,q) for i,q in enumerate(nz)]+[(9.2,0.3),(9.2,-0),(6.1,0)],32),'steel')
    part('oil_filter_nipple',nip,'Filter thread','The hollow threaded stub the filter screws on to. Clean oil comes back through its middle.',inst=H['inst'],order=.4,explode=(0,.8,-.6,70),cut='clip',sys='oil')
    # dipstick
    dp=[(-226,109.6,-24.8),(-226,118,-11.8),(-226,127,2.),(-229,138,24),(-233,146,55),(-236,149.5,95),(-236,150.5,160),(-237,156,240),(-238,163,315)]
    Q=spline(dp,30);tu=union(M(pipe(Q,4.05,10,2.9),'steel'),M(X(tube(5.6,3.9,9,0,20,.5),frame(Q[-1]-(Q[-1]-Q[-2])/np.linalg.norm(Q[-1]-Q[-2])*8,Q[-1]-Q[-2])),'steel'),M(X(tube(5.4,3.9,2,0,20,.3),frame(np.array(dp[2])+(0,4.4,6.8),(0,39,60))),'steel'))
    part('dipstick_tube',tu,'Dipstick tube','Guides the dipstick from the top of the engine down into the oil pan.',cut='whole',sys='oil',order=.32,explode=(-.6,.7,.4,170))
    bl=np.r_[[(-214,60,-188),(-216,65,-150),(-220,74,-100),(-225.6,89.4,-57)],Q[2:]];R=spline(bl[:4],14);R=np.r_[R[:-1],Q[1:]]
    bs=ribbon(R,4.4,.9)
    loop=M(pipe(np.array([(Q[-1]+np.array([0,0,16])+12*np.array([0,np.cos(a),np.sin(a)])) for a in np.linspace(-pi/2,1.5*pi,30)]),1.9,8),'yellow');cap_=M(X(rev([(0,-1),(6.6,-1),(6.6,4),(4,6),(0,6)],24),frame(Q[-1]+(Q[-1]-Q[-2])/np.linalg.norm(Q[-1]-Q[-2])*2,Q[-1]-Q[-2])),'rubber')
    part('dipstick',union(M(bs,'spring'),loop,cap_),'Dipstick','A flat steel strip that reaches into the pan. Pull it, wipe it, dip it again, and the wet line shows how much oil is left.',cut='whole',sys='oil',order=.3,explode=(-.3,.3,1,200))
    save('bottom_oil')
def ribbon(P,w,t):
    P=np.asarray(P);T0=np.gradient(P,axis=0);T0/=np.linalg.norm(T0,axis=1,keepdims=True);U=np.cross(T0,[1.,0,0]);U/=np.linalg.norm(U,axis=1,keepdims=True);W=np.cross(T0,U);n=len(P)
    V=np.stack([P+W*w/2+U*t/2,P-W*w/2+U*t/2,P-W*w/2-U*t/2,P+W*w/2-U*t/2],1).reshape(-1,3);F=[]
    for i in range(n-1):
        for a in range(4): b=(a+1)%4;o=i*4;F+=[(o+a,o+b,o+4+b),(o+a,o+4+b,o+4+a)]
    e=(n-1)*4;F+=[(0,2,1),(0,3,2),(e,e+1,e+2),(e,e+2,e+3)];F=np.array(F);s=from_mesh(V,F)
    return s if s.volume()>0 else from_mesh(V,F[:,::-1])
def flows():
    import json
    sm=lambda p,ds=9:(lambda q:[[round(float(a),1) for a in r] for r in q])(polyround(p,ds))
    f=FILT;main_=[];z0=GZ[0];c=(GD[0]+GI[0])/2
    pick=[(-148,-18,-190),(-148,-18,-178),(-160,-20,-170),(-180,-26,-168),(-205,-36,-160),(-226,-44,-143),(c,-46,-126),(c,-46,-96)]
    around=lambda q,s:[(c,-46,-96)]+[(q[0]+12.6*np.cos(a),q[1]+12.6*np.sin(a),-96) for a in (np.linspace(-pi*.35,-pi*1.6,9) if s<0 else np.linspace(-pi*.65,pi*.6,9))]+[(c,-14,-94)]
    out=[(c,-14,-94),(-225,-7,-78),(-218,0,-62),(-218,0,-48),(-243,0,-48),(-243,52,-48),(-243,56,-40),(-243,56,2),(-243,64,4),(-243,112,4),(f['x']-4,112,4),(f['x'],113,0),(f['x'],145,f['z']),(f['x'],168-24,f['z']-10)]
    filt=[]
    for a in(0,72,144,216,288):
        a*=D;d=lambda r,z:(f['x']+r*np.sin(a),f['y']-r*np.cos(a),f['z']+z);filt.append([d(24,-3),d(28,-10),d(43.5,-16),d(43.6,-40),d(42,-58),d(20,-60),d(4,-54),d(0,-40),d(0,-8),(f['x'],f['y'],f['z']+22)])
    up=[(f['x'],f['y'],f['z']+22),(f['x'],113,24),(-160,112,24),(-248,112,24),(-250,108,30),(-250,24,151),(-250,0,GZ_),(-240,0,GZ_)]
    gal=[(-250,0,GZ_),(X_[1]-6,0,GZ_)]
    J={};J['oil_pickup']=dict(kind='oil',label='Pump sucks oil up from the pan',paths=[sm(pick)],r=5.5)
    J['oil_pump']=dict(kind='oil',label='Gears carry the oil around the outside',paths=[sm(around(GD,-1),5),sm(around(GI,1),5)],r=3.5)
    J['oil_to_filter']=dict(kind='oil',label='Out of the pump, through the block to the filter',paths=[sm(out)],r=4)
    J['oil_filter']=dict(kind='oil',label='Through the paper, dirty side to clean side',paths=[sm(q,6) for q in filt],r=3)
    J['oil_gallery']=dict(kind='oil',label='Clean oil up to the main gallery',paths=[sm(up),sm(gal,14)],r=4.5)
    mains=[];rods=[]
    for q in MAIN_X:
        mains.append(sm([(q,0,GZ_),(q,0,CAM_Z+27)]+[(q,27*np.sin(a),CAM_Z+27*np.cos(a)) for a in np.linspace(0,pi,10)]+[(q,0,CAM_Z-27),(q,0,34)],7))
        mains.append(sm([(q,0,GZ_),(q,0,CAM_Z+27)]+[(q,-27*np.sin(a),CAM_Z+27*np.cos(a)) for a in np.linspace(0,pi,10)]+[(q,0,CAM_Z-27),(q,0,34)],7))
    J['oil_mains']=dict(kind='oil',label='Around each cam bearing, then down to the crank bearings',paths=mains,r=3)
    cs_=[]
    for k in range(4):
        d=yz(45*D+THROW_A[k])
        for sd in(1,-1):
            cc=[q for q in range(1,9) if throw(q)==k and side(q)==sd][0];m=THROW_X[k]+sd*PITCH/2;rods.append(sm([(m,*(-d*12)),(THROW_X[k]+sd*11.1,*(d*(CR+RODJ_R)))],6));cs_.append(cc)
    J['oil_rods']=dict(kind='oil',label='Through drillings inside the crank to the rod bearings',paths=rods,r=2.6,c=cs_,moves_with='crank')
    L=[]
    for sd in(1,-1): p=bank(sd,128.,92.5);L.append(sm([(-219,0,GZ_),(-219,p[1]*.8,155.5),(-216,p[1],p[2]),(X_[1]-6,p[1],p[2])],12))
    J['oil_lifters']=dict(kind='oil',label='Along both rows of valve lifters',paths=L,r=3.4)
    dr=[]
    for sd in(1,-1):
        for xo in(-208.,208.): x=sd*BANK_OFF+xo;p=bank(sd,232,86,x);dr.append(sm([p,(x,p[1]*.8,190),(x*.99,sd*46,172),(x*.985,sd*30,150),(x*.98,sd*31,120),(x*.96,sd*34,70),(x*.95,sd*88,20),(x*.93,sd*90,-60),(min(x*.9,120),sd*80,-104),(-90,sd*60,-140),(-140,sd*40,-180)],14))
    for q in(112,0,-112):
        for s in(1,-1): dr.append(sm([(q+s*7,s*15.5,165),(q+s*7,s*15.5,140),(q+s*14,s*30,112),(q+s*24,s*36,60),(q+s*24,s*88,10),(q+s*20,s*90,-60),(q*.6-30,s*70,-106),(-90,s*50,-140),(-150,s*30,-180)],14))
    J['oil_drain']=dict(kind='oil',label='Used oil drips back to the pan',paths=dr,r=3)
    # coolant: up around each cylinder and through the deck
    w=WPORT;P=[];C_=[];E=[];ce=[]
    for sd in(1,-1):
        bo=sd*BANK_OFF
        for vs in(1,-1):
            pts=[(X_[1]+4,sd*w['y'],w['z']),(236 if sd>0 else 214,sd*w['y'],w['z'])]
            for q in(3,1,-1,-3):
                for a in np.linspace(.25*pi if q==3 else .3*pi,.7*pi if q>-3 else pi,6): pts.append(tuple(bank(sd,148+4*np.sin(3*a),vs*61*np.sin(a),bo+q*PITCH/2+61*np.cos(a))))
            P.append(sm(pts,12))
        for c in range(1,9):
            if side(c)!=sd: continue
            xc=cyl_x(c)-bo
            for(x,v) in COOL:
                if abs(x-xc)<50: 
                    a0=np.arctan2(v,x-xc);s=np.sign(np.sin(a0));t=np.linspace(np.sign(v)*pi/2,a0,6);u=np.linspace(130,205,6)
                    E.append(sm([bank(sd,uu,61*np.sin(q),bo+xc+61*np.cos(q)) for q,uu in zip(t,u)]+[bank(sd,216,v,bo+x),bank(sd,DECK+14,v,bo+x)],9));ce.append(c)
    J['coolant_block']=dict(kind='coolant',label='Coolant enters at the front and runs along both rows of cylinders',paths=P,r=5)
    J['coolant_up']=dict(kind='coolant',label='Around each cylinder and up into the head',paths=E,c=ce,r=3.6)
    json.dump(J,open('out/flows_bottom.json','w'));print('flows',{k:len(v['paths']) for k,v in J.items()})
GZ_=153.;X_=BLOCK_X
def polyround(p,ds,k=5.):
    """evenly spaced points along a polyline with the corners eased"""
    p=np.asarray(p,float);d=np.linalg.norm(np.diff(p,axis=0),axis=1);keep=np.r_[True,d>.05];p=p[keep];d=np.linalg.norm(np.diff(p,axis=0),axis=1);s=np.r_[0,np.cumsum(d)];n=max(3,int(np.ceil(s[-1]/1.)));t=np.linspace(0,s[-1],n);q=np.stack([np.interp(t,s,p[:,a]) for a in range(3)],1)
    w=min(7,(n-1)//2*2-1)
    if w>=3:
        m=np.concatenate([np.repeat(2*q[:1],w//2,0)-q[w//2:0:-1],q,np.repeat(2*q[-1:],w//2,0)-q[-2:-w//2-1:-1]]);q=np.stack([np.convolve(m[:,a],np.ones(w)/w,'valid') for a in range(3)],1)
    n2=max(2,int(round(s[-1]/ds))+1);i=np.linspace(0,len(q)-1,n2).round().astype(int);return q[i]
if __name__=='__main__': flows();main()
