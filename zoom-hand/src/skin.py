# Draws the skin relief: ridges like a fingerprint everywhere on the palm side, palm lines, joint creases. Saves work files in ./work and web files in ../page
import numpy as np,scipy.fft as FT,json,os,time
from scipy.ndimage import gaussian_filter,map_coordinates,zoom
from PIL import Image
from handshape import *
S=12;X0,X1,Y0,Y1=-92.,64.,-24.,200.;W,H=int((X1-X0)*S),int((Y1-Y0)*S);print(W,H)
ys,xs=np.mgrid[0:H,0:W];X=X0+(xs+.5)/S;Y=Y1-(ys+.5)/S
rg=np.random.default_rng(7)
# which way the ridges run: blend of doubled angles
cx=np.zeros((H,W));cy=np.zeros((H,W));wt=np.full((H,W),1e-6)
def put(m,th):
    global cx,cy,wt
    cx+=m*np.cos(2*th);cy+=m*np.sin(2*th);wt+=m
for x,y,a,s in((-20,86,12,16),(3,88,4,14),(24,80,-8,14),(30,55,-32,18),(26,28,-55,18),(20,5,-72,16),(2,60,-20,18),(-2,35,-62,16),(-18,62,-8,16),(-34,60,38,14),(-16,40,-78,14),(-34,34,-108,14),(-24,12,-84,14),(0,8,-84,16)):
    put(np.exp(-((X-x)**2+(Y-y)**2)/(2*s*s))*.3,a*np.pi/180*np.ones_like(X))
import handshape as hs
lines=[];tips={}
def local(P,R,i):  # coordinates along one finger bone, seen from the front
    a=P[i][:2];d=P[i+1][:2]-a;L=np.hypot(*d);d=d/L;n=np.array([d[1],-d[0]]);v=(X-a[0])*d[0]+(Y-a[1])*d[1];u=(X-a[0])*n[0]+(Y-a[1])*n[1];return u,v,L,np.arctan2(n[1],n[0]),a,d,n
allf={**{f:chain(f) for f in hs.F},'thumb':thumb()}
for f,(P,R,r) in allf.items():
    for i in range(0 if f!='thumb' else 1,3):
        u,v,L,th,a,d,n=local(P,R,i);lo=(18 if i==0 and f!='thumb' else 0);end=L+(r[3]+2 if i==2 else 0)
        m=1/(1+np.exp(-(v-lo)/.8))/(1+np.exp((v-end)/.8))/(1+np.exp((abs(u)-r[i]-1.5)/.6))
        if i<2:put(m*40,th+.10*np.sin(v/4+i)-.018*u*(1 if f!='thumb' else 1))
        else:
            z=u+1j*(v-L*.60)
            if f in('index','ring'):cores=[.3+1.5j,-.3-1.6j];dl=[-7.2-8.4j,7.6-7.6j]
            else:s=-1 if f in('thumb','middle') else 1;cores=[0+.4j];dl=[s*6.8-7.6j]
            t=.5*(sum(np.angle((z-q)*1j) for q in cores)-sum(np.angle((z-q)*1j) for q in dl))   # zeros and poles
            put(m*40,t+th);tips[f]=(a+d*L*.60,th)
        if i>0:
            j=[(0.0,.55)] if i==2 else [(-1.5,.5),(1.4,.55)];w=r[i]*.93
            for o,g in j:lines.append(([a+d*(o-.9*(k*k))+n*k*w for k in np.linspace(-1,1,9)],g,.33))
        elif f!='thumb':
            for o,g in((18.5,.6),(21.2,.35)):lines.append(([a+d*(o-1.2*k*k)+n*k*r[0]*.93 for k in np.linspace(-1,1,9)],g,.36))
th=np.arctan2(cy,cx)/2
t0=time.time()
def grow(job):  # one strip of skin, grown from noise by smoothing along the lines
    im,ang=job;N=16;h,w=im.shape;fy=FT.fftfreq(h)[:,None];fx=FT.rfftfreq(w)[None];fr=np.hypot(fx,fy);fa=np.arctan2(-fy,fx);f0=1/(.47*S);ring=np.exp(-((fr-f0)/.030)**2/2);ring[fr<.06]=0;k=((ang/np.pi)%1)*N;lo=np.floor(k).astype(np.int8)%N;f=k-np.floor(k);B=[(ring*np.exp(-(np.angle(np.exp(2j*(fa-b*np.pi/N-np.pi/2)))/2/.20)**2/2)).astype(np.float32) for b in range(N)]
    for it in range(11):
        G=FT.rfft2(im);o=np.zeros_like(im)
        for b in range(N):
            wt=np.where(lo==b,1-f,0)+np.where((lo+1)%N==b,f,0);o+=(wt*FT.irfft2(G*B[b],s=im.shape)).astype(np.float32)
        im=o/(np.sqrt(gaussian_filter(o*o,9))+1e-5);im=np.tanh(im*1.5).astype(np.float32)
    return im
