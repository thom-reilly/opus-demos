# usage: mkroute.py route.txt dots.bin route.js : keeps the path until the last useful drop, then flies home to the pole
import sys,math,numpy as np
v=np.array(open(sys.argv[1]).read().split(),float).reshape(-1,3);b=open(sys.argv[2],'rb').read();n=250000
lo=np.frombuffer(b[:2*n],'<u2')/65535*360-180;la=90-np.frombuffer(b[2*n:4*n],'<u2')/65535*180;r=np.radians
P=np.stack([np.cos(r(la))*np.cos(r(lo)),np.cos(r(la))*np.sin(r(lo)),np.sin(r(la))],1);L=np.where(lo<-169,lo+360,lo);c=(-.0145-np.sin(r(la))*math.sin(r(-23.42)))/(np.cos(r(la))*math.cos(r(-23.42)));h=np.degrees(np.arccos(np.clip(c,-1,1)))/15
o=(np.maximum(12+h,20.3)-L/15-7)*5;e=(np.minimum(36-h,29.7)-L/15-7)*5;done=np.zeros(n,bool);last=0
for i in range(len(v)):
    t=i/2;m=(P@v[i]>math.cos(r(7.5)))&(t>o)&(t<e)&~done;done|=m
    if m.sum()>40:last=i
    if i%20==0:print(t,'%.0f,%.0f'%(math.degrees(math.asin(v[i][2])),math.degrees(math.atan2(v[i][1],v[i][0]))),'%.1f%%'%(done.mean()*100),end=' | ')
last+=2;print('\nlast drop',last/2,done.mean());N=len(v);p=v[last].copy();hd=v[last]-v[last-1];hd-=p*(hd@p);hd/=np.linalg.norm(hd);out=[*v[:last+1]]
K=10;rem=(N-1-last)*K
def sim(sp):
    q,g=p.copy(),hd.copy();o=[]
    for i in range(rem):
        T=np.array([1e-6,0,1.]);T=T-q*(T@q);T/=np.linalg.norm(T)+1e-9;x=np.cross(g,T)@q;a=math.atan2(x,g@T);a=max(-.045,min(.045,a));g=g*math.cos(a)+np.cross(q,g)*math.sin(a);q2=q*math.cos(sp)+g*math.sin(sp);g=g*math.cos(sp)-q*math.sin(sp);q=q2
        if (i+1)%K==0:o.append(q.copy())
        if q[2]>.99985:return o,i
    return o,rem
lo_,hi=.0002,.02
for _ in range(40):
    m=(lo_+hi)/2;_,k=sim(m)
    if k<rem-1:hi=m
    else:lo_=m
o_,_=sim(lo_);out+=o_;print('home speed deg/s',math.degrees(lo_)*K*2,'end lat',math.degrees(math.asin(out[-1][2])));out=out[:N]
f=lambda x:('%.4f'%x).replace('0.','.',1) if abs(x)<1 else '%.4f'%x
open(sys.argv[3],'w').write("'use strict';\n/* Santa's route: x, y, z on the globe every half second of play. Found by build/route.c and build/mkroute.py */\nconst ROUTE=["+','.join(f(x) for q in out for x in q)+"];\n")
