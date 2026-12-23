"""Water pump, belt, pulley, fan, lower hose. Local frame (a,b,c)=(Y, Z-150, X)."""
from access_util import *
AX=(0.,WATER_PUMP['z']);RP=64.;WR=-CRANK_PULLEY_R/RP   # layout says 70, but the crank pulley's lips reach r 84 and the shafts are only 150 apart
BP=jload('out/block_points.json')['water_pump_ports'];PA=BP['y'];PB=BP['z']-AX[1];BB=[PB-BP['bolts_dz'],PB+BP['bolts_dz']];BOLTS=[(PA,q) for q in BB]     # pads on the block front face (a,b): port r 13, bolts
os_=__import__('os');os_.makedirs('out',exist_ok=True)
F0=BLOCK_X[1]
leg=spline([(-6,46.5,303.6),(25,47.5,303.6),(56,38,303.8),(84,14,302),(102,-14,290),(PA,-32,270),(PA,PB,252),(PA,PB,240)],26);legR=np.interp(np.arange(26),[0,8,25],[8.2,10,12.])
leg2=spline([(6,-46.5,303.6),(-25,-47.5,303.6),(-56,-46,303.8),(-85,-42.5,300),(-102,-39,286),(-PA,PB,268),(-PA,PB,252),(-PA,PB,240)],26)
horn=spline([(0,0,321),(-30,3,321.5),(-62,8,321.5),(-95,8,320.5),(-122,1,317),(-150,-14,315.5),(-172,-27,315.5)],24)
hv=np.interp(horn[:,0],[-128,-100,-40,0],[18.5,20,21,22]);hc=np.interp(horn[:,0],[-128,-108,-60,0],[18.5,11,8,7.6])   # half height and half depth of the suction horn
g=Grid((-160,140),(-84,82),(245,360),1.6);x,y,z=g.x,g.y,g.z;r=np.sqrt(x*x+y*y);th=np.arctan2(y,x)
def ellpath(P,A,B):
    f=None
    for i in range(len(P)-1):
        d=P[i+1]-P[i];h=np.clip(((x-P[i,0])*d[0]+(y-P[i,1])*d[1])/(d[0]**2+d[1]**2),0,1);A_=A[i]+(A[i+1]-A[i])*h;B_=B[i]+(B[i+1]-B[i])*h
        dx=x-P[i,0]-h*d[0];dy=y-P[i,1]-h*d[1];dz=z-P[i,2]-h*d[2];q=np.sqrt((dx*dx+dy*dy)/A_**2+dz*dz/B_**2);v=(q-1)*np.minimum(A_,B_);f=v if f is None else np.minimum(f,v)
    return f
s=np.mod(1.5*pi-th,pi)/pi;Rv=40+14*s
cyc=lambda R,c0,c1,k:smax(r-R,np.abs(z-(c0+c1)/2)-(c1-c0)/2,k)
vs=np.minimum(cyc(Rv,285,311.5,5.),np.minimum(sd_path(x,y,z,leg,legR),sd_path(x,y,z,leg2,legR)))     # pressure side
vi=np.minimum(cyc(29.,315.3,328.,5.),ellpath(horn,hv,hc))                                        # suction side
W=4.6
o=cyc(57.+0*r,291,316,5.)
for L_,R_ in((leg,legR),(leg2,legR)): o=smin(o,sd_path(x,y,z,L_,R_+W),7.)
o=smin(o,cyc(33.5,300,333,5.),7.);k=horn[:,0]>-146;o=smin(o,ellpath(horn[k],hv[k]+W,hc[k]+W-.3),8.)
o=smin(o,sd_seg(x,y,z,(0,0,325),(0,0,352),23.,19.5),9.)
for a in np.arange(4)*pi/2+pi/4: # stiffening ribs from the nose out to the scroll
    ca,sa=np.cos(a),np.sin(a);t=x*ca+y*sa;w=-x*sa+y*ca;o=smin(o,np.maximum(np.maximum(np.abs(w)-2.3,-t),np.maximum(z-(350-(t-16)*.95),np.maximum(t-50,300-z))),5.)
