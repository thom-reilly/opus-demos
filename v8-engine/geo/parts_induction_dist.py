"""Distributor, ignition coil, plug wires."""
from induction_dims import *
from induction_dims import _k
DX,DY=DIST['x'],DIST['y']; W0=lambda s:s.translate((DX,DY,0)); A1=-22.5*D
TERM=[(c,A1-i*pi/4) for i,c in enumerate(FIRE)]; TR=33.
al=lambda s:M(s,'alu');am=lambda s:M(s,'alu_mach');st=lambda s:M(s,'steel');br=lambda s:M(s,'brass');gr=lambda s:M(s,'ground');zn=lambda s:M(s,'zinc');rot=lambda s,a:s.rotate((0,0,a/D))
def UB(d,o=.27,k=.5): v=np.array([-k,0,1.]);n=np.linalg.norm(v);return dict(explode=(*(v/n),d),order=o)
Fv=lambda a,z=0:frame((0,0,z),(np.cos(a),np.sin(a),0),(-np.sin(a),np.cos(a),0))      # local z radially outward at angle a, local x tangential
# ---------------------------------------------------------------- shaft with gear: tooth SPACE faces +Y at cam height (cam has a tooth at -Y)
GW=19.;gz=CAM_Z-GW/2;N=DIST['teeth'];mod=2*DIST['gear_r']/N
G=gear(N,mod,GW,bore=0,helix=45*D,back=.09).translate((0,0,gz)); G=rot(G,-GW/2/DIST['gear_r']+pi/2+pi/N)
G=G^rev([(0,gz-1),(DIST['gear_r']+.6,gz-1),(DIST['gear_r']+mod+.1,gz+1.),(DIST['gear_r']+mod+.1,gz+GW-1.),(DIST['gear_r']+.6,gz+GW+1),(0,gz+GW+1)],48)
sh=rev([(0,88.8),(5.6,88.8),(5.9,89.2),(5.9,93.8),(7.2,94.4),(7.2,98),(11.5,98.6),(11.5,gz+.3),(11.5,gz+GW-.3),(11.5,127.5),(11,128),(6.2,128),(6.2,302),(5.4,303),(5.4,333),(0,333)],32)-box(-8,8,-1.65,1.65,80,93)
pin=cyl(1.6,23.4,-11.7,12).rotate((0,90,0)).translate((0,0,126))
part('dist_shaft',tol=.03,solid=gr(W0(sh))+M(W0(G),'bronze')+M(W0(rot(pin,.6)),'darksteel'),label='Distributor shaft and gear',info='A screw-shaped gear on the camshaft turns this upright shaft at half crankshaft speed. Its lower end also drives the oil pump, so if this gear fails, both spark and oil pressure go with it.',anim='dist',cut='keep',sys='spark oil',**UB(215,.3,.9))
# ---------------------------------------------------------------- housing
prof=[(6.6,132),(12.6,132),(13,132.6),(13,206),(11.6,207),(11.6,210),(13,211),(13,262.2),(18.6,262.2),(19,262.8),(19,267.6),(18.6,268),(15,268),(14.4,270),(14.4,284),(18,292),(30,300),(42,304.5),(45.2,308),(45.4,321),(44.8,321.8),(41.6,321.8),(41.2,321.2),(41.2,311),(39,308.6),(28,305),(11,303.8),(9.5,303.8),(9.5,282),(8,280),(8,160),(6.6,158)]
VA=-105*D
rib=cs(orient([(13.5,275),(17,290),(42,304.5),(42.5,307),(13.5,307)])).extrude(3).translate((0,0,-1.5)).rotate((90,0,0))
can_boss=X(rbox(-13,13,-9,9,38,47.2,3,.5),Fv(VA,313))
H=al(union(rev(prof,64),[rot(rib,i*pi/3+.3) for i in range(6)],can_boss))
H=cut(H,am(rev([(0,305.4),(28,305.4),(39,309),(41.2,311.2),(41.2,330),(0,330)],64)),am(cyl(9.5,24.5,281,32)),am(cyl(8,122,159,32)),am(cyl(6.75,40,125,32)),am(X(rbox(-10,10,-4.4,4.4,34,60,2,.1),Fv(VA,313.4))))
LA=[VA+pi/2+.5,VA-pi/2+.5]
for a in LA: H=H+al(rot(ccyl(5.6,18,303,.8,20).translate((46.6,0,0)),a)-cyl(41.2,40,295,64))
H=cut(H,[am(rot(cyl(2.6,30,300,14).translate((46.6,0,0)),a)) for a in LA],am(X(cyl(2.8,30,30,14),Fv(1.9,315))))
part('dist_housing',W0(H),'Distributor housing','Turning this whole housing by hand, a few degrees either way, is how a mechanic sets the ignition timing.',cut='clip',sys='spark',**UB(330,.28))
part('dist_bushing',M(W0(tube(9.4,6.3,22.5,281.1,32,.5)),'bronze'),'Shaft bushing','A sponge-like bronze sleeve soaked with oil, so the shaft runs for years without wearing.',cut='clip',sys='spark',**UB(330,.28))
part('dist_gasket',M(W0(ext(circle(20,n=40)-circle(13.5,n=32),262.02,262.18)),'gasket'),'Distributor gasket','Stops oil creeping up from the lifter valley.',cut='clip',sys='spark',**UB(270,.29))
H_=lambda *c:CS.batch_hull(list(c))
cl=CS.batch_boolean([H_(circle(9,0,-28,24),circle(9,s*10,-13,20)) for s in(1,-1)]+[H_(circle(3.5,s*17.5,5,16),circle(8,s*11,-13,20)) for s in(1,-1)],m3.OpType.Add)-circle(15,0,0,40)-circle(4.4,0,-28,20)
clm=cext(cl,268.15,272.4,.5)+rbox(-7,7,-37,-33.,262.3,271,1.5,.3)
part('dist_clamp',st(W0(clm)),'Hold-down clamp','Loosen this one bolt and the distributor can be turned to set the timing.',cut='whole',sys='spark',**UB(300,.27,.2))
part('dist_clamp_bolt',bolt(8,72,af=13,washer=8,thread=18,mat='zinc'),'Clamp bolt','Holds the distributor down at the angle the mechanic chose.',inst=[dict(M=frame((DX,DY-28,272.4+1.75),(0,0,1)))],sys='spark',**UB(390,.26,.2))
# ---------------------------------------------------------------- breaker plate, points, condenser (local frames turned to B0)
B0=35*D; PF=frame((DX,DY,0),(0,0,1),(np.cos(B0),np.sin(B0),0))
bp=cext(circle(40.6)-circle(11.8,n=40),312.,313.6,.25)-union([rot(cyl(3,10,308,14).translate((33,0,0)),a) for a in(2.6,3.4,5.2)])
bp=bp+ccyl(2,5.8,313.4,.4,14).translate((18,-17,0))+union([rot(rbox(37.6,40.,-3,3,309.9,312.4,.6,.2),k*2*pi/3+.5) for k in range(3)])
part('breaker_plate',zn(bp),'Breaker plate','Carries the contact points. The vacuum capsule can twist it a few degrees to fire the spark earlier.',inst=[dict(M=PF)],cut='whole',sys='spark',**UB(385,.265))
fixp=rbox(9.5,27,9.5,27,313.7,314.8,2,.2)-cyl(12.5,10,310,32)-cyl(1.7,10,310,12).translate((22,14,0))+rbox(11.2,12.4,14,21,314.5,322.6,.4,.1)
fixp=st(fixp)+gr(ccyl(2.4,1.5,0,.3,18).rotate((0,90,0)).translate((12.3,17.4,319)))+zn(ccyl(3.4,2.3,314.7,.4,18).translate((22,14,0))-box(18,26,13.6,14.4,316,318))
part('points_fixed',fixp,'Fixed contact','One half of a switch. The gap between the two contacts, just 0.4 mm, is set with a feeler gauge.',inst=[dict(M=PF)],cut='whole',sys='spark',**UB(420,.262))
arm=H_(circle(3.6,18,-17,20),circle(2.2,16,0,14))+H_(circle(2.2,16,0,14),circle(2.,17.2,18.6,14))
ar=st(ext(arm-circle(2.15,18,-17,16),317.4,320.8))+M(ccyl(4.2,6,315.6,.4,20).translate((18,-17,0))-cyl(2.1,20,310,16).translate((18,-17,0)),'bronze')
ar=ar+M(rbox(10.05,15,-1.8,2.2,316.5,321.6,.8,.3),'red')+gr(ccyl(2.4,1.6,0,.3,18).rotate((0,-90,0)).translate((15.8,17.4,319)))
spr=cr([(17.6,14,0),(21,8,0),(23.5,-2,0),(24.5,-11,0),(24,-19,0)],14)[:,:2];ar=ar+M(ext(cs(orient(np.r_[spr+[.25,0],spr[::-1]-[.25,0]])),317.6,320.6),'copper')
part('points_arm',ar.translate((-18,17,0)),'Breaker points','A little switch opened by the eight-cornered cam. At the instant it opens, the current in the coil collapses and the spark is born: over 300 times a second at full speed.',inst=[dict(M=PF@frame((18,-17,0),(0,0,1)))],anim='breaker',tags=dict(amp=-1.6),cut='keep',sys='spark',**UB(420,.262))
cond=X(M(ccyl(6.2,25,-12.5,.8,24),'steel')+M(ccyl(4,2.5,12.3,.5,16),'black'),frame((29.5,0,320.8),(0,1,0)))+zn(rbox(22,37,-3.5,3.5,313.7,314.8,1,.2))
cond=cond+M(pipe(cr([(29.5,14.5,320.4),(29,18,320),(25,24,318.4),(16,31,317.4)],10),.8,6),'red')
part('condenser',cond,'Condenser','Soaks up the surge when the points open, like a spring. Without it a tiny arc would burn the contacts away in hours.',inst=[dict(M=frame((DX,DY,0),(0,0,1),(np.cos(B0+3.3),np.sin(B0+3.3),0)))],cut='whole',sys='spark',**UB(420,.262))
# ---------------------------------------------------------------- points cam, advance weights, rotor: all turn with the shaft
Z4=lambda a:frame((DX,DY,0),(0,0,1),(np.cos(a),np.sin(a),0))
th=np.linspace(0,2*pi,96,endpoint=False);lob=9.3+.7*np.clip(np.cos(8*th)*1.25,-1,1)
cam_=rot(ext(cs(np.c_[lob*np.cos(th),lob*np.sin(th)]),314.4,325.4),B0-A1+pi/16)            # flank meets the rubbing block at phi=0: the points are just opening
plate=cext(H_(circle(9,0,17),circle(9,0,-17))+circle(15),325.6,327.4,.3)
pc=gr(cam_-cyl(5.5,30,310,24))+zn(plate-cyl(5.5,30,310,24))+st(union([ccyl(2,7.4,327.2,.4,14).translate((0,s*20,0)) for s in(1,-1)]+[ccyl(1.2,8.2,327.2,.3,10).translate((s*9.5,s*-14,0)) for s in(1,-1)]))
part('points_cam',pc,'Points cam','Eight corners for eight cylinders: every corner that passes makes one spark.',inst=[dict(M=Z4(A1))],anim='dist',cut='keep',sys='spark',**UB(460,.258))
wt=(H_(circle(5,0,20,20),circle(6.5,14,16,20))+H_(circle(6.5,14,16,20),circle(6.5,21.5,2,20))+H_(circle(6.5,21.5,2,20),circle(4,20,-8,16)))-circle(2.15,0,20,16)-circle(1.4,20,-8,10)-circle(9,0,0,24)
part('advance_weight',st(cext(wt.offset(-1,m3.JoinType.Round,2,16).offset(1,m3.JoinType.Round,2,16),327.7,332.4,.5)-X(cyl(3.2,20,-4,16),frame((9.5,-14,330),(0,0,1)))),'Advance weight','The faster the engine spins, the further these weights fly out, turning the cam ahead so the spark comes earlier. The mixture needs about two thousandths of a second to burn, however fast the engine runs.',inst=[dict(M=Z4(A1+k*pi)) for k in(0,1)],anim='dist',cut='keep',sys='spark',**UB(500,.256))
sp=X(_k.coil(1.7,.5,10,7,5,9),frame((19.4,-8.3,334.3),(-9.9,-5.7,0)))+st(ccyl(1.2,6.4,329,.3,10).translate((20,-8,0)))
part('advance_spring',M(sp,'spring'),'Advance spring','Two small springs hold the weights in until the engine speeds up. Swapping them changes the character of the engine.',inst=[dict(M=Z4(A1+k*pi)) for k in(0,1)],anim='dist',cut='keep',sys='spark',**UB(500,.256))
R=M(rev([(0,336.6),(30.5,336.6),(31.5,337.4),(31.5,341.4),(30.5,342.4),(17,342.8),(11.5,344.4),(10.5,348.2),(0,348.2)],56),'plastic')-M(union([cyl(6.5,20,340.4,24).translate((0,s*20,0)) for s in(1,-1)]),'plastic')
tipc=cyl(33.9,50,320,96)
R=R+M(rbox(0,31.8,-5.4,5.4,342,346.3,2,.4),'plastic')+br((rbox(-3.4,34.5,-3.1,3.1,346.35,347.8,.8,.2)+rbox(29.8,34.5,-3.1,3.1,343.6,347.8,.3,.1))^tipc)
lf=cr([(9,0,347.9),(6,0,348.8),(2,0,350.4),(-1.5,0,350.7)],8);R=R+M(cs(orient(np.r_[lf[:,[0,2]]+[0,.22],lf[::-1][:,[0,2]]-[0,.22]])).extrude(4).rotate((90,0,0)).translate((0,2,0)),'spring')
R=union(R,[zn(ccyl(3.2,2,340.3,.4,16).translate((0,s*20,0))-box(-5,5,s*20-.5,s*20+.5,341.6,344)) for s in(1,-1)])
part('rotor',R,'Rotor','A spinning signpost for sparks. It points at each of the eight terminals in turn, and 20,000 volts or more jumps the last half millimetre from its tip.',inst=[dict(M=Z4(A1))],anim='dist',cut='keep',sys='spark',**UB(560,.25))
# ---------------------------------------------------------------- cap
o=rev([(0,322.1),(45.4,322.1),(46,322.8),(46,327),(44.6,328.4),(44,352),(42.4,357.5),(38,360),(16,360),(13,361.5),(11,364),(10.2,384),(9.6,384.8),(0,384.8)],72)
tw=rev([(0,350),(8.8,350),(8.6,362),(8,378.4),(7.5,379),(0,379)],20); at=lambda s,a,r=TR:s.translate((r*np.cos(a),r*np.sin(a),0))
o=union(o,[at(tw,a) for _,a in TERM],[rot(cext(H_(circle(2.4,14,0,12),circle(1.4,28,0,12)),358,363,.4),a+pi/8) for _,a in TERM],[rot(rbox(38,52.6,-6.5,6.5,322.2,331,3,.8),a) for a in LA])
pl=lambda s:M(s,'plastic')
c=[pl(rev([(0,321),(41.4,321),(41.4,326),(40.6,349),(38.6,352.6),(35,354),(9,354),(7,352.5),(5,352.5),(0,352.5)],56)),pl(cyl(5,30,366,20)),pl(cyl(2.6,30,340,16))]+[pl(at(cyl(4.6,20,364,16),a)) for _,a in TERM]
c+=[pl(rot(cyl(2.5,40,310,14).translate((46.6,0,0)),a)) for a in LA]+[pl(rot(cyl(4.4,10,330,18).translate((46.6,0,0)),a)) for a in LA]
CAP=cut(M(o,'black'),c); shell=None
el=rev([(0,343.4),(1.9,343.4),(2.3,343.9),(2.3,364.4),(4.55,364.6),(4.55,377),(4.0,377),(4.0,366),(0,366)],14)
for _,a in TERM: CAP=CAP+br(at(el,a,TR+3.6)^cyl(80,22,342,8))+br(at(el,a)^cyl(80,30,364.2,8))      # rod stands 3.6 mm outside the tower axis, its inner face 0.4 mm from the rotor tip
CAP=CAP+br(tube(4.95,4.4,11.5,366.2,20)+tube(4.95,1.9,1,366.1,20))
part('dist_cap',W0(CAP),'Distributor cap','Each of the eight outer towers leads to one spark plug, in the firing order 1-8-4-3-6-5-7-2. Spark comes in at the centre tower and is dealt out like cards.',cut='clip',sys='spark',**UB(660,.24))
part('cap_brush',M(W0(ccyl(2.2,8.6,351.,.6,16)),'black')+M(W0(coil(1.6,.5,5.6,5,5,9,z=359.8)),'spring'),'Carbon brush','A small stick of carbon, pressed down by a spring, that keeps touching the rotor as it spins.',cut='keep',sys='spark',**UB(610,.245))
part('cap_screw',zn(ccyl(2.2,27,303,.3,12)+ccyl(4.1,3.,330.2,.4,18)-box(-6,6,-.5,.5,332,334)),'Cap screw','Two spring-loaded screws hold the cap on.',inst=[dict(M=frame((DX+46.6*np.cos(a),DY+46.6*np.sin(a),0),(0,0,1))) for a in LA],cut='whole',sys='spark',**UB(720,.235))
# ---------------------------------------------------------------- vacuum advance capsule (local z = outward)
VF=W0(cyl(1,1)) and Fv(VA,313.4); VF[:2,3]+=[DX,DY]
def shp(P,t,n=40):
    P=np.asarray(P,float);e=np.diff(P,axis=0);e/=np.linalg.norm(e,axis=1,keepdims=True);nn=np.c_[-e[:,1],e[:,0]];a=np.r_[nn[:1],nn];b=np.r_[nn,nn[-1:]];m=(a+b)/(1+(a*b).sum(1))[:,None];return rev(np.r_[P+m*t/2,(P-m*t/2)[::-1]],n)
