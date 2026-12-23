"""Valve covers, their gaskets and screws, oil filler cap, breather, PCV valve."""
from top_lib import *
from scipy.ndimage import distance_transform_edt as E_, gaussian_filter
from skimage.draw import polygon2mask
Z0,Z1=RAIL+.06,RAIL+2.6
# ---- cork gasket
c=opening(9.)-opening(.6)
for s in(1,-1): c=c-circle(11.8,s*219,62,40)
c=c-CS.batch_boolean([circle(3.3,a,b,16) for a,b in COVER_BOLTS],m3.OpType.Add)
part('cover_gasket',M(cext(xv(c.simplify(.06)),Z0,Z1,.4),'gasket'),'Valve cover gasket','A strip of ground-up cork and rubber. Cork is full of tiny air cells, so it squashes into every scratch and keeps the oil in.',binst(np.eye(4),1,0,600),cut='clip',sys='oil',order=.41)
# ---- pressed steel cover: outer skin minus inner skin
H=2.;g=Grid((-228,228),(-134,10),(308,398),H);x,y,u=g.x,g.y,g.z;v=-y
def plan(cc):
    P=max(cc.to_polygons(),key=len);k=4;X_=np.arange(0,H*g.shape[0]-.01,H/k)+g.o[0];W_=np.arange(0,H*g.shape[1]-.01,H/k)+g.o[1];m=polygon2mask((len(X_),len(W_)),np.c_[(P[:,0]-X_[0])/(H/k),(-P[:,1]-W_[0])/(H/k)]);d=(E_(~m)-E_(m))*H/k;return d[::k,::k][:,:,None].astype(np.float32)