for sg in(1,-1):
    o=smin(o,sd_seg(x,y,z,(sg*PA,BB[0],246),(sg*PA,BB[0],255),13.),6.);o=smin(o,sd_seg(x,y,z,(sg*PA,BB[1],246),(sg*PA,BB[1],255),13.),6.);o=smin(o,sd_box(x-sg*PA,y-PB,z-250,19.5,27,8,4),5.)
o=smin(o,sd_seg(x,y,z,(-30,61,296),(-30,61,304),11.),7.)       # boss for the alternator brace
o=smin(o,sd_seg(x,y,z,(34,48,306),(34,64,306),10.),6.)        # heater hose boss
o=smin(o,sd_seg(x,y,z,(0,-12,337.5),(0,-22,337.5),6.),4.)      # weep hole boss
SCR=[(a:=i*pi/3+pi/6,56.5) for i in range(6)];SCR=[(50.5*np.cos(i*pi/3+.62)*1.13,50.5*np.sin(i*pi/3+.62)*1.13) for i in range(6)]
for a,b in SCR: o=smin(o,sd_seg(x,y,z,(a,b,294),(a,b,303),7.5),5.)
H=M(cast(g,o,8000),'paint');jac=M(cast(g,vs,2600,.5),'jacket');ji=M(cast(g,vi,1300,.5),'jacket')
c=lambda r,a,b,c0,c1,n=40:M(ext(circle(r,a,b,n),c0,c1),'machined')
pads=M(box(-150,150,-90,60,230,F0+.35),'machined')
rear=M(ext(circle(67,n=72),240,293.9)-ext(rect(280,200)-rect(136,200),240,293.9),'machined')
tools=[pads,rear,jac,ji,c(21.5,0,0,305,320,48),c(14.55,0,0,326,337.2,48),c(15.05,0,0,336.5,360,48),M(box(-40,40,-40,40,356,370),'machined'),M(box(-45,-15,45,80,305.3,330),'machined'),
 c(4.2,-30,61,285,306,20),M(T(Rx(ccyl(6.1,30,0,.1,32),-pi/2),34,46,306),'machined'),M(T(Rx(cyl(12,20,0,24),-pi/2),34,72.5,306),'machined'),M(T(Rx(cyl(2.6,16,0,16),pi/2),0,-12,337.6),'machined')]
for sg in(1,-1):
    for a,b in BOLTS: tools+=[c(5.05,sg*a,b,240,280,24),c(10.5,sg*a,b,261.,276,32)]
