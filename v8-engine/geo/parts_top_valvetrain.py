"""Valves and everything that moves them: seats, guides, seals, springs, retainers, keepers, studs, rockers, pushrods, lifters, camshaft."""
from top_lib import *
ALLV=[(c,k) for c in range(1,9) for k in 'EI']
def vinst(fn,a,b,d,kinds='EI',**kw): return [dict(M=fn(c,k),c=c,k=k,explode=ex(side(c),a,b,d),**kw) for c,k in ALLV if k in kinds]
RET=SPRING_SEAT+SPRING_H
# ---- valves
def valve(R,mat):
    z=np.linspace(4.9,30,11);r=STEM_R+(R-4.2-STEM_R)*np.exp(-((z-4.9)/7.2)**1.15)*(1-(z-4.9)/25.1)
    lo=[(0,.5),(R-7,.5),(R-5.2,0),(R-.4,0),(R,.4),(R,1.5),(R-2.3,3.8)]+[(a,b) for a,b in zip(r,z)]+[(0,30)]
    hi=[(0,30),(STEM_R,30),(STEM_R,107.4),(STEM_R-.8,107.9),(STEM_R-.8,109.6),(STEM_R,110.1),(STEM_R,VALVE_LEN-.7),(STEM_R-.7,VALVE_LEN-.02),(0,VALVE_LEN-.02)]
    return M(rev(lo,64),mat)+M(rev(hi,28),'ground')
part('valve_in',valve(IN_R,'machined'),'Intake valve','A steel plug that opens to let air and fuel into the cylinder, then snaps shut to seal it. At 5,000 revs a minute it does that about 42 times every second.',vinst(valve_M,1,0,108,'I'),anim='valve',cut='keep',sys='air valvetrain',order=.58)
part('valve_ex',valve(EX_R,'blued'),'Exhaust valve','Lets the burnt gas out. It sits in gas hotter than 700 °C and glows dull red under load, cooling itself through its seat each time it closes.',vinst(valve_M,1,0,108,'E'),anim='valve',cut='keep',sys='exhaust valvetrain',order=.58)
def seat(R,rt): return M(rev([(rt,8.9),(rt,4.7),(R-2.45,3.95),(R+.1,1.45),(R+.55,.95),(R+.9,.95),(R+.9,8.6),(R+.6,8.9)],64),'machined')
part('seat_in',seat(IN_R,21.3),'Intake valve seat','The hard ring the valve closes against. The two are ground to a matching 45 degree cone, and the sealing band is only about 1.5 mm wide.',vinst(valve_M,1,0,178,'I'),cut='clip',sys='air valvetrain',order=.56)
part('seat_ex',seat(EX_R,16.4),'Exhaust valve seat','A hardened ring that survives being hammered by a red-hot valve. Most of the valve\'s heat escapes through this narrow band of contact.',vinst(valve_M,1,0,178,'E'),cut='clip',sys='exhaust valvetrain',order=.56)
part('valve_guide',M(rev([(4.46,35),(5.4,34),(7.0,41),(7.2,42),(7.2,69.4),(6.2,70.4),(4.46,70.4)],26),'bronze'),'Valve guide','A sleeve that keeps the valve perfectly straight as it slides. The gap around the stem is about 0.04 mm, half the width of a hair.',vinst(valve_M,1,0,280),cut='clip',sys='valvetrain',order=.56)
part('stem_seal',M(rev([(4.46,72.9),(5.4,72.9),(8.3,70.8),(8.6,69),(8.6,65),(7.35,65),(7.35,70.6),(4.46,70.7)],24),'rubber')+M(rev([(8.65,66.4),(9.1,66.4),(9.1,68.2),(8.65,68.2)],24),'spring'),'Valve stem seal','A little rubber cap that wipes oil off the valve stem. When these harden with age, the engine puffs blue smoke at start-up.',vinst(valve_M,1,0,300),cut='clip',sys='valvetrain oil',order=.53)
# ---- springs
def ribbon(r,w,t,h,turns,seg=22):
    k=int(turns*seg);q=np.linspace(0,1,k);a=-q*turns*2*pi;f=np.minimum(np.clip(q*turns,0,1),np.clip((1-q)*turns,0,1));s=.25+.75*f;Z=np.cumsum(s);Z=(Z-Z[0])/(Z[-1]-Z[0])*(h-w)+w/2;C=np.c_[r*np.cos(a),r*np.sin(a),Z]
    return loft(C,np.c_[np.cos(a),np.sin(a),0*a],np.full(k,t/2),np.full(k,w/2),np.full(k,8.),8)
