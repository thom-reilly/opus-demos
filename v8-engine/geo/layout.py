"""Shared dimensions and kinematics of the engine. Units mm. EVERY part file imports this; never re-type a number.
World axes: +X front of engine (pulley end), +Y driver's left bank, +Z up. Crank axis is the X axis (y=z=0).
Bank frame: u = along the bore axis away from the crank, v = square to it, inboard (toward the valley), x = same as world.
"""
import numpy as np
pi=np.pi; S45=np.sqrt(.5); D=pi/180
BORE=101.6; STROKE=88.4; CR=STROKE/2; ROD=144.8; PITCH=111.76; BANK_OFF=11.1
COMP_H=39.6            # wrist pin centre to piston crown
DECK=229.2             # block deck, u
PIN_R=11.77            # wrist pin radius
MAIN_R=31.1; RODJ_R=26.67; MAIN_W=27.; ROD_W=23.6  # each rod big end width along x
MAIN_X=[PITCH*k for k in(2,1,0,-1,-2)]; THROW_X=[PITCH*k for k in(1.5,.5,-.5,-1.5)]; THROW_A=[0,90*D,270*D,180*D]
BLOCK_X=(-262.,246.)   # rear and front machined faces of the block
PAN_Z=-62.             # oil pan rail plane of the block (block skirt ends here; main caps hang below into the pan)
CAM_Z=114.8; CAM_JR=23.7; CAM_BASE=19.; LOBE_W=11.; CAM_JW=18.
FIRE=[1,8,4,3,6,5,7,2]; TDC={c:i*90. for i,c in enumerate(FIRE)}  # crank degrees at which each cylinder fires
def side(c): return 1 if c%2 else -1                    # +1 left bank (odd cylinders), -1 right bank
def throw(c): return (c-1)//2
def cyl_x(c): return THROW_X[throw(c)]+side(c)*BANK_OFF
def yz(a): return np.array([np.sin(a),np.cos(a)])       # crank-style angle, measured from up toward +Y; crank and cam turn this way (clockwise seen from the front)
def bank(sd,u,v,x=0.):
    """bank coords -> world"""
    return np.array([x,sd*S45*(u-v),S45*(u+v)])
def bank_M(sd,x=0.,u=0.,v=0.,tilt=0.):
    """4x4: local z = bore axis tilted `tilt` radians inboard, local x = world x (so local y = z cross x), origin at bank (x,u,v).
    Local +y points OUTBOARD-to-inboard differently per side: on the left bank local y = +outboard... use bank_dir() when unsure."""
    z=np.array([0,sd*S45*(np.cos(tilt)-np.sin(tilt)),S45*(np.cos(tilt)+np.sin(tilt))]); X=np.array([1.,0,0]); y=np.cross(z,X); M=np.eye(4); M[:3,0]=X;M[:3,1]=y;M[:3,2]=z;M[:3,3]=bank(sd,u,v,x); return M
def mirror_bank():
    """Reflection y->-y: use Manifold.mirror((0,1,0)) to make the right bank casting from the left one."""
# ---- valves. x order from the front on each bank: E I I E E I I E
IN_R=24.65; EX_R=19.05; STEM_R=4.36; VALVE_TILT=23*D; VALVE_LEN=124.5   # face centre to stem tip
VALVE_V=3.; VALVE_U=DECK+12.   # centre of valve face when closed
def valve_x(c,kind):
    m=1 if throw(c)%2==0 else -1   # cylinders 1,2,5,6: exhaust toward the front
    return cyl_x(c)+m*(26.5 if kind=='E' else -20.)
def valve_M(c,kind):
    """valve frame: origin at face centre, z toward the stem tip"""
    return bank_M(side(c),valve_x(c,kind),VALVE_U,VALVE_V,VALVE_TILT)
