# The film: 24 fps, 180-degree shutter. Every angle comes from sim/full.bin; only cameras and lights are directed here.
import sys; from rig import *
FPS=24; NS=8; S=Sim('../sim/full.bin'); T0=16.6186
def ss(x,a=0.,b=1.): x=np.clip((x-a)/(b-a),0,1); return x*x*x*(x*(6*x-15)+10)
def lerp(a,b,t): return np.array(a,float)*(1-t)+np.array(b,float)*t
def spl(ks,u): # Catmull-Rom through (u,value) keys
    U=[k[0] for k in ks]; V=[np.array(k[1],float) for k in ks]; i=int(np.clip(np.searchsorted(U,u,'right')-1,0,len(U)-2)); h=U[i+1]-U[i]; t=np.clip((u-U[i])/h,0,1)
    def tan(j):
        if j==0: return (V[1]-V[0])/(U[1]-U[0])*.0
        if j==len(U)-1: return (V[-1]-V[-2])/(U[-1]-U[-2])*.0
        return (V[j+1]-V[j-1])/(U[j+1]-U[j-1])
    m0,m1=tan(i)*h,tan(i+1)*h; return (2*t**3-3*t*t+1)*V[i]+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*V[i+1]+(t**3-t*t)*m1
p3=lambda p,z,dx=0,dy=0:np.array([p[0]+dx,p[1]+dy,z])
W3=np.array([1,.965,.92]); C3=np.array([.78,.89,1.]); A3=np.array([1,.80,.60])
def rotz(p,a): c,s=np.cos(a),np.sin(a); return np.array([p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]])
def rigA(k=1.,rim=1.,a=0.,tgt=(0,0,0)):
    return [box_(rotz((-30,-18,58),a),tgt,22,16,W3*7.5*k,.5),box_(rotz((55,28,24),a),tgt,5,30,C3*11*rim,.35),box_(rotz((-50,42,20),a),tgt,4,26,A3*8*rim,.35),box_(rotz((8,75,42),a),tgt,30,9,np.ones(3)*6*k,.5)]
def hold(t): return dict(hide=('crystal',))
# each shot: (seconds, sim-time map, camera(u), lights(u), hidden parts, exposure)
def s1(u): 
    tg=lerp(p3(W,2.6,.7,-.5),p3(W,2.7,.1,.1),ss(u)); a=lerp(-1.02,-.62,ss(u,-.2,1.2)); cam=p3(W,lerp(8.2,10.4,u),7.9*np.cos(a),7.9*np.sin(a)); return look(cam,tg,21,.17,foc=p3(W,2.85,1.5*np.cos(a),1.5*np.sin(a)))
def l1(u):
    a=-1.5+2.3*u; g=ss(u,.0,.35); return [box_((40*np.sin(a),20,38),p3(W,2),4.5,24,W3*15*g,.5,roll=.3),box_((-46,30,16),p3(W,2),3,22,C3*9*ss(u,.25,.7),.4),box_((14,70,40),p3(W,2),26,7,W3*4.5*ss(u,.35,.9),.5)]
def s2(u):
    cam=spl([(0,(13.0,-20.0,13.5)),(.5,(6.5,-23.5,11.5)),(1,(-3.5,-23.0,13.5))],u); return look(cam,spl([(0,(5.0,-9.0,1.8)),(1,(-1.8,-9.0,1.8))],u),29,.20,foc=spl([(0,(7.4,-11.6,2.9)),(1,(-2,-13.6,2.9))],u))
def l2(u): a=.55*np.sin(2.1*(3+u*6))*(1-u)+.9*u; return rigA(1.,1.1,a)
def s3(u):
    cam=spl([(0,(-20.5,-7.5,9.0)),(.5,(-17.5,-8.5,8.6)),(1,(-12.0,-5.6,9.6))],u); tg=spl([(0,(-10.2,.4,2.2)),(.5,(-8.6,1.4,2.0)),(1,p3(B,1.8,-.4,-.7))],u); return look(cam,tg,25,.20)
def l3(u): return rigA(.9,1.2,-.5+.9*u,(-6,2,0))
def s4(u):
    e=ss(u,-.12,1.0); e=(e-ss(0,-.12,1.))/(1-ss(0,-.12,1.)); end=np.array((E[0]+.4,E[1]-7.1,5.9)); tg=lerp((5.0,-1.5,1.9),p3(E,1.05,-1.2,-.1),e); cam=lerp((8.2,-12.6,8.6),end,e)
    return look(cam,tg,lerp(27,22,e),lerp(.18,.11,e))
def l4(u): return rigA(.9,1.1,.3-.5*u,(4,-3,0))
EC=p3(PAL,1.0,.80,-.22)
def s5(u):
    cam=spl([(0,(E[0]+.4,E[1]-7.1,5.9)),(.45,(E[0]-.6,E[1]-6.0,5.0)),(1,(E[0]-1.6,E[1]-5.8,5.1))],u); return look(cam,lerp(p3(E,1.05,-1.2,-.1),EC,ss(u,0,.35)),spl([(0,22),(.45,18.5),(1,19.5)],u),.085)
def l5(u): return rigA(.95,1.3,-.2+.25*u,(1.5,-5,0))
def s6(u):
    a=-1.05+.62*u; cam=np.array([W[0]+9.6*np.cos(a),W[1]+9.6*np.sin(a),11.8-1.6*u]); return look(cam,p3(W,2.6,.1,.1),25,.20,foc=p3(W,2.8,1.3*np.cos(a),1.3*np.sin(a)))
