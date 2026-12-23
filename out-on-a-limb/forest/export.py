from paths import FILM, WORK, PAGE
import sys, numpy as np, json, base64, re
S=FILM+'/src/'; G=FILM+'/build/geo/'; T=FILM+'/build/tex/'; sys.path.insert(0,S)
from scipy.ndimage import gaussian_filter
R=[]
def put(name,a,kind='pos',**x):
    a=np.asarray(a,float)
    if kind=='pos':                                              # 16-bit per component inside the bounding box
        lo,hi=a.reshape(-1,a.shape[-1]).min(0),a.reshape(-1,a.shape[-1]).max(0); s=np.maximum(hi-lo,1e-9); q=np.round((a-lo)/s*65535).astype('<u2'); r=dict(n=name,t='u16',c=a.shape[-1],o=[round(float(v),6) for v in lo],s=[float('%.7g'%v) for v in s/65535])
    elif kind=='dir': q=np.round(np.clip(a,-1,1)*127).astype('i1'); r=dict(n=name,t='i8',c=a.shape[-1],o=0,s=1/127)
    elif kind=='unit': q=np.round(np.clip(a,0,1)*255).astype('u1'); r=dict(n=name,t='u8',c=1 if a.ndim<2 else a.shape[-1],o=0,s=1/255)
    elif kind=='byte': q=a.astype('u1'); r=dict(n=name,t='u8',c=1,o=0,s=1)
    elif kind=='idx': q=a.astype('<u4' if a.max()>65535 else '<u2'); r=dict(n=name,t='u32' if a.max()>65535 else 'u16',c=1,o=0,s=1)
    r.update(x); r['b']=base64.b64encode(q.tobytes()).decode(); R.append(r)
def vnorm(v,f):
    t=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]) if f.shape[1]==4 else f; n=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); N=np.zeros_like(v)
    for k in range(3): np.add.at(N,t[:,k],n)
    _,i=np.unique(np.round(v,5),axis=0,return_inverse=True); i=i.ravel(); A=np.zeros((i.max()+1,3)); np.add.at(A,i,N); N=A[i]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def tri(f): return (np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]],1).reshape(-1,3) if f.shape[1]==4 else f)
def compact(v,f,*a):
    u=np.unique(f); r=np.zeros(len(v),int); r[u]=np.arange(len(u)); return (v[u],r[f],*[q[u] for q in a])
def mesh(name,m,c=True,uv=True,flip=False):
    v,f,U,C=m['v'].astype(float),m['f'],m['uv'],m['c']; v,f,U,C=compact(v,f,U,C); t=tri(f); t=t[:,::-1] if flip else t
    k=(np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1)>1e-13); t=t[k]
    put(name+'.v',v); put(name+'.n',vnorm(v,t),'dir'); put(name+'.f',t.ravel(),'idx')
    if uv: put(name+'.u',U)
    if c: put(name+'.c',np.clip(C,0,1),'unit')
    print(name,len(v),len(t),flush=True)
def sub(d,k,n,m,sn,sm):                                          # thin out a lathe grid of n rings x m sides and close its seam
    v,u,c=(d[f'{k}_{q}'].reshape(n,m,-1) for q in ('v','uv','c')); i=np.unique(np.r_[np.arange(0,n,sn),n-1]); j=np.arange(0,m,sm); w=lambda a: np.concatenate([a[i][:,j],a[i][:,:1]],1); V,U,C=w(v),w(u),w(c); U[:,-1,0]=u[i][:,0,0]+1; a,b=V.shape[:2]
    from meshlib import grid_faces
    return dict(v=V.reshape(-1,3),f=grid_faces(a,b),uv=U.reshape(-1,2),c=C.reshape(-1))
def src(f,rep,stop):
    s=open(S+f).read(); s=s[:s.index(stop)]
    for a,b in rep: assert a in s,a; s=s.replace(a,b)
    g={'__name__':'x'}; exec(s,g); return g
