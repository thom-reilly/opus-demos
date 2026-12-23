"""Crankshaft, rear seal, flexplate, timing set, timing cover, balancer, crank pulley."""
from kit import *
from layout import *
from parts_bottom_sdf import field_normals
from parts_bottom_cover import COVERB
from parts_bottom_lib import dish,yz
F0=BLOCK_X[1]
_part=part
def part(key,s,*a,**k):
    return _part(key,s if isinstance(s,dict) else s.simplify(.05),*a,**k)
def ax(r,x0,x1,n=64,b=.6,y=0,z=0): return T(along_x(ccyl(r,x1-x0,0,b,n)),x0,y,z)
def rx(prof,n=96): return rev([(r,x) for x,r in prof],n).rotate((0,90,0))      # profile (x,r) about the X axis
def web_field(b,a,cw):
    """cheek outline: a toward the pin, b sideways"""
    r=np.sqrt(a*a+b*b);pin=np.sqrt((a-CR)**2+b*b)-34.;main=r-41.
    neck=np.maximum(np.abs(b)-(36.5-.05*a),np.maximum(-a-6,a-CR));f=smin(smin(pin,main,14),neck,8)
    if cw:
        th=np.abs(np.arctan2(b,-a));sec=smax(r-79.5,smax(np.where(-a>0,np.abs(b)-(33+.98*np.maximum(-a,0)),9.),0*a-99,1),6);f=smin(f,sec,16)
    return f
def crank():
    g=Grid((-240,240),(-84,84),(-84,84),2.);x,y,z=g.x,g.y,g.z;f=None
    for k in range(4):
        A=45*D+THROW_A[k];d=yz_(A);a=y*d[0]+z*d[1];b=y*d[1]-z*d[0]
        for s in(1,-1):
            xc=THROW_X[k]+s*32.6; cw=not((k==1 and s<0)or(k==2 and s>0)); w=9.3
            # the cheek leans: thicker by the main, chamfered on the outside of the counterweight
            e=np.abs(x-xc)-w+.0*a; tip=np.maximum(np.sqrt(a*a+b*b)-60,0)*.10*(a<0); q=smax(web_field(b,a,cw),e+tip,4.5)
            sh=smax(np.sqrt((a-CR)**2+b*b)-32.,np.abs(x-THROW_X[k]-s*23.9)-.8,1); sm=smax(np.sqrt(y*y+z*z)-37.,np.abs(x-THROW_X[k]-s*41.9)-1.2,1)
            q=np.minimum(np.minimum(q,sh),sm);f=q if f is None else np.minimum(f,q)
    s=M(g.solid(f,1.).simplify(.7),'steel');print('cheeks',s.num_tri())
    J=[];G=lambda q:J.append(M(q,'ground'))
    fil=lambda r,x0,x1,q=1.5:rx([(x0-2,0),(x0-2,r+q)]+[(x0+q-q*np.cos(t),r+q-q*np.sin(t)) for t in np.linspace(0,pi/2,3)]+[(x1-q+q*np.sin(t),r+q-q*np.cos(t)) for t in np.linspace(0,pi/2,3)]+[(x1+2,r+q),(x1+2,0)],56)
    for i,q in enumerate(MAIN_X): s0=T(fil(MAIN_R,-13.4,13.4),q);G(s0^box(-237.05,300,-60,60,-60,60))
    for k in range(4): p=CR*yz_(45*D+THROW_A[k]);G(T(fil(RODJ_R,-23.1,23.1),THROW_X[k],p[0],p[1]))
    # nose and tail
    J.append(M(rx([(230,0),(230,27),(247.5,27),(248.5,26),(250.4,26),(250.4,17.5),(317,17.5),(318,16.6),(318,0)],64),'ground'))
    J.append(M(rx([(-230,0),(-230,30),(-237.1,30),(-237.3,24.2),(-248.8,24.2),(-250,36.5),(-251,38),(-262.6,38),(-262.6,46),(-275.4,46),(-276,45.4),(-276,0)],80),'ground'))
    s=union(s,J);t=[]
    # oil drillings: each rod pin is fed from the main beside it
    for k in range(4):
        d=yz_(45*D+THROW_A[k])
        for sd in(1,-1):
            m=THROW_X[k]+sd*PITCH/2;P0=np.array([m,*(-d*12.)]);P1=np.array([THROW_X[k]+sd*11.1,*(d*(CR+RODJ_R+2))]);u=P1-P0;L=np.linalg.norm(u);F=frame(P0,u)
            t.append(M(X(cyl(2.9,L,0,14),F),'oilway'));t.append(M(X(cyl(2.4,7,L-6.5,20,6.2),F),'oilway'))
            t.append(M(X(cyl(2.9,80,-40,14),frame((m,0,0),(0,d[1],-d[0]))),'oilway'))
    t.append(M(ax(5.2,285,320,20,0),'steel'))
    t.append(M(ax(19,-277,-266,48,0),'machined'))
    for i in range(6): a=i*pi/3+.2;t.append(M(ax(5.1,-277,-258,18,0,33*np.sin(a),33*np.cos(a)),'machined'))
    t.append(M(box(252,314,-2.45,2.45,14.6,20),'machined'))
    for q in(-1,1): t.append(M(X(cyl(6,60,20,20),frame((THROW_X[0]+32.7,0,0),(0,*(-yz_(45*D+q*.35))))),'machined'))   # balancing drillings in the front weight
    s=cut(s,t);s=max(s.decompose(),key=lambda p:p.volume())
    return field_normals(finish(s.simplify(.25),34),g,dict(steel=(f,1)),far=1.6,maxang=60)
