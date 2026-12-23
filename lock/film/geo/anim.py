# The film: one unbroken shot, 24 fps. Every moving part comes from track.bin, the simulation's own output. Only camera and time are directed.
import sys; from rig import *
FPS=24; NS=6; TR=np.fromfile(here+'/track.bin',np.float32).reshape(-1,16); HZ=2000.; EV=json.load(open(here+'/events.json'))
sets=[e for e in EV if e['k']=='ledge']; op=[e for e in EV if e['k']=='open'][0]['t']; S0=.25
def ss(x,a=0.,b=1.): x=np.clip((x-a)/(b-a),0,1); return x*x*x*(x*(6*x-15)+10)
# time map: real time, except one click and the opening
_dt=1/2400.; _f=[];_s=[]; f=0.;s=0.; T2=sets[1]['t']; f2=fo=None
while f<16:
    a=np.exp(-((s-T2-.006)/.030)**2*1.) if s<T2+.006 else np.exp(-((s-T2-.006)/.035)**2); b=ss(s,op-.10,op-.07)*(1-ss(s,op+.04,op+.4)); c=ss(s,op-.02,op-.002)*(1-ss(s,op+.022,op+.05))
    r=1/(1+19*a)*1/(1+4*b+15*c); r*= ss(f,-.1,.4)
    if f2 is None and s>T2: f2=f
    if fo is None and s>op: fo=f
    _f.append(f);_s.append(s); s+=r*_dt; f+=_dt
_f=np.array(_f);_s=np.array(_s); DUR=fo+4.0; TOT=int(round(DUR*FPS))
def simt(t): return np.interp(t,_f,_s)
def filmt(s): return float(np.interp(s,_s,_f))
def state(t): x=np.clip(simt(t)*HZ,0,len(TR)-1.001); i=int(x); q=x-i; return TR[i]*(1-q)+TR[i+1]*q
KEY=[(0,(-56,-112,33),(22,0,-2),30,1.1),(1.0,(-47,-112,31),(22,0,-2),30,1.1),(2.3,(-2,-74,13),(14,0,1.5),31,.55),(max(2.9,f2-1.4),(6,-54,9),(13,0,3.),32,.4),(f2-.25,(11.6,-31,8.5),(12.9,0,5.3),29,.20),(f2+.45,(14.0,-29,8.2),(12.9,0,5.3),28,.18),(f2+1.7,(9,-57,9),(13.2,0,2.4),32,.4),(fo-.7,(13,-60,9),(14.5,0,2.2),32,.45),(fo+.15,(18,-92,13),(23,0,.5),32,.7),(fo+1.5,(25,-134,20),(33,0,-2.5),32,1.0),(DUR,(38,-128,16),(34.5,0,-2.5),32,1.0)]
_K=np.array([[k[0],*k[1],*k[2],k[3],k[4]] for k in KEY]); from scipy.interpolate import PchipInterpolator; _P=PchipInterpolator(_K[:,0],_K[:,1:]) 
def cam(t):
    # smooth the spline a little so that no key is felt
    w=np.array([1,3,6,7,6,3,1.]); v=(np.array([_P(np.clip(t+d,0,DUR)) for d in np.linspace(-.3,.3,7)])*w[:,None]).sum(0)/w.sum(); foc=np.array([v[3],-1.2,v[5]]) if v[7]<.8 else np.array([v[3],-3,0]); return look(v[:3],v[3:6],v[6],v[7],foc=foc)
def front(t): e=ss(t,1.0,2.15); e=e**1.4; return T(-14*e,-16*np.sqrt(e)*1.0-30*e,130*e) if e<.999 else None
W3=np.array([1,.965,.92]); C3=np.array([.78,.89,1.]); A3=np.array([1,.80,.60])
def lights(t):
    tg=(20,0,0); g=.72+.28*ss(t,0,1.2); a=.10*np.sin(t*.35); return [box_((-10+60*a,-95,95),tg,46,30,W3*7*g,.7),box_((100,-70,20),tg,8,45,C3*8,.5),box_((-85,-30,15+40*a),tg,9,45,A3*7,.5),box_((20,10,110),tg,60,16,W3*5*g,.7),box_((20,-190,14),(20,0,0),110,60,W3*(.55+.35*ss(t,1.,2.4)),1.),box_((20,120,115),(20,170,20),90,14,np.array([.7,.85,1.])*14,.8)]
def make(f,ns=NS):
    cs=[];st=[]
    for k in range(ns): t=(f+.5*(k+.5)/ns)/FPS; o=pose(state(t),front(t)); cs.append(cam(t)); st.append(([o[n][:3].ravel() for n in names]+[AWAY[:3].ravel()]*2,0,0))
    return frame(ns,cs,st,lights(f/FPS),(.02,.022,.027))
def write(fn,fs,ns):
    with open(fn,'wb') as h: np.array([1,len(fs),ns,NI],np.uint32).tofile(h); [make(f,ns).tofile(h) for f in fs]
CAPS=[('Opus 5.6 built this lock in code.',.2,1.55),('Every pin and spring is real physics.',1.85,f2-.55),('Click.',f2+.02,f2+.95),('Five clicks and it turns.',f2+1.5,fo-.5),('Now you try to pick it.',fo+1.9,99)]
if __name__=='__main__':
    print('frames',TOT,'dur',round(DUR,2),'click',round(f2,2),'open',round(fo,2))
    json.dump(dict(fps=FPS,n=TOT,dur=DUR,f2=f2,fo=fo,caps=CAPS,ev=[dict(t=filmt(e['t']),k=e['k'],i=e['i'],v=e['v'],r=float((simt(filmt(e['t'])+.004)-simt(filmt(e['t'])-.004))/.008)) for e in EV if filmt(e['t'])<DUR]),open('meta.json','w'))
    if sys.argv[1]=='sheet': fs=[int(x*FPS) for x in map(float,sys.argv[2].split(','))]; write('sheet.bin',fs,2)
    else: write('film_frames.bin',range(TOT),NS)
