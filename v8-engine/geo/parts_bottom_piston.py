"""Pistons, rings, wrist pins, connecting rods, rod bearings, rod bolts."""
from kit import *
from layout import *
from parts_bottom_sdf import field_normals
RW=22.0            # big end width (BANK_OFF leaves 22.2 per rod on the shared pin)
RB=28.3; SH=RB-.03 # rod bore and shell outside radius
UB={c:bank(side(c),1,0) for c in range(1,9)}
_part=part
def part(key,s,*a,**k):
    return _part(key,s if isinstance(s,dict) else s.simplify(.02),*a,**k)
def pinst(**k): return [dict(M=piston_M(c),c=c,explode=(*UB[c],k.get('d',230))) for c in range(1,9)]
GR=((34.0,32.0),(29.0,27.0),(23.6,18.8))   # ring grooves (top,bottom) above the pin
def piston():
    g=Grid((-54,54),(-54,54),(-31,43),1.5);x,y,z=g.x,g.y,g.z;ax_=np.abs(x);ay=np.abs(y);r=np.sqrt(x*x+y*y)
    out=smax(r-52.,np.maximum(z-42,-30-z),1)
    # slipper skirt: below the ring belt the sides are cut away around the pin
    out=smax(out,smin(17.5-z,smax(ax_-31-.18*np.maximum(17-z,0)*0,-(ax_-31)*0-99,1),5),5)
    skirt_end=smax(-28-z,-26.5-z+.012*x*x*0,2);out=np.maximum(out,skirt_end)
    boss=smax(np.sqrt(y*y+z*z)-17.,np.maximum(ax_-34.6,11.9-ax_),4); web=smax(ay-5,np.maximum(np.maximum(ax_-34,12.5-ax_),np.maximum(-4-z,z-34)),4)
    side_=smax(np.abs(ay-14.5)-3.2,np.maximum(np.maximum(ax_-33,12.-ax_)*1.,np.maximum(-9-z,z-34)),4)
    strut=smax(np.abs(ax_-27.5)-3.,np.maximum(ay-46.5,np.maximum(-17-z+.0*ay,z-30)),4)   # wall joining the pin boss to the skirt
    hollow=smax(r-41.,z-31.+.0035*r*r,11); hollow=smin(hollow,smax(r-46.6,z-16.2,5),3)
    hollow=smin(hollow,smax(ax_-11.6,np.where(z>0,np.sqrt(y*y+z*z)-21.5,ay-30),2),2);hollow_=hollow;hollow=smax(hollow,-smin(smin(boss,strut,6),web,5),5)
    f=smin(smax(out,-hollow,1),boss,3);f=np.maximum(f,-smax(ax_-11.5,np.where(z>0,np.sqrt(y*y+z*z)-20.8,ay-28),1))
    s=M(g.solid(f,1.).simplify(.25),'alu')
    R=50.72;k=41.
    prof=[(0,-32),(R,-32),(R,GR[2][1])]
    for a,b in GR[::-1]: d=45.6 if a<25 else 45.9;prof+=[(d,b),(d,a),(50.45,a)]+([(50.45,GR[1][1])] if a<25 else [(50.45,GR[0][1])] if a<30 else [])
    prof+=[(50.35,38.8),(49.6,COMP_H),(0,COMP_H)]
    s=s^M(rev(prof,96),'alu_mach')
    t=[M(T(along_x(cyl(PIN_R+.06,110,-55,48)),0,0,0),'machined')]
    for q in(1,-1): t.append(M(T(along_x(cyl(13.,8,.0 if q>0 else -8.,40)),q*33.9,0,0),'machined'))
    # valve reliefs from the true valve positions, mirrored so that one piston fits all eight holes
    P=np.linalg.inv(piston_M(1))
    for kd,rr in(('I',IN_R+1.6),('E',EX_R+1.6)):
        q=P@valve_M(1,kd); dep=-6.4 if kd=='I' else -8.4
        v=X(cyl(rr,30,dep,56),q)
        for a in(0,1):
            for b in(0,1): w=v.mirror((1,0,0)) if a else v;t.append(M(w.mirror((0,1,0)) if b else w,'alu_mach'))
    for i in range(12):
        a=(i+.5)*pi/6
        if abs(np.sin(a))>.3: t.append(M(X(cyl(1.6,14,0,10),frame((38*np.cos(a),38*np.sin(a),21.2),(np.cos(a),np.sin(a),0))),'machined'))
    s=cut(s,t);s=max(s.decompose(),key=lambda p:p.volume())
    return field_normals(finish(s.simplify(.06),30),g,dict(alu=(f,1)),far=1.)
def ring(prof,gap=.6,n=120,mat='steel'):
    s=rev(prof,n);return M(s-box(40,60,-gap/2,gap/2,-9,9),mat)