w=opening(5.6)-CS.batch_boolean([circle(9.5,a,b,32) for a,b in COVER_BOLTS],m3.OpType.Add);w=w.offset(-3,m3.JoinType.Round,2.,24).offset(6,m3.JoinType.Round,2.,24).offset(-3,m3.JoinType.Round,2.,24)
PL=plan(w);r2=np.minimum(np.sqrt((x-CAPX)**2+(v-CAPV)**2),np.sqrt((x+CAPX)**2+(v-CAPV)**2))
pan=sd_box(x,v-62,0*u,196.,42.,99.,16.);sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
top=COVER_TOP-5.+4.2*sm(-pan/5.)                                                          # raised centre panel
flute=np.cos((v-62)*2*pi/13.);inner=sm(np.minimum((117-np.abs(x))/7,(29-np.abs(v-62))/4));top=top+1.6*flute*inner
top=np.where(r2<34,top*(1-sm((34-r2)/6))+COVER_TOP*sm((34-r2)/6),top)                    # flat pads for the caps
def skin(t): return gaussian_filter(np.clip(smax(PL+t+(u-316)*.035,u-(top-t),13.-t*.6),-8,8).astype(np.float32),.6)
O=decim(g.solid(skin(0.),1.),4300,.03);I=decim(g.solid(skin(1.9),1.),2800,.03)
FZ0,FZ1=Z1+.06,Z1+2.;O=O.trim_by_plane((0,0,1),FZ0);fl=cext(xv(rail_outer().simplify(.05)),FZ0,FZ1,.5)
cov=M(O,'chrome')+M(fl,'chrome');cov=cut(cov,M(I,'steel'),*[M(cyl(3.3,20,FZ0-5,18).translate((a,-b,0)),'chrome') for a,b in COVER_BOLTS],*[M(cyl(17.,40,370,36).translate((s*CAPX,-CAPV,0)),'steel') for s in(1,-1)])
cov=max(cov.simplify(.03).decompose(),key=lambda q:q.volume())
part('valve_cover',cov,'Valve cover','A pressed steel lid that keeps the oil in while the rockers thrash about underneath. It is thin sheet, about 2 mm, because it holds no pressure: its only job is to keep hot oil in and dirt out.',binst(np.eye(4),1,0,640),cut='clip',sys='oil',order=.4)
sp=cext(rect(17,7.5,3.2)+rect(12,10,3.4),0,1.8,.5)-cyl(3.3,5,-1,18)
part('cover_bolt',(M(sp,'chrome')+M(bolt(6.35,15,11.1,4.4,9).translate((0,0,1.75)).simplify(.05),'zinc')),'Cover screw','Only four little screws hold each cover. Over-tightening them is the classic beginner\'s mistake: it bends the rim and starts a leak.',[dict(M=HM[s]@at(a,b,FZ1+.05),explode=ex(s,1,0,690)) for s in(1,-1) for a,b in COVER_BOLTS],order=.38,sys='')
# ---- caps; frame: origin on the pad (u=COVER_TOP), z out
CM=lambda s,front:HM[s]@at(s*CAPX*(1 if front else -1),CAPV,COVER_TOP)
grom=M(rev([(13.2,-5),(16.8,-5),(17.9,-3.8),(17.9,-2.3),(16.6,-2.05),(16.6,.05),(19.5,.05),(20,.6),(20,1.8),(19.4,2.3),(13.2,2.3)],32),'rubber')
part('cap_grommet',grom,'Rubber grommet','Seals and cushions whatever plugs into the hole in the cover.',[dict(M=CM(s,f),explode=ex(s,1,0,675)) for s in(1,-1) for f in(1,0) if (s,f)!=(1,1)],cut='clip',sys='oil',order=.36)
cap=M(rev([(0,2.6),(23,2.6),(24.5,3.6),(24.5,8),(23,9.6),(18,10.6),(0,11.2)],48),'black')+M(rev([(12.6,-9),(16.4,-9),(16.4,2.7),(12.6,2.7)],36),'black')+M(cext(rect(37,9,4.4),8,21,2.,bot=False),'black')
cap=cut(cap,*[M(cyl(1.7,20,-2,10).translate((25.6*np.cos(i*2*pi/24),25.6*np.sin(i*2*pi/24),2)),'black') for i in range(24)])+M(tube(21.5,16.45,2.4,.1,40,.4),'rubber')
part('oil_cap',cap.simplify(.04),'Oil filler cap','Twist it off and pour in fresh oil: about 4.7 litres for this engine. The oil runs down past the pushrods and drips into the pan.',[dict(M=CM(1,1),explode=ex(1,1,0,740))],cut='clip',sys='oil',order=.35)
br=M(rev([(10.2,-12),(12.9,-12),(13.1,-6),(13.1,6),(19,9),(31,9.5),(32,10.5),(32,13),(29.2,14),(29.2,33),(32,34),(32,44),(30,47.5),(22,49.5),(0,50.2),(0,48.2),(21,47.6),(28.8,45.4),(30,43.4),(30,36),(27.4,34.6),(27.4,12.6),(18,11.6),(10.4,8)],52),'chrome')
win=[M(X(ext(rect(4.4,14.6,1.4),20,40),frame((0,0,23.5),(np.cos(a),np.sin(a),0),(-np.sin(a),np.cos(a),0))),'chrome') for a in np.linspace(0,2*pi,18,endpoint=False)]
br=cut(br,*win)+M(tube(27.2,13.5,21.4,12.8,40),'steel')
part('breather',br.simplify(.05),'Breather cap','Lets fresh air into the engine through a pad of steel wool, so that fumes leaking past the pistons can be swept out before they turn the oil to sludge.',[dict(M=CM(-1,1),explode=ex(-1,1,0,740))],cut='clip',sys='oil air',order=.35)
pcv=M(rev([(4,-16),(10,-16),(12.9,-12),(13.1,-6),(13.1,4),(14.6,5),(14.6,8),(11.5,9.5),(10.5,22),(7,25),(7,30),(4.6,30),(4.6,24),(8,21),(8,-8),(4,-12)],32),'steel')+M(pipe(spline([(0,0,29.5),(0,0,37),(4,0,43),(12,0,46),(30,0,46)],18),6.2,16,3.6),'black')+M(tube(8,6.1,3.5,48,20).rotate((0,0,0)).translate((0,0,-48))*1 if False else T(along_x(tube(7.3,6.1,3,0,18)),24,0,46),'black')
pint=M(rev([(0,-9.5),(3.6,-9.5),(6.4,-7),(6.4,-5.6),(2.6,-4),(1.6,14),(0,16)],20),'brass')+M(coil(5.4,.6,17,5,8,16,z=-5.4),'spring')
FR=lambda M_:M_@np.array([[0,-1,0,0],[1,0,0,0],[0,0,1,0],[0,0,0,1.]])
part('pcv_valve',pcv,'PCV valve','Sucks the engine\'s own fumes back into the intake to be burnt instead of released. From 1961 this small valve was the first widely fitted car pollution control.',[dict(M=FR(FR(FR(CM(-1,0)))),explode=ex(-1,1,0,740))],cut='clip',sys='oil air',order=.35)
part('pcv_pintle',pint,'PCV pintle and spring','A sliding pin that chokes the flow at idle, when suction is strongest, and opens up when the engine works harder.',[dict(M=CM(-1,0),explode=ex(-1,1,0,710))],cut='keep',sys='oil air',order=.355)
part('cover_plug',M(rev([(0,-7),(12.9,-7),(13.05,-5),(13.05,2.4),(17.5,2.45),(18.2,3.2),(17.6,5.4),(12,6.6),(9,5.6),(0,5.4)],32),'rubber'),'Cover plug','Both covers are the same pressing, so the hole that is not needed on this side gets a rubber plug.',[dict(M=CM(1,0),explode=ex(1,1,0,710))],cut='clip',order=.36)
save('top_covers')