part('valve_spring',M(coil(14.1,2.1,SPRING_H-.1,6.2,10,24,z=.05),'spring'),'Valve spring','Pulls the valve shut and holds it there with a push of about 35 kg, rising past 80 kg when open. If it is too weak the valves float at high revs and the engine runs out of breath.',vinst(spring_M,1,0,330),anim='spring',cut='keep',sys='valvetrain',order=.49)
part('spring_damper',M(ribbon(11.2,4.,.9,SPRING_H-.2,4.6),'steel'),'Spring damper','A flat coil that rubs against the inside of the valve spring. That friction soaks up vibration which could otherwise shake the spring to pieces.',vinst(spring_M,1,0,366),anim='spring',cut='keep',sys='valvetrain',order=.495)
part('retainer',M(rev([(6.25,RET-5.6),(8.6,RET-5.6),(9.5,RET-4.6),(9.6,RET+.1),(15.2,RET+.1),(15.6,RET+.5),(15.6,RET+2.2),(15.,RET+2.8),(9.6,RET+3.3),(9.0,RET+4.4),(7.52,RET+4.4)],40),'steel'),'Spring retainer','The cap on top of the spring. It hangs on the valve by two tiny wedges, and the harder the spring pushes the tighter it grips.',vinst(valve_M,1,0,396),anim='valve',cut='keep',sys='valvetrain',order=.47)
kp=rev([(4.42,RET-5.2),(6.15,RET-5.2),(7.62,RET+5.4),(7.2,RET+5.8),(4.42,RET+5.8),(4.42,109.4),(3.66,109.1),(3.66,108.2),(4.42,107.7)],36);kp=kp-box(-.45,.45,-20,20,0,200)
part('keepers',M(kp,'darksteel'),'Split keepers','Two half-cones, each smaller than a fingertip, that lock the spring to the valve. They are all that stops the valve dropping into the cylinder.',vinst(valve_M,1,0,418),anim='valve',cut='keep',sys='valvetrain',order=.46)
# ---- rocker gear
def thr(r,z0,z1,p=1.5): 
    n=int((z1-z0)/p);z=np.linspace(z0,z1,2*n+1);return [(r if i%2 else r*.88,q) for i,q in enumerate(z)]
