from kit import *
import mapbox_earcut as ec
def yz(s,x0): 
    """drawn in the (y,z) plane, extruded along +X"""
    return s.transform(np.array([[0,0,1,x0],[1,0,0,0],[0,1,0,0]],float))
def resample(P,ds):
    P=np.asarray(P,float);Q=np.r_[P,P[:1]];L=np.linalg.norm(np.diff(Q,axis=0),axis=1);s=np.r_[0,np.cumsum(L)];n=max(8,int(s[-1]/ds));t=np.linspace(0,s[-1],n,endpoint=False);return np.c_[np.interp(t,s,Q[:,0]),np.interp(t,s,Q[:,1])]
def normals(P):
    e=np.roll(P,-1,0)-np.roll(P,1,0);n=np.c_[e[:,1],-e[:,0]];return n/np.linalg.norm(n,axis=1,keepdims=True)
def dish(P,prof,ds=5.,axis='x',shape=None):
    """pressed-sheet shape: outline P (counter-clockwise) drawn in by `inset` at each height; flat ends. axis 'x': P is (y,z), height along X. axis 'z': P is (x,y). shape(points,h)->points optional warp"""
    P=resample(orient(P),ds);N=normals(P);n=len(P);V=[];F=[];j=np.arange(n);k=(j+1)%n
    if prof[-1][1]<prof[0][1]: prof=prof[::-1]
    for d,h in prof: V.append(np.c_[P-N*d,np.full(n,h)])
    for i in range(len(prof)-1): o=i*n;F+=[np.c_[o+j,o+k,o+n+k],np.c_[o+j,o+n+k,o+n+j]]
    for i,f in((0,-1),(len(prof)-1,1)):
        q=V[i][:,:2];t=np.asarray(m3.triangulate([q],-1.,True)).reshape(-1,3).astype(int);a=q[t];ar=(a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,1,1]-a[:,0,1])*(a[:,2,0]-a[:,0,0]);t=t if ar.sum()*f>0 else t[:,::-1];F.append(t+i*n)
    V=np.concatenate(V);V=shape(V) if shape else V
    s=from_mesh(V,np.concatenate(F));assert not s.is_empty(),s.status()
    return yz(s,0) if axis=='x' else s
