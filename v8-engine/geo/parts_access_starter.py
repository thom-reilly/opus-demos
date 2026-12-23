"""Starter motor with solenoid. Local frame (a,b,c)=(Y-Ay, -(Z-Az), -X): c grows toward the flywheel, up is -b. Pinion at rest."""
from access_util import *
AX=(STARTER['y'],STARTER['z']);NT=STARTER['teeth'];SLIDE=20.;RAT=-RING_T/NT
SP=jload('out/block_points.json')['starter_pad'];PADB=-(SP['z']-AX[1])
E_=np.array([-47.8,-45.]);DS=np.linalg.norm(E_);e=E_/DS                # solenoid axis
SX=lambda s:T(s,*E_,0)
FL=np.diag([1.,-1,-1,1]);AR=.8                                       # flips z, for things that slide toward the front
U=dict(axis=AX,view=RV,sys='electric')
SPN=dict(anim='starter',cut='keep')
ex=lambda d,o=.29,dz=-.35:dict(explode=(.15,-1,dz,d),order=o)
def flip(key,s,label,info,c0,p=(0,0),**k):
    part(key,T(s,-p[0],-p[1],-c0).transform(FL[:3,:4]),label,info,inst=[dict(M=RV(-c0,AX[0],AX[1])@move(*p,0)@FL)],**k)
cy=lambda r,c0,c1,n=40,b=0:ccyl(r,c1-c0,c0,b,n) if b else cyl(r,c1-c0,c0,n)
# ---- drive housing
g=Grid((-76,48),(-74,48),(165,307),1.7);x,y,z=g.x,g.y,g.z;r=np.sqrt(x*x+y*y);rs=np.sqrt((x-E_[0])**2+(y-E_[1])**2)
cone=lambda r,cs,Rs:r-np.interp(z,cs,Rs)
o=smax(cone(r,[165,176,204,212,262,300],[43,42.5,26,23.8,22.5,14.5]),np.maximum(167-z,z-304.5),2.5)
o=smin(o,smax(cone(rs,[165,190,210],[24.5,23.5,17]),np.maximum(167-z,z-209.7),3),7)
s_=x*e[0]+y*e[1];w_=-x*e[1]+y*e[0];o=smin(o,smax(np.maximum(np.abs(w_)-np.interp(s_,[34,46],[17.5,12]),np.abs(s_-32)-30),np.maximum(167-z,z-209.7),3),7)
o=smin(o,sd_box(x-1.2,y+9.5,z-229,36,24,17.,5),6)
for a0 in(.25,.25+pi): o=smin(o,sd_seg(x,y,z,(38*np.cos(a0),38*np.sin(a0),172),(27*np.cos(a0),27*np.sin(a0),203),3.),5)
o=smax(o,-(np.sqrt((x-E_[0])**2+(y-E_[1])**2)-30)*0-1e3,1)
H=M(cast(g,o,4300,.6),'alu')
cr=np.array([-AX[0],AX[1]]);                                         # crank axis in (a,b)
cav=rev([(0,160),(36.5,160),(36.5,176),(20.5,203),(17.5,206),(17.5,256),(15.9,258.5),(15.9,296.5),(0,296.5)],48)
lev=X(rbox(-7.5,7.5,8,DS+9,160,205.6,3,.0) if 0 else ext(rect(15,DS+9-8,3,0,(DS+17)/2),160,206.5),np.array([[ -e[1],e[0],0,0],[e[0],e[1],0,0],[0,0,1,0],[0,0,0,1.]]) if 0 else np.array([[e[1],e[0],0,0],[-e[0],e[1],0,0],[0,0,1,0],[0,0,0,1.]]))
lev2=X(ext(rect(27.4,26,2,0,24),166,200),np.array([[e[1],e[0],0,0],[-e[0],e[1],0,0],[0,0,1,0],[0,0,0,1.]]))
B2=[(q[1]-AX[0],-q[0]) for q in SP['bolts']]                          # (a,c)
vb=lambda r_,b0,b1,a,c,n=24:T(Rx(cyl(r_,b1-b0,0,n),-pi/2),a,b0,c)     # cylinder along +b (down)
tools=[M(cav+lev+lev2+SX(cy(14.2,160,206.5)),'machined'),M(cy(60,150,168.05,64)+SX(cy(40,150,168.05,48)),'machined'),
 M(box(-60,60,-80,PADB+.15,211,247),'machined'),M(cy(5.05,290,310,32),'machined'),M(T(cy(181.6,259.5,310,220),*cr,0),'machined'),M(cy(16.5,259.5,296.5)^box(0,60,-60,60,250,300),'machined')]
