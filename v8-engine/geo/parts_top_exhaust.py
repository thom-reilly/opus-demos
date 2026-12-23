"""Exhaust manifolds, gaskets, bolts, downpipe stubs, spark plugs."""
from top_lib import *
from scipy.ndimage import gaussian_filter
F0,F1=81.5,91.5
H=2.;g=Grid((-236,236),(77,232),(170,304),H);x,y,u=g.x,g.y,g.z
from top_exhaust_paths import *
def paths(): return [spline([(s*a,b,c) for a,b,c in P],n) for P,n in((P1,20),(P2,11)) for s in(1,-1)]
Q=paths();CP=np.array([OC+OD*t for t in(-6,14,34,80)])
def tubes(w):
    f=None
    for i,p in enumerate(Q): R=np.linspace(16.8,18.8 if i<2 else 17.5,len(p));d=sd_path(x,y,u,p,R+w);f=d if f is None else smin(f,d,9. if w else 6.)
    return smin(f,sd_path(x,y,u,CP,np.array([26,26.5,25.5,25.])+w),14.)
inn=tubes(0.)
for a in XE: b=np.clip((y-84)/22,0,1);m=np.maximum(sd_box(x-a,0*y,u-262,17.,99.,16.,10.)-0,y-106);inn=smin(inn,m+b*7,4.)
out=tubes(5.2)
def pad(bs,ps): 
    f=None
    for a,c in bs: q=np.sqrt((x-a)**2+(u-c)**2)-10.8;f=q if f is None else np.minimum(f,q)
    for a in ps: f=smin(f,sd_box(x-a,0*y,u-262,23.5,99.,22.5,12.),13.)
    return np.maximum(f,np.maximum(78-y,y-F1))
ob=lambda s:[(s*194.14,291.),(s*217.,243.),(s*169.,243.)];cb=[(29.38,291.),(-29.38,291.),(56.,243.),(-56.,243.)]
pads=np.minimum(np.minimum(pad(ob(1),[194.14]),pad(ob(-1),[-194.14])),pad(cb,[29.38,-29.38]))
out=smin(out,pads,7.)
out=smin(out,np.maximum(np.abs(u-(246+0*x))-4.,np.maximum(np.abs(x)-40,np.maximum(y-140,84-y))),9.)              # web tying the centre runners
fd=(x*0+(y-OC[1])*OD[1]+(u-OC[2])*OD[2]);fx=x;fy=(y-OC[1])*S45+(u-OC[2])*S45                                       # outlet axes: fx along engine, fy outboard
fl=np.minimum(np.sqrt(fx**2+fy**2)-34.,np.minimum(np.sqrt((np.abs(fx)-41)**2+fy**2)-11.,1e3));fl=smin(np.sqrt(fx**2+fy**2)-34.5,np.sqrt((np.abs(fx)-41)**2+fy**2)-11.5,16.)
out=smin(out,np.maximum(fl,np.maximum(47-fd,fd-60)),6.)
bl=lambda f:gaussian_filter(np.clip(f,-8,8).astype(np.float32),.6)
def plate(M_,r,h): return X(cyl(r,h),M_)
OM=frame(OUTL,OD)                                             # z = down
cast=M(decim(g.solid(bl(out),1.),10500),'iron');core=M(decim(g.solid(bl(inn),1.),5000),'export')
t=[M(box(-260,260,40,F0,100,330),'machined'),M(X(cyl(90,40),OM),'machined'),core]
t+=[M(X(cyl(5.6,30,-15,20)+cyl(11.,9,F1-F0-.6,28),frame((a,F0,c),(0,1,0))),'machined') for a,c in EXB]
t+=[M(X(cyl(5.3,40,-30,20),OM@at(s*41,0,0)),'machined') for s in(1,-1)]+[M(X(cyl(11.5,12,-24.5,28),OM@at(s*41,0,0)),'machined') for s in(1,-1)]
man=max(cut(cast,t).simplify(.1).decompose(),key=lambda q:q.volume());print('manifold kg',man.volume()*7.2e-6)
part('exhaust_manifold',man,'Exhaust manifold','A cast iron collector that gathers burnt gas from four cylinders into one pipe. On a hard pull it passes 600 °C, which is why it is left as bare iron: paint would burn straight off.',binst(np.eye(4),.0,1,330),cut='clip',sys='exhaust',order=.3)
gc=[]
for bs,ps in((ob(1),[194.14]),(ob(-1),[-194.14]),(cb,[29.38,-29.38])):
    c=CS.batch_boolean([circle(10,a,b,28) for a,b in bs]+[rect(44,42,12,a,262) for a in ps],m3.OpType.Add).offset(8,m3.JoinType.Round,2.,24).offset(-8,m3.JoinType.Round,2.,24)
    gc.append(c-CS.batch_boolean([circle(5.6,a,b,18) for a,b in bs]+[rect(35.5,33.5,10.5,a,262) for a in ps],m3.OpType.Add))