def yz_(a): return np.array([np.sin(a),np.cos(a)])
def chain():
    """two strands (double roller). Link frame: x travel, y across (engine -X or +X), z out of the loop; pins at x=+-P/2"""
    P=CHAIN_P;W=5.6
    def plate(y,t=1.2):
        c=(circle(3.75,-P/2,0,14)+circle(3.75,P/2,0,14)+rect(P,5.6));s=ext(c,-t/2,t/2);return T(s.rotate((90,0,0)),0,y,0)
    pin=lambda x,r,a,b,n=12:T(cyl(r,b-a,0,n).rotate((-90,0,0)),x,a,0)
    inner=[];outer=[]
    for yc in(-4.05,4.05):
        inner+=[M(plate(yc-3.05,1.),'steel'),M(plate(yc+3.05,1.),'steel')]
        for q in(-P/2,P/2): inner.append(M(pin(q,2.95,yc-2.45,yc+2.45,14),'ground'))
    outer=[M(plate(-8.35,1.),'darksteel'),M(plate(8.35,1.),'darksteel')]+[M(plate(0,.9),'darksteel')]+[M(pin(q,1.55,-9.4,9.4),'steel') for q in(-P/2,P/2)]
    i=union(inner)-union([pin(q,1.65,-20,20) for q in(-P/2,P/2)]);return i,union(outer)
def spro(N,hubparts):
    o=[]
    for xc in(-4.05,4.05): o.append(sprocket(N,CHAIN_P,4.3,3.1,0 if N<30 else 57.5,xc-2.15))
    return o