def expander():
    """crimped spring strip between the two oil rails"""
    n=36;P=[];a=np.linspace(0,2*pi,n*8,endpoint=False);w=np.sign(np.sin(a*n))*np.minimum(1,np.abs(np.sin(a*n))*1.7)
    inn=np.c_[(48.0+1.2*w)*np.cos(a),(48.0+1.2*w)*np.sin(a)];o=np.c_[(48.7+1.2*w)*np.cos(a),(48.7+1.2*w)*np.sin(a)]
    return M(ext(cs(o)-cs(inn),19.75,22.65)-box(40,60,-.4,.4,0,40),'spring')
def rod():
    """whole forging, then split at the bearing centre line"""
    L=ROD;g=Grid((-15,15),(-49,49),(-45,L+21),1.4);x,y,z=g.x,g.y,g.z;ay=np.abs(y);axx=np.abs(x)
    big=np.sqrt(y*y+z*z)-37.;sh=smax(sd_box(0*x,ay-33.2,z+1.,20,9.3,20.,4.),0*x+0*y+0*z-99,1)
    B=smax(smin(big,sh,8),axx-RW/2-.6,2.5)
    B=smin(B,smax(sd_box(0*x,y,z+36,30,9,5.5,3),axx-8.5,3),6)        # balance pad on the cap
    S=smax(np.sqrt(y*y+(z-L)**2)-16.6,axx-10.9,2);S=smin(S,sd_box(x,y,z-L-15,6,7,4,2),5)
    t=np.clip((z-30)/(L-45),0,1);hw=15.8-5.0*t;beam=smax(ay-hw,np.maximum(axx-8.6,np.maximum(22-z,z-L+8)),2.5)
    flu=smax(smax(ay-hw+4.2,3.0-axx,2.2),np.maximum(43-z,z-L+24),7)
    f=smin(smin(B,beam,14),S,10);f=smax(f,-flu,2)
    s=M(g.solid(f,1.).simplify(.13),'steel')
    t=[M(T(along_x(cyl(RB,40,-20,80)),0,0,0),'machined'),M(T(along_x(cyl(PIN_R+.02,40,-20,48)),0,0,L),'machined'),M(box(RW/2,20,-60,60,-60,42),'machined'),M(box(-20,-RW/2,-60,60,-60,42),'machined')]
    t+=[M(box(a,b,-60,60,L-23,L+40),'machined') for a,b in((10.95,20),(-20,-10.95))]
    for q in(1,-1):
        t+=[M(T(cyl(4.95,80,-40,20),0,q*34.),'machined'),M(T(rect(26,15.0,0).extrude(20),0,q*(34+.9),13.4),'machined'),M(T(cyl(8.6,20,-39.5,28),0,q*34.6),'machined')]
    s=cut(s,t);nm=lambda q:field_normals(finish(max(q.decompose(),key=lambda p:p.volume()).simplify(.03),30),g,dict(steel=(f,1)),far=1.)
    H=box(-50,50,-90,90,.03,300);tang=lambda z0,z1,s=1:M(box(-6,-1.5,*((RB-3,RB+1.6) if s>0 else(-RB-1.6,-RB+3)),z0,z1),'machined')
    return nm(cut(s^M(H,'machined'),tang(-1,4.5))),nm(cut(s-M(box(-50,50,-90,90,-.03,300),'machined'),tang(-4.5,1,-1)))
