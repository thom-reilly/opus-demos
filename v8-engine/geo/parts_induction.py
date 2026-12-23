"""Intake manifold, gaskets, bolts, thermostat and housing."""
from induction_dims import *
UP=lambda d,o=.3:dict(explode=(0,0,1,d),order=o)
h=2.2; g=Grid((-265,249),(-143,143),(215,325),h); x,y,z=g.x,g.y,g.z
WALL=4.4
TS=(WATER_OUT['x'],WATER_OUT['y']); TZ=322.
def bankuv(s): return S45*(s*y+z),S45*(z-s*y)     # u,v fields
# ---- passages
lines={c:port_line(c,10.,72) for c in range(1,9)}; duct={c:sweep(g,lines[c],*sect(lines[c])) for c in lines}
def plen(y0,y1,z0,z1,x0=-50.,x1=47.,r=11): return sd_box(x-(x0+x1)/2,y-(y0+y1)/2,z-(z0+z1)/2,(x1-x0)/2,(y1-y0)/2,(z1-z0)/2,r)
A=plen(2.6,47,232.5,345);B=plen(-47,-2.6,276.5,345)
for c in PLANE_A: A=smin(A,duct[c],12)
for c in PLANE_B: B=smin(B,duct[c],12)
w=3.4; A_=np.maximum(A,(A-B+w)/2); B_=np.maximum(B,(B-A+w)/2)
# water crossover: both heads' front openings -> thermostat well
def wline(s): X0=s*BANK_OFF+213.; f=bank(s,272,FACE,X0); d=np.array([0,-s*S45,S45]); return np.array([f-d*10,f,f+d*10,(X0+(TS[0]-X0)*.45,s*82,287),(TS[0],s*48,287),(TS[0],s*20,290),(TS[0],0,291)])
J=None
for s in(1,-1):
    P=cr(wline(s),26);q=np.linspace(0,1,26);q=np.clip((q-.12)/.35,0,1);jf=sweep(g,P,17+5*q,26-6*q,5+4*q);J=jf if J is None else np.minimum(J,jf)
rt=np.sqrt((x-TS[0])**2+(y-TS[1])**2);J=smin(J,np.maximum(rt-21,np.maximum(277-z,z-345)),8)
# ---- outside
O=smin(A-WALL,B-WALL,14)
O=smin(O,J-WALL,9)
O=smin(O,np.maximum(rt-30,np.maximum(296-z,z-326)),7)                       # thermostat pad boss
for s in(1,-1): O=smin(O,sd_seg(x,y,z,(TS[0],TS[1]+s*33,302),(TS[0],TS[1]+s*33,328),8.5),6)
pad=sd_box(x,y,z-316,76,75,8,12);O=smin(O,pad,7)
for sx in(1,-1):
    for sy in(1,-1): O=smin(O,sd_seg(x,y,z,(sx*66,sy*64,296),(sx*66,sy*64,322),9.5),7)
floor=np.maximum(np.abs(z-241.5-np.minimum(0,0))-3.2,np.maximum(np.abs(y)-104,np.maximum(-250-x,x-240)))
O=smin(O,floor,10)
# stiffening ribs on the valley floor and under the high runners
for sx,xx in((1,196),(1,60),(-1,-60),(-1,-175)): O=smin(O,sd_box(x-xx,y,z-246,2.4,88,9,2),6)
O=smin(O,sd_box(x-90,y,z-248,140,2.4,10,2),6);O=smin(O,sd_box(x+140,y,z-246,90,2.4,8,2),6)
for s in(1,-1):
    u,v=bankuv(s);strip=np.maximum(np.abs(v-FACE-4.8)-7,np.maximum(np.maximum(233.5-u,u-255),np.maximum(-228+s*BANK_OFF-x,x-(228+s*BANK_OFF))))
    O=smin(O,strip,6)
    for sgn in(1,-1):                                                    # port-pair pads
        xs=[PORTX[c] for c in range(1,9) if side(c)==s and PORTX[c]*sgn>0];xm=np.mean(xs);O=smin(O,sd_box(x-xm,u-269,v-FACE-4.8,14.2+PW/2+9,34,7,7),6)
        O=smin(O,sd_box(x-(s*BANK_OFF+sgn*213),u-266,v-FACE-4.2,15.5,29,6.5,7),6)
    for b in IJ['bolts']:
        xb=s*BANK_OFF+b['x_off'];rb=np.sqrt((x-xb)**2+(u-b['u'])**2);O=smin(O,np.maximum(rb-11,np.maximum(FACE-2-v,v-FACE-13)),5)