# ---- hero wood
sys.argv=['x',T,G]
H=src('geo_hero.py',[("BHm = float(BH.mean())","BHm = float(BH.mean()); from scipy.ndimage import gaussian_filter as _g; BH = _g(BH, 14, mode='wrap')"),("1.95, .0078)","1.95, .036)"),(", 135)[1:-1]",", 58)[1:-1]"),("[fine, co])","[fine, co, [2 * np.pi - .75]])"),("7.5, .0026)","7.5, .016)"),("7.5, 15, 500)","7.5, 15, 70)"),("F = grid_faces(n, k, True)","F = grid_faces(n, k)"),
 (".16, 4.75, .0017",".16, 4.75, .011"),("np.linspace(0, 2 * np.pi, 330, endpoint=False)","np.linspace(0, 2 * np.pi, 45)"),("f=grid_faces(len(s), len(a), True)","f=grid_faces(len(s), len(a))"),("np.arange(0, 3.4, .0024); a = np.linspace(0, 2 * np.pi, 180, endpoint=False)","np.arange(0, 3.4, .016); a = np.linspace(0, 2 * np.pi, 33)"),
 ("q = np.linspace(0, 1, 420)","q = np.linspace(0, 1, 84)"),("a = np.linspace(0, 2 * np.pi, 420, endpoint=False)","a = np.linspace(0, 2 * np.pi, 81)"),("N[-14:]","N[-3:]"),("N[300, :, 0]","N[60, :, 0]"),("f=grid_faces(len(q), len(a), True)","f=grid_faces(len(q), len(a))")],"if __name__")
def out(m,c0):                                                    # faces must look away from the wood
    return m
for k,w in (('trunk',0),('limb',45),('land',33),('cavity',81)):
    m=H[k]()
    if w: v=m['v'].reshape(-1,w,3); print(k,'seam gap',np.abs(v[:,0]-v[:,-1]).max()); v[:,-1]=v[:,0]; m['v']=v.reshape(-1,3)
    mesh(k,m)
# ---- trees: leaf placements and branch centre lines
def cap(fn):
    L,W=[],[]; e=dict(v=np.zeros((0,3)),f=np.zeros((0,4),int),uv=np.zeros((0,2)),c=np.zeros(0))
    def pl(t,pos,ax,nr,size,tint,cell=None): n=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12); ax=n(ax); nr=n(nr-ax*(nr*ax).sum(-1,keepdims=True)); L.append((pos,ax,nr,size,tint,cell)); return e
    def tb(P,r,m=8,*a,**k): W.append((np.asarray(P),np.broadcast_to(np.asarray(r,float),(len(P),)),m)); return e
    g=Tr; o=(g['place_leaves'],g['tube']); g['place_leaves'],g['tube']=pl,tb; fn(); g['place_leaves'],g['tube']=o; return [np.concatenate(q) for q in zip(*L)],W
sys.argv=['x',G]; Tr=src('geo_trees.py',[],"for w in WHAT:")
def tree(name,fn):
    (p,a,n,s,t,c),W=cap(fn); o=np.random.default_rng(1).permutation(len(p)); p,a,n,s,t,c=(q[o] for q in (p,a,n,s,t,c)); put(name+'.lp',p); put(name+'.la',a,'dir'); put(name+'.ln',n,'dir'); put(name+'.ls',s/.2,'unit'); put(name+'.lt',t,'unit'); put(name+'.lc',c,'byte')
    W=[w for w in W if w[2]!=3] if name[:3]=='oak' else W
    put(name+'.wp',np.concatenate([w[0] for w in W])); put(name+'.wr',np.concatenate([w[1] for w in W])[:,None]); put(name+'.wn',[len(w[0]) for w in W],'idx'); put(name+'.wm',[w[2] for w in W],'byte'); print(name,len(p),'leaves',len(W),'limbs',sum(len(w[0]) for w in W),flush=True)