for a,b in SCR: tools.append(c(2.15,a,b,290,304,16))
# machined hose end
e=horn[horn[:,0]>-150][-1]
rl=[M(box(-91.6,91.6,-120,40,230,254.2),'machined'),M(box(-93.4,93.4,-120,40,230,249.4),'machined')]   # clears the timing cover flange and its screws
H=cut(H,tools,rl)
hd=np.array([-1.,-.52,0]);hd/=np.linalg.norm(hd);HE=np.array([-128.,-2.5,316.5]);HF=frame(HE,hd,(0,0,1))
spig=rev([(18.6,-4),(22.4,-4),(22.4,14),(23.4,16),(23.4,18),(22,21),(18.6,21)],48);H=H-X(cyl(32,60,8.6,40),HF)
H=cut(H+M(X(rev([(18.6,5),(22.4,5),(22.4,22),(23.6,24.5),(23.6,26),(22,29),(18.6,29)],48),HF),'machined'),M(X(cyl(18.6,40,2,48),HF),'jacket'))
print('comps',[round(q.volume()) for q in H.decompose()])
H=max(H.decompose(),key=lambda q:q.volume())
E1=(1,0,0)
reg('pump_housing',H,'Water pump housing','This iron casting guides coolant into the middle of the pump and collects it in two snail-shaped channels, one for each side of the engine. The channel grows wider as more coolant joins, so the flow stays smooth. The small hole under the nose is a tell-tale: if it drips, the shaft seal is worn out.',axis=AX,cut='clip',sys='coolant',explode=(1,0,0,330),order=.32,crease=50)
pl=cext(circle(61.5,n=56),291.6,293.6,.4)
pl=M(cut(pl,[ext(circle(2.4,a,b,12),290,295) for a,b in SCR],[T(cyl(2.4,1.7,0,16,4.2).mirror((0,0,1)),a,b,293.25) for a,b in SCR]),'zinc')
reg('pump_backplate',pl,'Pump back plate','A plain steel plate that closes the back of the pump. The impeller spins about 2 mm away from it, because any bigger gap would let coolant slip past the blades.',axis=AX,cut='clip',sys='coolant',explode=(1,0,0,165),order=.32)
gs=M(cut(ext(circle(61.5,n=56),293.62,293.88),ext(circle(47.,n=60),290,295),[ext(circle(2.6,a,b,12),290,295) for a,b in SCR]),'gasket')
reg('pump_plate_gasket',gs,'Pump plate gasket','A thin paper ring squeezed between plate and housing. It fills scratches too small to see, which is enough to hold back hot coolant under pressure.',axis=AX,cut='clip',sys='coolant',explode=(1,0,0,195),order=.32)
sc=M(cut(cyl(2,8.2,0,16)+cyl(4,1.4,-1.35,20,2.),box(-.4,.4,-5,5,-1.5,-.8)),'steel')
reg('pump_plate_screw',sc,'Back plate screw','Six of these hold the plate on. Their cone-shaped heads sit flush so nothing touches the timing cover behind.',axis=AX,c0=0,inst=[dict(at=move(a,b,293.)) for a,b in SCR],sys='coolant',explode=(1,0,0,130),order=.32)
pg=M(ext(CS.batch_boolean([rect(36,50,10,PA,PB)]+[circle(12.5,PA,q,40) for q in BB],m3.OpType.Add)-circle(12.4,PA,PB,40)-circle(5.2,PA,BB[0],24)-circle(5.2,PA,BB[1],24),F0+.05,F0+.3)-box(0,93.4,-120,40,230,250),'gasket')
reg('pump_gasket',pg,'Pump to block gasket','Seals the joint where coolant crosses from the pump into the block. Each side of the engine gets its own opening, so both banks are cooled equally.',axis=AX,cut='clip',sys='coolant',inst=[{},dict(at=rotz(pi,(0,2*PB,0)))],explode=(1,0,0,95),order=.33)
bl=T(bolt(9.5,30.4,hh=6.5,washer=9.8,thread=13),0,0,.0)
reg('pump_bolt',bl,'Water pump bolt','Four bolts carry the pump, the fan and the pull of the belt. Two of them reach into water passages in many blocks, so mechanics coat the threads with sealant.',axis=AX,c0=0,inst=[dict(at=move(s*a,b,261.1)) for s in(1,-1) for a,b in BOLTS],sys='coolant',explode=(1,0,0,430),order=.31)
# impeller and shaft: turns clockwise seen from the front, vanes lean back
def vane(a0):
    n=12;rr=np.linspace(12.5,36,n);th=a0+1.15*((rr-12.5)/23.5)**.8;P=np.zeros((n,3,3));N=np.zeros_like(P);t=np.zeros((n,3));p2=np.c_[rr*np.cos(th),rr*np.sin(th)];d=np.gradient(p2,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True)
    top=np.interp(rr,[12.5,20,22,36],[309,309.8,310.2,310.2])
    for j,f in enumerate((0,.5,1)): P[:,j,:2]=p2;P[:,j,2]=297.5+(top-297.5)*f;N[:,j,:2]=np.c_[-d[:,1],d[:,0]];t[:,j]=3.4-1.2*f-.8*((rr-12.5)/23.5)**3
    return slab(P,N,t)