# end rails (sit on the block's end walls at z=214) and the distributor boss
u1,v1=bankuv(1);u2,v2=bankuv(-1);wedge=np.maximum(FACE-v1,FACE-v2)
O=smin(O,np.maximum(sd_box(x-239,y,z-231,7,110,17,4),wedge-2),7)
O=smin(O,np.maximum(sd_box(x+244,y,z-231,18,110,16,4),wedge-2),7)
rd=np.sqrt((x-DIST['x'])**2+(y-DIST['y'])**2);O=smin(O,np.maximum(rd-20.5,np.maximum(230-z,z-266)),8)
O=smin(O,sd_seg(x,y,z,(DIST['x'],-58,236),(DIST['x'],-58,262),8.5),6)   # clamp bolt boss
# coil bracket posts, tablet with the firing order, sender boss
COILP=[(-190.,62.),(-190.,88.-6)]
for px,py in((-150.,30.),(-190.,30.)): O=smin(O,sd_seg(x,y,z,(px,py,240),(px,py,270),8),7)
O=smin(O,sd_box(x-160,y,z-247,14,48,7,3),4)
O=smin(O,sd_seg(x,y,z,(205,-50,287),(205,-50,309),9.5),5)
O=np.maximum(O,wedge-1.5);O=np.maximum(O,216-z)
S=M(solidify(g,O,.3,tri=13600),'alu')
print('outer',S.num_tri(),'pieces',len(S.decompose()))
tools=[M(solidify(g,np.maximum(A_,z-323.5),.3,tri=4200),'inport'),M(solidify(g,np.maximum(B_,z-323.5),.3,tri=4200),'inport'),M(solidify(g,np.maximum(J,z-323.5),.3,tri=1500),'jacket')]
print('tools',[t.num_tri() for t in tools])
mt=lambda s:M(s,'alu_mach')
BM=lambda s,x0,u,v:frame(bank(s,u,v,x0),np.array([0,-s*S45,S45]))     # z = +v (out of the head)
for s in(1,-1):
    F=BM(s,0,270,FACE);tools.append(mt(X(box(-300,300,-80,80,-30,0),F)))
    for b in IJ['bolts']:
        F=BM(s,s*BANK_OFF+b['x_off'],b['u'],FACE);tools+= [mt(X(cyl(5.6,40,-5,24),F)),mt(X(cyl(10.6,30,12.2,32),F))]
tools+=[mt(box(-90,90,-90,90,317.9,360)),mt(box(160,240,-60,60,TZ,360)),mt(box(-300,300,-200,200,190,217)),mt(box(246.,300,-200,200,200,300)),mt(box(-300,-262,-200,200,200,300))]
# machined plenum mouth, carb studs, distributor bore, thermostat counterbore
for sy in(1,-1): tools.append(mt(cext(rect(98,43.6,17,-1.5,sy*(3.0+21.8)),306,319,1.2,top=False,bot=False)))
tools+=[mt(cyl(4.05,17,302,20).translate((sx*66,sy*64,0))) for sx in(1,-1) for sy in(1,-1)]
tools+=[mt(cyl(13.6,80,200,48).translate((DIST['x'],DIST['y'],0))),mt(box(DIST['x']-19,DIST['x']+21,DIST['y']-26,DIST['y']+24,262.,290)^cyl(24,60,250,48).translate((DIST['x'],DIST['y'],0))),mt(cyl(4.4,70,205,20).translate((DIST['x'],-58,0))),mt(cyl(9,20,262,28).translate((DIST['x'],-58,0)))]
tools+=[mt(cyl(24.9,20,TZ-2.6,64).translate((*TS,0))),mt(cyl(22.4,40,300,64).translate((*TS,0)))]
tools+=[mt(cyl(4.1,24,TZ-20,20).translate((TS[0],TS[1]+s*33,0))) for s in(1,-1)]
tools+=[mt(cyl(3.1,20,254,16).translate((p,30,0))) for p in(-150,-190)]+[mt(cyl(9,20,272,28).translate((p,30,0))) for p in(-150,-190)]
tools+=[mt(cyl(6.05,30,290,24).translate((205,-50,0))),mt(cyl(12,20,305.5,28).translate((205,-50,0)))]
tools.append(mt(box(145,175,-49,49,252.5,262)))
S=cut(S,tools)
S=S+M(ext(text('1-8-4-3-6-5-7-2',9.6),252,253.6).rotate((0,0,90)).translate((160,0,0)),'alu_mach')
pcs=S.decompose();S=max(pcs,key=lambda q:q.volume()) if len(pcs)>1 else S;print('manifold',S.num_tri(),'pieces',len(pcs),'min',S.bounding_box())
part('intake_manifold',S,'Intake manifold','Hands the air and fuel from the carburettor to all eight cylinders. It is really two manifolds in one casting, stacked: the low level feeds cylinders 1, 4, 6 and 7, the high level 2, 3, 5 and 8, so each level gets a gulp only every half turn of the crankshaft and the pulses never fight.',cut='clip',sys='air fuel coolant',crease=48,**UP(190,.3))
# ---- gaskets
def ring(c,o): return c.offset(o,m3.JoinType.Round,2.,12)
out=rect(455,20,8,0,243.5);holes=[]
o2=[out]
for sgn in(1,-1):
    o2+=[rect(28.4+PW+9,68,8,sgn*111.76,269),rect(30,58,8,sgn*213,265)];holes+=[rect(PW+1,PH+1,8,sgn*111.76+k*14.2,PU) for k in(1,-1)]
    if sgn>0: holes.append(rect(18,27,5,213,272))
    else: holes+=[circle(2.2,-213,272,16)]