J=Tr['JOBS']
for k in ('oakA','oakB','oakC','under','under2','br0','br1','br2'): tree(k,J[k])
for i in range(6): tree(f'spray{i}',lambda i=i: Tr['spray'](60+i,L=.34+.05*(i%4),n2=5+i%3,cells=(0,1,2,3),cw=(.52,.18,.22,.08) if i<4 else (.15,.1,.4,.35)))
# ---- forest floor
d=np.load(G+'shroom.npz')
for k,n,m,a,b in (('bcap',80,128,4,5),('bstem',40,64,4,4),('acap',60,128,3,5),('astem',40,48,2,4),*[(f'mycap{q}',46,72,3,4) for q in range(4)],*[(f'mystem{q}',16,10,3,2) for q in range(4)]): mesh(k,sub(d,k,n,m,a,b))
for k in ('agill','awart'): mesh(k,{q:d[f'{k}_{q}'] for q in ('v','f','uv','c')})
d=np.load(G+'acorn.npz'); mesh('nut',sub(d,'nut',120,128,6,6)); mesh('cup',sub(d,'cup',230,360,4,8)); mesh('stalk',sub(d,'stalk',18,16,3,2))
sys.argv=['x',T,G]; Fl=src('geo_floor.py',[("np.linspace(0, 1, 8), np.linspace(-1, 1, 7)","np.linspace(0, 1, 4), np.linspace(-1, 1, 5)"),("f=grid_faces(8, 7)","f=grid_faces(4, 5)"),("np.full(56","np.full(20"),("s = np.linspace(0, 1, 9); P = np.stack([b[0]","s = np.linspace(0, 1, 4); P = np.stack([b[0]"),("np.linspace(.0009, .0006, 9), 5, 1)","np.linspace(.0009, .0006, 4), 3, 1)"),("save(f'{OUT}/sorrel.npz', **parts)","return parts"),("save(f'{OUT}/twigs.npz', **parts)","return parts"),("tube(P, r, 9, 3)","tube(P[::4], r[::4], 5, 3)"),("int(g.integers(4, 22))","int(g.integers(4, 8))")],"for w in WHAT: globals()")
p=Fl['sorrel'](); [mesh(f'sorrel{q}',p[f'S{q}']) for q in range(4)]; p=Fl['twigs'](); [mesh(f'twig{q}',p[f'W{q}']) for q in range(5)]; [mesh(f'grass{q}',p[f'G{q}']) for q in range(3)]
d=np.load(G+'moss.npz'); g=np.random.default_rng(2)
for q in range(3):
    v=d[f'M{q}_v'].reshape(-1,4,3).astype(float); u=d[f'M{q}_uv'].reshape(-1,4,2); c=d[f'M{q}_c'].reshape(-1,4); w=v[:,0,2]; i=g.choice(len(v),84,False,p=(w+.002)/(w+.002).sum()); v=v[i,:1]+(v[i]-v[i,:1])*2.9; mesh(f'moss{q}',dict(v=v.reshape(-1,3),f=np.arange(84*4).reshape(-1,4),uv=u[i].reshape(-1,2),c=c[i].ravel()))
# ---- placements dumped from the film's own scene
D=json.load(open(WORK+'/dump.json')); A=[]
kind=['oakA','oakB','oakC','under','under2']; rows=[]
for k,(me,M) in D['obj'].items():
    M=np.array(M).reshape(4,4)
    if k.startswith('tr_') and k.endswith('_w'): t=k[3:].split('_')[0].rstrip('+'); s=np.linalg.norm(M[:3,0]); rows.append([kind.index(t),*M[:3,3],s,np.arctan2(M[1,0],M[0,0])])
put('trees',rows)
J2={}
for k,(me,M) in D['obj'].items():
    m=re.match(r'(sp|la|br)(\d+)_w$',k)
    if m: J2[k[:-2]]=[me,M]
    elif k[:2] in ('my','bc','bs','ac','ag','as','aw'): J2[k]=[me,M]
    elif k=='log': J2[k]=[me,M]
R.append(dict(n='placed',j=J2)); print('trees',len(rows),'placed',len(J2))
def scat(name,f,k=None):
    d=np.load(f'{WORK}/scat_{f}.npz'); i=np.arange(len(d['co'])); i=g.permutation(i)[:k] if k else i; put(name+'.p',d['co'][i]); put(name+'.r',d['rot'][i]); put(name+'.s',d['scl'][i][:,:1]); put(name+'.i',d['idx'][i],'byte'); print(name,len(i))