TIP=np.array([VALVE_U+VALVE_LEN*np.cos(VALVE_TILT),VALVE_V+VALVE_LEN*np.sin(VALVE_TILT)])   # (u,v) of closed stem tip
RK_T=np.array([-np.sin(VALVE_TILT),np.cos(VALVE_TILT)])  # (u,v) unit, from valve tip toward the pushrod
RK_V=37.; RK_P=RK_V/1.5
PIVOT=TIP+RK_T*RK_V+np.array([np.cos(VALVE_TILT),np.sin(VALVE_TILT)])*3.      # rocker ball centre (u,v)
CUP=PIVOT+RK_T*RK_P-np.array([np.cos(VALVE_TILT),np.sin(VALVE_TILT)])*5.      # pushrod upper ball centre (u,v)
LIFT_R=10.7; LIFT_LEN=50.; LIFT_V=S45*CAM_Z; LIFT_U0=S45*CAM_Z+CAM_BASE        # lifter foot (u) on base circle, axis at v=LIFT_V, parallel to the bore
SEAT=np.array([LIFT_U0+42.,LIFT_V])   # pushrod lower ball centre on base circle
PUSH_LEN=float(np.linalg.norm(CUP-SEAT)); PUSH_R=3.97
def rocker_M(c,kind):
    """rocker frame: origin = ball pivot centre, z = valve stem direction, y = INBOARD (toward the pushrod) on both banks"""
    sd=side(c);M=bank_M(sd,valve_x(c,kind),PIVOT[0],PIVOT[1],VALVE_TILT)
    if sd>0: M[:3,0]*=-1;M[:3,1]*=-1
    return M
def lifter_M(c,kind): return bank_M(side(c),valve_x(c,kind),LIFT_U0,LIFT_V)   # origin = foot centre on base circle, z = lifter axis
def pushrod_M(c,kind):
    """origin = lower ball centre, z toward the upper ball"""
    a=bank(side(c),*SEAT,valve_x(c,kind));b=bank(side(c),*CUP,valve_x(c,kind));z=(b-a)/np.linalg.norm(b-a);M=np.eye(4);M[:3,1]=np.cross(z,[1,0,0]);M[:3,2]=z;M[:3,3]=a;return M
def spring_M(c,kind): M=valve_M(c,kind);M[:3,3]+=M[:3,2]*SPRING_SEAT;return M
def piston_M(c,phi=0.):
    """origin = wrist pin centre, z = bore axis outward, x = world x"""
    h,_=slider(phi,c);return bank_M(side(c),cyl_x(c),h,0.)
def rod_M(c,phi=0.):
    """origin = big end centre, z toward the wrist pin, x = world x"""
    a=45*D+phi*D+THROW_A[throw(c)];p=np.array([cyl_x(c),*(CR*yz(a))]);q=piston_M(c,phi)[:3,3];z=(q-p)/np.linalg.norm(q-p);M=np.eye(4);M[:3,1]=np.cross(z,[1,0,0]);M[:3,2]=z;M[:3,3]=p;return M
SPRING_SEAT=62.; SPRING_H=43.2         # along the valve stem from the face: spring seat, installed height (closed). Retainer top sits at SPRING_SEAT+SPRING_H
# ---- head / manifold interfaces (bank coords)
HEAD_V=(-80.,106.); HEAD_X=(-227.,227.)  # head casting: outboard (exhaust) face v=-80, intake face v=106; x extents relative to the bank centre (+/-BANK_OFF)
RAIL_U=305.                              # valve cover rail plane (parallel to deck)
GASKET=1.0                               # head gasket thickness: head casting starts at DECK+GASKET
PORT_IN=dict(u=272.,w=29.,h=50.)         # intake port opening on face v=106, centred at x=intake_port_x(c); w along x, h along u, corner r 8
PORT_EX=dict(u=262.,w=34.,h=32.)         # exhaust port opening on face v=-80, centred at valve_x(c,'E'); rounded square r 10
def intake_port_x(c): return valve_x(c,'I')+(-4 if valve_x(c,'I')<cyl_x(c) else 4)*0
PLUG=dict(u=DECK+16.,v=-33.,dir_u=np.sin(28*D),dir_v=-np.cos(28*D))   # spark plug electrode end in the chamber (u,v), axis pointing outboard and up; x = plug_x(c); 14 mm thread, 19 mm reach; hex 16 mm
def plug_x(c): return cyl_x(c)+(8. if throw(c)%2==0 else -8.)*-1      # leans toward the intake side, clear of the exhaust port? check against PORT_EX and move the port wall, not the plug
# ---- cam motion
IN_CENTER=108.; EX_CENTER=112.; DUR_IN=272.; DUR_EX=278.; LOBE_LIFT_IN=7.1; LOBE_LIFT_EX=7.4   # crank degrees seat to seat; valve lift = lobe lift * 1.5
def lobe(t,kind):
    """lifter rise, t = crank degrees from the lobe centre (any array)"""
    w=(DUR_IN if kind=='I' else DUR_EX)/2; L=LOBE_LIFT_IN if kind=='I' else LOBE_LIFT_EX; t=np.abs((np.asarray(t,float)+360)%720-360); q=np.clip(1-(t/w)**2,0,1); return L*q**2.6*(1+.55*(t/w)**2)