OF=48.
v=shp([(3.4,OF+3),(11,OF+3.6),(20,OF+8),(21.5,OF+14),(25.5,OF+14.2)],1.1);v2=shp([(26.8,OF+13.4),(26.8,OF+16.1),(21.6,OF+16.2),(20,OF+24),(13,OF+28),(3.2,OF+28.4),(3.2,OF+42),(3.9,OF+43),(3.2,OF+44)],1.1)
brk=union(rbox(-11.5,11.5,-7.5,7.5,OF+.05,OF+1.6,2,.3)-cyl(3,10,OF-3,16),[rbox(min(s*7,s*9.4),max(s*7,s*9.4),-5,5,OF+1,OF+4.4,.5,.1) for s in(1,-1)])
part('vacuum_can',zn(union(v,brk,v2)),'Vacuum advance capsule','Feels how hard the engine is breathing. In gentle cruising it twists the points to fire the spark earlier, which saves fuel.',inst=[dict(M=VF)],cut='clip',sys='spark air',explode=(-.35,-.65,.68,470),order=.25)
vd=M(rev([(0,OF+14.9),(14,OF+14.9),(18,OF+13.2),(22,OF+14.95),(26,OF+14.95),(26,OF+15.4),(22,OF+15.5),(18,OF+13.8),(14,OF+15.5),(0,OF+15.5)],40),'rubber')+zn(ccyl(11,1,OF+15.4,.3,28)+rbox(-2.2,2.2,.5,1.9,31.5,OF+15.2,.5,.1)+ccyl(3,1,OF+14,.2,16))+M(coil(7,1,11.4,3,6,14,z=OF+16.3),'spring')
part('vacuum_diaphragm',vd,'Vacuum diaphragm and rod','A rubber skin with a pull rod. Engine suction on one side moves it a few millimetres against the spring.',inst=[dict(M=VF)],cut='keep',sys='spark air',explode=(-.35,-.65,.68,420),order=.25)
vp=lambda d:(VF@np.array([0,0,OF+d,1]))[:3]
HP=cr([(34.,-63.9,340.2),(34,-68,340.2),(28,-80,338.),(4,-96,336),(-50,-105,334),(-110,-108,336),(-170,-116,340),(-226,-140,338),(-262,-156,326),vp(58),vp(50),vp(44.3)],38)
part('vacuum_hose',M(pipe(HP,4.4,8),'rubber'),'Vacuum hose','Brings the suction from the carburettor to the distributor.',cut='whole',sys='spark air',explode=(-.1,-.75,.65,420),order=.19)
part('vacuum_nipple',br(X(rev([(1.3,-4),(2.65,-4),(2.65,3.6),(3.4,3.8),(3.4,5.),(2.5,5.2),(2.5,9.8),(1.3,9.8)],18),frame((34,-54.0,340.2),(0,-1,0)))),'Vacuum port','A small brass pipe that taps the airflow just above the front throttle plate.',cut='whole',sys='air',explode=(0,0,1,300),order=.25)
# ================================================================= coil
CY,CZ=74.,327.;CF_=frame((-113,CY,CZ),(-1,0,0),(0,0,1)); CE=dict(sys='spark electric',inst=[dict(M=CF_)])        # local z runs backward from the closed end to the tower
canp=[(0,0),(24.5,0),(27,2.2),(27,92),(28.2,93),(28.2,96),(27.2,97),(25.4,97),(25.4,95.2),(26,94),(26,3),(24,1.2),(0,1.2)]
part('coil_can',M(rev(canp,56),'paint2'),'Ignition coil can','Turns the car battery’s 12 volts into more than 20,000. The steel can is filled with oil that carries the heat away.',cut='clip',explode=(-.2,.55,.85,440),order=.23,**CE)
topc=M(rev([(0,90.5),(25.2,90.5),(25.2,97.2),(24.6,98),(16,99.5),(12.5,103),(11,122),(10.2,123),(0,123)],48),'black')-pl(cyl(5.2,20,106,20))-pl(cyl(2,40,80,12))+br(tube(5.15,4.6,14,106.1,20)+ccyl(1.95,17,90,.3,14)+cyl(5.1,1,106.05,20))
for s in(1,-1): topc=topc+M(ccyl(5,3,97,.5,20).translate((s*18,0,0)),'black')+br((ccyl(2.2,14,96,.4,14)+hexhead(7,2.6,102)).translate((s*18,0,0)))
part('coil_tower',topc,'Coil tower','High voltage leaves here. The long plastic neck keeps the spark from jumping to the small 12 volt terminals beside it.',cut='clip',explode=(-.3,.55,.85,520),order=.225,**CE)
lam=union([rbox(-7.5,7.5,-7.5+i*2.5+.12,-5+i*2.5-.12,6,84,.2,.05) for i in range(6)],[rbox(-7.0,7.0,-7,7,7,83,.2,.05)])
def wound(ri,ro,z0,z1,n):
    p=(z1-z0)/n;P=[(ri,z0)]
    for i in range(n): P+=[(ro-.35,z0+i*p),(ro,z0+(i+.5)*p)]
    return rev(P+[(ro-.35,z1),(ri,z1)],36)
