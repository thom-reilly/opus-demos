import base64,sys,os,struct,json,gzip,pickle,subprocess
import numpy as np
os.chdir('geo'); sys.path.insert(0,'.'); sys.argv=['x']; from rig import *; S=Sim('../../../film/sim/full.bin')
from PIL import Image
f=open('scene.bin','rb');_,vo,to,n=struct.unpack('<4I',f.read(16));V=np.fromfile(f,'<f4',vo*6).reshape(-1,6);I=np.fromfile(f,'<u4',to*3).reshape(-1,3);M=np.fromfile(f,'<u4',to);T=np.fromfile(f,'<u4',n*4).reshape(-1,4); os.chdir('..')
P=[]
for k,t in enumerate([20.1,21.33,23.7,26.9,31.2,44.4]):
    X,_,_=pose(S,t); X=X[:n]; r=names.index('rotor'); X[r]=mat((0,0),k*pi/3); P.append(np.array(X,np.float32))
sk=[1 if m in('crystal','minute','hour','drops') else 0 for m in names]
with open('poses.bin','wb') as o: np.uint32(len(P)).tofile(o); np.concatenate([p.ravel() for p in P]).tofile(o); np.array(sk,np.uint32).tofile(o)
subprocess.check_call(['./bake']); A=np.fromfile('ao.bin',np.float32); ao=A[:vo]; pl=A[vo:vo+512*512].reshape(512,512); st=A[vo+512*512:].reshape(512,512)
for a,nm in((pl,'plate'),(st,'stone')): Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save('ao_'+nm+'.png')
matv=np.zeros(vo,np.uint8); parts=[]; blobP=[];blobN=[];blobI=[]; io=0
for nm,(v0,t0,nv,nt) in zip(names,T):
    i=I[t0:t0+nt]; matv[v0:v0+nv][i.ravel()]=np.repeat(M[t0:t0+nt],3); v=V[v0:v0+nv]; lo,hi=v[:,:3].min(0),v[:,:3].max(0); s=np.maximum(hi-lo,1e-6)
    q=np.round((v[:,:3]-lo)/s*65535).astype('<u2'); nn=np.round(np.clip(v[:,3:],-1,1)*127).astype(np.int8); blobP.append(q);blobN.append(nn);blobI.append(i.astype('<u4').ravel())
    parts.append(dict(n=nm,v0=int(v0),i0=int(t0*3),c=int(nt*3),lo=[round(float(x),5) for x in lo],s=[round(float(x),5) for x in s]))
hs,ms=pickle.load(open('geo/spr.pkl','rb')); H,h0,hd=hs; Mn,m0,md=ms; print(H.shape,Mn.shape,h0,hd,m0,md)
H=H[::2,::1]; H=H[:,np.linspace(0,H.shape[1]-1,700).round().astype(int)]; Mn=Mn[:,np.linspace(0,Mn.shape[1]-1,1200).round().astype(int)]
sp=[]
data=[('pos',np.concatenate(blobP).T.copy()),('nrm',np.concatenate(blobN).T.copy()),('mat',matv),('ao',np.clip(ao*255,0,255).astype(np.uint8)),('idx',np.concatenate(blobI)),('hs',H.astype('<f4')),('ms',Mn.astype('<f4')),('plate',(np.clip(pl,0,1)*255).astype(np.uint8)),('stone',(np.clip(st,0,1)*255).astype(np.uint8))]
# delta-code indices for gzip
idx=data[4][1].astype(np.int64); d=np.diff(idx,prepend=0).astype('<i4'); data[4]=('idx',d)
out=b'';dir_={}
for k,a in data: 
    while len(out)%4: out+=b'\0'
    dir_[k]=[len(out),a.nbytes]; out+=a.tobytes()
from layout import *
geo=dict(parts=parts,nv=int(vo),nt=int(to),dir=dir_,pts={k:[float(x) for x in globals()[k]] for k in('O','B','T','F','E','PAL','W','X','U','V1','V2','MW')},ck=[float(x) for x in CK],cka=[float(x) for x in CKA],ha=[float(x) for x in HA_[1:]],esc=ESC_DIR,the0=float(S.d[0][2]),hs=[*H.shape[:2],float(h0),float(hd*2)],ms=[*Mn.shape[:2],float(m0),float(md)],init=json.load(open('init.json')))
json.dump(geo,open('../page/watch.json','w'),separators=(',',':')); z=gzip.compress(out,9); json.dump([base64.b64encode(z).decode()[i:i+40000] for i in range(0,(len(z)+2)//3*4,40000)],open('../page/watch-model.json','w'),indent=0); print('raw',len(out),'gz',len(z))