o2=CS.batch_boolean(o2,m3.OpType.Add).offset(-4,m3.JoinType.Round,2.,16).offset(4,m3.JoinType.Round,2.,16);holes+=[circle(5.6,b['x_off'],b['u'],24) for b in IJ['bolts']]
body=o2-CS.batch_boolean(holes,m3.OpType.Add)
G=M(ext(body,.12,1.55),'gasket')
bead=CS.batch_boolean([ring(rect(28.4+PW+1,PH+1,8,sg*111.76,PU),3.4)-ring(rect(28.4+PW+1,PH+1,8,sg*111.76,PU),1.4) for sg in(1,-1)]+[ring(rect(18,27,5,213,272),3)-ring(rect(18,27,5,213,272),1.2)],m3.OpType.Add)
G=G+M(ext(bead,.05,1.62),'red')
I=[]
for s in(1,-1):   # local x=world x, local y=+u, local z=+v : right handed only on one side, so flip x on the other
    F=np.eye(4);F[:3,1]=[0,s*S45,S45];F[:3,2]=[0,-s*S45,S45];F[:3,0]=np.cross(F[:3,1],F[:3,2]);F[:3,3]=bank(s,0,106,s*BANK_OFF);I.append(dict(M=F,s=F[0,0],explode=(0,s*.5,.85,120)))
gl=dict(label='Intake gasket',info='A thin sealing sheet between manifold and cylinder head. The red printed bead stops the engine sucking in extra air: a gap no thicker than a hair makes it stumble at idle.',cut='clip',sys='air coolant',order=.33)
for q in I:      # the gasket is symmetric through its thickness, so the other side is the same piece turned over
    if q.pop('s')<0: q['M']=q['M']@np.array([[-1,0,0,0],[0,1,0,0],[0,0,-1,1.67],[0,0,0,1.]]) 
part('intake_gasket',G,inst=I,**gl)
def endseal(x0,x1):
    c=cs([(-61,214.25),(61,214.25),(63.2,216.8),(-63.2,216.8)]);s=c.extrude(x1-x0).rotate((90,0,0)).rotate((0,0,90)).translate((x0,0,0));return s
