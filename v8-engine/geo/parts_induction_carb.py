"""Four-barrel carburettor: side-bowl, metering-rod type. x front, z up, z levels: throttle body 320.6-345, main body 346-384, air horn 385-405."""
from induction_dims import *
UP=lambda d,o=.22:dict(explode=(0,0,1,d),order=o)
al=lambda s:M(s,'alu');am=lambda s:M(s,'alu_mach');zn=lambda s:M(s,'zinc');br=lambda s:M(s,'brass');st=lambda s:M(s,'steel')
SG=(1,-1); PX,SX=27.,-27.; JY=67.; WY=52.; ZS=333.
at=lambda s,x,y,z=0:s.translate((x,y,z))
def hy(r,y0,y1,x,z,n=20): return cyl(r,y1-y0,0,n).rotate((-90,0,0)).translate((x,y0,z))     # cylinder along +y
def hx(r,x0,x1,y,z,n=20): return cyl(r,x1-x0,0,n).rotate((0,90,0)).translate((x0,y,z))
def hull(*c): return CS.batch_hull(list(c))
def hx2(c,z0,z1): return ext(c,z0,z1)
STUD=[(sx*66.,sy*64.) for sx in SG for sy in SG]
# ---------------------------------------------------------------- base gasket
sl=lambda s:rect(98,43.6,17,-1.5,s*24.8)
pat=CS.batch_boolean([rect(114,112,14,1,0)]+[hull(circle(10.5,a,b,24),circle(16,a*.62,b*.62,24)) for a,b in STUD],m3.OpType.Add)
part('carb_gasket',M(ext(pat-sl(1)-sl(-1)-CS.batch_boolean([circle(4.4,a,b,16) for a,b in STUD],m3.OpType.Add),318.05,320.45),'gasket'),'Carburettor base gasket','A thick gasket that seals the carburettor and shields it from engine heat. Without it the petrol in the bowls would boil on a hot day.',cut='clip',sys='air fuel',**UP(255,.27))
# ---------------------------------------------------------------- throttle body
b=cext(rect(111,108,12,1,0),320.6,345,1.)
ears=cext(pat.offset(-.3),320.6,331.5,1.2)
bos=[hy(8.2,s*52-4+(0 if s>0 else -2),s*52+4+(2 if s>0 else 0),x,ZS,28) for x in(PX,SX) for s in SG]
bos+=[hx(5.2,54,60.5,s*24,329.5,24) for s in SG]+[hy(5,-57.5,-50,34,341-.8,20)]
t=al(union(b,ears,bos))
c=[am(at(cyl(TB[1],30,318,56),PX,s*BY)) for s in SG]+[am(at(cyl(TB[2],30,318,56),SX,s*BY)) for s in SG]
c+=[am(hy(4.08,-70,70,x,ZS,24)) for x in(PX,SX)]+[am(at(cyl(4.4,40,310,16),a,b_)) for a,b_ in STUD]+[am(at(cyl(9.5,12,331.4,24),a,b_)) for a,b_ in STUD]
c+=[am(hx(2.75,49.2,62,s*24,329.5,16)) for s in SG]+[am(hx(.9,43,50,s*24,329.5,12)) for s in SG]+[am(at(cyl(1.1,20,329.5,12),50.2,s*24)) for s in SG]
c+=[am(hy(1.5,-60,-40,34,340.2,12)),am(hy(2.7,-60,-53,34,340.2,16))]
part('carb_throttle_body',cut(t,c),'Throttle body','The bottom slice of the carburettor. Four butterfly plates in here are what your right foot actually moves: the pedal controls air, and the fuel simply follows.',cut='clip',sys='air fuel',**UP(300,.25))
# studs and nuts
sd=M(union(ccyl(4,28,311,.6,20)),'zinc')+M(hexhead(12.7,6.5,331.6),'zinc')+M(hexhead(1,1,0),'zinc')*0 if False else M(ccyl(4,28,311,.6,20),'zinc')+M(hexhead(12.7,6.5,333.),'zinc')+M(ccyl(8.6,1.45,331.5,.3,28),'zinc')
part('carb_stud',sd,'Carburettor stud and nut','Four studs hold the whole carburettor down. They are tightened gently: too much force bends the soft casting and lets air leak in.',inst=[dict(M=frame((a,b_,0),(0,0,1))) for a,b_ in STUD],sys='air',**UP(345,.21))
# idle mixture screws
ims=rev([(0,0),(.35,0),(1.6,7),(1.6,9),(2.35,9.4),(2.35,17),(1.7,17.3),(1.7,22),(4.2,22.4),(4.6,23),(4.6,28),(4.1,28.6),(0,28.6)],20)-box(-6,6,-.6,.6,27.2,30)
part('idle_mixture_screw',br(ims),'Idle mixture screw','A needle-pointed screw that trims the fuel for idling. A quarter turn is enough to change how smoothly the engine ticks over.',inst=[dict(M=frame((44.3,s*24,329.5),(1,0,0))) for s in SG],sys='fuel',cut='keep',**UP(300,.25))
part('idle_mixture_spring',M(coil(3.3,.9,6.,4,6,12),'spring'),'Idle screw spring','Keeps the idle screw from shaking loose.',inst=[dict(M=frame((60.55,s*24,329.5),(1,0,0))) for s in SG],sys='fuel',cut='keep',**UP(300,.25))
# ---------------------------------------------------------------- throttle shafts (world coords, then made local: z=+y)
def plate(x,r,tilt):
    out=[]
    for s in SG:
        d=(cyl(r-.18,60,-30,48))^(box(-40,40,-40,40,-.75,.75).rotate((0,tilt,0)));out.append(at(d,x,s*BY,ZS))
    return out