imp=rev([(8.05,295.8),(35.6,295.8),(36.2,296.3),(36.2,298),(35.6,298.5),(18,298.8),(13.5,300.5),(12,303),(12,312.5),(11.4,313),(8.05,313)],48)
imp=M(union(imp,[vane(i*2*pi/6) for i in range(6)])-union([T(cyl(2.2,6,294,14),17*np.cos(a+.45),17*np.sin(a+.45)) for a in np.arange(3)*2*pi/3])-cyl(8.05,40,290,40),'iron')
ID=dict(axis=AX,anim='spin',cut='keep',tags=dict(ratio=round(WR,5)))
reg('pump_impeller',imp,'Pump impeller','A spinning wheel with six curved blades that flings coolant outward. At 5,000 engine rpm it moves roughly 250 litres a minute, a bathtub every 40 seconds.',sys='coolant',explode=(1,0,0,225),order=.32,**ID)
sh=rev([(0,295.),(7.2,295),(8,295.8),(8,366.5),(7.2,367.3),(0,367.3)],40)
sh=rev([(0,295.),(7.2,295),(8,295.8),(8,340.5),(7.1,341),(7.1,343),(8,343.5),(8,348.5),(7.1,349),(7.1,351),(8,351.5),(8,366.5),(7.2,367.3),(0,367.3)],28)
reg('pump_shaft',M(sh,'ground'),'Pump shaft','Joins pulley to impeller. The bearing balls run in grooves ground straight into the shaft, which saves space and keeps everything lined up.',sys='coolant',explode=(1,0,0,390),order=.32,**ID)
reg('pump_bearing_balls',M(T(MF.sphere(3.0,20),11.,0,0),'ground'),'Bearing ball','Two rows of hardened steel balls carry the shaft. They are packed with grease once, at the factory, and must last the life of the pump.',c0=0,inst=[dict(at=rotz(a+(c_>345)*.35,(0,0,c_))) for c_ in(342,350) for a in np.arange(9)*2*pi/9],sys='coolant',explode=(1,0,0,365),order=.32,axis=AX,anim='spin',cut='keep',tags=dict(ratio=round(WR*.36,5)))
bo=[(11.,337.4),(14.6,337.4),(15,337.8),(15,354.6),(14.6,355),(11.,355),(11.,353.8),(13.2,353.6)]+[(11+3.05*np.sin(t),350+3.05*np.cos(t)) for t in np.linspace(.8,pi-.8,7)]+[(13.2,346)]+[(11+3.05*np.sin(t),342+3.05*np.cos(t)) for t in np.linspace(.8,pi-.8,7)]+[(13.2,338.9),(11.,338.7)]
reg('pump_bearing_race',M(rev(bo,32),'machined'),'Bearing outer ring','A hard steel sleeve pressed into the housing. The balls roll in its two grooves with clearances thinner than a hair.',axis=AX,cut='clip',sys='coolant',explode=(1,0,0,415),order=.32)
cup=rev([(10.8,327.6),(16.4,327.6),(16.4,326.2),(14.45,326.2),(14.45,336.6),(9.6,336.6),(9.6,335.6),(13.5,335.6),(13.5,328.4),(10.8,328.4)],36)
cup=rev([(9.6,336.8),(14.45,336.8),(14.45,325.9),(17.4,325.9),(17.4,324.9),(13.5,324.9),(13.5,335.9),(9.6,335.9)],28)
bel=rev([(9.6,335.8),(13.3,335.8),(13.3,331),(12.2,329.5),(12.2,327),(13,325),(13,320.6),(9.6,320.6),(9.6,321.6),(11.9,321.6),(11.2,325),(11.2,330),(12.3,331.6),(12.3,334.8),(9.6,334.8)],28)
reg('pump_seal_body',M(cup,'brass')+M(bel,'rubber'),'Shaft seal body','A brass cup and a rubber bellows that keep coolant away from the bearing. When this wears out, coolant drips from the tell-tale hole and the pump is due for replacement.',axis=AX,cut='clip',sys='coolant',explode=(1,0,0,285),order=.32)
reg('pump_seal_carbon',M(rev([(9.2,315.9),(10.8,315.9),(11.2,316.4),(11.6,317.8),(13.2,317.8),(13.2,320.4),(9.2,320.4)],48),'black'),'Carbon seal face','A ring of polished carbon that presses on a ceramic ring turning with the shaft. The film of coolant between them is about a thousandth of a millimetre thick.',axis=AX,cut='clip',sys='coolant',explode=(1,0,0,268),order=.32)
reg('pump_seal_seat',M(rev([(8.05,313.2),(12,313.2),(12.4,313.6),(12.4,315.4),(12,315.8),(8.05,315.8)],48),'ceramic'),'Ceramic seal ring','Turns with the shaft against the carbon ring. Ceramic is used because it stays flat and hard even in gritty coolant.',sys='coolant',explode=(1,0,0,250),order=.32,**ID)
reg('pump_seal_spring',M(T(coil(14.7,.55,6.4,3.2,6,16),0,0,318.4),'spring'),'Seal spring','Pushes the carbon ring forward so the seal closes itself as it wears.',axis=AX,cut='keep',sys='coolant',explode=(1,0,0,276),order=.32)
# hub, pulley, spacer
B4=[(19*np.cos(a),19*np.sin(a)) for a in np.arange(4)*pi/2]
hub=M(cut(rev([(8.03,356.6),(14,356.6),(28.4,357.2),(29,357.8),(29,361.4),(28.4,362),(15,362),(8.03,362)],56),[T(cyl(4.05,20,350,12),a,b) for a,b in B4]),'machined')
reg('pump_hub',hub,'Pump hub','A steel disc pressed onto the shaft with several tonnes of force. The pulley and the fan both bolt to it.',sys='coolant',explode=(1,0,0,455),order=.24,**ID)
LIP=1.0
web=rev([(12.1,362.2),(RP-26,362.2),(RP-21,361.),(RP-16.8,356.2),(RP-8.6-2.4,353.2),(RP-8.6-.4,353.2),(RP-8.6-.4,356.2),(RP-14,357.2),(RP-18.5,362.6),(RP-25,364.8),(12.1,364.8)],48)
pul=M(cut(vrim(RP,LIP,n=44)+web,[T(cyl(4.3,20,355,12),a,b) for a,b in B4],[T(cyl(6.,20,352,16),31.5*np.cos(a),31.5*np.sin(a)) for a in np.arange(6)*pi/3+pi/6]),'paint2')
reg('pump_pulley',pul,'Water pump pulley','The belt turns this pulley, and it turns both the pump and the fan. It is a little smaller than the crank pulley, so the fan spins about 22% faster than the engine.',sys='coolant drive',explode=(1,0,0,520),order=.2,**ID)
sp=M(cut(rev([(8.3,365.),(24.4,365),(25,365.6),(25,378.2),(24.4,378.8),(8.3,378.8)],48),[T(cyl(4.3,40,355,12),a,b) for a,b in B4]),'alu_mach')
reg('fan_spacer',sp,'Fan spacer','An aluminium block that sets the fan the right distance from the radiator. The fan works best when its blades sit about 25 mm behind the radiator core.',sys='coolant',explode=(1,0,0,565),order=.17,**ID)
# fan: turns clockwise seen from the front, leading edge forward, pushes air back over the engine
FR=208.;NB=5;C0=FAN_X
def sheet(r0,r1,wf,pf,cam,off,nr,ns,t,a0=0,trim=0):
    P=np.zeros((nr,ns,3))
    for i,R in enumerate(np.linspace(r0,r1,nr)):
        w=wf(R);be=pf(R)
        for j,q in enumerate(np.linspace(-1,1,ns)):
            sx=q*w/2;c_=-np.sin(be)*sx+cam(R)*(1-q*q);l=np.cos(be)*sx;RR=R
            P[i,j]=(RR,l,C0+c_)     # flat-developed blade: +b is the trailing side
    N=gridnormals(P);N=np.where(N[...,2:]<0,-N,N);P=P+N*off;return slab(P,N,t)