ce=dict(explode=(-.1,.55,.85,440),order=.23)
part('coil_core',M(lam,'darksteel'),'Iron core','A stack of thin iron sheets that concentrates the magnetism.',cut='keep',**ce,**CE)
part('coil_secondary',M(wound(11.1,16.4,13,76,16),'copper'),'Secondary winding','About 20,000 turns of wire thinner than a hair, nearly two kilometres of it.',cut='clip',**ce,**CE)
part('coil_primary',M(wound(18,22.4,10,79,14),'winding')+M(tube(17.8,17.1,72,8.5,36),'paper'),'Primary winding','Only about 200 turns of thick wire. When its current is cut off, the collapsing magnetism is multiplied a hundredfold in the thin winding.',cut='clip',**ce,**CE)
part('coil_sleeve',M(tube(25.4,23.6,74,8,48,.3)-box(20,30,-1,1,0,100),'steel'),'Magnetic sleeve','Soft iron that closes the magnetic loop around the windings.',cut='clip',**ce,**CE)
rx=lambda s:s.rotate((0,90,0));PXS=(-150.,-190.)
web=ext(rect(58,34,4),0,1.8).rotate((90,0,0)).translate((-170,39.5,289.2))
bk=union(rx(tube(29.2,27.15,16,0,56)).translate((-180,CY,CZ)),[rbox(p-9,p+9,20,39.4,272.2,274.2,3,.3) for p in PXS],web,rbox(-178,-162,37.8,53,303.5,306,1,.2),rbox(-178,-162,CY-6,CY+6,CZ+28.,CZ+40,1,.3))
bk=cut(bk,rx(cyl(27.15,60,0,56)).translate((-200,CY,CZ)),box(-190,-150,CY-2.2,CY+2.2,CZ+26,CZ+50),[cyl(3.4,20,262,14).translate((p,30,0)) for p in PXS],cyl(2.2,20,-10,12).rotate((90,0,0)).translate((-170,CY,CZ+35)))
part('coil_bracket',M(bk,'paint2')+zn(X(hexhead(8,3.4,0)+ccyl(2.1,20,-17,.3,12)+hexhead(8,3,-15.6),frame((-170,CY-6.1,CZ+35),(0,-1,0)))),'Coil bracket','Clamps the coil to the manifold, away from the hottest parts.',cut='whole',sys='spark',explode=(-.1,.45,.85,330),order=.24)
part('coil_bracket_bolt',bolt(6,20,af=10,washer=6.4,thread=12,mat='zinc'),'Bracket bolt','Fixes the coil bracket to the intake manifold.',inst=[dict(M=frame((p,30,274.2+1.75),(0,0,1))) for p in PXS],sys='spark',explode=(-.1,.45,.85,400),order=.23)
# ================================================================= wires
def plug(c):
    s=side(c);o=bank(s,PLUG['u'],PLUG['v'],plug_x(c));e=bank(s,PLUG['u']+PLUG['dir_u'],PLUG['v']+PLUG['dir_v'],plug_x(c))-o;return o,e/np.linalg.norm(e)
