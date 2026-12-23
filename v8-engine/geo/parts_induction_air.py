"""Air cleaner, fuel pump, fuel line, inline filter."""
from induction_dims import *
UP=lambda d,o:dict(explode=(0,0,1,d),order=o)
def sheet(P,t,n=72):
    """stamped sheet of revolution from an (r,z) polyline, thickness t"""
    P=np.asarray(P,float);e=np.diff(P,axis=0);e/=np.linalg.norm(e,axis=1,keepdims=True);nn=np.c_[-e[:,1],e[:,0]];a=np.r_[nn[:1],nn];b=np.r_[nn,nn[-1:]];m=(a+b)/(1+(a*b).sum(1))[:,None];return rev(np.r_[P+m*t/2,(P-m*t/2)[::-1]],n)
def rnd(P,r=3.,k=2):
    """round the corners of a polyline"""
    P=np.asarray(P,float);o=[P[0]]
    for i in range(1,len(P)-1):
        a,b,c=P[i-1],P[i],P[i+1];u=(a-b);v=(c-b);d=min(r,np.linalg.norm(u)*.45,np.linalg.norm(v)*.45);p=b+u/np.linalg.norm(u)*d;q=b+v/np.linalg.norm(v)*d
        for t in np.linspace(0,1,k): o.append((1-t)**2*p+2*t*(1-t)*b+t*t*q)
    return np.array(o+[P[-1]])