stud=rev([(0,-45.5),(4.2,-45.5),(4.85,-44.6),(4.85,-29.1)]+[(6.3,-28.9),(6.3,-26.2),(4.75,-24.8),(4.75,-5)]+thr(4.75,-4,21.,2.5)+[(3.9,22),(0,22)],20)
SI=lambda a,d:[dict(M=rocker_M(c,k),explode=ex(side(c),1,0,d)) for c,k in ALLV]
part('rocker_stud',M(stud,'steel'),'Rocker stud','The post each rocker pivots on, pressed into the head. It takes the full push of the spring, so racers swap it for a thicker screw-in one.',SI(0,400),cut='whole',sys='valvetrain',order=.5)
ball=rev([(5.0,4.2),(5.0,-8.7)]+[(9.95*np.sin(t),-9.95*np.cos(t)) for t in np.linspace(.55,pi/2,9)]+[(9.95,1.5),(8.6,4.2)],36)
for i in range(4): ball=ball-X(cyl(1.1,14,0,8),frame((6.5*np.cos(i*pi/2+.8),6.5*np.sin(i*pi/2+.8),-10),(0,0,1)))
part('rocker_ball',M(ball,'ground'),'Rocker pivot ball','A half ball that sits in the rocker\'s cup and lets it see-saw. It has no bearing at all, only a film of oil.',SI(0,502),cut='whole',sys='valvetrain oil',order=.43)
part('rocker_nut',M(hexhead(15.9,11.5,4.3)+ccyl(6.2,2.5,15.2,.5,24)-cyl(4.85,40,-5,20),'darksteel'),'Rocker nut','A self-gripping nut that sets how tightly the rocker sits. Mechanics tighten it until the pushrod just stops spinning between their fingers, then add a half to a full turn.',SI(0,530),cut='whole',sys='valvetrain',order=.42)
g=Grid((-15,15),(-45,36),(-16,8),.8);x,y,z=g.x,g.y,g.z
sph=lambda a,b,r:np.sqrt(x*x+(y-a)**2+(z-b)**2)-r
nose=np.maximum(np.sqrt((y+37)**2+(z-4.)**2)-7.,np.abs(x)-7.4)                      # rolled tip, touches the valve at z=-3
out=smin(sph(0,0,13.4),sd_box(x,y+16.5,z-2.6,8.4,17.,5.6,3.),7.);out=smin(out,np.maximum(nose,-(y+46)),3.);out=smin(out,sd_box(x,y-14,z+.4,8.2,15.,5.4,3.),7.);out=smin(out,sph(24.67,-4.2,8.),4.)
top=np.interp(y.ravel(),[-45,-37,-20,-8,8,20,30,36],[2.6,3.2,5.6,6.2,6.2,4.6,2.,1.])[None,:,None]
inn=smin(sph(0,0,10.15),np.maximum(sd_box(x,y+19,z-10,5.6,18.,10.4,2.4),0*z-99),4.);inn=smin(inn,sd_box(x,y-12,z-9.,5.4,9.,11.,2.4),4.);inn=smin(inn,np.maximum(np.sqrt(x*x+y*y)-10.15,-z),1.)
f=smax(smax(out,z-top,1.6),-inn,1.2);rk=M(decim(g.solid(f,1.),3300,.03),'machined')
slot=ext(rect(10.6,18.6,5.29),-20,0);rk=cut(rk,M(slot,'machined'),M(MF.sphere(4.35,24).translate((0,24.67,-5)),'ground'),M(X(cyl(4.3,16,0,24,7.4),frame((0,24.67,-5),(0,np.sin(6.5*D),-np.cos(6.5*D)))),'ground'),M(cyl(1.2,14,-3,10).translate((0,24.67,0)),'oilway'),M(box(-20,20,-60,-20,-12,-3.02),'ground'),M(MF.sphere(10.1,48).trim_by_plane((0,0,-1),0),'ground'))
rk=max(rk.decompose(),key=lambda q:q.volume())
part('rocker',rk,'Rocker arm','A see-saw stamped from sheet steel. The pushrod shoves one end up, the other end pushes the valve down, and because the arms are unequal the valve moves 1.5 times as far.',vinst(rocker_M,1,0,470),anim='rocker',cut='keep',sys='valvetrain oil',order=.45)
# ---- pushrod
L=PUSH_LEN;aa=np.linspace(.35,2.35,8);pr=rev([(1.3,-3.9)]+[(4.1*np.sin(t),-4.1*np.cos(t)) for t in aa]+[(PUSH_R-.05,4.6),(PUSH_R-.05,L-4.6)]+[(4.1*np.sin(t),L+4.1*np.cos(t)) for t in aa[::-1]]+[(1.3,L+3.9)],20)
pr=M(pr,'steel')-M(rev([(0,2),(2.4,4),(2.4,L-4),(0,L-2)],14)+cyl(1.3,L+20,-10,14),'oilway')
part('pushrod',pr,'Pushrod','A hollow steel tube that carries the cam\'s push up to the rocker. It is also a drinking straw: oil climbs through the middle to wet the parts on top.',vinst(pushrod_M,.8,-.55,500),anim='pushrod',cut='keep',sys='valvetrain oil',order=.48)
# ---- hydraulic lifter
def LI(d): return vinst(lifter_M,1,-.8,d)
body=M(rev([(0,.35),(4,.3),(8.5,.05),(9.9,.02),(LIFT_R-.05,.8),(LIFT_R-.05,17),(9.9,17.8),(9.9,26.2),(LIFT_R-.05,27),(LIFT_R-.05,49.2),(9.9,50),(7.7,50),(7.15,49.3),(7.15,48.6),(7.75,48.5),(7.75,47.2),(7.15,47.1),(7.15,24.6),(7.6,24.2),(7.6,20.8),(7.15,20.4),(7.15,6.4),(6.4,5.6),(0,5.6)],40),'ground')-M(X(cyl(1.2,20,0,10),frame((0,0,22.4),(1,0,0))),'oilway')
part('lifter_body',body,'Hydraulic lifter','Rides on the camshaft and hides a tiny oil-filled piston. The trapped oil takes up every bit of slack by itself, so the valves never need adjusting.',LI(200),anim='lifter',cut='clip',sys='valvetrain oil',order=.65)
pl=M(rev([(1.9,17.4),(6.6,17.4),(7.08,18),(7.08,20.6),(6.5,21),(6.5,24),(7.08,24.4),(7.08,36.6),(4.7,36.6),(4.7,20.6),(1.9,19.6)],32),'steel')-M(X(cyl(1.1,20,0,10),frame((0,0,22.5),(1,0,0))),'oilway')
part('lifter_plunger',pl,'Lifter plunger','The little piston inside the lifter. It floats on a cushion of engine oil, leaking down by a few thousandths of a millimetre each time the valve opens.',LI(250),anim='lifter',cut='clip',sys='valvetrain oil',order=.64)
cup=M(rev([(1.1,37.7),(1.1,36.8),(6.6,36.8),(7.05,37.3),(7.05,46.2),(6.5,46.8),(5.4,46.8)]+[(4.22*np.sin(t),42-4.22*np.cos(t)) for t in np.linspace(1.9,.27,10)],32),'machined')+M(rev([(5.9,47.35),(7.65,47.35),(7.65,48.4),(5.9,48.4)],32)-box(0,20,-1.5,1.5,40,60),'spring')
part('lifter_cup',cup,'Pushrod seat and clip','The cup the pushrod stands in, with the wire clip that keeps the lifter together. A pinhole in the middle feeds oil up the pushrod.',LI(275),anim='lifter',cut='clip',sys='valvetrain oil',order=.64)
chk=M(MF.sphere(2.55,20).translate((0,0,15.75)),'ground')+M(coil(1.3,.22,2.6,3,6,14,z=10.6),'spring')+M(rev([(0,10.1),(3.4,10.1),(3.7,10.5),(3.7,16.4),(5.6,16.6),(5.6,17.2),(3.2,17.2),(3.2,10.55),(0,10.55)],24)-box(-1,1,-9,9,10.8,15.6)-box(-9,9,-1,1,10.8,15.6),'steel')
part('lifter_check',chk,'Check ball','A 5 mm steel ball that works as a one-way door. Oil slips in past it, then it seals and the oil has nowhere to go, turning liquid into a solid strut.',LI(225),anim='lifter',cut='keep',sys='valvetrain oil',order=.64)
part('lifter_spring',M(coil(5.7,.75,10.7,4.2,8,18,z=5.75),'spring'),'Lifter spring','Gently lifts the plunger so the lifter stays in touch with the pushrod when the valve is shut.',LI(212),anim='lifter',cut='keep',sys='valvetrain',order=.64)
# ---- camshaft
def wx(c2,x0,x1): 
    """section given as (Y,Z) relative to the cam axis -> solid from x0 to x1 in world"""
    return T(MF.extrude(c2,x1-x0).transform(np.array([[0,0,1,0],[1,0,0,0],[0,1,0,0]],float)),x0,0,CAM_Z)