es=endseal(-259.5,-228.5)-cyl(17,20,205,40).translate((DIST['x'],DIST['y'],0))-cyl(4.6,20,205,20).translate((DIST['x'],-58,0))
part('intake_end_seals',M(endseal(233.5,244.5),'rubber')+M(es,'rubber'),'Valley end seals','Two rubber strips that close the front and back of the space under the manifold, called the lifter valley, so the oil splashing around in there stays inside.',cut='clip',sys='air',**UP(95,.34))
# ---- bolts
I=[dict(M=BM(s,s*BANK_OFF+b['x_off'],b['u'],FACE+12.3+1.85),explode=(0,-s*.12,1,310)) for s in(1,-1) for b in IJ['bolts']]
part('intake_bolt',bolt(10,31,af=15,washer=10.2,thread=17,mat='zinc'),'Manifold bolt','Twelve of these clamp the manifold down between the two heads. They are tightened in a criss-cross order from the middle outwards, to about 40 newton metres each.',inst=I,sys='air',order=.28)
# ---- thermostat
H0=TZ-2.5
T_=tube(24.6,15.2,1.0,0,72)+tube(17.4,15.2,5,.5,72)                   # flange and seat
bridge=[rbox(-3.5,3.5,-15.9,15.9,17,18.4,1.2,.2)]+[rbox(-3.5,3.5,s*15.3-.7,s*15.3+.7,5,18,.3,.1) for s in(1,-1)]
low=[rbox(-15.8,15.8,-4,4,-27.4,-26,1.2,.2)-cyl(5.2,10,-32,32)]+[rbox(s*15.3-.7,s*15.3+.7,-4,4,-27,.5,.3,.1) for s in(1,-1)]
fr=M(union(T_,bridge,low),'brass')-cyl(1.6,9,-3,16).translate((20,0,0))
F=frame((TS[0],TS[1],H0),(0,0,1))
part('thermostat_frame',fr,'Thermostat','A temperature-controlled water valve. It stays shut until the engine is warm, so the engine heats up in minutes instead of half an hour, then opens at about 82 °C to let hot water out to the radiator.',inst=[dict(M=F)],cut='clip',sys='coolant',**UP(285,.27))
val=M(rev([(4.6,-1.2),(14.8,-1.2),(15.05,-.2),(12,1.6),(6,3.4),(4.6,3.4)],64),'copper')+M(rev([(0,-24),(4,-24),(4.8,-23),(4.8,-9),(6.6,-8),(6.6,-3),(4.6,-2),(4.6,5),(3.2,6),(0,6)],40),'copper')-cyl(1.7,20,2,16)
part('thermostat_valve',val,'Wax pellet and valve','The copper capsule is filled with wax. When the wax melts it swells by about 15 percent and pushes the valve open with enough force to lift a person. No electricity, no electronics.',inst=[dict(M=F)],anim='tstat',tags=dict(slide=[0,0,-8.]),cut='keep',sys='coolant',**UP(285,.27))
part('thermostat_pin',M(ccyl(1.5,14,4.,.4,16),'ground'),'Thermostat piston','A fixed pin fastened to the frame. The swelling wax pushes against it, and because the pin cannot move, the valve has to.',inst=[dict(M=F)],cut='keep',sys='coolant',**UP(285,.27))
part('thermostat_spring',M(coil(9.8,1.5,23.5,4.5,8,18),'spring'),'Thermostat spring','Pushes the valve shut again as the wax cools and shrinks.',inst=[dict(M=frame((TS[0],TS[1],H0-25.4),(0,0,1)))],cut='keep',sys='coolant',**UP(285,.27))
# ---- housing with hose stub: hollow gooseneck
ax=np.array([(TS[0],0,300.),(TS[0],0,322),(TS[0],0,336),(TS[0]+9,0,351),(TS[0]+28,0,361),(TS[0]+52,0,366),(TS[0]+88,0,370)]);P=cr(ax,40);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
Ro=np.interp(d,[0,20,36,60,82,200],[25.5,25.5,23.5,20.4,18.5,18.5]);Ri=Ro-np.interp(d,[0,20,60],[4.,4,3.8])
g2=Grid((165,310),(-46,46),(318,396),2.0);X2,Y2,Z2=g2.x,g2.y,g2.z
o=sd_path(X2,Y2,Z2,P,Ro);fl=np.maximum(np.minimum(np.sqrt((X2-TS[0])**2+Y2**2)-27.5,sd_seg(X2,Y2,Z2*0,(TS[0],-33,0),(TS[0],33,0),10.5)),np.maximum(TZ-2-Z2,Z2-(TZ+10)));o=smin(o,fl,8);o=smin(o,sd_seg(X2,Y2,Z2,(TS[0]+4,0,335),(TS[0]+30,0,340),3.4),12)
hs=M(solidify(g2,np.maximum(o,TZ-1-Z2),tri=2200),'alu');E=frame(P[-1],P[-1]-P[-2])
hv=M(solidify(g2,np.maximum(sd_path(X2,Y2,Z2,P,Ri),319-Z2),tri=900),'jacket')
hs=cut(hs,mt(box(100,300,-60,60,300,TZ+.25)),mt(X(cyl(60,40,-4,32),E)),hv)
stub=M(X(rev([(14.9,-5),(18.4,-5),(18.4,-3),(19.2,-2),(18.6,-.4),(18.2,1),(17.8,2),(14.9,2)],64),E),'alu_mach')
hs=hs+stub
hs=cut(hs,[mt(cyl(4.4,40,310,24).translate((TS[0],s*33,0))) for s in(1,-1)]+[mt(cyl(9.2,40,TZ+9.6,32).translate((TS[0],s*33,0))) for s in(1,-1)],mt(X(cyl(14.8,30,-6,48),E)),mt(cyl(25.2,2.0,TZ-.5,64).translate((*TS,0))))
part('thermostat_housing',hs,'Thermostat housing','The hollow elbow where hot water leaves the engine for the radiator. At full power about 200 litres a minute rush through it, a bathtub every minute.',cut='clip',sys='coolant',crease=48,**UP(400,.24))
# gasket + bolts + hose
gk=CS.batch_boolean([circle(27.5,*TS),rect(21,87,10.4,*TS)],m3.OpType.Add).offset(-5,m3.JoinType.Round,2.,16).offset(5,m3.JoinType.Round,2.,16)-circle(25.4,*TS)-circle(4.6,TS[0],33,20)-circle(4.6,TS[0],-33,20)
part('thermostat_gasket',M(ext(gk,TZ+.04,TZ+.22),'gasket'),'Thermostat gasket','A paper-thin seal that keeps the hot coolant, held at about one bar above air pressure, inside.',cut='clip',sys='coolant',**UP(345,.25))
part('thermostat_bolt',bolt(8,29,af=13,washer=8.8,thread=14,mat='zinc'),'Housing bolt','Holds the thermostat housing down. Undo two of these to change a stuck thermostat, one of the cheapest repairs on the whole engine.',inst=[dict(M=frame((TS[0],s*33,TZ+9.6+1.9),(0,0,1))) for s in(1,-1)],sys='coolant',**UP(460,.23))
E2=E.copy();E2[:3,3]=E[:3,3]-E[:3,2]*27
hose=M(rev([(19.4,0),(23.4,0),(23.9,.6),(23.9,60),(23.4,60.6),(19.9,60.6),(19.4,60)],56),'rubber')
part('radiator_hose',hose,'Radiator hose stub','Rubber, so the engine can shake on its mounts while the radiator stays still. It carries water at close to 100 °C that does not boil, because the system is under pressure.',inst=[dict(M=E2)],cut='clip',sys='coolant',explode=(.75,0,.8,520),order=.2)
wr=np.linspace(0,2*pi,41);cl=tube(25.1,24.05,11,0,56)+union([tube(25.5,24.6,1.1,k,40) for k in(0,9.9)])
scr=X(cyl(4.4,17,-8.5,20)+hexhead(8,4,8.5)+cyl(3.4,2,-10,16),frame((27.6,0,5.5),(0,1,0)))
cl=M(cl,'steel')+M(rbox(24,29,-7,7,.6,10.4,1.5,.4)-cyl(24.05,30,-5,56),'steel')+M(scr,'zinc')
part('thermostat_hose_clamp',cl,'Hose clamp','A worm screw pulls the steel band tight, so a few turns of a screwdriver make a watertight joint.',inst=[dict(M=E2@frame((0,0,8),(0,0,1),(.3,-1,0)))],cut='whole',sys='coolant',explode=(.75,0,.8,520),order=.2)
part('temp_sender',M(union(ccyl(5.9,20,283,.6,24),hexhead(17,7,305.8),ccyl(6,7,312,.6,24)),'brass')+M(ccyl(4,3.5,318,.4,20),'black')+M(ccyl(1.8,6,320,.4,14),'brass'),'Temperature sender','An electric thermometer screwed into the water passage. It drives the needle of the gauge on the dashboard.',inst=[dict(M=frame((205,-50,0),(0,0,1)))],sys='coolant electric',**UP(300,.26))
save('induction')
# ---- flows
mix=[]
for c in range(1,9):
    s=1 if c in PLANE_A else -1;P=port_line(c,1,60)[:-1];m=1 if PORTX[c]>0 else -1;xb=BX[1] if m>0 else BX[2]
    zc=250. if s>0 else 294.;Q=P[np.abs(P[:,0])>abs(xb)+22][::5];Q=np.r_[Q,[P[-1]]] if np.linalg.norm(Q[-1]-P[-1])>1 else Q
    mix.append(resample(cr(np.r_[[(xb,s*BY,318.),(xb,s*BY,zc+(34 if s>0 else 12)),(xb+m*8,s*BY*.95,zc+(8 if s>0 else 3))],Q],70),9))
flow('mix',kind='mix',label='Fuel and air mixture',paths=mix,r=9,c=list(range(1,9)))
cool=[]
for s in(1,-1):
    a=wline(s)[1:-2];cool.append(resample(cr(np.r_[a,[(TS[0]-2,s*9,297),(TS[0],s*3,314),(TS[0]+1,0,338.),(TS[0]+9,0,351),(TS[0]+28,0,361),(TS[0]+52,0,366),(TS[0]+88,0,370),(TS[0]+118,0,373)]],80),9))
flow('coolant_out',kind='coolant',label='Hot water to the radiator',paths=cool,r=8)