base=sheet(rnd([(64.3,412),(64.3,407),(100,407),(118,411.6),(124,411.6),(124,414.6),(127,414.6),(127,411.6),(161,411.6),(168,409),(176.5,411),(177.4,418),(174.6,418)],2.5),1.1)
part('air_cleaner_base',M(base,'chrome'),'Air cleaner base','A pressed steel pan that carries the filter and sits on the mouth of the carburettor.',cut='clip',sys='air',**UP(735,.05))
part('air_cleaner_seal',M(rev([(64,405.05),(68.6,405.05),(68.8,406.3),(64,406.3)],64),'rubber'),'Air cleaner seal','Makes sure every bit of air goes through the paper and not around it.',cut='clip',sys='air',**UP(700,.06))
lid=sheet(rnd([(3.6,480.),(16,480.),(22,484.3),(60,484.3),(130,480.5),(162,477),(173,474),(177.6,467),(177.6,461),(175.2,461)],5,3),1.1)
bead=[sheet(rnd([(r-4,484.9-.0*r),(r,486.4),(r+4,484.9)],2),.5) for r in()]
part('air_cleaner_lid',M(lid,'chrome'),'Air cleaner lid','One wing nut and it lifts off. Under full power this engine swallows about 9,000 litres of air a minute, a small room every few minutes.',cut='clip',sys='air',**UP(990,.0))
N=100;p=[]
for i in range(N): p+=[(132.5,(i+.0)*2*pi/N),(157.,(i+.5)*2*pi/N)]
p=np.array(p);nn=len(p);t=.55
def zig(d): return [((r+(d if r<140 else d))*np.cos(a),(r+d)*np.sin(a)) for r,a in p]
c=cs(zig(2.4))-cs(zig(-2.4))
part('air_filter_paper',M(ext(c,417.5,470.4),'paper'),'Filter paper','Pleated so that more than half a square metre of paper fits in a ring you can hold in one hand. It stops dust thinner than a hair, which would grind the cylinders away like sandpaper.',cut='clip',sys='air',crease=20,**UP(850,.03))
cap=rev([(128.4,412.4),(161.4,412.4),(162.4,413.4),(162.4,416.4),(161.4,417.4),(128.4,417.4),(127.9,416.4),(127.9,413.4)],72)
part('air_filter_ends',M(cap,'red')+M(cap.translate((0,0,58.1)),'red'),'Filter end rings','Soft rings moulded onto both ends of the paper. The lid squeezes them to make an airtight seal.',cut='clip',sys='air',**UP(850,.03))
# expanded-metal screen: one diagonal strand, many copies
zs=np.linspace(417.2,470.6,9);an=np.linspace(-.16,.16,9);nst=60
strand=pipe(np.c_[159.6*np.cos(an),159.6*np.sin(an),zs],.55,5)
strand2=pipe(np.c_[160.4*np.cos(an),-160.4*np.sin(an),zs],.55,5)
R=lambda a:frame((0,0,0),(0,0,1),(np.cos(a),np.sin(a),0))
for k,s_ in(('a',strand),('b',strand2)): part('air_filter_screen_'+k,M(s_,'steel'),'Filter screen','A wire mesh that protects the paper and stops a backfire from setting it alight.',inst=[dict(M=R(2*pi*i/nst)) for i in range(nst)],cut='whole',sys='air',**UP(850,.03))
part('air_cleaner_stud',M(ccyl(2.95,105,393,.5,16),'zinc'),'Air cleaner stud','Runs from the middle of the carburettor up through the lid.',cut='whole',sys='air',**UP(650,.07))
w=ccyl(7.5,2.4,480.7,.4,32)+rev([(0,483),(6.4,483),(5,491.5),(4.4,492),(0,492)],28)
wing=cext(CS.batch_boolean([hull_ for hull_ in[CS.batch_hull([circle(2.6,sx*5,2,14),circle(4.6,sx*15,8.5,20)]) for sx in(1,-1)]],m3.OpType.Add)-circle(2.2,15,8.5,14)-circle(2.2,-15,8.5,14),-1.5,1.5,.6).rotate((90,0,0)).translate((0,0,483.6))
part('wing_nut',M(union(w,wing)-cyl(3.05,30,470,18),'chrome'),'Wing nut','The only fastener on the engine meant to be undone by hand.',cut='whole',sys='air',explode=(0,0,1,1060),order=0.)
# ================================================================= fuel pump, local frame: x along the engine, y up the pad, z out of the block
BP=json.load(open('out/block_points.json'))['fuel_pump_pad'];FC,FN=np.array(BP['c']),np.array(BP['n']);FF=frame(FC,FN);loc=lambda *q:(FF@np.array([*q,1.]))[:3]
IF=dict(x=194.1,r=17.,ecc=5.)
_e=json.load(open('out/cam_points.json'))['fuel_eccentric'];IF.update(x=_e['x'],r=_e['r'],ecc=_e['offset'])
PZ,DZ=17.,58.;Dd=dict(explode=(0,-.95,-.3,260),order=.26);DE=lambda y:dict(explode=tuple((np.array([0,-.95,-.3])*260+FF[:3,1]*y)/np.linalg.norm(np.array([0,-.95,-.3])*260+FF[:3,1]*y))+(float(np.linalg.norm(np.array([0,-.95,-.3])*260+FF[:3,1]*y)),),order=.26)
AX=frame((0,0,DZ),(0,1,0));axd=lambda s:X(s,AX)            # AX: z' = local y (diaphragm axis)
g=Grid((-42,42),(-26,26),(-1,92),1.4);x,y,z=g.x,g.y,g.z
rr=np.sqrt(x**2+(z-DZ)**2)
o=sd_box(x,y,z-28,12.5,14.5,34,6);o=smin(o,np.maximum(rr-(22-.55*(y+4)),np.maximum(y-15,-18-y)),8);o=smin(o,np.maximum(np.sqrt(np.maximum(np.abs(x)-20,0)**2+y*y)-18.,z-8.5),6);o=smin(o,np.maximum(rr-35.5,np.maximum(-21.3-y,y+15.5)),3)
for q in(1,-1): o=smin(o,sd_seg(x,y,z,(q*10,0,PZ),(q*15.5,0,PZ),6.5),4)
o=smin(o,sd_box(x,y-13,z-30,1.6,4,26,1.5),4)
vi=sd_box(x,y+1,z-34,8.8,11,36,5);vi=smin(vi,np.maximum(rr-(23-.6*(y+8)),np.maximum(y-6,-30-y)),5)
B=M(solidify(g,np.maximum(np.maximum(o,-z+.35),-21.2-y),tri=2300),'alu');V=M(solidify(g,np.maximum(vi,-z-20),tri=1000),'alu')
scrA=[(31.6*np.cos(a),31.6*np.sin(a)) for a in np.arange(8)*pi/4+pi/8]
tl=[V,M(cyl(13.2,14,-2,40),'alu_mach'),M(box(-60,60,-40,40,-9,.3),'alu_mach'),M(cyl(3.05,60,-30,16).rotate((0,90,0)).translate((0,0,PZ)),'alu_mach'),M(box(-60,60,-40,-21.2,-9,120),'alu_mach')]
tl+=[M(cyl(4.4,40,-10,18).translate((q*BP['bolts_dx'],0,0)),'alu_mach') for q in(1,-1)]+[M(cyl(8.6,40,8.4,24).translate((q*BP['bolts_dx'],0,0)),'alu_mach') for q in(1,-1)]
tl+=[M(axd(cyl(2.2,20,-30,12).translate((a,b,0))),'alu_mach') for a,b in scrA]+[M(cyl(1.6,20,-10,10).translate((0,0,0)).rotate((90,0,0)).translate((0,-15,30)),'alu_mach')]
B=cut(B,tl)
I0=[dict(M=FF)]
part('fuel_pump_body',B,crease=48,label='Fuel pump body',info='This pump needs no electricity: a lever reaches into the engine and is rocked by the camshaft, once for every two turns of the crankshaft.',inst=I0,cut='clip',sys='fuel',**DE(0))
low=rev([(0,-52),(20,-52),(25,-49),(27,-44),(27.5,-31),(29,-29),(35,-28.8),(35.5,-28),(35.5,-23.2),(35,-22.7),(0,-22.7)],72)
for q in(1,-1): low=low+ccyl(7.5,16,24,.8,28).rotate((0,q*90,0)).translate((0,0,-42))
low=M(axd(low),'alu')
wall=.0
ins=[cut(rev([(0,-49),(19,-49),(22.5,-47),(24,-43.5),(24,-36.5),(0,-36.5)],48),box(-1.7,1.7,-40,40,-60,-30)),rev([(0,-34),(25,-34),(26.6,-28),(28,-22),(0,-22)],56)]+[cyl(6.6,10,-40,24).translate((q*12,0,0)) for q in(1,-1)]
ins+=[cyl(2.6,30,18,16).rotate((0,q*90,0)).translate((0,0,-42)) for q in(1,-1)]+[cyl(5.05,12,33.5,20).rotate((0,q*90,0)).translate((0,0,-42)) for q in(1,-1)]
low=cut(low,[M(axd(i),'alu_mach') for i in ins],[M(axd(cyl(2.2,20,-35,12).translate((a,b,0))),'alu_mach') for a,b in scrA])
part('fuel_pump_lower',low,'Fuel pump valve body','Holds two one-way valves: one lets fuel in, the other lets it out. The pressure is only about 0.4 bar, less than a fifth of what is in a car tyre.',inst=I0,cut='clip',sys='fuel',**DE(-75))
dia=rev([(0,-22.5),(19,-22.5),(23,-24.4),(27,-22.5),(35.2,-22.5),(35.2,-21.5),(27,-21.5),(23,-23.4),(19,-21.5),(0,-21.5)],64)-union([cyl(2.3,10,-30,10).translate((a,b,0)) for a,b in scrA])
d=M(dia,'rubber')+M(ccyl(17.5,1.2,-21.45,.4,40)+rev([(16.6,-20.6),(17.5,-20.6),(17.5,-17.5),(16.6,-17.5)],40)+ccyl(2.6,26,-21,.4,16)+ccyl(5.2,2.2,3.4,.5,20),'zinc')+M(ccyl(17.5,1.2,-23.75,.4,40)+hexhead(8,2.6,-26.3),'zinc')
ECC=IF['ecc'];LA=143.;amp=float(np.degrees(ECC/LA));stk=float(np.radians(amp)*(DZ-PZ));cph=400.9
sld=[round(float(v)*stk,3) for v in FF[:3,1]]
part('fuel_pump_diaphragm',X(d,AX),'Pump diaphragm','A flexible rubber disc. The lever pulls it up to suck fuel in, then the spring pushes it back to squeeze the fuel out towards the carburettor.',inst=I0,anim='fuelslide',tags=dict(slide=sld,phase=cph),cut='keep',sys='fuel',**DE(-38))
part('fuel_pump_spring',M(X(coil(12.5,1.7,17.5,3,8,20,z=-20.2),AX),'spring'),'Diaphragm spring','This spring, not the lever, sets the fuel pressure. When the carburettor is full it simply stays squeezed and the pump stops delivering by itself.',inst=I0,cut='keep',sys='fuel',**DE(-24))
def valve_(q): # flips for in/out
    s=M(rev([(4.2,-35.9),(6.5,-35.9),(6.5,-34.6),(4.2,-34.6)],28)+rbox(-6.3,6.3,-.8,.8,-35.9,-34.7,.4,.1),'brass')+M(ccyl(5.1,.9,-34.45,.2,24),'rubber')+M(coil(2.4,.45,3.6,3,6,12,z=-33.5),'spring')+M(tube(6.5,5.6,4.4,-34.6,28)+cyl(6.5,.7,-30.2,28)-cyl(2.,10,-35,12),'brass')
    return s