def turned(prof,n=48): return T(along_x(rev(prof,n)),0,0,CAM_Z)
JX=[223.52,111.76,0,-111.76,-223.52];BF=BLOCK_X[1]
core=[(0,-253.5),(9.5,-253.5),(10.5,-252.5),(10.5,-232)];r0=14.5
core+=[(r0,-231),(r0,188.4),(11.9,188.9),(11.9,199.3),(r0,199.8),(r0,231.5),(19.6,232.4),(19.6,BF-.15),(13.6,BF-.15),(13.6,BF+5.6),(0,BF+5.6)]
cam=M(turned(core),'iron')
for j in JX:      # front, centre and rear journals are trimmed 1.7 mm where a lifter foot overhangs them
    a=j-CAM_JW/2+(1.7 if j>200 or j==0 else 0);b=j+CAM_JW/2-(1.7 if j<-200 or j==0 else 0)
    q=[(0,a),(CAM_JR-.8,a),(CAM_JR,a+.8)] if j>-200 else [(0,a),(15.,a),(CAM_JR,a+6.6)]      # rear one is coned to clear the distributor gear
    cam=cam+M(turned(q+[(CAM_JR,b-.8),(CAM_JR-.8,b),(0,b)],48),'ground')
for c,k in ALLV:
    A=lobe_angle(c,k);p=cam_profile(k,48);q=np.c_[p[:,0]*np.sin(A)+p[:,1]*np.cos(A),p[:,0]*np.cos(A)-p[:,1]*np.sin(A)];w=LOBE_W/2;X0=valve_x(c,k)
    cc=cs(orient(q)).hull();s=(ext(cc,X0-w+.5,X0+w-.5)+ext(cc.offset(-.5,m3.JoinType.Miter,2.),X0-w,X0+w)).hull();cam=cam+M(s.transform(np.array([[0,0,1,0],[1,0,0,0],[0,1,0,CAM_Z]],float)),'ground')