XZ=frame((0,80.06,0),(0,1,0),(1,0,0))                          # local x=x, y=-z, z=+y
gk=M(union([ext(c.mirror((0,1)),0,1.35) for c in gc]),'gasket')
part('exhaust_gasket',X(gk,XZ),'Exhaust gasket','A heatproof sheet that seals each port against the manifold. A leak here makes a ticking noise you can hear from the driver\'s seat.',binst(np.eye(4),0,1,200),cut='clip',sys='exhaust',order=.31)
b=M(bolt(9.6,F1-.6-80.+15.5,14.3,6.4,14,10.).simplify(.06),'steel')
part('exhaust_bolt',b,'Manifold bolt','Heats and cools with every drive until it grips like a weld. Snapping one off is a rite of passage for home mechanics.',[dict(M=HM[s]@frame((a,F1-.55,c),(0,1,0)),explode=ex(s,0,1,400)) for s in(1,-1) for a,c in EXB],order=.28,sys='exhaust')
# ---- downpipe stub. frame: origin on the flange face, z down, x toward the rear on both sides
def dpM(s): A=HM[s]@OM;B=np.eye(4);B[:3,3]=A[:3,3];B[:3,:3]=np.stack([[-1,0,0],np.cross([0,0,-1.],[-1.,0,0]),[0,0,-1]],1);return B
pp=np.array(spline([(0,0,1.2),(0,0,14),(0,0,34),(6,0,58),(24,0,82),(52,0,100)],24))
dp=M(pipe(pp,28.,36),'steel')
fc=(circle(35,n=48)+circle(11.5,41,0,28)+circle(11.5,-41,0,28)).offset(10,m3.JoinType.Round,2.,32).offset(-10,m3.JoinType.Round,2.,32)
dp=dp.trim_by_plane((0,0,1),1.2)+M(cext(fc,1.2,10.2,1.),'steel')+M(rev([(28,10),(30.8,10.1),(28.9,13.5),(28,14)],36),'steel')
end=pp[-1];d=pp[-1]-pp[-2];d/=np.linalg.norm(d)
dp=cut(dp,M(pipe(np.r_[[pp[0]-[0,0,3]],pp,[end+d*4]],25.6,32),'export'),*[M(cyl(5.3,30,-5,20).translate((s*41,0,0)),'steel') for s in(1,-1)])
part('downpipe',dp.simplify(.06),'Downpipe','Carries the exhaust down and back to the silencer. The outlet is 51 mm wide inside.',[dict(M=dpM(s),explode=ex(s,-.35,1,420)) for s in(1,-1)],cut='clip',sys='exhaust',order=.26)
don=M(rev([(26.2,.08),(33.5,.08),(33.5,1.1),(26.2,1.1)],36),'gasket')
part('donut_gasket',don,'Outlet gasket','A fire-resistant ring between manifold and pipe.',[dict(M=dpM(s),explode=ex(s,-.2,1,385)) for s in(1,-1)],cut='clip',sys='exhaust',order=.27)
# bolt comes down from above through the manifold ear, brass nut underneath
db=bolt(10,38,15,6.5,16).simplify(.06)+T(nut(10,9,14,'brass'),0,0,-31.95)
part('downpipe_bolt',db,'Outlet bolt','Fitted with a brass nut, because brass does not rust solid onto hot steel.',[dict(M=HM[s]@OM@at(q*41,0,0)@np.diag([1,-1,-1,1.])@at(0,0,12.6+.0),explode=ex(s,.3,1,400)) for s in(1,-1) for q in(1,-1)],sys='exhaust',order=.25)
# ---- spark plugs, frame plug_loc: z from the electrode outward
S0=PLUG_SEAT
n=11;zt=np.linspace(3.,19.4,2*n+1);th=[(6.95 if i%2 else 6.25,q) for i,q in enumerate(zt)]
sh=rev([(5.1,2.2),(6.1,2.2)]+th+[(6.2,20.2),(6.2,S0+.1),(9.6,S0+.1),(9.9,S0+.5),(9.9,S0+1.6),(9.5,S0+2.),(8.4,S0+2.1),(8.4,24.6),(9.05,24.6),(9.,32.3),(8.1,33.3),(6.5,33.8),(6.4,33.5),(6.4,24),(5.1,21)],28)
sh=sh+(hexhead(16.,7.6,24.4)-cyl(8,30,20,24))
st=loft([(5.6,0,2.8),(5.6,0,.6),(5.45,0,-.9),(4.9,0,-1.9),(3.9,0,-2.3),(2.4,0,-2.35),(-1.2,0,-2.35)],np.array([(0,1,0)]*7),np.full(7,1.35),np.full(7,.62),np.full(7,5.),12)
PI=[];
for s in(1,-1):
    for xp in XP: c=min([c for c in range(1,9) if side(c)==s],key=lambda c:abs(s*(plug_x(c)-s*BANK_OFF)-xp));PI.append((s,xp,c))
