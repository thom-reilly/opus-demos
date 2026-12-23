"""Centre lines of everything that flows through the top end -> out/flows_top.json"""
from top_lib import *
from top_exhaust_paths import P1,P2,OC,OD,OUTL
def W(s,P): P=np.asarray(P,float);return P@HM[s][:3,:3].T+HM[s][:3,3]
def rs(P,step=9.):
    P=np.asarray(P,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];n=max(3,int(d[-1]/step)+1);t=np.linspace(0,d[-1],n);return np.stack([np.interp(t,d,P[:,i]) for i in range(3)],1)
R=lambda P:np.round(P,1).tolist()
def cyl_of(s,x,kind): return min([c for c in range(1,9) if side(c)==s],key=lambda c:abs(loc(s,c,kind)-x))
mix=[];mc=[];ex_=[];ec=[]
for s in(1,-1):
    for i in range(4):
        xi,xe,xc=XI[i],XE[i],XC[i];c=cyl_of(s,xi,'I');assert c==cyl_of(s,xe,'E')
        p=intake_path(xi,40)[::-1,:3];o=np.array([-(ct*0+(-st)*0),0,0])
        # leaves the bowl round the open valve on the cylinder-centre side, then curls down the bore
        q=[(xi+(xc-xi)*.5,-3.,240.),(xc-(xc-xi)*.05,4.,231.),(xc+(xc-xi)*.6,6,219.),(xc,20,208.),(xc-(xc-xi)*.5,4,196.)]
        mix.append(R(W(s,rs(spline(np.r_[p[:-3:3],q],70)))));mc.append(c)
        e=exhaust_path(xe,30)[:,:3];r=[(a,b,u) for a,b,u in(P1 if abs(xe)>100 else P2)];r=[(np.sign(xe)*a,b,u) for a,b,u in r]
        q=[(xc-(xe-xc)*.5,8,200.),(xc,-6,214.),(xc+(xe-xc)*.4,-2,228.),(xe-(xe-xc)*.25,4,238.)]
        t=np.array([OC+OD*k for k in(8,30,50,58)]);full=np.r_[q,e[3::3],np.array(r[1:-1]),t];ex_.append(R(W(s,rs(spline(full,110)))));ec.append(c)
        # finish through the downpipe, straight down then rearward
        end=np.array(ex_[-1][-1]);ex_[-1]+=R(np.array([end+[-a,0,-b] for a,b in((0,14),(0,34),(6,58),(24,82),(50,99))]))
# water: shortest roomy way through the real jacket, from every deck hole to the front crossover
import trimesh;from skimage.graph import MCP_Geometric;from scipy.ndimage import distance_transform_edt,gaussian_filter1d
jz=np.load('out/_jacket.npz');jm=trimesh.Trimesh(jz['v'],jz['t'],process=False);h=3.
ax_=[np.arange(-224,225,h),np.arange(-106,82,h),np.arange(232,300,h)];G3=np.stack(np.meshgrid(*ax_,indexing='ij'),-1);ins=jm.contains(G3.reshape(-1,3)).reshape(G3.shape[:3])
dt=distance_transform_edt(np.pad(ins,1))[1:-1,1:-1,1:-1]*h;cost=np.where(ins,1+40/(dt+1)**2,-1)
def near(p): I=np.argwhere(ins);return tuple(I[np.argmin(np.linalg.norm(G3[ins]-np.asarray(p),axis=1))])
cool=[];route={}
for f in(1,-1):
    mcp=MCP_Geometric(cost);mcp.find_costs([near((f*213,-98,272))])
    for hx,hv in COOLH: route[f,hx,hv]=np.array([G3[q] for q in mcp.traceback(near((hx,-hv,245.)))])[::-1]
for s in(1,-1):
    for hx,hv in COOLH:
        p=route[s,hx,hv];p=np.r_[[(hx,-hv,225.),(hx,-hv,232.),(hx,-hv,239.)],p[1:],[(s*213,-101,272.),(s*213,-107,272.)]];q=gaussian_filter1d(p,1.6,axis=0,mode='nearest');q[0]=p[0];q[-1]=p[-1];cool.append(R(W(s,rs(q,10.))))
head=(lambda m:trimesh.Trimesh(*[a for a in [np.unique(np.round(m['v'],4),axis=0),np.unique(np.round(m['v'],4),axis=0,return_inverse=True)[1].reshape(-1)[m['t'].astype(int)]]],process=False))(__import__('pickle').load(open('out/top_head.pkl','rb'))['head']['mesh'])
def lift(P):
    """raise points of a head-local path out of the casting (oil lies on the floor, not in it)"""
    P=np.array(P,float)
    for _ in range(40):
        b=head.contains(P-[0,0,1.2]);
        if not b.any(): break
        P[b,2]+=.8
    return P
oil=[];oc=[]
for c in range(1,9):
    for k in 'EI':
        s=side(c);x0=loc(s,c,k);M_=pr_loc(x0);S_=stud_loc(x0)
        up=[(M_@np.array([0,0,z,1]))[:3] for z in np.linspace(-4,PUSH_LEN+4,14)]
        L=lambda y,z:(rocker_M(c,k)@np.array([0,y,z,1.]))[:3]
        a=W(s,up);b=np.array([L(22,6),L(12,5),L(6,3),L(-8,1),L(-20,3),L(-33,4),L(-41,2)])
        V=lambda r,z:(valve_loc(x0)@np.array([0,r,z,1.]))[:3]
        dx=171*np.sign(x0) if abs(x0)>110 else None
        if dx is not None: d=[V(19,112),V(19,80),V(17,64),(x0+(dx-x0)*.5,-30,295),(dx,-62,297),(dx,-81.5,296),(dx,-81.5,262),(dx,-81.5,228),(dx,-80,200)]
        else: d=[V(19,112),V(19,80),V(17,64),(x0+np.sign(x0)*5,-32,297),(x0+3,-60,299),(x0+6,-90,300),(x0+4,-101,295),(x0+3.5,-97,262),(x0+3.5,-93.,228),(x0,-88,195)]
        tl=lift(rs(spline(np.array(d,float),60),7.));oil.append(R(np.r_[rs(np.r_[a,b]),W(s,tl)]));oc.append(c)
json.dump(dict(mix_ports=dict(kind='mix',label='Air and fuel into the cylinder',paths=mix,c=mc,r=9.),
 exhaust_ports=dict(kind='exhaust',label='Burnt gas out',paths=ex_,c=ec,r=10.),
 coolant_heads=dict(kind='coolant',label='Water through the cylinder heads',paths=cool,r=4.5),
 oil_top=dict(kind='oil',label='Oil up the pushrods and over the rockers',paths=oil,c=oc,r=1.6)),open('out/flows_top.json','w'))
print('flows',len(mix),len(ex_),len(cool),len(oil))