wf=lambda R:np.interp(R,[80,90,120,170,200,208],[70,84,97,104,98,84]);pf=lambda R:np.interp(R,[25,34,80,208],[0,0,29*D,18*D]);cam=lambda R:np.interp(R,[60,90,208],[0,5.,7])
bladeS=sheet(82,FR,wf,pf,cam,0,14,9,1.9)
armS=sheet(22,132,lambda R:np.interp(R,[22,60,122,132],[25,30,38,26]),pf,lambda R:np.interp(R,[60,90,208],[0,.75,1.1]),-2.6,16,5,2.8)
armS=sheet(22,132,lambda R:np.interp(R,[22,60,122,132],[25,30,38,26]),pf,lambda R:cam(R)*(1-0),-2.5,9,5,2.8)
def spot(R,q,be_w): # blade surface point and normal
    w=wf(R);be=pf(R);sx=q*w/2;return np.array([R,np.cos(be)*sx,C0-np.sin(be)*sx+cam(R)*(1-q*q)]),np.array([0,np.sin(be),np.cos(be)])
RV_=[(96,-9.),(96,9.),(120,-11.),(120,11.)];riv=[];
for R,sx in RV_:
    p,n=spot(R,2*sx/wf(R),0);be=pf(R);cw=wf(R)/2;sl=cam(R)*-2*(sx/cw)/cw;n=np.array([0,np.sin(be)-sl*np.cos(be),np.cos(be)+sl*np.sin(be)]);n/=np.linalg.norm(n);riv.append(frame(p-[0,0,C0],n));RS=rev([(0,-6),(3,-5.8),(4.6,-5.1),(5,-4.5),(2.6,-4.5),(2.6,1.05),(5,1.05),(4.6,2.),(3,2.8),(0,3)],14)