for a,c in B2: tools+=[M(vb(5.1,-60,40,a,c),'machined'),M(vb(9.6,13.,60,a,c),'machined')]
ST=[(34.5*np.cos(q),34.5*np.sin(q)) for q in(pi/4+.1+pi/2,pi/4+.1-pi/2)]
P0=pi/4+.1+pi/4
for p in ST: tools.append(M(T(cy(2.15,160,186,16),*p,0),'machined'))
PV=42.;PVC=194.;xd=np.array([e[1],-e[0]]) # pivot pin direction in (a,b)
pin=X(cyl(2.6,60,-30,20),frame((PV*e[0],PV*e[1],PVC),(xd[0],xd[1],0),(0,0,1)))
H=cut(H,tools,M(pin,'machined'));H=max(H.decompose(),key=lambda q:q.volume())
reg('starter_nose',H,'Starter nose housing','Cast aluminium nose that bolts under the back of the engine and holds the shaft right beside the flywheel. The side is open so the small gear can reach the big one.',cut='clip',**U,**ex(300),crease=48)
reg('starter_bolt',bolt(9.6,65,hh=6.2,washer=9.1,thread=16),'Starter mounting bolt','Only two bolts hold the starter. Their knurled shanks also set the gear spacing, which must be right to within half a millimetre.',c0=0,center=False,inst=[dict(at=move(a,13.06,c)@frame((0,0,0),(0,1,0),(1,0,0))) for a,c in B2],explode=(0,-.45,-1,330),order=.28,**U)
reg('starter_nose_bushing',M(tube(5.0,4.05,7,297,24),'bronze'),'Nose bushing','A plain bronze ring that supports the far end of the shaft. It is soaked with oil when made and never needs more.',cut='clip',**U,**ex(300))
# ---- frame, poles, field coils
fr=M(tube(42,38,101.3,66.6,48,.8),'paint2')
Ps=[P0+i*pi/2 for i in range(4)]
scr=[X(cyl(3.1,20,30,20),frame((0,0,123),(np.cos(q),np.sin(q),0),(0,0,1))) for q in Ps]
fr=cut(fr,scr,[X(cyl(6.3,6,39.6,24),frame((0,0,123),(np.cos(q),np.sin(q),0),(0,0,1))) for q in Ps],X(cyl(5.4,30,30,24),frame((0,0,78),(np.cos(P0+3*pi/4),np.sin(P0+3*pi/4),0),(0,0,1))))
reg('starter_frame',fr,'Starter body','A thick steel tube. It is more than a cover: the magnetism of the field coils travels through it from pole to pole, so its thickness matters.',cut='clip',**U,**ex(330,.295))
wedge=lambda h,r0=0,r1=60:cs(orient(np.r_[[(r0,0)],arc(0,0,r1,-h,h,16)]))
pole=ext(wedge(33*D)^(circle(29.6,n=96)-circle(25.8,n=96)),101,145)+ext((rect(14,22,0,32,0))^circle(37.85,n=96),104,142)
pole=cut(pole,X(cyl(2.6,30,20,16),frame((0,0,123),(1,0,0),(0,0,1))))
reg('starter_pole',M(pole,'steel'),'Pole shoe','A curved iron block that aims the magnetism at the spinning armature across a gap of under 1 mm.',inst=[dict(at=rotz(q)) for q in Ps],cut='clip',**U,**ex(330,.295))
ps=T(rev([(0,33.),(2.55,33),(2.55,39.8),(5.9,39.9),(5.9,41.4),(5.3,41.9),(0,41.9)],20),0,0,0)-box(-7,7,-.7,.7,40.8,43)
reg('starter_pole_screw',M(ps,'zinc'),'Pole screw','Clamps each iron pole to the body.',c0=0,inst=[dict(at=frame((0,0,123),(np.cos(q),np.sin(q),0),(0,0,1))) for q in Ps],**U,**ex(390,.29))
lay=[]
for i in range(4): # copper strap, four turns deep
    d=.35*(i%2);c_=rect(58-2*d,43-2*d,9)-rect(44.6+2*d,24.6+2*d,4);lay.append(Ry(ext(c_,30.1+i*1.8,30.1+i*1.8+1.82),pi/2))
