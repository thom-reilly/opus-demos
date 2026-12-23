"""Slim black display stand holding the block at its two engine mount pads. Modelled in world axes."""
from access_util import *
MP=jload('out/block_points.json')['engine_mount'];X0,Z0,Y0=MP['x'],MP['z'],MP['y'];FLOOR=-330.
YB,ZB=Y0+31.,Z0-14.       # pivot bolt of the mount
YR=186.;ZR=FLOOR+29.      # floor rails
def rc(pts,r,n=5):
    """polyline with rounded corners"""
    P=[np.array(p,float) for p in pts];o=[P[0]]
    for a,b,c in zip(P,P[1:],P[2:]):
        u=(a-b)/np.linalg.norm(a-b);w=(c-b)/np.linalg.norm(c-b);h=np.arccos(np.clip(u@w,-1,1));t=r/np.tan(h/2);m=(u+w)/np.linalg.norm(u+w);C=b+m*r/np.sin(h/2);p0,p1=b+u*t-C,b+w*t-C;an=np.arccos(np.clip(p0@p1/r/r,-1,1))
        for f in np.linspace(0,1,n): o.append(C+(np.sin((1-f)*an)*p0+np.sin(f*an)*p1)/np.sin(an))
    return np.array(o+[P[-1]])
half=[(X0,YB,ZB-13),(X0,YB+2,ZB-70),(X0,YR-4,-215),(X0,YR-4,ZR),(X0,0,ZR)]
path=np.array([np.array(p,float) for p in half]);left=path[:-1];right=left[::-1]*[1,-1,1]
hoop=pipe(rc(np.r_[left,right],46),13.,16)
rails=[pipe([(-178,s*(YR+0),ZR),(-60,s*YR,ZR),(120,s*YR,ZR),(262,s*YR,ZR)],13.,16) for s in(1,-1)]
caps=[T(MF.sphere(13,16),x,s*YR,ZR) for x in(-178,262) for s in(1,-1)]
br=[pipe([(X0+d,s*YR,ZR),(X0+d*.5,s*(YR-5),(ZR-190)/2),(X0,s*(YR-9),-190)],6.,10) for d in(125,-125) for s in(1,-1)]
eye=[Ry(cyl(16.,30,-15,36),pi/2).translate((X0,s*YB,ZB)) for s in(1,-1)]
hole=[Ry(cyl(12.1,40,-20,36),pi/2).translate((X0,s*YB,ZB)) for s in(1,-1)]
pads=[ccyl(17,6,ZR-15.5,1,28).translate((x,s*YR,0)) for x in(-160,244) for s in(1,-1)]
st=M(cut(union(hoop,rails,caps,br,eye,pads),hole),'paint2')
K=dict(sys='structure',explode=(0,0,-1,0),order=1.)
part('stand_frame',st,'Engine stand','A display stand made of bent steel tube. An engine like this weighs about 250 kilos, as much as three adults, and hangs from just two points, the same two used in a car.',**K)
part('stand_foot',M(rev([(0,FLOOR),(18,FLOOR),(20,FLOOR+2),(19,ZR-15.6),(0,ZR-15.6)],28),'rubber'),'Rubber foot','Stops the stand sliding and marking the floor.',inst=[dict(M=move(x,s*YR,0)) for x in(-160,244) for s in(1,-1)],**K)
# mount bracket: plate on the block with two ears (drawn for the left side, turned half a turn for the right)
B=MP['bolts'];tri=CS.batch_hull([circle(12,x,z,24) for x,z in B])
pf=X(cext(tri,0,7,1.),np.array([[1,0,0,X0],[0,0,1,Y0+.2],[0,1,0,Z0],[0,0,0,1.]]) if 0 else np.eye(4))
def mount(sg):
    F=frame((X0,sg*(Y0+.2),Z0),(0,sg,0),(1,0,0));ys=F[2,1]          # local z outward, x = world x, y = +-z
    t=CS.batch_hull([circle(12,x,z*ys,24) for x,z in B]);p=cext(t,0,7,1.)
    c=(YB-Y0-.2);zz=(ZB-Z0)*ys
    for s in(1,-1): p=p+T(Ry(ext(CS.batch_hull([rect(5,34,1,-3,zz*.6),circle(13,-c,zz,28)]),-2.6,2.6),pi/2),s*19.5,0,0)
    p=cut(p,[T(cyl(5.3,20,-5,20),x,z*ys,0) for x,z in B],Ry(cyl(6.2,60,-30,24),pi/2).translate((0,zz,c)));return p,F
p,F=mount(1);part('stand_mount',M(p,'paint2'),'Engine mount bracket','Bolts to the side of the block, exactly where the car would hold it. A V8 twists hard against its mounts every time you press the pedal.',inst=[dict(M=F),dict(M=np.diag([-1.,-1,1,1])@move(-2*X0,0,0)@F)],**K)
part('stand_mount_bolt',bolt(10,12.6,hh=6.5,washer=9.6,thread=14),'Mount bolt','Three per side, into thick bosses cast on the block.',inst=[dict(M=frame((X0+x,s*(Y0+7.3),Z0+z),(0,s,0),(1,0,0))) for s in(1,-1) for x,z in B],**K)
bu=M(tube(12.,8.4,32,-16,24,.8),'rubber')+M(tube(8.4,6.25,33.,-16.5,20,.4),'steel')
part('stand_bushing',bu,'Rubber bushing','A ring of rubber between engine and stand. In a car it keeps the engine\'s shaking out of your seat.',inst=[dict(M=frame((X0,s*YB,ZB),(1,0,0),(0,1,0))) for s in(1,-1)],**K)
pb=T(bolt(12,52,hh=7,washer=11.5,thread=4),0,0,22.3)+T(nut(12.2,8,18),0,0,-30.4)+M(cyl(5.9,9,-31,16),'darksteel')
part('stand_pivot_bolt',pb,'Mount through bolt','One long bolt on each side carries half the weight of the engine.',inst=[dict(M=frame((X0,s*YB,ZB),(1,0,0),(0,1,0))) for s in(1,-1)],**K)
# ---- flows of all the access parts, joined
fl={}
for f in('pump','starter'): fl.update(jload(f'out/_access_{f}_flow.json'))
ay,az=ALT['y'],ALT['z']
o=[[288,55.9*np.cos(.6),55.9*np.sin(.6)],[262,55.9*np.cos(.6),55.9*np.sin(.6)],[250.2,52*np.cos(.95),52*np.sin(.95)],[245,46*np.cos(.95),46*np.sin(.95)],[241.8,46*np.cos(1.6),46*np.sin(1.6)],[241.8,46*np.cos(2.2),46*np.sin(2.2)],[240,-44,26],[230,-44,26],[222,-44,26]]
fl['electric_charge']=dict(kind='electric',label='Charging current: stator winding, diode, battery terminal',paths=[[[a,ay+b,az+c] for a,b,c in o]],r=1.8)
for f in fl.values():
    q=[]
    for p in f['paths']:
        p=np.array(p,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];k=np.r_[True,np.diff(d)>.5];d,p=d[k],p[k];n=max(4,int(d[-1]/7));t=np.linspace(0,d[-1],n);q.append([[round(float(np.interp(u,d,p[:,i])),2) for i in range(3)] for u in t])
    f['paths']=q
json.dump(fl,open('out/flows_access.json','w'))
normex();save('access_stand')