for q,k,l in((-1,'in','Inlet valve'),(1,'out','Outlet valve')):
    s=valve_(q); s=s if k=='in' else s.rotate((180,0,0)).translate((0,0,-66.6))
    part('fuel_pump_valve_'+k,X(s.translate((q*12,0,0)),AX),l,'A thin disc held shut by a feather-light spring. Fuel can push past it one way only.',inst=I0,cut='clip',sys='fuel',**DE(-56))
part('fuel_pump_screw',M(ccyl(2.1,12.5,-12.2,.3,12)+rev([(0,0),(4,0),(4,.8),(2.6,2.5),(0,2.8)],18)-box(-5,5,-.5,.5,1.7,4),'zinc'),'Pump screw','Clamps the two halves of the pump together with the diaphragm in between.',inst=[dict(M=FF@AX@frame((a,b,-28.9),(0,0,-1))) for a,b in scrA],cut='whole',sys='fuel',**DE(-105))
# rocker arm in world -> local(pivot)
PV=loc(0,0,PZ);RF=frame(PV,(0,0,1));ex=IF['x']-FC[0];cc=np.array([0.,CAM_Z]);er=IF['r']
dirc=np.array([-.35,-.9367]);tip=cc+dirc*(er+7.6)
W=[(PV[1],PV[2]),(-123,36.),(-96,50),(-70,64.5),(-46,79.5),tuple(tip+np.array([-9,-1.5])),tuple(tip+np.array([4,.6]))]
C2=cr(np.c_[np.zeros(len(W)),np.array(W)],26)[:,1:]
xs=np.interp(np.arange(26),[0,8,17,25],[0,0,ex,ex])
def bar(C,xs,w,hh):  # flat bar following the curve in (y,z), lateral shift xs
    P=np.c_[xs,C]; t=np.gradient(C,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);nn=np.c_[-t[:,1],t[:,0]];h=np.interp(np.linspace(0,1,len(C)),[0,.3,1],hh);w=np.interp(np.linspace(0,1,len(C)),[0,.4,1],w);b=1.
    V=[]
    for i in range(len(C)):
        for a,e in((-1,-1+.35),(-1+.35,-1),(1-.35,-1),(1,-1+.35),(1,1-.35),(1-.35,1),(-1+.35,1),(-1,1-.35)): V.append((P[i,0]+a*w[i]/2,P[i,1]+nn[i,0]*e*h[i]/2,P[i,2]+nn[i,1]*e*h[i]/2))
    F=[];n=len(C);k=8
    for i in range(n-1):
        for j in range(k): a0,b0=i*k+j,i*k+(j+1)%k;F+=[(a0,b0,b0+k),(a0,b0+k,a0+k)]
    for j in range(1,k-1): F+=[(0,j+1,j),((n-1)*k,(n-1)*k+j,(n-1)*k+j+1)]
    s=from_mesh(V,F);return s if s.volume()>0 else from_mesh(V,np.array(F)[:,::-1])