co=T(union(lay),0,0,123)^ext(wedge(38.6*D)^(circle(37.7,n=64)-circle(30.1,n=64)),90,156)
reg('starter_field_coil',M(co,'copper'),'Field coil','Flat copper strap wound around each pole. The same current of 150 amps or more runs through these and the armature, which gives huge turning force from standstill.',inst=[dict(at=rotz(q)) for q in Ps],cut='clip',**U,**ex(330,.295))
# ---- armature
NS=20
ac=circle(25.,n=40)-CS.batch_boolean([cs(r2) for r2 in [[(x_*np.cos(t)-y_*np.sin(t),x_*np.sin(t)+y_*np.cos(t)) for x_,y_ in((17.4,-1.8),(24,-1.8),(24.3,-1.1),(26,-1.1),(26,1.1),(24.3,1.1),(24,1.8),(17.4,1.8))] for t in (np.arange(NS)+.5)*2*pi/NS]],m3.OpType.Add)-circle(6.05,n=24)
core=ext(ac,95,150)-union([tube(26,24.6,.6,c,40) for c in(108.5,136)])
AT=dict(tags=dict(ratio=round(RAT,4),slide=0))
reg('starter_armature_core',M(core,'steel'),'Armature core','Thin steel sheets stacked on the shaft with slots for the copper. At cranking speed it spins about 3,400 times a minute while the engine turns at only 200.',**U,**ex(420),**AT,**SPN)
def pt(R,a,c): return (R*np.cos(a),R*np.sin(a),c)
wr=[];pit=2*pi/NS
for i in range(1):
    a=(i+.5)*pit;q=[pt(19.3,a,122.5),pt(19.3,a,151)]+[pt(19.3,a+2.5*pit*f,151.5+9.5*f) for f in(.12,.8)]+[pt(21.1,a+2.5*pit,161.4)]+[pt(22.7,a+2.5*pit*(2-f),151.5+9.5*f) for f in(.8,.12)]+[pt(22.7,a+5*pit,151),pt(22.7,a+5*pit,122.5)]
    wr.append(pipe(q,1.5,6))
    for R,s_g,R2 in((19.3,1,16.4),(22.7,-1,18.5)): wr.append(pipe([pt(R,a,122.5),pt(R,a,94),pt((R+R2)/2,a+s_g*1.2*pit,90.5),pt(R2,a+s_g*2.5*pit,87.4),pt(R2,a+s_g*2.5*pit,84.5)],1.45,6))