def main():
    kw=dict(sys='bottom',cut='keep')
    part('crankshaft',crank(),'Crankshaft','Turns the pistons\' push into rotation. It is one solid piece of about 25 kg. Its heavy lobes balance the pistons, and its rod pins sit 90 degrees apart, which is why this kind of engine burbles.',anim='crank',order=.9,explode=(0,0,-1,130),**{**kw,'sys':'bottom oil'})
    # --- rear seal, two halves
    A=lambda s:s.rotate((0,90,0))
    sl=union(M(rev([(41.5,0),(49.1,0),(49.1,11.6),(46.6,11.6),(46.6,2.2),(41.5,2.2)],56),'steel'),M(rev([(39.6,.2),(46.55,2.3),(46.55,9),(43.5,9),(43.5,5),(41.2,5.4),(41.6,8.8),(39.4,9),(38.08,6.8),(39.3,3)],56),'rubber'),M(T(rev([(40.4+1.3*np.cos(t),1.3*np.sin(t)) for t in np.linspace(0,2*pi,6,endpoint=False)],48),0,0,10.),'spring'))
    part('rear_seal',T(A(sl),-261.8),'Rear main seal','A soft rubber lip that rides on the spinning crankshaft and keeps the oil inside. The small coil spring around it holds the lip down. A worn one is the classic oil spot on the garage floor.',cut='clip',sys='bottom oil',order=.86,explode=(-1,0,0,120))
    # --- flexplate
    m=2*RING_GEAR_R/RING_T
    # flat hub, conical step, flat outer band
    disc=rx([(-276.15,18),(-276.15,60),(-283.5,84),(-283.5,166),(-289.5,168.5),(-289.5,172.3),(-292.3,172.3),(-292.3,166),(-286.3,163.6),(-286.3,82.6),(-279,58.6),(-279,18)],96)
    h=[];H=lambda r,a,q,n=20:h.append(ax(q,-300,-270,n,0,r*np.sin(a),r*np.cos(a)))
    for i in range(6): H(33,i*pi/3+.2,5.6,16);H(118,(i+.5)*pi/3,20,32)
    for i in range(6): H(146,i*pi/3,5.4,16)
    for i in range(6): H(98,i*pi/3,9,24)
    disc=M(disc-union(h),'steel');rg=ring_gear(m)
    part('flexplate',union(disc,rg),'Flexplate and ring gear','A thin steel plate that carries the engine\'s power to the automatic gearbox. The 153 teeth around the edge are for the starter motor, which has only 9, so it gets a 17 to 1 advantage when cranking.',anim='crank',order=.6,explode=(-1,0,0,260),cut='whole',sys='drive bottom')
    b=bolt(10,17,15,6.5,4,flange=True);I=[dict(M=frame((-279.05,33*np.sin(i*pi/3+.2),33*np.cos(i*pi/3+.2)),(-1,0,0))) for i in range(6)]
    part('flexplate_bolt',b,'Flexplate bolt','Six of these pass all of the engine\'s power to the gearbox.',inst=I,anim='crank',order=.58,explode=(-1,0,0,320),sys='drive bottom')
    # --- timing set. A roller seat sits at the BOTTOM of the crank sprocket and at the TOP of the cam sprocket at phi=0
    def place(ss,N,seat): return [Rx_(T(along_x(s),CHAIN_X),seat) for s in ss]
    def Rx_(s,a): return s.rotate((a*180/pi,0,0))
    # along_x sends local x to -z: seat i at angle (i+.5)*2pi/N from local +x, so seat at bottom after rotating by -(pi/N)
    cs_=[s for s in place(spro(23,0),23,pi/23)]
    c=union([M(s,'steel') for s in cs_],M(ax(28.5,251.2,268.4,64),'steel'))
    dot=lambda r,z0,x:M(T(along_x(cyl(1.7,3,-1.,14)),x,0,z0+r),'white')
    c=cut(c,M(ax(17.56,240,280,64,0),'machined'),M(box(240,280,-2.5,2.5,15,20.2),'machined'),dot(24.5,0,268.4-.5))
    part('crank_sprocket',c,'Crankshaft sprocket','23 teeth. It drives the camshaft through the chain at exactly half crank speed, so each valve opens once every two turns.',anim='crank',order=.72,explode=(1,0,0,150),sys='valvetrain drive',cut='keep')
    N=46;cs2=[T(along_x(s),CHAIN_X) for s in spro(46,0)];cs2=[Rx_(s,pi+pi/46) for s in cs2]
    d=M(rx([(251.75,0),(251.75,22.5),(255.6,24),(255.6,46),(256.2,58),(257.4,61),(266.6,61),(265.2,56),(264.2,48),(264.2,26),(266.2,24),(266.2,0)],80),'iron')
    w=[];W=lambda q:w.append(M(q,'iron'))
    for i in range(6): a=(i+.5)*pi/3;W(ax(9.5,240,280,32,0,41*np.sin(a),41*np.cos(a)))
    for y,z in((0,9.5),(8.227,-4.75),(-8.227,-4.75)): w.append(M(ax(4.3,240,280,18,0,y,z),'machined'))
    w.append(dot(54.,0,265.0))
    cam=cut(union(d,[M(s,'steel') for s in cs2]),w)
    part('cam_sprocket',T(cam.simplify(.13),0,0,CAM_Z),'Camshaft sprocket','46 teeth, twice as many as the crank sprocket, so the camshaft turns at half speed. The two white dots must line up when the chain is fitted. One tooth off and the engine barely runs.',anim='cam',order=.72,explode=(1,0,0,150),sys='valvetrain drive',cut='keep')
    part('cam_sprocket_bolt',bolt(7.1,16,13,5.5,4,flange=False),'Camshaft sprocket bolt','Three bolts fix the sprocket to the nose of the camshaft.',inst=[dict(M=frame((266.25,y,CAM_Z+z),(1,0,0))) for y,z in((0,9.5),(8.227,-4.75),(-8.227,-4.75))],anim='cam',order=.7,explode=(1,0,0,195),sys='valvetrain drive')
    i,o=chain();ct='The timing chain keeps the valves in step with the pistons. It has 60 links in two side-by-side rows, and at 5,000 rpm about 1,900 links pass over the crank sprocket every second.'
    part('chain_inner',i,'Timing chain, inner link',ct,anim='chain',order=.72,explode=(1,0,0,150),sys='valvetrain drive',cut='keep',tags=dict(link='inner'))
    part('chain_outer',o,'Timing chain, outer link',ct,anim='chain',order=.72,explode=(1,0,0,150),sys='valvetrain drive',cut='keep',tags=dict(link='outer'))
    import json;json.dump(dict(links=60,x=CHAIN_X,crank=dict(z=0,teeth=23,r=CHAIN_P/2/np.sin(pi/23)),cam=dict(z=CAM_Z,teeth=46,r=CHAIN_P/2/np.sin(pi/46)),
        note='At phi=0 a PIN (joint) sits exactly at the bottom of the crank sprocket (y=0) and another exactly at the top of the cam sprocket; 30 links each way between them. Even links inner, odd links outer. Link y axis (across) is along the crank, symmetric so sign does not matter. Scale spacing by loop length/60.'),open('out/chain.json','w'),indent=1)
    # --- timing cover: pressed steel
    P=cover_outline(9);body=cover_outline(-7)
    sk=dish(body,[(-.5,F0+.4),(0,F0+4),(.6,F0+22),(1.6,F0+30),(4,F0+35.5),(8,F0+38.6),(13,F0+40)],7.)
    inn=dish(body,[(1.6,F0-1),(1.6,F0+4),(2.2,F0+22),(3.2,F0+30),(5.4,F0+34.5),(8.8,F0+37),(13.3,F0+38.3)],7.)
    fl=yz(cext(cs(P),0,2.2,.5),F0+.45)
    pr=ax(33,F0+34,F0+43.4,56,1.5); emb=M(rx([(F0+38.3,48),(F0+38.3,66),(F0+41.6,63),(F0+42.4,60),(F0+42.4,54),(F0+41.6,51)],64),'paint')
    cv=union(M(union(sk,fl,pr),'paint'),T(emb,0,0,CAM_Z))
    ho=[M(inn,'iron'),M(ax(30.05,F0+28,F0+60,56,0),'machined')]
    ho+=[M(T(ax(3.6,F0-2,F0+6,16,0),0,y,z),'steel') for y,z in COVERB]
    cv=cut(cv,ho)
    # timing tab: scale beside the balancer rim, zero mark at a=TAB
    TAB=-38*D;R=86.;tb=[]
    pts=[];n=26
    for q in range(n+1): a=TAB+(q/n-.5)*.42;e=(1.6 if q%4==0 else 0);pts.append(((R+4-0*e)*np.sin(a),(R+4)*np.cos(a)))
    pts=pts+[((R-.2)*np.sin(TAB+(q/n-.5)*.42),(R-.2)*np.cos(TAB+(q/n-.5)*.42)) for q in range(n,-1,-1)]
    tab=yz(ext(cs(orient(pts)),0,30),F0+38)
    for q in range(-3,4): a=TAB+q*4*D*1.0;tab=tab-X(box(-1.1 if q else -1.7,1.1 if q else 1.7,-9,9,-9 if q else -13,1),np.array([[0,0,1,F0+68],[np.cos(a),-np.sin(a),0,(R+2)*np.sin(a)][:1]+[np.sin(a),0,(R+2)*np.sin(a)],[-np.sin(a),np.cos(a),0,(R+2)*np.cos(a)],[0,0,0,1]],float))
    # foot joining the tab to the cover
    ft=X(box(-14,14,-22,3.6,-1.2,1.2),np.array([[0,0,1,F0+39.6],[np.cos(TAB),np.sin(TAB),0,(R+.2)*np.sin(TAB)],[-np.sin(TAB),np.cos(TAB),0,(R+.2)*np.cos(TAB)],[0,0,0,1]],float))
    cv=union(cv,M(tab,'zinc'),M(ft,'zinc'))
    part('timing_cover',cv,'Timing cover','A pressed steel lid over the chain. The little notched scale on it is read with a flashing light to set the exact moment of the spark.',cut='clip',sys='structure valvetrain',order=.62,explode=(1,0,0,250))
    gp=yz(ext(cs(P)-cs(cover_outline(-5)),0,.3),F0+.08)-union([ax(3.8,F0-2,F0+6,14,0,y,z) for y,z in COVERB])
    part('timing_cover_gasket',M(gp,'gasket'),'Timing cover gasket','A paper gasket that keeps oil from seeping out around the cover.',cut='clip',sys='oil structure',order=.64,explode=(1,0,0,215))
    part('timing_cover_bolt',bolt(6,14,9,4.5,4,washer=6.2),'Timing cover bolt','Small bolts. The cover only has to hold oil in, not pressure.',inst=[dict(M=frame((F0+2.75,y,z),(1,0,0))) for y,z in COVERB],order=.6,explode=(1,0,0,300),sys='structure')
    fs=union(M(rev([(24,0),(30,0),(30,8),(28.6,8),(28.6,1.4),(24,1.4)],64),'steel'),M(rev([(23.5,.3),(28.5,1.5),(28.5,7),(26.6,7),(26.6,4),(25,4.2),(25,6.6),(23.6,6.6),(22.08,5),(23.4,2.6)],64),'rubber'))
    part('front_seal',T(along_x(fs),F0+34.6),'Front crankshaft seal','The rubber lip that keeps oil in where the crankshaft comes out of the front of the engine. It rubs on the smooth sleeve of the balancer.',cut='clip',sys='oil bottom',order=.61,explode=(1,0,0,340))
    sg=M(rx([(F0+22.8,17.8),(F0+22.8,30),(F0+25.2,40),(F0+26.6,40),(F0+24.4,29),(F0+24.4,17.8)],64),'steel')-M(box(200,330,-2.6,2.6,14,20.4),'steel')
    part('oil_slinger',sg,'Oil slinger','A spinning dished washer that throws oil away from the front seal before it can get there.',anim='crank',order=.66,explode=(1,0,0,195),sys='oil bottom',cut='keep')
    # --- balancer
    a0,a1=DAMPER_X;hub=rx([(F0+25,17.56),(F0+24.7,20),(F0+25.7,22),(a0+3,22),(a0+5,24),(a0+7,30),(a0+7,60),(a0+3,63),(a0+2,64),(a0+2,69.9),(a1-2,69.9),(a1-2,64),(a1-4,62.5),(a1-14,60),(a1-14,40),(a1-4,37),(a1,35),(a1,17.56)],72)
    hc=[M(box(200,340,-2.5,2.5,15,20.2),'machined')]+[M(ax(4.1,a0,a1+5,18,0,28*np.sin(i*2*pi/3),28*np.cos(i*2*pi/3)),'machined') for i in range(3)]+[M(ax(10,a0,a1,28,0,50*np.sin((i+.5)*2*pi/3),50*np.cos((i+.5)*2*pi/3)),'iron') for i in range(3)]
    E=dict(anim='crank',order=.5,sys='bottom drive',cut='keep')
    part('balancer_hub',cut(M(hub,'paint2'),hc),'Balancer hub','The inner half of the vibration damper, pushed tightly on to the crankshaft nose. Its smooth sleeve is what the front oil seal rubs on.',explode=(1,0,0,390),**E)
    part('balancer_rubber',M(rx([(a0+3,69.95),(a0+3,75.0),(a1-3,75.0),(a1-3,69.95)],96),'rubber'),'Balancer rubber ring','Every firing stroke twists the crankshaft like a spring. This rubber lets the outer ring lag behind and soak up that vibration, which could otherwise crack the crank.',explode=(1,0,0,390),**E)
    ring_=M(rx([(a0,75.05),(a0,83.2),(a0+.8,84),(a1-.8,84),(a1,83.2),(a1,75.05)],120),'paint2')
    # zero line: under the tab's zero at cylinder 1 top dead centre
    k=X(box(-.9,.9,-1.2,3,-50,50),np.array([[0,0,1,(a0+a1)/2],[np.cos(TAB),np.sin(TAB),0,84*np.sin(TAB)],[-np.sin(TAB),np.cos(TAB),0,84*np.cos(TAB)],[0,0,0,1]],float))
    ring_=cut(ring_,M(k,'white'),*[M(ax(4,a1-10,a1+2,18,0,79.4*np.sin(q),79.4*np.cos(q)),'machined') for q in(2.2,2.45,2.7)])
    part('balancer_ring',ring_,'Balancer ring','A heavy iron ring, about 3 kg, that floats on rubber. The white line across it marks the moment cylinder 1 reaches the top.',explode=(1,0,0,390),**E)
    # --- pulley
    p0,p1=CRANK_PULLEY_X;c0=BELT_X;R=CRANK_PULLEY_R
    pu=rx([(p0+.15,18),(p0+.15,42),(p0+3,46),(p0+3.2,62),(c0-9.4,R+4),(c0-8.6,R+6),(c0-7.4,R+6),(c0-6.6,R+4.5),(c0-3.4,R-8.5),(c0+3.4,R-8.5),(c0+6.6,R+4.5),(c0+7.4,R+6),(c0+8.6,R+6),(c0+9.2,R+4),(c0+5.4,R-10.8),(c0-3.2,R-10.9),(p0+5.6,60),(p0+5.4,45),(p0+2.6,40.5),(p0+2.6,18)],72)
    pu=cut(M(pu,'paint2'),*[M(ax(4.3,p0-5,p1+5,16,0,28*np.sin(i*2*pi/3),28*np.cos(i*2*pi/3)),'machined') for i in range(3)],*[M(ax(5.5,p0-5,p1+5,20,0,53*np.sin((i+.5)*pi/3),53*np.cos((i+.5)*pi/3)),'paint2') for i in range(6)])
    part('crank_pulley',pu,'Crankshaft pulley','Drives the V belt that spins the fan, the water pump and the alternator.',explode=(1,0,0,470),**{**E,'order':.3})
    part('crank_pulley_bolt',bolt(8,17,13,5.4,4,flange=True),'Pulley bolt','Three of these clamp the pulley to the balancer.',inst=[dict(M=frame((p0+2.7,28*np.sin(i*2*pi/3),28*np.cos(i*2*pi/3)),(1,0,0))) for i in range(3)],explode=(1,0,0,520),**{**E,'order':.28})
    cb=union(bolt(10.2,34,21,11,8),M(cyl(16.8,4.,-3.95,40)-cyl(5.3,9,-6,20),'steel'))
    part('crank_bolt',cb,'Crankshaft bolt','The big centre bolt that keeps the balancer on. Mechanics fit a socket here to turn the whole engine over by hand.',inst=[dict(M=frame((a1+4.1,0,0),(1,0,0)))],explode=(1,0,0,560),**{**E,'order':.28})
    key=M(rbox(253,312,-2.35,2.35,14.8,19.9,.6,.3),'steel')
    part('crank_key',key,'Crankshaft key','A small steel bar that locks the sprocket and balancer to the crank so they cannot slip out of time.',explode=(0,0,-1,130),anim='crank',order=.9,sys='bottom drive',cut='keep')
    save('bottom_crank')