def lobe_center(c,kind): return (TDC[c]+360+(IN_CENTER if kind=='I' else -EX_CENTER))%720
def lifter_rise(c,kind,phi): return lobe(np.asarray(phi)-lobe_center(c,kind),kind)
def cam_profile(kind,n=180):
    """lobe outline for a FLAT lifter; polar-ish points (a,b): a along the lobe's nose, b = 90 cam-degrees AHEAD in the direction of rotation"""
    th=np.linspace(0,2*pi,n,endpoint=False); f=lambda t: CAM_BASE+lobe(t/D*2,kind); r=f(th); d=(f(th+1e-4)-f(th-1e-4))/2e-4; return np.stack([r*np.cos(th)-d*np.sin(th),r*np.sin(th)+d*np.cos(th)],1)
def lobe_angle(c,kind):
    """direction of the lobe nose at phi=0, crank-style angle about the cam axis"""
    return side(c)*45*D-lobe_center(c,kind)/2*D
# ---- timing set: crank sprocket 23 T, cam sprocket 46 T, 9.525 mm pitch chain, at x = BLOCK_X[1]+ (6..22), double roller, centre plane x=CHAIN_X
CHAIN_X=BLOCK_X[1]+16.; CHAIN_P=9.525; SPR_CR=23; SPR_CAM=46   # link count comes out near 58; phase in the rig
# ---- front stack along x (each owner stays inside its slot)
TIMING_COVER_X=(BLOCK_X[1],BLOCK_X[1]+44.); DAMPER_X=(BLOCK_X[1]+50.,BLOCK_X[1]+92.); CRANK_PULLEY_X=(BLOCK_X[1]+93.,BLOCK_X[1]+113.); BELT_X=BLOCK_X[1]+103.  # V belt centre plane
WATER_PUMP=dict(y=0.,z=150.,r_pulley=70.); ALT=dict(y=-215.,z=235.,r_pulley=34.); CRANK_PULLEY_R=78.   # belt pitch radii; belt loops crank, water pump, alternator
FAN_X=BELT_X+34.
# ---- rear stack
FLYWHEEL_X=(BLOCK_X[0]-34.,BLOCK_X[0]-14.); RING_GEAR_R=178.; RING_T=153     # ring gear pitch radius, module = 2R/T
STARTER=dict(y=-(178.+12.)*np.sin(68*D),z=-(178.+12.)*np.cos(68*D),teeth=9)   # pinion axis (parallel to X), right side low; motor body runs forward of the flywheel beside the pan
# ---- distributor, rear centre, drives the oil pump
DIST=dict(x=-243.,y=-30.,gear_r=15.,teeth=13)   # vertical shaft; cam carries a matching 13 T helical gear, r=15, at x=-243, z=CAM_Z. Turns clockwise seen from above at cam speed
OILPUMP=dict(x=-243.,y=-30.,z=-95.)             # gear pump body centre, bolted under the rear main cap; intermediate shaft joins it to the distributor
# ---- induction stack, centre line y=0
INTAKE_TOP=318.   # carburettor flange plane z
CARB_X=(-75.,75.); CARB_TOP=405.; AIR_R=178.; AIR_Z=(405.,485.)
FUEL_PUMP=dict(x=205.,y=-1)                     # right side of the block, low front; arm rides an eccentric on the cam nose / front of the cam
WATER_OUT=dict(x=205.,y=0.,z=330.)              # thermostat housing on the intake front
# ---- valve cover box (bank coords)
COVER=dict(v=(8.,124.),x=(-222.,222.),top=392.)
def slider(phi_deg,c):
    """(pin height u, rod angle rad toward inboard(+v)) of cylinder c"""
    a=(phi_deg-TDC[c])*D; s=CR*np.sin(a); # a from the bore axis, toward +Y side
    return CR*np.cos(a)+np.sqrt(ROD**2-s**2), s
if __name__=='__main__':
    print('pushrod',PUSH_LEN,'tip',TIP,'pivot',PIVOT,'cup',CUP,'seat',SEAT)
    for c in range(1,9): print(c,round(cyl_x(c),1),'E',round(valve_x(c,'E'),1),'I',round(valve_x(c,'I'),1),'plug',round(plug_x(c),1))
    for k in 'IE':
        p=cam_profile(k); d=np.roll(p,-1,0)-p; e=np.roll(d,-1,0); print(k,'convex',((d[:,0]*e[:,1]-d[:,1]*e[:,0])>-1e-9).all())
    # throw check: every pin points at its bore at TDC
    for c in range(1,9): a=(45+TDC[c]+THROW_A[throw(c)]/D)%360; assert abs(((a-side(c)*45)+180)%360-180)<1e-6,c