pi_=lambda d:[dict(M=HM[s]@plug_loc(xp),c=c,explode=ex(s,.25,1,d)) for s,xp,c in PI]
part('plug_shell',M(sh,'zinc')+M(st,'steel'),'Spark plug','Makes the lightning that lights the fuel. At 5,000 revs a minute each plug fires about 42 times a second, across a gap of only 0.9 mm.',pi_(270),cut='clip',sys='spark',order=.33)
rb=[(6.25,38)];
for i in range(5): z0=39+i*5.;rb+=[(5.1,z0),(5.1,z0+1.7),(6.2,z0+2.5),(6.2,z0+4.)]
ce=rev([(1.45,1.),(2.3,1.),(3.0,3.5),(3.7,11),(4.9,20.8),(6.25,24.2),(6.25,36)]+rb+[(5.2,64.2),(4.4,65.2),(1.45,65.2)],24)
part('plug_ceramic',M(ce,'white'),'Plug insulator','The white part is a ceramic nearly as hard as ruby. It holds back over 20,000 volts while its tip sits in a 2,000 °C flame.',pi_(315),cut='clip',sys='spark',order=.33)
el=M(rev([(0,-.8),(1.05,-.8),(1.35,-.4),(1.35,30),(0,30)],16),'copper')+M(rev([(0,30),(1.35,30),(1.35,65.3),(3.,65.3),(3.2,66.8),(3.2,69),(2.4,69.8),(2.4,71.4),(3.2,72.2),(3.2,74.2),(2.4,75.4),(0,75.6)],16),'steel')
part('plug_electrode',el,'Centre electrode','A copper-cored rod that carries the spark current from the wire to the gap. The spark jumps from its tip to the bent strap beside it.',pi_(360),cut='clip',sys='spark',order=.33)
save('top_exhaust')