def ring_gear(m):
    """153 teeth, trapezoid flanks (cheap but right at this size)"""
    N=RING_T;p=2*pi/N;P=[];rp=RING_GEAR_R
    for i in range(N):
        a=i*p
        for r,h in((rp-1.15*m,-.40),(rp,-.24),(rp+m*.92,-.12),(rp+m*.92,.12),(rp,.24),(rp-1.15*m,.40)): P.append((r*np.cos(a+h*p),r*np.sin(a+h*p)))
    return M(T(along_x(ext(cs(P)-circle(172.35,n=96),0,9.8)),-294.8),'steel')
def cover_outline(o):
    """timing cover outline (y,z), grown by o from the bolt line"""
    c=CS.batch_boolean([CS.circle(84,96).translate((0,CAM_Z))^CS.square((400,400)).translate((-200,CAM_Z-16)),CS([np.array([(-82.5,CAM_Z-14),(-76,60),(-72,2),(-60,-48),(-56,-51),(56,-51),(60,-48),(72,2),(76,60),(82.5,CAM_Z-14)],float)],FillRule.NonZero)],m3.OpType.Add)
    c=c.offset(-14,m3.JoinType.Round,2.,64).offset(14+o,m3.JoinType.Round,2.,64).simplify(.05);return np.asarray(c.to_polygons()[0])
if __name__=='__main__': main()
