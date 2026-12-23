import json,struct,sys,time
import core;core.materials()
core._m('soil',3,(.20,.125,.07),(.30,.20,.12),.97,bump=.6);core._m('carglass',0,(.02,.025,.03),(.02,.025,.03),.06,var=0,spec=1.)
import house,sched
import importlib.util
spec=importlib.util.spec_from_file_location('sitex','site.py');site=importlib.util.module_from_spec(spec);sys.modules['sitex']=site;spec.loader.exec_module(site)
import interior,numpy as np
T,S,total=sched.make();house.T.update(T)
W=house.walls();t=time.time()
house.foundation();R=house.framing(W);house.shell(W,R);house.bargeboards(W,R);house.cladding(W);house.chimney();house.openings(W);interior.lining(W);interior.mep();interior.finish(W)
site.scaffold(T,S);site.props(T,S);site.crew(S,T);site.equipment(T,S)
VV=[];LL=[];NN=[];PP=[];TT=[];DD=[];batches=[];nv=np_=nt=0
for b in core.Batch.ALL:
    if not b.V: continue
    V,L,N,pid,tri,D=b.export();gone=D[:,2]+D[:,15]
    # largest pieces get t range for culling
    batches.append(dict(n=b.name,m=int(b.mat),o=nt*3,c=len(tri)*3,t0=float(D[:,0].min()),t1=float(gone.max()),g=b.group,lo=[float(x) for x in V.min(0)],hi=[float(x) for x in V.max(0)]))
    VV.append(V);LL.append(L);NN.append(N);PP.append(pid+np_);TT.append(tri+nv);DD.append(D);nv+=len(V);np_+=len(D);nt+=len(tri)
V=np.vstack(VV);L=np.vstack(LL);N=np.vstack(NN);P=np.concatenate(PP);tri=np.vstack(TT);D=np.vstack(DD)
n=len(V);vb=np.zeros(n,dtype=[('p','<f4',3),('l','<f4',3),('n','i1',4),('i','<u4')]);vb['p']=V;vb['l']=L;vb['n']=N;vb['i']=P
GR=site.export_groups(total);I=site.instances(T,S);TR=site.trees()
out=open('scene.bin','wb');idx={};pos=0
def put(k,a):
    global pos
    b=a.tobytes();pad=(-len(b))%16;idx[k]=[pos,len(b)];out.write(b+b'\0'*pad);pos+=len(b)+pad
put('verts',vb);put('tris',tri.astype('<u4'));put('pieces',D.astype('<f4'));put('groups',GR.astype('<f4'));put('mats',np.array(core.MATS,'<f4'))
for k,(v,f) in TR.items(): put('tv_'+k,v.astype('<f4'));put('ti_'+k,f.astype('<u4'));put('in_'+k,np.array(I[k],'<f4'))
json.dump(dict(idx=idx,batches=batches,T=T,S=S,total=total,ng=len(site.G)+1,mats=core.M,np=np_,nv=n,nt=nt,levels=dict(FF1=house.FF1,FF2=house.FF2,ZP1=house.ZP1,ZP2=house.ZP2,RZ=house.RZ)),open('scene.json','w'))
print('verts',n,'tris',nt,'pieces',np_,'batches',len(batches),'groups',len(site.G),'MB',pos/1e6,'t',time.time()-t,'total',total)