def slab(x,tilt): return at(box(-40,40,-46.4,46.4,-.8,.8).rotate((0,tilt,0)),x,0,ZS)
def shaft(x,r,tilt,y1):
    s=hy(3.95,-58,y1,x,ZS,24)-slab(x,tilt)
    pl=union(plate(x,r,tilt));scr=[at((ccyl(2.1,1.5,3.55,.35,14)+cyl(1.2,8,-4,10)).rotate((0,tilt,0)),x,sy*BY+q,ZS) for sy in SG for q in(-9,9)]
    return st(s)+br(pl)+br(union(scr))
def lever(c,y0,y1): # c drawn in (x,z)
    return cext(c,0,y1-y0,.25).rotate((90,0,0)).translate((0,y1,0))
SH1=frame((PX,0,ZS),(0,1,0));SH2=frame((SX,0,ZS),(0,1,0));R2=13.
arcs=[(PX+R2*np.sin(q),ZS-R2*np.cos(q)) for q in np.linspace(0,20*D,7)]
slot=CS.batch_boolean([hull(circle(1.75,*arcs[i],10),circle(1.75,*arcs[i+1],10)) for i in range(6)],m3.OpType.Add)
lv=CS.batch_boolean([circle(8,PX,ZS,32),hull(circle(6,PX,ZS,20),circle(4.6,PX,ZS-R2,20),circle(4.6,*arcs[-1],20)),hull(circle(6,PX,ZS,20),circle(4,PX,ZS+24,20)),hull(circle(5,PX,ZS,20),circle(3.4,PX+10,ZS-1,16))],m3.OpType.Add).offset(-2,m3.JoinType.Round,2,16).offset(2,m3.JoinType.Round,2,16)
lv=lv-slot-circle(1.3,PX+10,ZS-1,12)-circle(2.4,PX,ZS+13,16)
ball=rev([(0,-2.),(2.6,-1.9),(2.6,-1.4),(1.6,-1.2),(1.6,3.5),*arc(0,6.6,3.6,-60*D,90*D,8)],20).rotate((-90,0,0)).translate((PX,89.4,ZS+24))
p1=shaft(PX,TB[1],10,94.)+zn(lever(lv,88.1,90.4))+st(ball)+zn(hy(1,0,1,PX,ZS)*1 if False else X(hexhead(9,3.2),frame((PX,90.5,ZS),(0,1,0))))
part('throttle_primary',local(p1,SH1),'Primary throttle plates','The front pair of butterfly valves. At idle they are nearly closed and the engine breathes through a gap thinner than a fingernail.',inst=[dict(M=SH1)],anim='throttle',tags=dict(open=80,start=0),cut='keep',sys='air',**UP(300,.25))
l2=CS.batch_boolean([circle(7.4,SX,ZS,32),hull(circle(6,SX,ZS,20),circle(4.4,SX,ZS-R2,20))],m3.OpType.Add)-circle(1.75,SX,ZS-R2,12)
p2=shaft(SX,TB[2],15,94.)+zn(lever(l2,88.1,90.4))+st(X(hexhead(9,3.2),frame((SX,90.5,ZS),(0,1,0))))
part('throttle_secondary',local(p2,SH2),'Secondary throttle plates','The rear pair stays shut in gentle driving and only joins in when you press past about a quarter throttle. Two barrels for economy, four for power.',inst=[dict(M=SH2)],anim='throttle',tags=dict(open=60,start=.25),cut='keep',sys='air',**UP(300,.25))
rod=lambda P,r:pipe(P,r,10)
P=np.array([(PX,86.6,ZS-R2),(PX,91.2,ZS-R2),(PX-1.2,92.8,ZS-R2),(PX-4,93.4,ZS-R2),(SX+4,93.4,ZS-R2),(SX+1.2,92.8,ZS-R2),(SX,91.2,ZS-R2),(SX,86.6,ZS-R2)])
part('throttle_link',st(rod(P,1.5)),'Secondary link rod','Couples the two throttle shafts. It slides idle in a curved slot for the first 20 degrees, then the slot runs out and it pulls the rear plates open.',anim='tlink',tags=dict(A=[PX,90,ZS-R2],Ap=[PX,90,ZS],Aopen=60,Astart=.25,B=[SX,90,ZS-R2],Bp=[SX,90,ZS],Bopen=60,Bstart=.25),cut='keep',sys='air',**UP(300,.25))
# ---------------------------------------------------------------- main body
PUMP=(45.,77.); NEED=(9.,66.); HINGE=(17.,379.); SCR=[(67.,33.),(67.,-33.),(-60.,44.),(-60.,-44.),(-44.,91.),(-44.,-91.),(6.,92.),(6.,-92.)]
core=rect(113,112,10,1,0); bowls=[rect(107,34,8,3.5,s*70) for s in SG]; ear=[hull(circle(5.6,a,b_,20),circle(8,a*.86,b_*.86,20)) for a,b_ in SCR]
outl=CS.batch_boolean([core]+bowls+ear,m3.OpType.Add).offset(-2.5,m3.JoinType.Round,2,20).offset(2.5,m3.JoinType.Round,2,20)
b=union(cext(core,346,384,1.),[cext(q,347,384,1.4) for q in bowls],cext(outl,371,384,1.2))
b=union(b,[hy(5.2,s*70-16.6,s*70+16.6,x,350.9,20)^box(-60,60,-90,90,347,357) for s in SG for x in(PX,SX)])            # jet channel bosses
b=union(b,rbox(1,12,84,94.6,340,350.5,2,.6))                                                                         # idle speed screw boss
t=zn(b)
def barrel(k):
    p={1:[(346,18.5),(350,18.1),(355,16.8),(359,15.5),(364,15),(367,15.3),(371,16.6),(375,18.7),(379,20.9),(382,22),(384,22.4)],2:[(346,21.5),(350,21.1),(355,19.4),(359,17.7),(364,17),(367,17.3),(371,18.6),(375,20.3),(379,22),(382,22.7),(384,23)]}[k]
    from scipy.interpolate import PchipInterpolator as Pc
    p=np.array(p);z=np.r_[345,np.linspace(346,384,14),385];r=Pc(p[:,0],p[:,1])(np.clip(z,346,384));return rev([(0,345)]+list(zip(r,z))+[(0,385)],56)