holes=[X(cyl(2.8,20,-10,10),move(0,0,C0)@q) for q in riv]
hubc=C0-2.5
hb=ext(circle(36,n=60),hubc-1.4,hubc+1.4)
sp_=union(hb,[Rz(armS,i*2*pi/NB) for i in range(NB)]);sp_=cut(sp_,[Rz(q,i*2*pi/NB) for i in range(NB) for q in holes],[T(cyl(4.3,40,365,12),a,b) for a,b in B4],cyl(8.3,40,360,32))
print('fan plate c',bb(hb)[:,2],'arm',bb(armS)[:,2],'blade',bb(bladeS)[:,2])
reg('fan_spider',M(sp_,'paint2'),'Fan hub','The pressed steel star in the middle of the fan. Its arms are twisted to set the blade angle: too flat moves no air, too steep wastes power as noise.',sys='coolant air',explode=(1,0,0,640),order=.15,**ID)
reg('fan_blade',M(cut(bladeS,holes),'steel'),'Fan blade','Five steel blades pull air through the radiator when the car is too slow for wind to do the job. At full speed a fan like this can eat around 10 horsepower.',c0=C0,inst=[dict(at=rotz(i*2*pi/NB)) for i in range(NB)],sys='coolant air',explode=(1,0,0,640),order=.15,**ID)
reg('fan_rivets',M(RS,'steel'),'Fan rivet','Four rivets per blade. A blade tip moves at over 100 metres per second at high rpm, so they hold back a pull of many hundreds of kilos.',c0=0,inst=[dict(at=move(0,0,C0)@rotz(i*2*pi/NB)@q) for i in range(NB) for q in riv],sys='coolant air',explode=(1,0,0,640),order=.15,**ID)
reg('fan_bolt',T(bolt(8,24.5,hh=5.5,washer=8.,thread=8),0,0,0),'Fan bolt','Four bolts run through the fan, the spacer and the pulley into the pump hub, so everything turns as one.',c0=0,inst=[dict(at=move(a,b,hubc+1.5)) for a,b in B4],sys='coolant',explode=(1,0,0,700),order=.13,**ID)
# thread the hub? bolt end passes the hub hole
# V belt: true tangent path round crank, pump and alternator pulleys
C_=np.array([(0,0),(0,WATER_PUMP['z']),(ALT['y'],ALT['z'])],float);Rr=np.array([CRANK_PULLEY_R,RP,ALT['r_pulley']])
def tang(i,j):
    d=C_[j]-C_[i];L=np.linalg.norm(d);d/=L;n=np.array([d[1],-d[0]]);s_=(Rr[i]-Rr[j])/L;m=n*np.sqrt(1-s_**2)+d*s_;return C_[i]+Rr[i]*m,C_[j]+Rr[j]*m,np.arctan2(m[1],m[0])   # counter-clockwise loop, outside on the right
