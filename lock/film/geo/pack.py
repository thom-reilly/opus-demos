import base64,gzip,json,struct,subprocess,sys
from rig import *
nm=json.load(open('names_web.json')); f=open('web.bin','rb'); _,vo,to,n=struct.unpack('<4I',f.read(16)); V=np.fromfile(f,'<f4',vo*6).reshape(-1,6);I=np.fromfile(f,'<u4',to*3).reshape(-1,3);M=np.fromfile(f,'<u4',to);T_=np.fromfile(f,'<u4',n*4).reshape(-1,4)
drop=(1.5,.75,1.95,1.1,1.7); s=[0,0,-7,-2.4,0,0]+[-d for d in drop]*2; o=pose(s,np.eye(4)); L=[]; own=set()
for k,m in o.items():
    if k=='stone': continue
    b='keypin' if k[:3]=='key' else k[:-1] if k[:-1] in('spring','driver') else k
    if b=='keypin': m=T(X0+P*int(k[3]),0,SEAT)
    first=b not in own and k[-1] in '2kryemgFl01' or k in('key2','spring2','driver2'); first=(b not in own) and (k[-1]=='2' or b==k)
    if first: own.add(b)
    L.append(struct.pack('<3i12f',nm.index(b),int(k in('bodyF','plugF')),int(first),*m[:3].ravel()))
L.append(struct.pack('<3i12f',nm.index('spool'),2,0,*np.eye(4)[:3].ravel()))
L=L[:-1]; open('inst.bin','wb').write(struct.pack('<I',len(L))+b''.join(L)); subprocess.check_call(['./bake','web.bin','inst.bin','ao.bin']); ao=np.fromfile('ao.bin',np.float32); a,b=T_[nm.index('spool')][[0,2]]; ao[a:a+b]=.8
print('no ao for',[x for x in nm if x not in own])
mv=np.zeros(vo,np.uint8); parts=[];bP=[];bN=[]
for k,(v0,t0,nv,nt) in zip(nm,T_):
    i=I[t0:t0+nt]; mv[v0:v0+nv][i.ravel()]=np.repeat(M[t0:t0+nt],3); v=V[v0:v0+nv]; lo,hi=v[:,:3].min(0),v[:,:3].max(0); sc=np.maximum(hi-lo,1e-6); bP.append(np.round((v[:,:3]-lo)/sc*65535).astype('<u2')); bN.append(np.round(np.clip(v[:,3:],-1,1)*127).astype(np.int8)); parts.append(dict(n=k,v0=int(v0),i0=int(t0*3),c=int(nt*3),lo=[round(float(x),5) for x in lo],s=[round(float(x),5) for x in sc]))
data=[('pos',np.concatenate(bP).T.copy()),('nrm',np.concatenate(bN).T.copy()),('mat',mv),('ao',np.clip(ao*255,0,255).astype(np.uint8)),('idx',np.diff(I.astype(np.int64).ravel(),prepend=0).astype('<i4'))]
out=b'';d={}
for k,a in data:
    while len(out)%4: out+=b'\0'
    d[k]=[len(out),a.nbytes]; out+=a.tobytes()
z=base64.b64encode(gzip.compress(out,9)).decode(); json.dump(dict(parts=parts,nv=int(vo),dir=d,data=[z[i:i+40000] for i in range(0,len(z),40000)]),open('../../page/lock-model.json','w'),indent=0); print('MB',len(z)/1e6)