c=[am(at(barrel(1),PX,s*BY)) for s in SG]+[am(at(barrel(2),SX,s*BY)) for s in SG]
for s in SG:
    x1=34. if s>0 else 53.;c.append(zn(cext(rect(x1+46,24,5,(x1-46)/2,s*71),356,386,1.6,top=False)))
    c.append(M(cyl(3,10,352,16).translate((0,0,0)),'alu_mach')*1 if False else am(at(cyl(3.05,10,351.5,16),PX,s*JY)));c.append(am(at(cyl(3.05,10,351.5,16),SX,s*JY)))
    for x in(PX,SX):
        c+=[am(hy(1.9,min(s*WY,s*90),max(s*WY,s*90),x,350.9,14)),am(hy(2.7,min(s*84,s*92),max(s*84,s*92),x,350.9,16)),am(at(cyl(2.7,24,349,16),x,s*WY)),am(ext(rect(18.4,16.3,1.4,x,s*48.15,3),370.8,386)),am(ext(rect(6.2,9.6,1.,x,s*40.8,3),366.4,386))]
    c.append(am(at(cyl(1.1,40,340,12),50.2,s*24)))
c+=[am(at(cyl(7.5,40,352,36),*PUMP)),am(at(cyl(1.3,8,348.4,12),54,70)),am(hy(1.3,0,71,54,349.5,12)),am(pipe([(45,77,353.6),(54,70,349.7)],1.2,10)),am(at(cyl(1.3,32,349.5,12),54,0)),am(hx(1.3,44,54.5,0,380,12)),am(at(cyl(3.05,10,377.5,16),45,0))]
c+=[am(at(cyl(2.1,18,368,12),a,b_)) for a,b_ in SCR]+[am(hx(2.1,-2,14,90.8,345,12))]
S=cut(t,c)
part('carb_main_body',S,'Carburettor main body','The heart of the carburettor. Each of the four round barrels narrows in the middle, so air speeds up there and its pressure drops, and that drop alone sucks fuel out. No pump, no computer: physics worked out in 1738.',cut='clip',sys='air fuel',crease=32,**UP(385,.24))
part('carb_channel_plug',br(ccyl(2.6,2.6,0,.4,14)),'Drilling plug','The fuel channels are drilled in from outside, then sealed for good with a brass plug.',inst=[dict(M=frame((x,s*84.3,350.9),(0,s,0))) for s in SG for x in(PX,SX)],sys='fuel',cut='whole',**UP(385,.24))
gm=outl.offset(-.6)-CS.batch_boolean([rect(47,95,22,26.4,0),rect(49,96,22,-27,0)]+[rect((34 if s>0 else 53)+46,24,5,((34 if s>0 else 53)-46)/2,s*71) for s in SG]+[circle(7.5,*PUMP,28)]+[circle(2.6,a,b_,12) for a,b_ in SCR],m3.OpType.Add)
part('carb_bowl_gasket',M(ext(gm,384.12,384.88),'gasket'),'Bowl gasket','Seals the lid of the float bowls. It has a hole for every passage that crosses from one casting to the other.',cut='clip',sys='fuel air',**UP(440,.23))
tb=rect(110.4,107.4,12,1,0)-CS.batch_boolean([circle(TB[1]+.4,PX,s*BY,40) for s in SG]+[circle(TB[2]+.4,SX,s*BY,40) for s in SG]+[circle(1.4,50.2,s*24,10) for s in SG],m3.OpType.Add)
part('carb_throttle_gasket',M(ext(tb,345.15,345.85),'gasket'),'Throttle body gasket','Separates main body and throttle body, so no unmeasured air can sneak in between.',cut='clip',sys='air',**UP(340,.245))
# ---------------------------------------------------------------- booster venturis (local: barrel axis at 0, arm toward +y, z world-346... keep z absolute)
def booster(ro,wall_y):
    ring_=rev([(5.1,366),(5.9,361.2),(6.3,360.6),(6.9,361),(ro,366.5),(ro,370),(ro-.6,373.2),(ro-1.6,374.6),(ro-2.4,374.8),(6.4,373.4),(5.5,370.5)],40)
    dy=WY-BY
    base=rbox(-9.05,9.05,20.6,32.15,371.,383.8,1.5,.4)
    arm=hull(circle(2.6,0,369.5,14),circle(1.5,0,376.5,12));a=ext(arm,0,21-5.8).rotate((90,0,180)).translate((0,5.8,0))
    s=al(union(ring_,base,a))
    s=cut(s,[am(hy(1.25,4.5,dy+.01,0,371.6,12)),am(at(cyl(2.05,8,370,14),0,dy)),am(at(cyl(1.25,16,370,12),0,dy)),am(at(cyl(.6,6,379,10),0,dy))]+[am(at(cyl(1.6,30,366,10),q,dy+1.4)) for q in(-6,6)]+[am(at(cyl(3.1,8,382,14),q,dy+1.4)) for q in(-6,6)])
    tube_=br(at(tube(1.95,1.15,21.5,352.5,14),0,dy));tube_=cut(tube_,[at(cyl(.45,8,-4,6).rotate((90*k,0,0) if 0 else (0,90,0)),0,dy,z) for k in(0,) for z in(356,360,364,368)])
    noz=br(hy(1.2,3.2,7,0,371.6,12)-hy(.75,3,8,0,371.6,10))
    scr=st(union([at(ccyl(1.5,12,372,.3,10)+ccyl(2.9,1.6,382.1,.3,14)-box(-4,4,-.4,.4,383,385),q,dy+1.4) for q in(-6,6)]))
    return s+tube_+noz+scr
