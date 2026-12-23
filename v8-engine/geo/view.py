"""Quick look at part files (ray cast on the CPU, a few seconds).
python3 view.py out.png [--files a,b] [--only key,key] [--hide key] [--az 35] [--el 25] [--zoom 1] [--at x,y,z] [--cut nx,ny,nz,d] [--size 1100x800] [--explode 0..1] [--phi 0]
az 0 looks from the front (+X); az 90 looks from the left bank (+Y). cut removes everything where n.p > d and paints sliced solids red."""
import sys,pickle,glob,argparse,numpy as np
from PIL import Image;from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
import kit
a=argparse.ArgumentParser();a.add_argument('out')
for k,d in dict(files='',only='',hide='',az=35.,el=25.,zoom=1.,at='',cut='',size='1100x800',explode=0.,phi=0.).items(): a.add_argument('--'+k,default=d,type=type(d))
a=a.parse_args();COL=dict(iron=(.30,.29,.28),machined=(.62,.62,.62),steel=(.5,.5,.52),darksteel=(.13,.13,.14),chrome=(.85,.86,.88),alu=(.60,.61,.62),alu_mach=(.78,.79,.8),paint=(.75,.19,.05),paint2=(.05,.05,.055),brass=(.85,.66,.3),copper=(.85,.45,.28),bronze=(.65,.45,.25),rubber=(.04,.04,.04),plastic=(.09,.07,.06),black=(.02,.02,.02),ceramic=(.9,.9,.87),gasket=(.32,.24,.18),babbitt=(.6,.6,.58),ground=(.8,.8,.82),spring=(.4,.42,.45),red=(.6,.03,.03),yellow=(.8,.6,.1),zinc=(.75,.66,.42),winding=(.7,.32,.12),paper=(.8,.68,.42),glass=(.7,.8,.85),white=(.85,.85,.85),blued=(.12,.16,.3),jacket=(.25,.5,.75),oilway=(.85,.65,.1),inport=(.55,.68,.6),export=(.35,.2,.13));C=np.array([COL[m] for m in kit.MATS])
P={}
for f in (['out/%s.pkl'%x for x in a.files.split(',')] if a.files else sorted(glob.glob('out/*.pkl'))): P.update(pickle.load(open(f,'rb')))
only=[x for x in a.only.split(',') if x];hide=a.hide.split(',')
try:
    from pose import pose
except Exception: pose=None
V=[];F=[];K=[];MT=[];n=0
for k,p in P.items():
    if (only and not any(k==o or (o.endswith('*') and k.startswith(o[:-1])) for o in only)) or k in hide: continue
    for i,q in enumerate(p['inst']):
        M=np.array(q['M']).reshape(3,4) if not pose or not a.phi else pose(p,q,a.phi);v=p['mesh']['v']@M[:,:3].T+M[:,3];e=np.array(q.get('explode',p['explode']));o=q.get('order',p['order']);v=v+e[:3]*e[3]*np.clip((a.explode*1.35-o)/.35+0*o,0,1) if a.explode else v
        V.append(v);t=p['mesh']['t'].astype(int);F.append((t if np.linalg.det(M[:,:3])>0 else t[:,::-1])+n);MT.append(p['mesh']['m'][p['mesh']['t'][:,0]]);K.append(np.full(len(t),{'clip':0,'whole':1,'keep':2}[p['cut']]));n+=len(v)
V=np.concatenate(V).astype(np.float32);F=np.concatenate(F);K=np.concatenate(K);MT=np.concatenate(MT);print(len(F),'tris; bounds',V.min(0).round(1),V.max(0).round(1))
S=rs.EmbreeScene();TriangleMesh(S,V[F].astype(np.float32));N=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
W,H=map(int,a.size.split('x'));ce=np.array([float(x) for x in a.at.split(',')]) if a.at else (V.min(0)+V.max(0))/2;R=np.linalg.norm(V.max(0)-V.min(0))/2 if not a.at else 330.;R/=a.zoom;az,el=np.radians(a.az),np.radians(a.el);d=np.array([np.cos(el)*np.cos(az),np.cos(el)*np.sin(az),np.sin(el)]);r=np.cross([0,0,1],d);r/=np.linalg.norm(r);u=np.cross(d,r)
SS=2;w,h=W*SS,H*SS;yy,xx=np.mgrid[0:h,0:w];s=2*R/min(w,h);O=(ce+d*3000+((xx.ravel()-w/2+.5)*s)[:,None]*r-((yy.ravel()-h/2+.5)*s)[:,None]*u).astype(np.float32);Dn=-d
def shoot(O,Dv): return S.run(O,np.broadcast_to(Dv,O.shape).astype(np.float32).copy(),query='INTERSECT',output=True)
def hit(O,Dv):
    h=shoot(O,Dv);return h['primID'],h['tfar']
cp=[float(x) for x in a.cut.split(',')] if a.cut else None;pid=np.full(len(O),-1);tt=np.zeros(len(O));act=np.arange(len(O));o=O.copy();cap=np.zeros(len(O),bool)
for it in range(60 if cp else 1):
    p,t=hit(o[act],Dn);g=p>=0
    if not cp: pid[act]=p;tt[act]=t;break
    q=o[act]+t[:,None]*Dn;nn=np.array(cp[:3]);nn/=np.linalg.norm(nn);bad=g&(K[p]!=2)&((q@nn)>cp[3]);ok=g&~bad;pid[act[ok]]=p[ok];cap[act[ok]]=(N[p[ok]]@Dn>0)&(K[p[ok]]==0);act=act[bad]
    if not len(act): break
    o[act]=(q[bad]+Dn*.02)
    pid_ok=0
if cp: 
    tt=np.zeros(len(O));
g=pid>=0;n_=N[pid];n_=np.where((n_@Dn>0)[:,None],-n_,n_);L=np.array([.35,.45,.82]);L=L/np.linalg.norm(L);kl=r*-.5+u*.7+d*.6;kl/=np.linalg.norm(kl);sh=np.clip(n_@kl,0,1);sp=np.clip(n_@((kl+d)/np.linalg.norm(kl+d)),0,1)**40
ao=np.ones(len(O))
if not cp:
    q=O+tt[:,None]*Dn+n_*.05;rng=np.random.default_rng(0);acc=np.zeros(len(O));gi=np.flatnonzero(g)
    for _ in range(6):
        v=rng.normal(size=(len(gi),3));v/=np.linalg.norm(v,axis=1,keepdims=True);v=v+n_[gi]*1.02;v/=np.linalg.norm(v,axis=1,keepdims=True);h_=S.run(q[gi].astype(np.float32),v.astype(np.float32),query='INTERSECT',output=True);acc[gi]+=(h_['primID']<0)|(h_['tfar']>120)
    ao=acc/6
c=C[MT[pid]]*(.25+.9*sh)[:,None]*(.35+.65*ao)[:,None]+.35*sp[:,None]*ao[:,None];c[cap]=np.array([.72,.09,.06]);c[~g]=(.93,.93,.92);im=(np.clip(c,0,1)**(1/1.8)*255).reshape(h,w,3).astype(np.uint8);Image.fromarray(im).resize((W,H),Image.LANCZOS).save(a.out);print('saved',a.out)
