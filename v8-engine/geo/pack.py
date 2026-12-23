"""Joins every owner's parts into page/engine.json (index) + page/engine-model.json (gzipped mesh, base64 in lines)."""
import pickle,glob,json,gzip,base64,sys,os,numpy as np
import layout as L
P={}
for f in sorted(f for f in glob.glob('out/*.pkl') if '/_' not in f):
    d=pickle.load(open(f,'rb'))
    for k in d:
        if k in P: print('DUPLICATE key',k,f)
        P[k if k not in P else k+'_'+os.path.basename(f)[:-4]]=d[k]
pos=[];nrm=[];mat=[];idx=[];parts=[];v0=i0=0;stat=np.zeros(3,int)
import fast_simplification as fsi
from kit import creased
from scipy.spatial import cKDTree
def pts(v,t,n,rng):
    A=v[t];c=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]);r=np.linalg.norm(c,axis=1);f=rng.choice(len(t),n,p=r/r.sum());u=rng.random((n,2));z=u.sum(1)>1;u[z]=1-u[z];return A[f,0]+u[:,:1]*(A[f,1]-A[f,0])+u[:,1:]*(A[f,2]-A[f,0]),f
def tridist(p,a,b,c):
    """distance from points to triangles, one each"""
    ab=b-a;ac=c-a;n=np.cross(ab,ac);nn=np.maximum((n*n).sum(-1),1e-18);w=p-a;v=(np.cross(w,ac)*n).sum(-1)/nn;u=(np.cross(ab,w)*n).sum(-1)/nn;inn=(u>=0)&(v>=0)&(u+v<=1);d=np.abs((w*n).sum(-1))/np.sqrt(nn);e=1e9
    for q,r in((a,b),(b,c),(c,a)):
        k=r-q;s=np.clip(((p-q)*k).sum(-1)/np.maximum((k*k).sum(-1),1e-18),0,1);e=np.minimum(e,np.linalg.norm(p-q-k*s[...,None],axis=-1))
    return np.where(inn,d,e)
def off(p,v,t,rng):
    q,f=pts(v,t,max(4000,min(40000,len(t)*6)),rng);cen=v[t].mean(1);T=cKDTree(np.r_[q,cen]);f=np.r_[f,np.arange(len(t))];j=f[T.query(p,k=10)[1]];A=v[t[j]];return tridist(p[:,None],A[:,:,0],A[:,:,1],A[:,:,2]).min(1)
def lods(m,tols):
    """the same part with fewer triangles, never further than tol mm from the real one"""
    rng=np.random.default_rng(1);v,i=np.unique(np.round(m['v'],4),axis=0,return_inverse=True);t=i.ravel()[m['t'].astype(np.int64)];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    p=np.r_[pts(v,t,6000,rng)[0],v[rng.permutation(len(v))[:6000]]]
    V=m['v'][m['t'].astype(np.int64)].astype(float);w=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4],[8,1,1],[1,8,1],[1,1,8]],float);w/=w.sum(1,keepdims=True)
    n=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];P=np.einsum('kj,ijd->ikd',w,V).reshape(-1,3);N=np.repeat(n,7,0);M=np.repeat(m['m'][m['t'][:,0].astype(np.int64)],7);KT=cKDTree(np.c_[P,N*2]);out=[]
    for tol in tols:
        lo,hi,best=.04,1.,None
        for _ in range(6):
            k=(lo*hi)**.5;a,b=fsi.simplify(v.astype(np.float32),t.astype(np.uint32),1-k,agg=5);b=b.astype(np.int64);a=a.astype(np.float64)
            if len(b)<8: lo=k;continue
            e=max(np.percentile(off(p,a,b,rng),99.7),np.percentile(off(np.r_[pts(a,b,2500,rng)[0],a[:2500]],v,t,rng),99.7))
            if e<=tol: hi=k;best=(a,b)
            else: lo=k
        if best is None or len(best[1])>.8*len(m['t']): out.append(None);continue
        a,b=best;q=a[b];qn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);qn/=np.maximum(np.linalg.norm(qn,axis=1),1e-12)[:,None];_,j=KT.query(np.c_[q.mean(1),qn*2]);out.append(creased(a,b,M[j],42.))
    return out
def order(t,nv):
    """vertex order by first use, so indices compress well"""
    f=t.ravel();_,first=np.unique(f,return_index=True);o=f[np.sort(first)];r=np.empty(nv,np.int64);r[:]=-1;r[o]=np.arange(len(o));return o,r[t]