WU0,WUS,WV=332.,9.6,-7.; wires={}; ZT={1:437,2:428,3:419,6:410,4:402,5:402,7:402,8:402}; RANK={1:3,3:2,5:1,7:0,2:3,4:2,6:1,8:0}
for c,a in TERM:
    s=side(c);i=RANK[c];t=np.array([DX+TR*np.cos(a),DY+TR*np.sin(a),386.]);o,e=plug(c);xp=plug_x(c);st_=bank(s,WU0+i*WUS,WV,0);q=o+e*79;out=np.array([np.cos(a),np.sin(a),0])
    P=[t,t+[0,0,12],np.r_[(t+(np.array([-246-9*i,DY*.35+s*60,0])-t)*.12)[:2],ZT[c]-4],np.r_[(t+(np.array([-246-9*i,DY*.35+s*60,0])-t)*.55)[:2],ZT[c]],np.array([-246-9*i,DY*.35+s*70,400-2*i+(ZT[c]-402)*.35]),np.array([-243-8*i,s*128,396-1*i]),np.array([-243-8.5*i,s*188,376+2*i]),np.array([-241-9.5*i,s*238,325+4*i]),np.array([-231-6*i,st_[1]+s*1,st_[2]+4])]
    P+=[np.array([x,st_[1],st_[2]]) for x in np.arange(-205.,xp-34,45.)]
    P+=[np.array([xp-22,st_[1]+s*1,st_[2]-1]),np.array([xp-6,st_[1]+s*13,st_[2]-22]),np.array([xp,q[1]+s*14,q[2]+28]),q+e*13+[0,0,5],q]
    P=np.array(P);k=np.r_[True,np.linalg.norm(np.diff(P,axis=0),axis=1)>4];wires[c]=resample(cr(P[k],160),5.5)