def l6(u): return rigA(1.,1.2,.2-.5*u,p3(W,2))
def s7(u):
    e=ss(u,-.10,.94); a=-1.50+.0*u; th=lerp(-.75,-1.28,e); R_=np.exp(lerp(np.log(13.5),np.log(95),e)); el=lerp(.70,.80,ss(u)); tg=lerp(p3(W,2.6,.2,.2),(0.8,-1.0,0),ss(u,0,.6)); cam=np.array(tg)+R_*np.array([np.cos(el)*np.cos(th),np.cos(el)*np.sin(th),np.sin(el)]); return look(cam,tg,lerp(25,26,e),float(np.exp(lerp(np.log(.24),np.log(.9),e))))
def l7(u):
    g=ss(u,.2,.75); return [box_(rotz((-36,-10,66),.1),(0,0,0),24,15,W3*10,.6),box_((66,26,30),(0,0,0),9,34,C3*10,.8),box_((-62,48,26),(0,0,0),9,32,A3*8,.9),box_((6,105,46),(0,0,0),46,11,np.array([.93,.97,1.])*8,.6),box_((0,-60,95),(0,0,0),40,18,W3*3.*g,.7)]
def m1(u): return .8+u*1.5
def m2(u): return 3.45+u*5.6
def m3(u): return 10.2+u*3.6
def m4(u): return 14.1+u*2.40
# slow motion: hold just before release, then ramp from 1/14 speed up to real time
_u=np.linspace(0,1,4001); _r=(1/16.)*np.exp(np.log(16.)*ss(_u,.60,1.0)*.72); _r[_u<.08]=1/16.; _c=np.r_[0,np.cumsum((_r[1:]+_r[:-1])/2*np.diff(_u))]
D5=9.0
def m5(u): return T0-.030+np.interp(u,_u,_c)*D5
def m6(u): return 33.0+u*4.
def m7(u): return 37.0+u*9.
END=1.0
SH=[(4.2,m1,s1,l1,('crystal','hour','minute'),1.35),(5.6,m2,s2,l2,('crystal','minute','case','flange','strap'),1.25),(3.6,m3,s3,l3,('crystal','minute','hour','case','flange','strap'),1.3),(3.4,m4,s4,l4,('crystal','minute','hour'),1.35),(D5,m5,s5,l5,('crystal','minute','hour'),1.4),(4.0,m6,s6,l6,('crystal','minute','hour'),1.3),(10.0,m7,s7,l7,(),1.55)]
NF=[int(round(s[0]*FPS)) for s in SH]; TOT=sum(NF)
TAIL=108 # frames for the wireframe/code reveal; the shot 7 camera keeps drifting
def locate(f):
    for i,n in enumerate(NF):
        if f<n: return i,f
        f-=n
    return len(NF)-1,NF[-1]+f
def make(f,ns=NS,shutter=.5):
    i,k=locate(f); d,m,cam,li,hide,ex=SH[i]; n=NF[i]; cs=[];st=[]
    for s in range(ns):
        u=(k+shutter*(s+.5)/ns)/n; uu=min(u,1.+0*u); t=m(u) if i==6 else m(min(u,1)); X_,h,w=pose(S,t)
        for nme in hide: q=names.index(nme); X_[q]=[1,0,0,0,0,1,0,0,0,0,1,-900]
        if i==6 and u>1: c=s7(1.)
        else: c=cam(uu)
        cs.append(c);st.append((X_,h,w))
    env=(.012,.014,.018) if i<6 else (.010,.012,.016)
    return frame(ns,cs,st,li(min(k/n,1.)),env)
def wire(f):
    X_=make(f,1); h=22+137; q=names.index('crystal'); X_[h+q*12:h+q*12+12]=[1,0,0,0,0,1,0,0,0,0,1,-900]; return X_
def simtime(f): i,k=locate(f); u=k/NF[i]; return SH[i][1](u if i==6 else min(u,1))
if __name__=='__main__':
    a=sys.argv; 
    if a[1]=='sheet': fs=[int(x) for x in a[2].split(',')]; write('../out/sheet.bin',[make(f,2) for f in fs],2)
    elif a[1]=='meta':
        import json; F=TOT+TAIL; ph=[S(simtime(f)) for f in range(F)]
        json.dump(dict(nf=NF,tail=TAIL,fps=FPS,exp=[s[5] for s in SH],sim=[float(simtime(f)) for f in np.arange(0,F+.01,.125)],step=.125),open('../out/meta.json','w'))
    elif a[1]=='all':
        import struct
        ns=NS
        with open('../out/film.bin','wb') as fo:
            np.array([1,TOT+TAIL,ns,len(names)+2],np.uint32).tofile(fo)
            for f in range(TOT+TAIL): make(f).tofile(fo)
        with open('../out/wire.bin','wb') as fo:
            np.array([1,TOT+TAIL,1,len(names)+2],np.uint32).tofile(fo); z=np.zeros_like(wire(TOT))
            for f in range(TOT+TAIL): (wire(f) if f>=TOT else z).tofile(fo)
    print('shots',NF,'total',TOT,'+',TAIL,(TOT+TAIL)/FPS,'s')