def put(m,lo=None,s=None):
    global v0,i0,stat
    o,t=order(m['t'].astype(np.int64),len(m['v']));v=m['v'][o];n=m['n'][o];mt=m['m'][o]
    if lo is None: lo=v.min(0);s=np.maximum(v.max(0)-lo,1e-5)
    u=np.clip(np.round((v-lo)/s*65535),0,65535);w=u/65535*s;fn=np.cross(w[t[:,1]]-w[t[:,0]],w[t[:,2]]-w[t[:,0]]);bad=(fn*n[t].astype(float).sum(1)).sum(1)<0;A=np.linalg.norm(fn,axis=1);E=np.max([np.linalg.norm(w[t[:,i]]-w[t[:,i-1]],axis=1) for i in range(3)],0);fx=bad&(A/np.maximum(E,1e-9)<.06);t[fx]=t[fx][:,[0,2,1]];t=t[A>1e-7];stat+=[fx.sum(),(A<=1e-7).sum(),(bad&~fx).sum()]
    pos.append(u.astype('<u2'));nrm.append(n);mat.append(mt);idx.append(t.ravel().astype('<u4'));ar=np.bincount(mt[t[:,0]],weights=A[A>1e-7],minlength=40);r=(v0,i0,int(t.size),lo,s,ar);v0+=len(v);i0+=t.size;return r
from multiprocessing import Pool
def _j(k): return k,lods(P[k]['mesh'],(.35,1.1))
with Pool(4) as po: LOD=dict(po.imap_unordered(_j,sorted([k for k,p in P.items() if len(p['mesh']['t'])>=200],key=lambda k:-len(P[k]['mesh']['t']))))
for i in (0,1): print('level',i+1,'drawn',sum((len(LOD[k][i]['t']) if k in LOD and LOD[k][i] is not None else len(p['mesh']['t']))*len(p['inst']) for k,p in P.items()))
for k,p in P.items():
    m=p['mesh'];a0,b0,n0,lo,s,ar=put(m);c=lo+s/2;al=int(ar[5]+ar[6]>.5*ar[[0,1,2,3,5,6,7,8,22]].sum());nt=n0//3
    q=dict(k=k,al=al,v0=a0,i0=b0,n=n0,lo=[round(float(x),4) for x in lo],s=[round(float(x),4) for x in s],label=p['label'],info=p['info'],anim=p['anim'],cut=['clip','whole','keep'].index(p['cut']),sys=p['sys'],ex=[round(x,4) for x in p['explode']],ord=p['order'],tags=p['tags'],vol=round(p.get('vol',0)/1000,2),inst=p['inst'])
    if nt>=200:
        for name,l in zip(('mid','far'),LOD[k]):
            if l is not None: q[name]=list(put(l,lo,s)[:3])
    parts.append(q)
I=np.concatenate(idx).astype(np.int64);d=np.diff(I,prepend=0).astype('<i4')
planes=lambda a:a.T.copy()
# byte planes compress better than interleaved values
def split(a): b=np.frombuffer(a.tobytes(),np.uint8).reshape(-1,a.dtype.itemsize);return b.T.tobytes()
q=np.concatenate(pos).astype(np.int32);dq=np.diff(q,axis=0,prepend=0);dq=(dq&0xffff).astype('<u2')
data=[('pos',split(planes(dq))),('nrm',planes(np.concatenate(nrm)).tobytes()),('mat',np.concatenate(mat).tobytes()),('idx',split(d))]
out=b'';dr={}
for k,b in data: dr[k]=[len(out),len(b)];out+=b
flows={}
for f in sorted(glob.glob('out/flows_*.json')): flows.update(json.load(open(f)))
for f in flows.values(): f['paths']=[[[round(float(c),1) for c in p] for p in q] for q in f['paths'] if len(q)>1]
K={k:(float(getattr(L,k)) if np.isscalar(getattr(L,k)) else np.asarray(getattr(L,k)).tolist()) for k in 'BORE STROKE CR ROD PITCH BANK_OFF COMP_H DECK CAM_Z VALVE_TILT VALVE_U VALVE_V VALVE_LEN RK_V RK_P LIFT_U0 LIFT_V PUSH_LEN SPRING_SEAT SPRING_H CHAIN_X CHAIN_P SPR_CR SPR_CAM RING_T MAIN_X THROW_X THROW_A FIRE'.split()};K.update(PIVOT=L.PIVOT.tolist(),CUP=L.CUP.tolist(),SEAT=L.SEAT.tolist(),DIST=L.DIST,STARTER=L.STARTER,PLUG={k:float(v) for k,v in L.PLUG.items()},plug_x=[float(L.plug_x(c)) for c in range(1,9)])
json.dump(dict(nv=v0,ni=i0,dir=dr,parts=parts,flows=flows,K=K),open('../page/engine.json','w'),separators=(',',':'))
z=gzip.compress(out,9);b=base64.b64encode(z).decode();json.dump([b[i:i+40000] for i in range(0,len(b),40000)],open('../page/engine-model.json','w'),indent=0)
print('meshes',len(parts),'copies',sum(len(p['inst']) for p in parts),'unique tris',i0//3,'drawn',sum(p['n']//3*len(p['inst']) for p in parts),'MB',round(len(b)/1e6,2),'index MB',round(os.path.getsize('../page/engine.json')/1e6,2))
print('slivers turned, empty dropped, other odd ones',stat)
