from paths import FILM, WORK, PAGE
import numpy as np, cv2, OpenEXR, sys
sys.path.insert(0,FILM+'/src'); import leafshape as LS
O=WORK+'/'; D=PAGE+'/img/'; T=FILM+'/build/tex/'
def ex(n):
    r={}
    for p in OpenEXR.File(O+n+'.exr').parts:
        for k,c in p.channels.items(): r[(p.name(),k)]=np.asarray(c.pixels,np.float32)
    return r
def find(r,s):
    if s=='Normal': return np.dstack([[v for k,v in r.items() if s in k[0] and k[1].endswith(c)][0] for c in 'XYZ'])
    for k,v in r.items():
        if s in k[0]: return v
srgb=lambda x: np.where(x<=.0031308,x*12.92,1.055*np.clip(x,1e-6,None)**(1/2.4)-.055)
def save(n,rgb,q=82): cv2.imwrite(D+n,(np.clip(rgb,0,1)[...,[2,1,0]+([3] if rgb.shape[-1]==4 else [])]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
for n in ('litter','moss'):
    r=ex(n); print(n,sorted({k[0] for k in r}))
    a=find(r,'Diffuse Color')[...,:3]; tr=find(r,'Transmission Color'); 
    if tr is not None: a=a+tr[...,:3]
    nr=find(r,'Normal')[...,:3]; ao=find(r,'Ambient Occlusion'); ao=ao[...,0] if ao is not None and ao.ndim>2 else ao
    nr=np.where(nr[...,2:]<0,-nr,nr); nr/=np.linalg.norm(nr,axis=-1,keepdims=True)+1e-6
    print('albedo mean',a.reshape(-1,3).mean(0),'ao',None if ao is None else (ao.min(),ao.mean()))
    aa=ao if ao is not None else 1+0*a[...,0]; aa=np.clip(aa,0,1); 
    save(n+'.webp',np.dstack([srgb(a)*1.0]),80); save(n+'_n.webp',np.dstack([nr[...,0]*.5+.5,nr[...,1]*.5+.5,aa]),84)
r=ex('fern'); a=find(r,'Diffuse Color')[...,:3]+(find(r,'Transmission Color')[...,:3]); al=find(r,'Combined'); print('fern',al.shape); al=al[...,3]
m=al>.05; a=np.where(m[...,None],a/np.maximum(al[...,None],.05),0); k=cv2.GaussianBlur(m.astype(np.float32),(0,0),6); b=cv2.GaussianBlur(a*m[...,None],(0,0),6)/np.maximum(k,1e-4)[...,None]; mean=a[al>.9].mean(0); b=np.where(k[...,None]>1e-3,b,mean); a=np.where(m[...,None],a,b)
save('fern.webp',np.dstack([srgb(a),np.clip(al*1.25,0,1)]),82)
# leaf atlas with real silhouettes in alpha
c=cv2.imread(T+'leaf_col.png'); H,W=c.shape[:2]; m=np.zeros((H,W),np.uint8); t=np.linspace(0,1,500)
for i in range(8):
    p=np.concatenate([np.stack(LS.planform(t,np.ones_like(t),i),1),np.stack(LS.planform(t[::-1],-np.ones_like(t),i),1)]); u,v=LS.atlas_uv(p[:,0],p[:,1],i); cv2.fillPoly(m,[np.int32(np.stack([u*W,(1-v)*H],1)*16)],255,cv2.LINE_AA,4)
    u,v=LS.atlas_uv(np.array([-.13,.05]),np.zeros(2),i); q=np.int32(np.stack([u*W,(1-v)*H],1)); cv2.line(m,tuple(map(int,q[0])),tuple(map(int,q[1])),255,12,cv2.LINE_AA)
cv2.imwrite(D+'leaf.webp',np.dstack([c,m]),[cv2.IMWRITE_WEBP_QUALITY,78])
# bark
c=cv2.imread(T+'bark_col.png'); mv=cv2.imread(T+'bark_micro_v.png',0).astype(np.float32)/255; mv=np.tile(cv2.resize(mv,(256,256),interpolation=cv2.INTER_AREA),(16,8)); lin=(c/255.)**2.2*(mv*2)[...,None]; cv2.imwrite(D+'bark.webp',(np.clip(lin,0,1)**(1/2.2)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,74])
h=cv2.imread(T+'bark_full.png',-1).astype(np.float32)/65535*.0466; mh=cv2.imread(T+'bark_micro_h.png',-1).astype(np.float32)/65535*.0016; h=h+np.tile(cv2.resize(mh,(256,256),interpolation=cv2.INTER_AREA),(16,8))
px=.95/2048; gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px); gy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px); k=.62; n=np.dstack([-gx*k,gy*k,np.ones_like(h)]); n/=np.linalg.norm(n,axis=-1,keepdims=True); hh=(h-h.min())/(h.max()-h.min())
cav=np.clip(.5+(h-cv2.GaussianBlur(h,(0,0),40))/.03,0,1)
save('bark_n.webp',np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,cav]),76)