arm=bar(C2,xs+0.,(8.,8.,7.),(13,9.5,7))
hub=cyl(8,15.6,-7.8,28).rotate((0,90,0))
pad=X(cyl(15,8,-4,40).translate((0,0,0)).rotate((90,0,0))^box(-9.5,9.5,-4,4,9.6,15),frame((ex,tip[0]-dirc[0]*(7.55-15),tip[1]-dirc[1]*(7.55-15)),(0,*(-dirc)),(0,1,0)))
fk=X(union(rbox(-7,7,-2,2,-DZ-7+PZ+0,-2,1,.5).rotate((0,0,0)).translate((0,0,0))),np.diag([1.,1,-1,1])@np.eye(4)) if 0 else rbox(-7.2,7.2,-2.2,2.2,2,DZ-PZ+8,2,.5)-CS.batch_hull([circle(3.2,0,DZ-PZ,16),circle(3.2,0,DZ-PZ+12,16)]).extrude(20).rotate((90,0,0)).translate((0,10,0))
aw=arm.translate((0,-PV[1],-PV[2]))+pad.translate((0,-PV[1],-PV[2]))
Rl=FF.copy();Rl[:3,3]=0
aw=union(aw,X(union(hub,fk.translate((0,-1.6,0))),Rl))
rch=M(aw,'steel')-X(cyl(3.05,40,-20,16).rotate((0,90,0)),Rl)
part('fuel_pump_arm',rch,'Pump rocker arm','Its far end rubs on an off-centre ring on the camshaft and is pushed about %.0f millimetres each time.'%(2*ECC),inst=[dict(M=RF)],anim='fuelarm',tags=dict(amp=-amp,phase=cph),cut='keep',sys='fuel',explode=(0,-.95,-.3,150),order=.27)
part('fuel_pump_pin',M(ccyl(2.95,29,-14.5,.4,18).rotate((0,90,0)).translate((0,0,PZ)),'ground'),'Rocker arm pin','The pivot of the lever.',inst=I0,cut='whole',sys='fuel',**DE(0))
part('fuel_pump_gasket',M(ext(rect(76,36,17.9)-circle(13.6,n=40)-circle(4.5,28,0,16)-circle(4.5,-28,0,16),.06,.26),'gasket'),'Fuel pump gasket','Keeps the engine oil in where the lever passes through the block.',inst=I0,cut='clip',sys='fuel',explode=(0,-.95,-.3,190),order=.265)
part('fuel_pump_bolt',bolt(8,24,af=13,washer=8.2,thread=14,mat='zinc'),'Fuel pump bolt','Two bolts and the pump comes off, a ten-minute roadside repair.',inst=[dict(M=FF@frame((q*BP['bolts_dx'],0,8.4+1.75),(0,0,1))) for q in(1,-1)],cut='whole',sys='fuel',explode=(0,-.95,-.3,390),order=.25)
# ================================================================= line and filter
oF=FF@AX@frame((0,0,-42),(1,0,0));O=lambda d:(oF@np.array([0,0,d,1]))[:3];iF=FF@AX@frame((0,0,-42),(-1,0,0));Iin=lambda d:(iF@np.array([0,0,d,1]))[:3]
FY,FZ=-64.,391.5
L1=cr([O(41),O(50),(259,-160,-12),(261,-170,20),(260,-173,70),(259,-170,120),(253,-146,160),(246,-128,195),(238,-120,250),(231,-114,310),(216,-100,356),(194,-78,384),(176,FY,FZ),(166,FY,FZ)],56)
L2=cr([(114,FY,FZ),(106,FY,FZ),(96,FY,394.5),(88,FY,396.2),(74,FY,396.2)],20)
tubeM=lambda L:M(pipe(L,3.9,8),'zinc')
part('fuel_line',tubeM(L1),'Fuel line','A steel tube that carries fuel from the pump up to the carburettor, kept away from the hot exhaust so the fuel cannot boil inside.',cut='whole',sys='fuel',explode=(.75,-.5,.45,330),order=.18)
part('fuel_line_short',M(pipe(L2,3.9,10,ri=2.7),'zinc'),'Fuel line, filter to carburettor','The last few centimetres of the journey from the tank.',cut='clip',sys='fuel',explode=(.55,-.35,.75,560),order=.17)
nutf=M(hexhead(13,9,0)+ccyl(5.2,2,8.8,.5,20)+ccyl(4.9,4.5,-4.2,.4,20)-cyl(4.1,40,-10,16),'brass')
fl=[oF@frame((0,0,40.2),(0,0,1)),]
part('flare_nut',nutf,'Flare nut','Squeezes the flared end of the steel tube against its seat. No washer, no glue, yet it seals petrol under pressure.',inst=[dict(M=oF@frame((0,0,40.3),(0,0,1)),explode=(.35,-.85,-.35,330)),dict(M=iF@frame((0,0,40.3),(0,0,1)),explode=(-.35,-.85,-.35,330))],cut='whole',sys='fuel',order=.18)
stub=cr([Iin(41),Iin(52),Iin(64)+np.array([0,-2,0]),Iin(78)+np.array([0,-6,-3])],14)
part('fuel_inlet_hose',M(pipe(stub,3.9,8,ri=2.7),'zinc')+M(pipe(stub[8:],7,10,ri=4.05),'rubber'),'Hose from the tank','Fuel arrives here from the tank at the back of the car, sucked up to five metres by this little pump.',cut='whole',sys='fuel',explode=(-.35,-.85,-.35,330),order=.18)
FI=frame((114,FY,FZ),(1,0,0),(0,0,1));fx=dict(explode=(.55,-.35,.75,480),order=.175)
can=rev([(3.95,-1),(5.4,-1),(5.4,5),(10.8,8),(10.8,44),(5.4,47),(5.4,53),(3.95,53),(3.95,46),(9.6,43.4),(9.6,8.6),(3.95,6)],40)
part('fuel_filter',M(can-tube(12,10.2,30,11,32),'glass')+M(union([tube(11.3,10.86,3,k,40) for k in(6.9,42.1)]),'chrome') if 0 else M(can,'glass'),'Inline fuel filter','A last trap for rust and grit from the tank. The jets behind it are finer than a millimetre in places, so one flake could block them.',inst=[dict(M=FI)],cut='clip',sys='fuel',**fx)
fp=[]
for i in range(18): fp+=[(4.4*np.cos(i*2*pi/18),4.4*np.sin(i*2*pi/18)),(8.4*np.cos((i+.5)*2*pi/18),8.4*np.sin((i+.5)*2*pi/18))]
fp=np.array(fp);k=np.linalg.norm(fp,axis=1)[:,None]
part('fuel_filter_paper',M(ext(cs(fp+fp/k*.5)-cs(fp-fp/k*.5),10.6,40.4),'paper')+M(ccyl(9.2,1.4,9.1,.3,28)-cyl(3.4,5,8,16),'red')+M(ccyl(9.2,1.4,40.5,.3,28),'red'),'Fuel filter paper','Catches particles about a tenth as thick as a hair.',inst=[dict(M=FI)],cut='keep',sys='fuel',crease=25,**fx)
save('induction_air')
# ================================================================= flows
ar=[]
for i in range(16):
    a=2*pi*i/16+.1;xb,sb=((PX_:=27.) if np.cos(a)>0 else -27.),(1 if np.sin(a)>0 else -1);u=lambda r,z,da=0:(r*np.cos(a+da),r*np.sin(a+da),z)
    ar.append(resample(cr([u(300,418,-.35),u(235,432,-.18),u(190,442,-.06),u(158,446),u(128,447),u(95,446),(xb*1.15+20*np.cos(a),sb*24+20*np.sin(a),436),(xb,sb*24,412),(xb,sb*24,392)],50),10))
flow('air_in',kind='air',label='Air through the filter',paths=ar,r=7)
D0=[loc(0,-46,DZ)]
P=np.r_[[stub[-1]],stub[::-1][::4],[Iin(24),Iin(12),(FF@AX@np.array([-12,0,-34,1]))[:3],(FF@AX@np.array([0,0,-28,1]))[:3],(FF@AX@np.array([12,0,-34,1]))[:3],O(12),O(24),O(40)],L1[3:],[(140,FY,FZ)],L2[1:]]
q=np.r_[True,np.linalg.norm(np.diff(P,axis=0),axis=1)>.5];flow('fuel_line',kind='fuel',label='Fuel from the pump to the carburettor',paths=[resample(P[q],8)],r=2.6)
