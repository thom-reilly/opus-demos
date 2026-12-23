import json,subprocess,numpy as np
SR=48000
def rd(f,ch=2): return np.frombuffer(subprocess.check_output(["ffmpeg","-v","0","-i",f,"-f","f32le","-ar",str(SR),"-ac",str(ch),"-"]),np.float32).reshape(-1,ch).copy()
S=json.load(open("../scene.json"));SH=S["S"];tot=S["total"];N=int(tot*SR)
nar=np.zeros((N,2),np.float32);cues=[]
off={"intro":.8,"hero":6.4}
D=json.load(open("narr.json"))
for n,(a,b) in SH.items():
    v=rd(f"v_{n}.wav",1);o=a+off.get(n,.75);i=int(o*SR);v=v[:N-i];nar[i:i+len(v)]+=v;cues.append((n,o,o+len(v)/SR))
    assert o+len(v)/SR<b+.05,(n,o+len(v)/SR,b)
rms=lambda x:np.sqrt((x**2).mean())
act=np.abs(nar[:,0])>.01;nar*=.115/np.sqrt((nar[act]**2).mean())
m=rd("music.mp3");bar=2.4;sh=18*bar;c=int(168*SR);x=int(2.4*SR);k=int(sh*SR)
w=np.linspace(0,1,x)[:,None]
mu=np.vstack([m[:c],m[c:c+x]*np.cos(w*np.pi/2)+m[c-k:c-k+x]*np.sin(w*np.pi/2),m[c-k+x:]])[:N]
if len(mu)<N: mu=np.vstack([mu,np.zeros((N-len(mu),2),np.float32)])
mu*=.10/rms(mu)
# duck under the voice
env=np.abs(nar[:,0]);h=SR//50;e=env[:N//h*h].reshape(-1,h).max(1)>.02
g=np.ones(len(e));cur=1.
for i in range(len(e)):
    tgt=.40 if e[max(0,i-3):i+20].any() else 1.;cur+=(tgt-cur)*(.10 if tgt<cur else .025);g[i]=cur
G=np.interp(np.arange(N),np.arange(len(g))*h,g)[:,None]
fx=np.zeros((N,2),np.float32)
def bed(f,a,b,level,fade=.8):
    s=rd(f);s*=level/rms(s);i,j=int(a*SR),min(N,int(b*SR));L=j-i;ov=int(1.*SR);o=np.zeros((L+len(s),2),np.float32);p=0;r=np.linspace(0,1,ov)[:,None]
    q=s.copy();q[:ov]*=r;q[-ov:]*=r[::-1]
    while p<L:o[p:p+len(q)]+=q[:len(o)-p];p+=len(q)-ov
    o=o[:L];F=min(int(fade*SR),L//2);o[:F]*=np.linspace(0,1,F)[:,None];o[-F:]*=np.linspace(1,0,F)[:,None];fx[i:j]+=o
bed("site.mp3",SH["site"][0],SH["dig"][0]+1,.012);bed("excav.mp3",SH["dig"][0],SH["dig"][1],.030);bed("site.mp3",SH["footings"][0],SH["rough"][0],.018)
fr=lambda s,a,b:(SH[s][0]+(SH[s][1]-SH[s][0])*a,SH[s][0]+(SH[s][1]-SH[s][0])*b)
for s,a,b in(("footings",.4,.76),("fwalls",.38,.74),("slab",.6,1.)):bed("concrete.mp3",*fr(s,a,b),.026)
bed("excav.mp3",*SH["backfill"],.028);bed("site.mp3",SH["rough"][0],SH["interior"][0],.012);bed("site.mp3",*SH["interior"],.006);bed("evening.mp3",SH["grounds"][0],tot,.012,2.)
bed("evening.mp3",0,SH["intro"][1],.010)
mix=nar+mu*G+fx*(.55+.45*G);t=np.arange(N)/SR;mix*=(np.clip(t/.6,0,1)*np.clip((tot-t)/2.2,0,1))[:,None]
mix.astype(np.float32).tofile("mix.f32")
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","2","-i","mix.f32","-af","loudnorm=I=-15:TP=-1.2:LRA=9","-ar","48000","-c:a","aac","-b:a","256k","mix.m4a"],check=True)
json.dump(cues,open("cues.json","w"));print(tot,cues[-1])