im=rg.standard_normal((H,W)).astype(np.float32);th=th.astype(np.float32);O=128;n=8;c=np.linspace(0,H,n+1).astype(int)
from multiprocessing import Pool
with Pool(4) as p:R_=p.map(grow,[(im[max(0,a-O):b+O],th[max(0,a-O):b+O]) for a,b in zip(c,c[1:])],1)
im=np.vstack([r[a-max(0,a-O):][:b-a] for r,a,b in zip(R_,c,c[1:])])
print('ridges',round(time.time()-t0),'s')
# lines
cr=np.zeros((H,W),np.float32)
def curve(p,n=60):
    p=np.array(p,float);t=np.linspace(0,len(p)-1,n);i=np.minimum(t.astype(int),len(p)-2);f=(t-i)[:,None];q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);a,b,c,d=q[i],q[i+1],q[i+2],q[i+3];return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def stroke(p,g,w,taper=True,wob=.25):
    global cr
    c=curve(p,90);L=np.linalg.norm(np.diff(c,axis=0),axis=1).sum();s=np.linspace(0,1,90);k=rg.normal(0,1,90);k=gaussian_filter(k,5);k2=gaussian_filter(rg.normal(0,1,90),3);nr=np.gradient(c,axis=0);nr=np.stack([-nr[:,1],nr[:,0]],1);nr/=np.linalg.norm(nr,axis=1)[:,None]+1e-9;c=c+nr*(k*wob*4)[:,None]
    x0,y0=c.min(0)-3;x1,y1=c.max(0)+3;i0,i1=max(0,int((x0-X0)*S)),min(W,int((x1-X0)*S));j0,j1=max(0,int((Y1-y1)*S)),min(H,int((Y1-y0)*S))
    if i1<=i0 or j1<=j0:return
    XX,YY=X[j0:j1,i0:i1],Y[j0:j1,i0:i1];best=np.full(XX.shape,99.);val=np.zeros(XX.shape)
    for a,b,sa,ka in zip(c[:-1],c[1:],s,k2):
        d=b-a;t=np.clip(((XX-a[0])*d[0]+(YY-a[1])*d[1])/(d@d+1e-9),0,1);q=np.hypot(XX-a[0]-t*d[0],YY-a[1]-t*d[1]);amp=(min(1,4*sa,4*(1-sa))**.7 if taper else 1)*(1+.5*ka);m=q<best;best[m]=q[m];val[m]=amp
    ww=w*(.6+.4*val);cr[j0:j1,i0:i1]=np.maximum(cr[j0:j1,i0:i1],g*val*(.72*np.exp(-(best/ww)**2)+.28*np.exp(-(best/(ww*3.2))**2)))
for p,g,w in lines:stroke(p,g,w,wob=.12)
big=[([(40,69),(28,74),(12,76),(-2,82),(-10,91),(-13,99)],1.,.55),([(-40,74),(-26,71),(-8,65),(10,56),(26,44)],.95,.5),([(-40,76),(-25,69),(-12,55),(-6,38),(-6,20),(-12,4)],1.,.6),
 ([(4,14),(2,34),(3,52),(4,70)],.4,.35),([(24,18),(27,34),(30,52)],.25,.3),([(-27,2.5),(-10,-.5),(8,-.5),(27,2)],.8,.5),([(-27,-6),(-8,-8.5),(10,-8.5),(27,-6)],.5,.45),([(-12,102),(0,96.5),(14,96),(24,97)],.32,.35),([(42,79),(34,78)],.5,.35)]
for p,g,w in big:stroke(p,g,w)
P,R,r=allf['thumb']
for i in range(170): # small wrinkles
    x,y=rg.uniform(-46,40),rg.uniform(-14,100);a=rg.choice([-.2,1.35,.7,-.9])+rg.normal(0,.3);L=rg.uniform(4,15);d=np.array([np.cos(a),np.sin(a)])*L/2;b=np.array([-d[1],d[0]])*rg.normal(0,.12);c=np.array([x,y]);stroke([c-d,c+b,c+d],rg.uniform(.07,.22),rg.uniform(.16,.28))
for f,(P,R,r) in allf.items():
    for i in range(3):
        a=P[i][:2];d=P[i+1][:2]-a;n=np.array([d[1],-d[0]])/np.hypot(*d)
        for k in range(9):
            v=rg.uniform(.45 if i==0 else .05,.95 if i<2 else .35);u=rg.uniform(-.6,.6)*r[i];c=a+d*v+n*u;e=n*rg.uniform(2,5)+d*rg.normal(0,.05);stroke([c-e,c,c+e],rg.uniform(.06,.2),rg.uniform(.15,.24))
os.makedirs('work',exist_ok=True)
amp=np.clip(1-cr*1.6,0,1);__import__('os').makedirs('work',exist_ok=True);np.savez('work/skin.npz',ridge=im,cr=cr,tip=np.array(tips['index'][0]))
Image.fromarray(np.clip(127.5+110*im*amp,0,255).astype(np.uint8)).save('../page/ridges.webp',quality=52,method=6)
Image.fromarray(np.clip(255*cr,0,255).astype(np.uint8)).resize((W//2,H//2),Image.LANCZOS).save('../page/lines.webp',quality=70,method=6)
print([os.path.getsize('../page/'+f) for f in('ridges.webp','lines.webp')],tips['index'],round(time.time()-t0),'s')
a=int((tips['index'][0][0]-X0)*S);b=int((Y1-tips['index'][0][1])*S);v=np.clip(127+110*im*amp-200*cr,0,255).astype(np.uint8)
Image.fromarray(np.hstack([np.array(Image.fromarray(v).resize((W//2,H//2)).crop((0,0,936,1200))),np.array(Image.fromarray(v[b-150:b+150,a-110:a+110]).resize((880,1200),3))])).save('work/skin.png')