def bM(x,s): F=np.eye(4);F[:3,3]=(x,s*BY,0);F[0,0]=F[1,1]=s;return F
I1=[dict(M=bM(PX,s)) for s in SG];I2=[dict(M=bM(SX,s)) for s in SG]
bi='A tiny second venturi hung inside the first. Fuel leaves its nozzle right where the air is fastest, more than 300 km/h at full power, and is torn into mist.'
part('booster_primary',booster(8.6,0),'Booster venturi, front',bi,inst=I1,cut='clip',sys='fuel air',**UP(490,.225))
part('booster_secondary',booster(9.6,0),'Booster venturi, rear',bi,inst=I2,cut='clip',sys='fuel air',**UP(490,.225))
# ---------------------------------------------------------------- jets, rods, floats, needles
def jet(r): return br((ccyl(2.95,6.8,352.2,.4,18)+hexhead(8.4,2.2,356.15))-rev([(0,350),(2,350),(2,353.4),(r,354.6),(r,356.8),(2.3,359),(0,359)],16))
part('main_jet',jet(1.55),'Main jet','A brass plug with an exactly sized hole. Its bore, about 2.5 mm, decides how much fuel the engine gets; racers carry a box full of them in steps of a few hundredths of a millimetre.',inst=[dict(M=frame((x,s*JY,0),(0,0,1))) for s in SG for x in(PX,SX)],sys='fuel',cut='keep',**UP(385,.24))
rodm=br(rev([(0,350.5),(.75,350.8),(.75,355),(1.05,356),(1.05,361),(1.3,361.6),(1.3,384),(0,384)],12))+st(rev([(0,383.5),(3,383.5),(3,385),(4.35,385.3),(4.35,390.2),(3.9,390.6),(0,390.6)],24)-union([tube(5,4.05,.5,k,24) for k in(386.6,388.2)]))
part('metering_rod',rodm,'Metering rod','A stepped needle hanging inside the front jet. In gentle driving engine vacuum pulls it down so its thick part blocks some of the hole; floor the pedal and it springs up to let more fuel past.',inst=[dict(M=frame((PX,s*JY,0),(0,0,1))) for s in SG],anim='tslide',tags=dict(slide=[0,0,.9]),sys='fuel',cut='keep',**UP(470,.225))
fl=rbox(-44,3.5,-10,10,363.6,377,6,2.2);sm=rbox(-44.5,4,-10.5,10.5,369.9,370.7,6.5,.15)
fl=union(fl,sm)-rbox(-43.3,2.8,-9.3,9.3,364.3,376.3,5.4,1.8)
arm=rbox(-3,18.5,-3.2,3.2,377.05,378.0,1,.1);eye=[at(hy(1.9,-7.4,-4.6,0,0,14)+hy(1.9,4.6,7.4,0,0,14),HINGE[0],0,HINGE[1])];yoke=rbox(12.5,17,-7.4,7.4,377.05,378,1,.1)
fl=br(union(fl,arm,yoke,eye))-hy(1.15,-12,12,HINGE[0],HINGE[1],12)
part('float',fl,'Float','A hollow brass box that floats on the fuel, just like the one in a toilet cistern. As the level rises it pushes the needle shut, holding the fuel height steady to about a millimetre.',inst=[dict(M=frame((0,s*71,0),(0,0,1))) for s in SG],sys='fuel',cut='clip',**UP(430,.232))
part('float_pin',st(hy(1.05,-9,9,HINGE[0],HINGE[1],12)),'Float hinge pin','The float swings on this pin.',inst=[dict(M=frame((0,s*71,0),(0,0,1))) for s in SG],sys='fuel',cut='keep',**UP(430,.232))
seat=br(ccyl(4.4,9.6,381.6,.4,24)+hexhead(11,2.4,380.6)-rev([(0,380),(2.3,380),(2.3,387.4),(1.2,388.8),(1.2,392),(0,392)],18))
part('needle_seat',seat,'Needle seat','The doorway through which fuel enters the bowl. The hole is only about 2.4 mm wide, yet it can pass 100 litres an hour.',inst=[dict(M=frame((NEED[0],s*NEED[1],0),(0,0,1))) for s in SG],sys='fuel',cut='clip',**UP(555,.222))
nd=st(ext(CS.circle(2.15,3),380.9,386.4)^cyl(2.05,10,379,18))+M(rev([(0,386.3),(1.9,386.3),(1.9,387),(.3,389.),(0,389.)],18),'rubber')+st(ccyl(1.2,2.8,378.15,.4,12))
part('needle_valve',nd,'Float needle','Lifted by the float, its soft tip plugs the fuel inlet when the bowl is full. A single speck of dirt here floods the engine.',inst=[dict(M=frame((NEED[0],s*NEED[1],0),(0,0,1))) for s in SG],sys='fuel',cut='keep',**UP(530,.224))
# ---------------------------------------------------------------- accelerator pump
plg=st(ccyl(2.1,40.2,361,.5,16)+ccyl(4.6,1.3,366.4,.3,24))+M(rev([(2.1,361.4),(5,361.4),(7.35,359.6),(7.35,361.6),(5.4,365.4),(5.0,366.3),(2.1,366.3)],32),'rubber')
part('accelerator_pump',plg,'Accelerator pump','Stamp on the pedal and this plunger squirts in a shot of extra fuel. Air gets moving faster than heavy fuel does, so without it the engine would stumble before it pulled.',inst=[dict(M=frame((*PUMP,0),(0,0,1)))],anim='tslide',tags=dict(slide=[0,0,-5.8]),sys='fuel',cut='keep',**UP(470,.225))
part('pump_spring',M(coil(5,1,12.5,3.5,7,14),'spring'),'Pump return spring','Pushes the pump plunger back up, ready for the next squirt.',inst=[dict(M=frame((*PUMP,367.8),(0,0,1)))],sys='fuel',cut='keep',**UP(470,.225))
nz=ccyl(2.95,7,377.7,.3,18)+hexhead(8,4,384.);nz=union(nz,ccyl(2.4,4.6,387.6,.8,14),[pipe([(0,0,390),(-1.8,s*2.4,391),(-5,s*6.4,390.2),(-7.5,s*9,388.2)],.85,8) for s in SG])
part('pump_nozzle',br(nz),'Pump squirter','Two hair-fine jets aim the accelerator pump shot into the front barrels.',inst=[dict(M=frame((45,0,0),(0,0,1)))],sys='fuel',cut='keep',**UP(470,.225))
# ---------------------------------------------------------------- air horn
GZ=396.2
ring_=rev([(56,390),(69,390),(69.4,391),(69.4,404.2),(68.7,404.9),(63.6,404.9),(63.6,410.4),(63,411),(61.2,411),(60.4,410.2),(56,404)],96)
t=union(cext(outl,385.,394,1.1),ring_,cext(core.offset(-1),386,401,1.),[hx(5,5,64,s*64,GZ,20) for s in SG],hy(5,-64,64,56.5,GZ,20),[at(ccyl(8.2,14.6,386,.8,28),NEED[0],s*NEED[1]) for s in SG],[at(ccyl(7,8.6,386,.8,24),PX,s*JY) for s in SG],at(ccyl(5.6,11,386,.8,24),*PUMP),hx(7.6,54,64.5,-64,GZ,28))
t=t^box(-90,90,-100,100,380,411.5)
t=union(t,rbox(17,26,73,77.2,392,404,2,.5))                                    # pump arm post
for s in SG: t=union(t,[rbox(HINGE[0]-3,HINGE[0]+3,s*71+q-1.,s*71+q+1.,376.4,386.5,.9,.2) for q in(-9.3,9.3)])
t=zn(t)
op=[rect(46.4,95,22,26.4,0),rect(48.4,96,22,-27.4,0)]
c=[am(ext(op[0],380,420)),am(ext(op[1],380,420))]
bell=[cext(q.offset(.0),405,411.5,.1) for q in op]
c+=[am(hx(2.2,NEED[0],70,s*64,GZ,14)) for s in SG]+[am(hy(2.2,-64,72,56.5,GZ,14)),am(hx(5.1,56.2,70,-64,GZ,24))]
c+=[am(at(cyl(4.45,12,380,24),NEED[0],s*NEED[1])) for s in SG]+[am(at(cyl(1.6,14,383,12),NEED[0],s*NEED[1])) for s in SG]
c+=[am(at(cyl(4.6,11.4,380,24),PX,s*JY)) for s in SG]+[am(at(cyl(2.35,40,370,16),*PUMP)),am(hy(2.55,-80,80,33,401.5,18))]
c+=[am(at(cyl(2.6,30,380,14),a,b_)) for a,b_ in SCR]+[am(hy(1.2,s*71-12,s*71+12,HINGE[0],HINGE[1],10)) for s in SG]+[am(hy(1.7,70,80,22,401-.6,12))]
t=cut(t,c)
t=union(t,zn(at(ccyl(6.4,18,386,.8,28),0,0)),zn(rbox(-2.8,2.8,-47.5,47.5,386,404,1,.8)))
t=cut(t,[am(at(cyl(3.05,30,392,18),0,0))])
part('carb_air_horn',t,'Air horn','The lid of the carburettor and the mouth it breathes through. Hidden drillings inside carry fuel to both float bowls.',cut='clip',sys='air fuel',crease=32,**UP(585,.21))
sc=M(ccyl(1.95,19,-16,.4,12)+rev([(0,1.),(4.2,1.),(4.2,2.),(3.4,3.4),(1.8,4.1),(0,4.1)],20)-box(-5,5,-.5,.5,2.8,6)-box(-.5,.5,-5,5,2.8,6)+ccyl(4.6,.9,.05,.2,20),'zinc')
part('air_horn_screw',sc,'Air horn screw','Eight small screws hold the lid on, so a mechanic can reach the floats in five minutes.',inst=[dict(M=frame((a,b_,394),(0,0,1))) for a,b_ in SCR],sys='air',**UP(665,.2))
part('carb_gallery_plug',br(ccyl(2.1,2.4,0,.3,12)+hexhead(6,1.6,2.3)),'Fuel gallery plug','Closes the end of a drilled fuel passage.',inst=[dict(M=frame((56.5,69.2,GZ),(0,1,0)))],sys='fuel',cut='whole',**UP(585,.21))
fit=br(X(union(ccyl(5,8,-5.6,.5,24),hexhead(14,6,2.5),ccyl(5.6,3,8,.4,24))-cyl(2.2,40,-10,14),frame((62.,-64,GZ),(1,0,0))))
part('fuel_inlet_fitting',fit,'Fuel inlet fitting','Where the fuel line screws into the carburettor.',cut='clip',sys='fuel',**UP(585,.21))
# choke: rest = open (vertical)
CF=frame((33,0,401.5),(0,1,0))
cp=rect(46.0,94.4,21.8).translate((-6.4,0));cpl=cext(cp,-.6,.6,.2).rotate((0,90,0))     # long side (-x) turns up
ck=st(hy(2.45,-94,63,0,0,18))+br(at(cpl,0,0,0))+st(union([X(ccyl(1.9,1.2,.5,.3,12),frame((0,q,0),(1,0,0))).translate((0,0,3.6 if 0 else 0)) for q in(-22,22)])) 
clv=hull(circle(4.6,0,0,20),circle(3.2,-15,-5,16))-circle(1.4,-15,-5,10)
ck=ck+zn(lever(clv,-92.4,-90.4))+br(X(ccyl(2.4,4,0,.4,14)+hexhead(5.5,2,4),frame((-15,-92.5,-5),(0,-1,0))))
ck=ck.rotate((0,0,0))
part('choke',local(X(ck,frame((33,0,401.5),(0,0,1))),CF),'Choke plate','Shut only for a cold start. It chokes the air so the engine pulls in extra fuel, because cold petrol barely evaporates: it can take ten times the normal amount.',inst=[dict(M=CF)],anim='choke',tags=dict(open=-84),cut='keep',sys='air fuel',**UP(585,.21))
# pump arm + rod
AF=frame((22,0,400.4),(0,1,0))
arm=CS.batch_boolean([hull(circle(3.6,22,400.2,16),circle(2.8,45,400.9,14)),hull(circle(2.8,45,400.9,14),circle(2.9,62,400.4,14))],m3.OpType.Add)-circle(1.7,22,400.4,12)
a=zn(lever(arm,77.4,79.6));a=union(a,zn(rbox(59.2,64.8,77.6,92.,399.4,401.4,1.2,.3)-cyl(1.3,20,390,10).translate((62,90.,0))),zn(rbox(42,48,74.6,78.4,401.8,403.4,1.2,.3)))
a=union(a,st(X(ccyl(1.6,8,-6,.3,12)+ccyl(3.2,1.4,1.6,.3,16),frame((22,78.4,400.4),(0,1,0)))))
part('pump_arm',local(a,AF),'Pump arm','Linked to the throttle: open the throttle and it presses the accelerator pump down.',inst=[dict(M=AF)],anim='throttle',tags=dict(open=14.5,start=0),cut='keep',sys='fuel',**UP(585,.21))
P=np.array([(PX+10,87.2,ZS-1),(PX+10,91.4,ZS-1),(PX+10.6,92.6,ZS+.6),(PX+11.6,92.6,ZS+4),(PX+24,90.6,ZS+42),(61.2,90,396),(62,90,399),(62,90,403.2)])
part('pump_rod',st(rod(P,1.15)),'Pump rod','Carries the movement of the throttle up to the accelerator pump.',anim='tlink',tags=dict(A=[PX+10,90,ZS-1],Ap=[PX,90,ZS],Aopen=80,Astart=0,B=[62,90,400.4],Bp=[22,90,400.4],Bopen=14.5,Bstart=0),cut='keep',sys='fuel',**UP(490,.215))
isc=br(rev([(0,0),(1.4,0),(1.95,.6),(1.95,24),(3.5,24.2),(3.5,28.4),(3.,29),(0,29)],16)-box(-5,5,-.5,.5,27.6,31))+M(at(coil(2.6,.7,2.4,1.5,6,12),0,0,21.6),'spring')
part('idle_speed_screw',isc,'Idle speed screw','Stops the throttle from closing completely. It sets the idle to about 700 turns a minute.',inst=[dict(M=frame((16.5+6.,90.8,345),(-1,0,0)))],sys='air',cut='keep',**UP(385,.24))
save('induction_carb')
# ---------------------------------------------------------------- flows
air=[]
for x,s in((PX,1),(PX,-1),(SX,1),(SX,-1)):
    for q in(0,1): e=np.array([4.5 if q else -4.5,0]);air.append(resample(cr([(x+(e[0]*2.2),s*30,425),(x+e[0]*2.4,s*BY,400),(x+(e[0]*2.6),s*BY,380),(x+e[0]*2.6,s*BY,364),(x+e[0]*2.4,s*BY,345),(x+e[0]*2,s*BY,322)],30),8))
flow('air_barrels',kind='air',label='Air through the four barrels',paths=air,r=5)
fu=[]
for s in SG:
    fu.append(resample(np.array([(80,-64,GZ),(56.5,-64,GZ)]+([(56.5,0,GZ),(56.5,64,GZ)] if s>0 else [])+[(NEED[0],s*64,GZ),(NEED[0],s*NEED[1],391),(NEED[0],s*NEED[1],380),(3,s*71,372)]),5))
    for x in(PX,SX): fu.append(resample(np.array([((3+x)/2,s*71,364),(x,s*JY,361),(x,s*JY,351),(x,s*WY,350.9),(x,s*WY,371.6),(x,s*(BY+3),371.6),(x,s*BY,366),(x,s*BY,345),(x,s*BY,322)]),5))
flow('fuel_carb',kind='fuel',label='Fuel through the carburettor',paths=fu,r=1.8)