ordr=[0,1,2];tg=[tang(ordr[k],ordr[(k+1)%3]) for k in range(3)];Pb=[];Nb=[];wrap=[]
for k in range(3):
    i=ordr[k];a0=tg[k-1][2];a1=tg[k][2];a1=a0+(a1-a0)%(2*pi);wrap.append((a1-a0)/D);m=max(6,int((a1-a0)/(5*D)));t=np.linspace(a0,a1,m)
    Pb+=[C_[i]+Rr[i]*np.array([np.cos(q),np.sin(q)]) for q in t];Nb+=[(np.cos(q),np.sin(q)) for q in t]
    p0,p1,_=tg[k];n_=int(np.linalg.norm(p1-p0)/16)
    for f in np.linspace(0,1,n_+1)[1:-1]: Pb.append(p0+(p1-p0)*f);Nb.append((np.cos(a1),np.sin(a1)))
Pb=np.array(Pb);Nb=np.array(Nb);Lb=np.linalg.norm(np.roll(Pb,-1,0)-Pb,axis=1).sum();print('belt length',round(Lb,1),'wrap crank, pump, alternator',np.round(wrap))
hw=lambda d:HT+(d-TOP)*TV
sec=[(TOP,-HT+.7),(TOP-.7,-hw(TOP-.7)),(-BOT+.8,-hw(-BOT+.8)),(-BOT,-hw(-BOT)+.8),(-BOT,hw(-BOT)-.8),(-BOT+.8,hw(-BOT+.8)),(TOP-.7,hw(TOP-.7)),(TOP,HT-.7)]
def loop(sec):
    n=len(Pb);m=len(sec);V=np.array([(BELT_X+w,*(p+d*q)) for p,q in zip(Pb,Nb) for d,w in sec]);F=[]
    for i in range(n):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m;c1,d1=((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m;F+=[(a,b,d1),(a,d1,c1)]
    s_=from_mesh(V,F);return s_ if s_.volume()>0 else from_mesh(V,np.array(F)[:,::-1])
part('v_belt',M(loop(sec),'rubber'),'V belt','One belt takes power from the crankshaft to the water pump, the fan and the alternator. Its sides wedge into the pulley grooves, so the harder it pulls the harder it grips. This one is about %.2f metres long.'%(Lb/1000),anim='belt',cut='keep',sys='drive coolant electric',explode=(1,0,0,590),order=.18,tags=dict(length=round(float(Lb),2),speed=round(CRANK_PULLEY_R*D,5),path=[[round(float(q),1) for q in p] for p in Pb[::3]]))
# lower radiator hose (rubber with fabric plies) and clamp
hs=spline([HE+hd*9.5-np.array([0,0,0]),HE+hd*24,HE+hd*40,(-192,-49,312),(-219,-73,313.5),(-245,-99,333),(-252,-107,360)],33);hs=np.r_[[HE+hd*9.5],hs[1:]]
hose=M(pipe(hs,24.5+0*hs[:,0],28)-pipe(hs,23.9,28,)+pipe(hs,24.0,28),'rubber');inner=M(pipe(np.r_[[hs[0]-hd*3],hs[1:-1:2],[hs[-1]+(0,0,3)]],19.2,24),'rubber')
hose=cut(M(pipe(hs[::2],28.,24),'rubber'),inner,M(X(rev([(0,-10),(22.55,-10),(22.55,22),(23.8,24.),(23.8,27),(19,31),(0,31)],36),HF),'rubber'))
# show the plies on the cut end
et=hs[-1]-hs[-2];et/=np.linalg.norm(et);EF=frame(hs[-1],et,(1,0,0))
hose=hose+M(X(tube(24.4,22.2,.5,-.2,32),EF),'yellow')
reg('lower_hose',hose,'Lower radiator hose','Brings cooled water from the bottom of the radiator back to the pump. This is the suction side, so good hoses hide a layer of woven cord, seen on the cut end, that stops them being sucked flat.',axis=AX,cut='clip',sys='coolant',center=True,explode=(.35,-1,-.2,230),order=.22)
cl=tube(29.4,28.45,12.7,-6.3,56)-union([T(box(-40,-27,-.7,.7,-3.6,3.6),0,0,0).rotate((0,0,float(a))) for a in np.arange(-60,61,8)])
cl=M(cl,'steel')+M(rbox(28.6,38,-8,8,-7.2,7.2,2,.8),'steel')+M(T(Rx(hexhead(8,5),-pi/2),34,8,0)+T(Rx(cyl(3,22,0,20),-pi/2),34,-11,0),'zinc')
reg('hose_clamp',M(X(cl,frame(HE+hd*17.5,hd,(0,0,1))),'steel') if 0 else X(cl,frame(HE+hd*17.5,hd,(.45,-.9,.3))),'Hose clamp','A worm screw pulls the slotted steel band tight around the hose. The raised lip on the pump pipe behind it stops the hose sliding off.',axis=AX,center=True,sys='coolant',explode=(.35,-1,-.2,150),order=.21)
# heater hose plug
hp=T(Rx(M(ccyl(5.9,12,0,.5,28),'brass')+M(T(hexhead(14,8),0,0,12.1),'brass'),-pi/2),34,60.6,306)
reg('pump_heater_plug',hp,'Heater outlet plug','In a car, a hose here carries hot coolant to the cabin heater. On this display engine it is closed with a brass plug.',axis=AX,center=True,sys='coolant',explode=(1,0,.5,360),order=.31)
# flows
Wd=lambda P:[[float(p[2]),float(p[0]),float(p[1]+AX[1])] for p in P]
hin=hs[::-1][1:];su=np.r_[hin,horn[(horn[:,0]>-126)][::-1][:-1][horn[(horn[:,0]>-126)][::-1][:-1][:,0]<-24]];paths=[]
paths.append(Wd(np.r_[su,[(-15,8,319),(-9,14.5,314),(-12,16,306)]]))
for L_,a0 in((leg,1.5*pi),(leg2,.5*pi)):
    q=np.linspace(0,1,14);ang=a0-pi*q*.96-.0;Rr_=16+31*np.minimum(1,q*2.2)**.8+q*0;sp1=np.c_[Rr_*np.cos(ang),Rr_*np.sin(ang),304+0*q];keep=L_[(np.abs(L_[:,0])>10)|(L_[:,2]<300)];paths.append(Wd(np.r_[sp1,keep]))
json.dump({'pump_coolant':dict(kind='coolant',label='Coolant: from the radiator, through the pump, into both sides of the block',paths=paths,r=7.)},open('out/_access_pump_flow.json','w'))
for k,v in dict(pump_gasket=45,pump_plate_screw=65,pump_backplate=90,pump_plate_gasket=125,pump_impeller=160,pump_seal_seat=200,pump_seal_carbon=218,pump_seal_spring=232,pump_seal_body=255).items(): PARTS[k]['explode']=[1,0,0,v]
for k,p in PARTS.items():      # the pump train lifts clear of the timing cover and balancer, which also come off forwards
    if not k.startswith(('lower','hose')): setex(k,(p['explode'][3],0,165.))
normex();save('access_pump')