if __name__=='__main__':
    kw=dict(sys='bottom',order=.8,cut='keep')
    part('piston',piston(),'Piston','Burning fuel pushes down on this aluminium plug with about 4 tonnes at full throttle. At 5,000 rpm it stops and reverses 167 times every second. The scoops in the top leave room for the valves.',inst=pinst(),anim='piston',**kw)
    ri=dict(anim='piston',**kw)
    def rinst(a,d=230): return [dict(M=piston_M(c)@np.block([[np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]),np.zeros((3,1))],[np.zeros((1,3)),np.ones((1,1))]]),c=c,explode=(*UB[c],d)) for c in range(1,9)]
    part('ring_top',ring([(46.4,32.1),(50.5,32.1),(50.75,32.5),(50.75,33.5),(50.5,33.9),(46.4,33.9)],n=100,mat='darksteel'),'Top compression ring','A springy iron ring that seals the burning gas above the piston. It gets so hot that the small gap is needed: without it the ends would meet, and the ring would jam and break.',inst=rinst(.6),**ri)
    part('ring_second',ring([(46.4,27.1),(50.75,27.1),(50.62,28.9),(46.4,28.9)],n=100,mat='iron'),'Second compression ring','Catches gas that slips past the top ring. Its face is tapered by about one degree so it also scrapes oil down the wall like a squeegee.',inst=rinst(2.7),**ri)
    rail=ring([(47.2,-.3),(50.6,-.3),(50.75,-.1),(50.75,.1),(50.6,.3),(47.2,.3)],n=88,mat='chrome')
    I=[]
    for q,z in((3.6,19.3),(4.6,23.05)):
        for d in rinst(q): d['M']=d['M']@np.array([[1,0,0,0],[0,1,0,0],[0,0,1,z],[0,0,0,1.]]);I.append(d)
    part('ring_oil_rail',rail,'Oil ring rail','Two razor-thin steel rails wipe oil off the cylinder wall on every stroke. They leave a film only a few thousandths of a millimetre thick.',inst=I,**ri)
    part('ring_oil_expander',expander(),'Oil ring expander','A crimped spring strip that pushes the two oil rails out against the wall. The scraped-off oil drains through it and back through holes in the piston.',inst=rinst(1.5),**ri)
    part('wrist_pin',M(along_x(rev([(6.9,-33.4),(11.2,-33.4),(PIN_R-.02,-32.8),(PIN_R-.02,32.8),(11.2,33.4),(6.9,33.4),(6.2,29),(6.2,-29)],48)),'ground'),'Wrist pin','The hollow steel pin that joins the piston to its rod. Everything the burning fuel does to the piston goes through this finger-thick tube.',inst=pinst(),anim='piston',**kw)
    r,cp=rod()
    def ri_(d,down=None): return [dict(M=rod_M(c),c=c,explode=(*(UB[c] if down is None else (0,0,-1)),d)) for c in range(1,9)]
    part('rod',r,'Connecting rod','Links the piston to the crankshaft and turns up-and-down into round-and-round. At high speed the hardest job is not pushing: it is yanking the piston to a stop, a pull of well over a tonne.',inst=ri_(230),anim='rod',**kw)
    part('rod_cap',cp,'Rod cap','The lower half of the rod\'s big end, unbolted so the rod can be fitted around the crank. Rod and cap are machined as a pair and must never be mixed up.',inst=ri_(330,1),anim='rod',**kw)
    p=[(0,-37.),(3.6,-37.),(4.7,-36.)]+[(4.7 if i%2 else 4.15,q) for i,q in enumerate(np.linspace(-35.6,-27,17))]+[(4.7,-26),(4.7,-8),(4.1,-6),(4.1,3),(4.85,5),(4.85,13.8),(0,13.8)]
    b=union(rev(p,20),rbox(-6.6,6.6,-4.4,7.2,13.5,19.4,2.2,.9));I=[]
    for q in(1,-1):
        for d in ri_(250):
            A=np.eye(4);A[:3,3]=(0,q*34,0)
            if q<0: A[0,0]=A[1,1]=-1
            d['M']=d['M']@A;I.append(d)
    part('rod_bolt',M(b,'darksteel'),'Rod bolt','Two of these per rod hold it on the crank. Tightening stretches each one by about a tenth of a millimetre. If one lets go, the rod usually comes out through the side of the block.',inst=I,anim='rod',**kw)
    I=[]
    for q in(1,-1):
        for d in ri_(365,1): A=np.diag([1.,-1,-1,1]);A[:3,3]=(0,q*34,-19.6);d['M']=d['M']@A;I.append(d)
    part('rod_nut',nut(9.5,8.6,14.3),'Rod bolt nut','Holds the rod cap on. Tightened to about 60 newton metres.',inst=I,anim='rod',**{**kw,'order':.78})
    h=CS.square((200,100)).translate((-100,.05));ri0=RODJ_R+.05
    c=lambda a,b_,w:ext((circle(a,n=80)-circle(b_,n=80))^h,-w/2,w/2)
    s=M(c(SH,ri0+.4,20.4),'steel')+M(c(ri0+.4,ri0,20.4),'babbitt')+M(box(ri0+.3,RB+1.3,.06,4,-5,-1.8)^c(RB+1.3,ri0,30),'steel')
    s=s.simplify(.004)
    U=np.eye(4);U[:3,:3]=np.array([[0,0,1.],[1,0,0],[0,1,0]]);D_=np.eye(4);D_[:3,:3]=np.array([[0,0,1.],[-1,0,0],[0,-1,0]]);I=[]
    for m,dd,dn in((U,205,None),(D_,300,1)):
        for d in ri_(dd,dn): d['M']=d['M']@m;I.append(d)
    part('rod_bearing',s,'Rod bearing shell','A steel half-ring faced with a soft metal that lets grit sink in instead of scratching the crank. The oil film it runs on is about 0.05 mm thick.',inst=I,anim='rod',**kw)
    save('bottom_piston')