ECC_X=194.1;ECC_R=15.4;ECC_E=3.4;cam=cam+M(wx(circle(ECC_R,0,ECC_E,56),ECC_X-4.9,ECC_X+4.9),'ground')
GW=17.;mt=2*DIST['gear_r']/DIST['teeth'];gr=gear(DIST['teeth'],mt,GW,helix=45*D).simplify(.12);print('gear',gr.num_tri());gr=gr^rev([(0,0),(14.6,0),(17.6,2.4),(17.6,GW-2.4),(14.6,GW),(0,GW)],52)
tw=GW/DIST['gear_r']                                                       # total twist, radians
gr=T(Rz(gr,-tw/2-pi/2),0,0,-GW/2)                                          # tooth centred on local -y at mid width
cam=cam+M(T(along_x(gr),DIST['x'],0,CAM_Z),'machined')
cam=cut(cam,M(turned([(0,BF+7),(5,BF+7),(4,BF+3.5),(0,BF-1)],20),'machined'),*[M(wx(circle(3.6,9.5*np.sin(a),9.5*np.cos(a),18),BF-16,BF+7),'machined') for a in(0,2*pi/3,4*pi/3)])
print("cam raw",cam.num_tri());cam=cam.simplify(.03);ps=cam.decompose();assert len(ps)==1,len(ps)
part('camshaft',cam,'Camshaft','The engine\'s clockwork memory: sixteen egg-shaped lobes, each ground to open one valve at the right moment. It turns at exactly half the speed of the crankshaft.',[dict(M=np.eye(4))],anim='cam',cut='keep',sys='valvetrain',explode=(1,0,.0,640),order=.88)
c2=CS.batch_boolean([circle(9.5,a,b-CAM_Z,24) for a,b in((-27,95.8),(27,95.8),(0,147.8))],m3.OpType.Add).hull();c2=c2.offset(3,m3.JoinType.Round,2.,32).offset(-3,m3.JoinType.Round,2.,32)-circle(14.2)-CS.batch_boolean([circle(4.3,a,b-CAM_Z,20) for a,b in((-27,95.8),(27,95.8),(0,147.8))],m3.OpType.Add)-circle(2,0,-17,12)
tp=cext(c2,BF+.08,BF+4.6,.5).transform(np.array([[0,0,1,0],[1,0,0,0],[0,1,0,CAM_Z]],float))
part('cam_thrust_plate',M(tp,'steel'),'Cam thrust plate','A flat steel collar that stops the camshaft walking forward or back. The cam is allowed about a tenth of a millimetre of end play.',explode=(1,0,0,330),order=.74,cut='whole',sys='valvetrain')
bt=bolt(8,13,12.7,4.2,8)
part('cam_plate_bolt',M(bt.simplify(.08),'darksteel'),'Thrust plate bolt','One of three bolts holding the cam in the block.',[dict(M=frame((BF+4.7,a,b),(1,0,0),(0,1,0))) for a,b in((-27,95.8),(27,95.8),(0,147.8))],explode=(1,0,0,390),order=.73,sys='valvetrain')
json.dump(dict(note='world mm at phi=0',fuel_eccentric=dict(x=ECC_X,width=9.8,r=ECC_R,offset=ECC_E,nose_angle_deg=0,axis_z=CAM_Z,note='centre sits `offset` above the cam axis at phi=0 and swings toward +Y as phi grows, at half crank speed. x=205 is taken by the cylinder 1 exhaust lobe (199.7..210.7), so the pump arm must jog 11 mm rearward'),
 dist_gear=dict(x=DIST['x'],length=GW,tip_r=17.3,helix_deg=45,hand='right',teeth=DIST['teeth'],note='at phi=0 a cam TOOTH is centred on -Y (y=-15,z=CAM_Z) at mid length; the distributor gear (also right hand, 45 deg) needs a tooth SPACE centred on +Y at z=CAM_Z'),
 nose=dict(x_end=BF+5.6,r=13.6,bolts=[[round(9.5*np.sin(a),3),round(CAM_Z+9.5*np.cos(a),3)] for a in(0,2*pi/3,4*pi/3)],tap_r=3.6,plate_x=[BF+.08,BF+4.6],plate_bolt_head_x=BF+4.7+4.2)),open('out/cam_points.json','w'),indent=1)
save('top_valvetrain')