reg('starter_armature_winding',M(union(wr),'winding'),'Armature winding','Thick copper bars, not thin wire, because they must carry hundreds of amps. The field pushes on each bar, and together they turn the shaft.',inst=[dict(at=rotz(i*pit)) for i in range(NS)],**U,**ex(420),**AT,**SPN)
sec_=lambda r0,r1,gap:(circle(r1,n=80)-circle(r0,n=60))^cs([(0,-r1*np.tan(pi/NS)-0),(0.01,0),(r1*1.2,r1*1.2*np.tan(pi/NS)-gap),(r1*1.2,-r1*1.2*np.tan(pi/NS)+gap)][1:]).translate((gap*2.2,0))
reg('starter_commutator',M(ext(sec_(9.7,15.,.25),69.5,84)+ext(sec_(13.,19.6,.6),83.9,86.2),'copper'),'Commutator bar','One of 20 copper bars in a ring. As they turn under the brushes they switch the current from one winding to the next, so the push always points the same way.',inst=[dict(at=rotz(i*pit)) for i in range(NS)],**U,**ex(420),**AT,**SPN)
reg('starter_commutator_core',M(rev([(6.05,69),(9.6,69),(9.6,84.4),(12,84.5),(12,86),(6.05,86)],28),'plastic'),'Commutator sleeve','Insulation between the copper bars and the shaft.',**U,**ex(420),**AT,**SPN)
sh=rev([(0,56.8),(5.4,56.8),(5.9,57.3),(5.9,186),(6.3,186.4),(6.3,295.6),(5.9,296),(4,296.2),(4,303),(3.4,303.6),(0,303.6)],28)
sh=M(sh,'ground');sh=sh-union([Rz(rbox(5.7,8,-.55,.55,190,268,.0,.0) if 0 else box(5.7,8,-.55,.55,190,294),i*pi/4) for i in range(8)])
reg('starter_shaft',sh,'Armature shaft','Grooves cut along the shaft let the gear unit slide back and forth while still being turned.',**U,**ex(420),**AT,**SPN)
# ---- brushes and end cap
bq=[P0+pi/4*0+i*pi/2 for i in range(4)]
bru=M(cut(rbox(14,26.5,-4,4,72.,81.5,.6,.4),cyl(15.05,40,60,40)),'black')+M(pipe([(25.4,0,77),(28,2.5,75.5),(30,4.5,73),(31,6,71)],.9,6),'copper')
reg('starter_brush',bru,'Starter brush','A block of copper-filled carbon that feeds current into the spinning commutator. Worn brushes are the most common reason an old starter only clicks.',inst=[dict(at=rotz(q)) for q in bq],cut='keep',**U,**ex(500,.285))
hol=ext(circle(37.2,n=56)-circle(17.2,n=40),66.9,68.6)
hh=cut(rbox(16.6,28.5,-5.4,5.4,68.4,83.2,.8,.4),box(10,40,-4.15,4.15,71.85,81.65),box(18,26,-9,9,74.5,79));hh=hh+T(cyl(1.4,13,68.4,12),31.5,-7.5,0)
hol=cut(hol,[T(cyl(2.9,10,60,14),*p,0) for p in ST])
reg('starter_brush_plate',M(hol,'zinc'),'Brush plate','Four little cages hold the brushes square to the commutator. Two brushes feed current in and two carry it back to ground.',cut='whole',**U,**ex(500,.285))
reg('starter_brush_holder',M(hh.trim_by_plane((0,0,1),68.65),'zinc'),'Brush holder','A small cage that keeps a brush square to the commutator as it wears down.',inst=[dict(at=rotz(q)) for q in bq],cut='whole',**U,**ex(500,.285))
def bspring():
    t=np.linspace(0,1,26);a=t*2.6*2*pi;R=1.6+t*2.6;P=np.c_[31.5+R*np.cos(a),-7.5+R*np.sin(a),76+0*t];P=np.r_[P,[(30,-1.5,76),(27.6,0,76)]];return pipe(P,.55,4)