scat('mlimb','moss_limb',3600); scat('mland','moss_land',1100); scat('mtrunk','moss_trunk',2600); scat('hfern','hfern'); scat('ferns','ferns'); scat('sorrel','sorrel'); scat('far','far_l'); scat('faru','faru_l')
n=np.load(G+'nest.npz'); put('hoard',n['M'].reshape(-1,16)); mesh('nest',dict(v=n['m_v'],f=n['m_f'],uv=n['m_uv'],c=n['m_c']))
# ---- the squirrel's forelimb: two finger poses, three bones, combed fur
from pawpose import Paw, flexes
P=Paw(G+'paw.npz',1); I=np.eye(3); w0=P.T[0]; el=P.H[0]; sh=P.T[17]
pose=lambda k: P.pose(w0,I,el,*flexes(k),sh)
a,b=pose('land'),pose('reach'); gr=pose('tuck'); W=np.stack([P.W[:,0],P.W[:,1:17].sum(1),P.W[:,17]],1)
import paw_skin as BD
v,f,near=BD.load(); print('paw skin',v.shape,f.shape)
from scipy.spatial import cKDTree
ix=cKDTree(P.V).query(v)[1]; dl=a[0][ix]; put('paw.v',dl); put('paw.d',b[0][ix]-dl); put('paw.g',gr[0][ix]-dl); put('paw.n',vnorm(dl,f),'dir'); put('paw.f',f.ravel(),'idx'); put('paw.w',W[ix],'unit')
cv=[q[1] for q in (a,b,gr)]; n_=26; k_=14; i=(np.arange(4*n_*k_).reshape(4,n_,k_)[:,::3][:,:,::2]); s=i.shape; C=i.ravel(); from meshlib import grid_faces; F=np.concatenate([grid_faces(s[1],s[2],True)+q*s[1]*s[2] for q in range(4)]); put('claw.v',cv[0][C]); put('claw.d',cv[1][C]-cv[0][C]); put('claw.g',cv[2][C]-cv[0][C]); put('claw.n',vnorm(cv[0][C],F),'dir'); put('claw.f',tri(F).ravel(),'idx'); put('claw.c',P.CC[C],'unit')
g=np.random.default_rng(4); nh=len(P.ti); pr=np.where(P.hx>.004,.35,1.); h=g.choice(nh,21000,False,p=pr/pr.sum()); ha,hb,hg=a[2][h],b[2][h],gr[2][h]; bw=np.where((P.hx[h]>-.002)[:,None],[0,1,0],np.where((P.hx[h]<-.050)[:,None],[0,0,1],[1,0,0])); wf=W[P.F[P.ti[h]]].mean(1)
put('fur.p',ha.reshape(-1,3)); put('fur.d',(hb-ha)[:,0]); put('fur.g',(hg-ha)[:,0]); put('fur.w',wf,'unit'); fv=P.F[P.ti[h]]; A0=a[0]; nn=np.cross(A0[fv[:,1]]-A0[fv[:,0]],A0[fv[:,2]]-A0[fv[:,0]]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-15; put('fur.n',nn,'dir')
ss=lambda e0,e1,x:(lambda t:t*t*(3-2*t))(np.clip((x-e0)/(e1-e0),0,1))
hx,hz,hue=P.hx[h],P.hz[h],np.minimum(P.hue[h],1); bl_=P.hue[h]>1.2
ramp=lambda t,st: np.stack([np.interp(t,[q[0] for q in st],[q[1][c] for q in st]) for c in range(3)],1); mix=lambda a,b,t:a*(1-t[:,None])+b*t[:,None]
arm=ramp(hue,[(0,(.026,.0085,.0035)),(.45,(.070,.0205,.0060)),(.8,(.118,.040,.0115)),(1,(.165,.072,.026))]); hand=ramp(hue,[(0,(.017,.0070,.0036)),(.5,(.042,.0145,.0055)),(1,(.105,.042,.0150))]); fin=ramp(hue,[(0,(.013,.0065,.0042)),(.5,(.030,.0125,.0065)),(1,(.070,.032,.0150))]); cream=mix(np.array([[.20,.145,.092]]),np.array([[.40,.31,.215]]),hue)
c=mix(mix(arm,hand,ss(-.020,.002,hx)),fin,ss(.010,.016,hx)); c=mix(c,cream,np.clip((-.22-hz)/.48,0,1)*np.clip(-hx/.006,0,1)); c=np.where(bl_[:,None],[.0095,.006,.0045],c); put('fur.c',np.clip(c/.5,0,1)**.5,'unit')
put('pawjoints',np.stack([w0,el,sh]))
with open(PAGE+'/data/forest.json','w') as f_: f_.write('[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in R)+'\n]\n')
import os; print('MB',os.path.getsize(PAGE+'/data/forest.json')/1e6); 
sz={}
for r in R: k=r['n'].split('.')[0]; sz[k]=sz.get(k,0)+len(r.get('b',''))
print(sorted(((round(v/1e6,2),k) for k,v in sz.items()),reverse=True)[:14])
