# The shape of the hand as one formula, in millimeters. Palm faces +z, fingers up, thumb on the left (your own left palm).
import numpy as np
def rot(ax,a):
    c,s=np.cos(a),np.sin(a);x,y,z=ax;return np.array([[c+x*x*(1-c),x*y*(1-c)-z*s,x*z*(1-c)+y*s],[y*x*(1-c)+z*s,c+y*y*(1-c),y*z*(1-c)-x*s],[z*x*(1-c)-y*s,z*y*(1-c)+x*s,c+z*z*(1-c)]])
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def cap(p,a,b,r1,r2):
    ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t)
def ell(p,c,r,R=None):
    q=p-c
    if R is not None:q=q@R   # columns of R are the ellipsoid's own axes
    r=np.array(r,float);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
D=np.pi/180
# name: knuckle, sideways lean, bends toward you at the three joints, bone lengths, radii at knuckle / joint 1 / joint 2 / tip
F={'index':((-27,90,-1),7,(9,13,7),(44,25,17.5),(10.4,10.0,8.9,7.6)),
   'middle':((-7,95,0),1,(7,15,9),(48,29,18.5),(10.8,10.3,9.1,7.8)),
   'ring':((13,90,-1),-6,(9,19,11),(44,28,18.5),(10.2,9.7,8.6,7.4)),
   'little':((31,79,-3),-15,(12,21,12),(34,20,17),(9.2,8.6,7.6,6.6))}
def chain(f):
    k,lean,bend,L,r=F[f];R=rot((0,0,1),lean*D);p=[np.array(k,float)];fr=[];
    for b,l in zip(bend,L):R=R@rot((1,0,0),b*D);fr.append(R);p.append(p[-1]+R@np.array([0,l,0]))
    return p,fr,r
def thumb():
    R=rot((0,0,1),42*D)@rot((1,0,0),20*D)@rot((0,1,0),38*D);p=[np.array([-20,21,2.])];fr=[]
    for (lean,b),l in zip(((0,0),(-16,6),(-5,6)),(50,35,25)):R=R@rot((0,0,1),lean*D)@rot((1,0,0),b*D);fr.append(R);p.append(p[-1]+R@np.array([0,l,0]))
    return p,fr,(14,12.2,11.4,9.4)
def finger(p,P,fr,r,first=0,kn=1.0):
    d=None
    for i in range(first,3):
        a,b=P[i],P[i+1];e=cap(p,a,b,r[i],r[i+1]);d=e if d is None else smin(d,e,4)
    for i in range(first,3): # soft pads on the palm side, waisted at the joints
        L=np.linalg.norm(P[i+1]-P[i]);m=P[i]+fr[i]@np.array([0,L*(.52 if i<2 else .60),0]);rr=(r[i]+r[i+1])/2
        d=smin(d,ell(p,m+fr[i]@np.array([0,0,rr*(.22 if i<2 else .16)]),(rr*.95,L*(.56 if i<2 else .80),rr*(.90 if i<2 else .95)),fr[i]),6)
    for i in range(1,3): # knuckle width
        d=smin(d,ell(p,P[i]+fr[i]@np.array([0,0,-1.2]),(r[i]*1.03*kn,r[i]*1.0*kn,r[i]*.95*kn),fr[i]),5)
    return d
def sdf(p):
    d=None
    for (x,y,z),r0,r1,x0 in (((-25,84,-3),11.5,11.5,-13),((-7,89,-2),12,12,-5),((12,84,-3),11.5,11.5,5),((28,74,-4),11,10.5,14)):
        e=cap(p,np.array([x0,4,-3.]),np.array([x,y,z],float),r0+2.5,r1);d=e if d is None else smin(d,e,11)
    P,fr,r=thumb();Rt=fr[0]
    d=smin(d,ell(p,np.array([-25,37,8.]),(16.5,31,14.5),rot((0,0,1),24*D)),12)          # ball of the thumb
    d=smin(d,ell(p,np.array([23,36,5.]),(14.5,34,13.5),rot((0,0,1),-5*D)),12)           # heel of the hand
    for x,y in((-17,84),(3,87),(22,80)):d=smin(d,ell(p,np.array([x,y,5.5]),(10,10.5,8.8)),8) # pads under the fingers
    d=smin(d,ell(p,np.array([-31,66,-1.]),(9,22,10),rot((0,0,1),20*D)),12)
    th=finger(p,P,fr,r,0,.95);d=smin(d,th,13)
    y=p[...,1];k=np.clip((8-y)/150,0,1);wob=28.6-2.6*np.exp(-((y+22)/26.)**2)+13*k*k  # the arm: an oval tube, narrowest just under the wrist
    q=p-np.array([0,0,-3.5]);rr=np.sqrt(q[...,0]**2+(q[...,2]*1.36)**2);arm=np.maximum(rr-wob,(y-(2))*1.0);arm=np.where(y>2,np.sqrt(np.maximum(rr-wob+9,0)**2+(y-2+9).clip(0)**2)-9,rr-wob)/1.15
    d=smin(d,arm,17)
    fs=None
    for f in F:
        P,fr,r=chain(f);e=finger(p,P,fr,r);fs=e if fs is None else smin(fs,e,3.2)
    d=smin(d,fs,8.5)
    return d