reg('starter_brush_spring',M(bspring(),'spring'),'Brush spring','A coiled steel strip that keeps the brush pressed on the copper as it wears down.',inst=[dict(at=rotz(q)) for q in bq],cut='keep',**U,**ex(500,.285))
cap=rev([(0,53.6),(9,53.6),(10.4,55),(11,58),(40.5,58.6),(41.8,60),(41.8,66.45),(37.8,66.45),(37.8,63.5),(35.5,61.7),(10,61.2),(10,66.4),(7.6,66.4),(7.6,56.4),(0,56.4)],40)
cap=union(cap,[T(cy(5.4,57.2,62.,20,.7),*p,0) for p in ST]);cap=cut(cap,[T(cy(2.75,50,70,16),*p,0) for p in ST],[T(cyl(2.2,12,55,14),24*np.cos(q+pi/4),24*np.sin(q+pi/4),0) for q in Ps])
reg('starter_end_cap',M(cap,'paint2'),'End cap','Closes the front of the starter and carries the front shaft bushing.',cut='clip',**U,**ex(560,.28))
reg('starter_front_bushing',M(tube(7.55,5.95,8.6,57.6,24),'bronze'),'Front bushing','Another oil-soaked bronze ring for the shaft to turn in.',cut='clip',**U,**ex(560,.28))
tb=rev([(0,57.1),(2.4,57.1),(2.4,182),(2,182.6),(0,182.6)],12)-0*0 if 0 else rev([(0,57.),(2.1,57.),(2.1,182),(1.7,182.6),(0,182.6)],12)
tb=tb+T(hexhead(8,4).mirror((0,0,1)),0,0,57.1);reg('starter_through_bolt',M(tb,'zinc'),'Through bolt','Two long bolts run past the coils and hold the whole motor together.',inst=[dict(at=move(*p,0)) for p in ST],**U,**ex(640,.27))
# ---- drive: collar, spring, one-way clutch, sleeve, pinion
PIN=dict(tags=dict(ratio=round(RAT,4),slide=SLIDE));DX=ex(380)
cl=rev([(6.45,178.5),(13,178.5),(13.4,178.9),(13.4,181),(10,181.2),(10,186.8),(13.4,187),(13.4,189),(13,189.4),(9.6,189.4),(9.6,200.5),(6.45,200.5)],28)
clo=rev([(9.8,200.9),(15.6,200.9),(16.8,202),(16.8,226.6),(16,227.6),(10.3,227.6),(10.3,225.6),(15,225.4),(15,203.4),(9.8,203.4)],28)
win=[Rz(T(ext(rect(30,17,3),205.5,223.5),25,0,0),q) for q in(0,2*pi/3,4*pi/3)]
clo=cut(clo,[Rz(X(ext(rect(16,15,3),8,30),frame((0,0,214.5),(1,0,0),(0,0,1))),q) for q in np.arange(3)*2*pi/3])
inn=rev([(6.45,205),(9.4,205),(9.4,224.8),(9.8,225),(9.8,259),(6.45,259)],32)
reg('starter_clutch_shell',M(cl,'steel')+M(clo,'zinc'),'One-way clutch','Drives the gear in one direction only. When the engine fires and outruns the starter, the rollers let go, or the motor would be spun to destruction. The windows here are cut for display.',**U,**DX,**PIN,**SPN)
ro=[T(cyl(2.4,16,206.5,16),12.1,0,0)]
reg('starter_clutch_rollers',M(union(ro),'ground'),'Clutch rollers','Six steel rollers sit in wedge-shaped pockets. Turned one way they jam and grip; turned the other way they roll free.',inst=[dict(at=rotz(i*pi/3+.2)) for i in range(6)],**U,**DX,**PIN,**SPN)
reg('starter_drive_spring',M(T(coil(12.2,.95,11.,3,7,16),0,0,189.6),'spring'),'Drive spring','If the teeth meet tip to tip, this spring squeezes, waits, and snaps the gear home as soon as the motor starts to turn.',**U,**DX,**PIN,**SPN)
mod=2*RING_GEAR_R/RING_T;pg=gear(NT,mod,14.6,6.45,shift=.3,back=.09)
lead=rev([(0,0),(9.2,0),(16,2.2),(16,14.6-3.4),(9.6,14.6),(0,14.6)],48);pg=T(Rz(pg,-6*D)^lead,0,0,260)   # tooth phase and position checked against the ring gear teeth (x -294.8..-285)
pi_=M(pg,'machined')+M(inn,'machined')+M(tube(9.8,6.45,1.2,258.9,32),'machined')
reg('starter_pinion',pi_,'Starter pinion','This 9 tooth gear slides out and turns the 153 tooth ring on the flywheel. The 17 to 1 ratio lets a motor of about 1.5 kilowatts turn over a 200 kilo engine.',**U,**DX,**PIN,**SPN)
# ---- shift lever
yy=np.array([[xd[0],e[0],0],[xd[1],e[1],0],[0,0,1]]);
if np.linalg.det(yy)<0: yy[:,0]*=-1
LM=np.eye(4);LM[:3,:3]=yy;LM[:3,3]=(PV*e[0],PV*e[1],PVC)
AL=np.degrees(np.arctan2(10.,PV-13.));ta=np.tan(AL*D);la,lb=PV-13.,DS-PV
def sd2(P,w): return CS.batch_hull([circle(q[2],q[0],q[1],20) for q in P])
# side view (y',z'): from fork tip (-la,-10) through pivot to the top (+lb, +10*lb/la)
top=(lb,lb*ta);arm=ext(sd2([(0,0,5.),(*top,3.6)],0)+sd2([(0,0,5.),(-la*.45,-la*.45*ta,3.4)],0),-2.4,2.4)
fork=ext(sd2([(-la*.38,-la*.38*ta,3.3),(-la*.62,-la*.62*ta,3)],0),-14.6,14.6)+[None][0:0] if 0 else None
yz2x=np.array([[0,0,1,0],[1,0,0,0],[0,1,0,0],[0,0,0,1.]])         # (y',z',x') drawing -> local
L=[X(arm,yz2x),X(ext(sd2([(-la*.36,-la*.36*ta,3.2),(-la*.5,-la*.5*ta,2.8)],0),-13.,13.),yz2x)]
for s in(1,-1): L.append(X(ext(sd2([(-la*.42,-la*.42*ta,2.8),(-la-7,-(la)*ta,2.3)],0),10.9 if s>0 else -13.,13. if s>0 else -10.9),yz2x));L.append(Ry(cyl(2.2,1.6,0,16),pi/2).translate((9.6 if s>0 else -11.2,-la-7,-la*ta)))
lv=cut(union(L),Ry(cyl(2.65,40,-20,20),pi/2),T(X(ext(rect(8,4.6,2.2),-20,20),yz2x),top[0],top[1]*0,0) if 0 else Ry(cyl(2.3,40,-20,16),pi/2).translate((0,top[0],top[1])))
part('starter_shift_lever',M(lv,'zinc'),'Shift lever','A small seesaw. The solenoid pulls the top, the forked bottom pushes the gear the other way into the flywheel, all in about a twentieth of a second.',inst=[dict(M=RV(0,*AX)@LM)],anim='starterlever',cut='keep',sys='electric',tags=dict(amp=round(-2*AL,3)),**ex(260,.29,-.05))
reg('starter_lever_pin',M(X(ccyl(2.5,27,-13.5,.4,18),frame((PV*e[0],PV*e[1],PVC),(xd[0],xd[1],0),(0,0,1))),'steel'),'Lever pivot','The fixed hinge of the shift lever.',center=True,**U,**ex(260,.29,-.05))
# ---- solenoid
PSL=round(20*lb/la,2);SO=dict(center=True,**U);sx=lambda d,o=.285:ex(d,o,.15)
shl=SX(rev([(20.8,104.3),(22.6,104.3),(22.6,166),(25.3,166.3),(25.3,167.9),(10.6,167.9),(10.6,163.2),(20.8,163.2)],48))
reg('solenoid_shell',M(shl-cy(42.2,90,167.95,64),'black'),'Solenoid can','A steel can around the magnet coil. It works as both a strong magnet and a heavy-duty switch.',cut='clip',**SO,**sx(380))
k=8;zz=np.linspace(125.5,161,2*k+1);cw=rev([(12.4,125.2)]+[(20.4 if i%2 else 19.7,q) for i,q in enumerate(zz)]+[(12.4,161.4)],28)
bob=rev([(10.4,122.6),(20.6,122.6),(20.6,124.9),(12.2,124.9),(12.2,161.7),(20.6,161.7),(20.6,163.),(10.4,163.)],28)
reg('solenoid_coil',SX(M(cw,'winding')+M(bob,'plastic')),'Solenoid coil','Turning the key sends about 10 amps through this coil. That small current controls the hundreds of amps the motor needs.',cut='clip',**SO,**sx(430))
stp=SX(rev([(2.1,112),(2.1+4,112),(20.6,118.8),(20.6,122.4),(9.9,122.4),(9.9,125),(2.1,125)],36)) if 0 else SX(rev([(2.2,118.6),(20.6,118.6),(20.6,122.4),(9.8,122.4),(9.8,125.),(2.2,125.)],36))
reg('solenoid_core',M(stp,'steel'),'Fixed iron core','The iron stop that the plunger is pulled against.',cut='clip',**SO,**sx(430))
c0=165.;plg=rev([(0,140.2),(8.8,140.2),(9.6,141),(9.6,188),(12.6,188.4),(12.6,190.4),(9,190.8),(6.5,191.5),(0,191.5)],32)
eye=X(ext(rect(20,11.4,4,0,0),-4.8,4.8),frame((0,0,196),(xd[0],xd[1],0),(0,0,1)))
topc=PVC+lb*ta;eye=X(ext(rect(topc+4-189,11,4,(topc+4+189)/2-196,0),-4.9,4.9),frame((0,0,196),(xd[0],xd[1],0),(0,0,1)))
pl=cut(union(plg,eye),X(ext(rect(40,16,0,16,0),-2.75,2.75),frame((0,0,196),(xd[0],xd[1],0),(0,0,1))));pl=pl+X(cyl(2.1,9.8,-4.9,16),frame((0,0,topc),(xd[0],xd[1],0),(0,0,1)))
flip('solenoid_plunger',SX(M(pl,'machined')),'Solenoid plunger','When the coil is switched on, this iron rod is pulled in by about %d mm. That one movement does two jobs: it throws the gear out and closes the main switch.'%round(PSL),c0,tuple(E_),anim='starter',cut='keep',sys='electric',tags=dict(ratio=0,slide=PSL),**sx(330))
part('solenoid_spring',M(coil(11.7,.95,19.6,4,6,16),'spring'),'Return spring','Pushes the plunger back when you let go of the key, which pulls the gear out of the flywheel.',inst=[dict(M=RV(-168.4,*AX)@move(*E_,0))],anim='starterspring',cut='keep',sys='electric',tags=dict(length=19.6,squash=PSL),**sx(330))
dsk=M(rev([(2.2,112.2),(14,112.2),(14.4,112.6),(14.4,113.8),(14,114.2),(2.2,114.2)],36),'copper')+M(cyl(2,29.5,108,16)+tube(5,1.9,2.2,114.2,20),'steel')
flip('solenoid_contact_disc',SX(dsk),'Contact disc','A copper disc that bridges the two big terminals. Every start burns it a little, so it is free to turn and share the wear.',113.,tuple(E_),anim='starter',cut='keep',sys='electric',tags=dict(ratio=0,slide=2.6),**sx(480))
cpc=rev([(0,86),(17.5,86),(21,88.5),(22.6,92),(22.6,104.1),(20.6,104.1),(20.6,118.3),(18.8,118.3),(18.8,97),(0,97)],44)
SB,SM=(-3,-12.),(3,12.);SS=(12.5,-3.5)
cpc=cut(cpc+T(cy(5.8,82,88,24,.6),*SB,0)+T(cy(5.8,82,88,24,.6),*SM,0),T(cyl(4.05,40,70,20),*SB,0),T(cyl(4.05,40,70,20),*SM,0),T(cyl(2.1,40,70,14),*SS,0))
reg('solenoid_cap',SX(M(cpc,'plastic')),'Terminal cap','Insulating cap that holds the terminals. The big ones carry as much current as a small welder.',cut='clip',**SO,**sx(520,.28))
stud=lambda p,h:SX(T(M(rev([(0,68),(3.2,68),(3.9,68.7),(3.9,97.2),(6.3,97.4),(6.3,109.5),(0,109.5)],14),'copper')+M(T(cut(hexhead(12.5,5),cyl(3.8,9,-1,16)),0,0,h),'brass'),*p,0))
reg('solenoid_studs',stud(SB,74.6)+stud(SM,74.6)+SX(T(M(rev([(0,76),(1.9,76),(1.9,99),(4,99),(4,101),(0,101)],14)+T(hexhead(7,3)-0*cyl(1,1) if 0 else hexhead(7,3),0,0,82.8),'brass'),*SS,0)),'Solenoid terminals','One big stud takes the battery cable, the other feeds the motor. The little one takes the thin wire from the ignition key.',cut='keep',**SO,**sx(520,.28))
# strap from the motor stud to the field coils, through the frame wall
fa=P0+3*pi/4;ft=np.array([np.cos(fa),np.sin(fa)])
print('strap angle',np.degrees(fa)%360,'solenoid angle',np.degrees(np.arctan2(e[1],e[0]))%360)
m_=E_+np.array(SM)
q0=(*(m_),80.8);tt=np.array([*(ft*47.8),78.])
strap=pipe(spline([(m_[0],m_[1],80.6),((m_[0]*.45+tt[0]*.55),(m_[1]*.45+tt[1]*.55),80.2),(tt[0],tt[1],78.)],12),2.3,10)-T(cyl(5,9,77,16),*m_,0)
strap=strap+T(cut(cyl(6.6,1.9,79.75,20),cyl(3.95,9,77,16)),*m_,0)
fp=X(rev([(0,33),(3,33),(3,49.5),(0,49.5)],16),frame((0,0,78),(*ft,0),(0,0,1)));gr=X(cut(rev([(3.05,36.5),(6.8,36.5),(6.8,37.8),(5.3,37.95),(5.3,42.2),(7,42.4),(7,44.5),(3.05,44.5)],20),cyl(38.,0.1,0,8)),frame((0,0,78),(*ft,0),(0,0,1)))
reg('starter_motor_strap',M(cut(strap,fp),'copper')+M(fp,'copper')+M(gr,'rubber'),'Motor feed','Carries the full starting current from the switch into the motor.',cut='keep',center=True,**U,**sx(470,.28))
b_=E_+np.array(SB);cab=spline([(b_[0],b_[1],80.4),(b_[0]-4,b_[1]-8,79.6),(b_[0]-6,b_[1]-10,69),(b_[0]-1,b_[1]-5,45),(b_[0]+1,b_[1]+3,14)],20)
cc_=T(cut(cyl(7.4,2.2,79.75,24),cyl(3.95,9,77,16)),*b_,0)+pipe(cab[4:9],4.6,12)
tail=np.r_[cab[-2:],[cab[-1]+(cab[-1]-cab[-2])*.9]]
cable=M(pipe(cab[6:],6.3,16),'red')+M(cc_,'copper')+M(pipe(tail,4.4,12),'copper')+M(pipe(cab[:6],3.,10)-T(cyl(7.3,30,60,20),*b_,0),'copper')
reg('starter_battery_cable',cable,'Battery cable','As thick as a finger, because thin wire would get red hot. It carries 200 amps or more, about 15 times what a wall socket gives.',cut='whole',center=True,explode=(.15,-1,.45,560),order=.26,axis=AX,view=RV,sys='electric')
Wd=lambda P:[[float(-p[2]),float(AX[0]+p[0]),float(AX[1]-p[1])] for p in P]
sm=E_+np.array(SM);sb=b_
p1=np.r_[tail[::-1][:1],cab[::-1],[(sb[0],sb[1],95),(sb[0],sb[1],109),(sb[0]*.8+sm[0]*.2,sb[1]*.8+sm[1]*.2,113),(sm[0]*.8+sb[0]*.2,sm[1]*.8+sb[1]*.2,113),(sm[0],sm[1],109),(sm[0],sm[1],95),(sm[0],sm[1],81)],spline([(m_[0],m_[1],80.6),((m_[0]*.45+tt[0]*.55),(m_[1]*.45+tt[1]*.55),80.2),(tt[0],tt[1],78.)],6)[1:],[(ft[0]*34,ft[1]*34,84)]]
f2=[(34*np.cos(fa+t),34*np.sin(fa+t),92-0*t) for t in np.linspace(0,pi/4,4)];b2=P0+pi/2*round((fa+pi/4-P0)/(pi/2))
f2+=[(27*np.cos(b2),27*np.sin(b2),80),(17*np.cos(b2),17*np.sin(b2),78),(18.5*np.cos(b2),18.5*np.sin(b2),88),(22*np.cos(b2),22*np.sin(b2),98),(22*np.cos(b2),22*np.sin(b2),125),(22*np.cos(b2),22*np.sin(b2),150)]
json.dump({'electric_start':dict(kind='electric',label='Starting current: battery, solenoid switch, field coils, brushes, armature',paths=[Wd(np.r_[p1,f2])],r=2.2)},open('out/_access_starter_flow.json','w'))
Y=-235.;Z=-70.;DX_={'starter_nose':-265,'starter_nose_bushing':-300,'starter_clutch':-135,'starter_drive':-135,'starter_pinion':-135,'starter_armature':0,'starter_commutator':0,'starter_shaft':0,'starter_frame':150,'starter_pole':150,'starter_field':150,'starter_brush':205,'starter_end':265,'starter_front':265,'starter_through':430}
for k in PARTS:
    m=[v for q,v in DX_.items() if k.startswith(q)]
    if m: setex(k,(m[0],Y,Z))
setex('starter_pole_screw',(150,Y-45,Z));setex('starter_bolt',(0,0,-190.))
for k,v in dict(solenoid_plunger=-70,solenoid_spring=-105,solenoid_coil=60,solenoid_core=60,solenoid_shell=60,solenoid_contact_disc=95,solenoid_cap=150,solenoid_studs=150,starter_battery_cable=230,starter_motor_strap=205).items(): setex(k,(v,Y-60,75.))
for k in('starter_shift_lever','starter_lever_pin'): setex(k,(-150,Y-40,20.))
normex();save('access_starter')