XW=lambda c:(0,side(c)*.99,.12,400)
for c in range(1,9):
    part('plug_wire_%d'%c,M(pipe(wires[c],3.5,12),'yellow'),'Spark plug wire %d'%c,'Carries the 20,000 volt pulse to cylinder %d. It is mostly insulation: the conductor inside is a thin carbon-soaked thread, chosen so the spark does not crackle through the radio.'%c,inst=[dict(M=np.eye(4),c=c)],cut='whole',sys='spark',explode=XW(c),order=.15)
cw=cr([(-230,CY,CZ),(-248,CY,CZ),(-259,CY-1,CZ+14),(-254,CY-12,CZ+38),(-234,CY-30,CZ+62),(-222,CY-52,CZ+80),(-228,DY+18,414),(DX+4,DY+4,416),(DX,DY,408),(DX,DY,391)],34)
part('coil_wire',M(pipe(cw,3.5,7),'yellow'),'Coil wire','Takes every single spark from the coil to the centre of the distributor cap, over 300 a second at full speed.',cut='whole',sys='spark',explode=(-.45,.1,.9,800),order=.15)
def boot(r): return M(rev([(r,0),(r+1.6,0),(r+1.8,.8),(r+1.6,9),(r-.6,12),(6.6,13.5),(6.,24),(5.2,24.6),(3.6,24.6),(3.6,8.6),(r,8.6)],22),'rubber')
part('cap_boot',boot(8.75),'Cap boot','A rubber cap that keeps damp out. On a wet morning, water here is a classic reason for an engine that will not start.',inst=[dict(M=frame((DX+TR*np.cos(a),DY+TR*np.sin(a),371.),(0,0,1)),c=c,explode=XW(c)) for c,a in TERM],cut='whole',sys='spark',order=.15)
part('coil_boot',boot(11.9),'Coil wire boot','Seals the high voltage in at the centre tower.',inst=[dict(M=frame((DX,DY,376.8),(0,0,1))),dict(M=CF_@frame((0,0,114.8),(0,0,1)))],cut='whole',sys='spark',explode=(-.45,.1,.9,800),order=.15)
pb=M(rev([(6.5,35.4),(7.9,35.4),(8.7,36.4),(8.6,56),(9.6,57),(9.6,62),(8.6,63),(8.6,70),(7,74),(6,77),(6,85),(5.2,86),(3.6,86),(3.6,66),(6.5,65)],22),'rubber')
part('plug_boot',pb,'Plug boot','Grips the tip of the spark plug and insulates it from the exhaust manifold a finger-width away.',inst=[dict(M=frame(*plug(c)),c=c,explode=XW(c)) for c in range(1,9)],cut='whole',sys='spark',order=.15)
cl=rect(4*WUS+4,14,4,1.5*WUS,0)-CS.batch_boolean([circle(3.95,i*WUS,0,20) for i in range(4)]+[rect(3,8,0,i*WUS,-5) for i in range(4)],m3.OpType.Add); I=[]
for s in(1,-1):          # local x = +u, local y = toward the engine (+v)
    for x0 in(-172.,-20.,96.):
        F=np.eye(4);F[:3,0]=[0,s*S45,S45];F[:3,1]=[0,-s*S45,S45];F[:3,2]=np.cross(F[:3,0],F[:3,1]);F[:3,3]=bank(s,WU0,WV,x0);I.append(dict(M=F,explode=(0,s*.99,.12,400)))
part('wire_loom',M(cext(cl,-3.5,3.5,.4),'black'),'Wire loom','Combs the wires apart. Let two wires lie together and the pulse in one can fire its neighbour at the wrong moment.',inst=I,cut='whole',sys='spark',order=.15)
save('induction_dist')
ps=[]
for c,a in sorted(TERM):
    r=np.array([DX+TR*np.cos(a),DY+TR*np.sin(a),0]);o,e=plug(c);ps.append(np.r_[resample(cw,9),[[DX,DY,372],[DX,DY,352],[DX+16*np.cos(a),DY+16*np.sin(a),347.5]],[r+[0,0,347]],[r+[0,0,366]],wires[c],[o+e*60,o+e*45,o+e*30,o+e*15,o]])
flow('spark',kind='spark',label='The spark',paths=ps,r=2.2,c=list(range(1,9)))
