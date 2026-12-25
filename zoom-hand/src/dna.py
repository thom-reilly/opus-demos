# Builds an ideal stretch of DNA from the measured shape of four building blocks (Protein Data Bank entry 1LCD, NMR).
# usage: dna.py 1LCD.pdb ../page/dna.js
import sys,json,numpy as np
from itertools import product
models=[];cur=None
for l in open(sys.argv[1]):
    if l.startswith('MODEL'):cur={};models.append(cur)
    if l.startswith('ATOM') and l[21] in 'BC':
        n=l[12:16].strip().replace('*',"'");cur.setdefault((l[21],int(l[22:26])),(l[17:20].strip()[-1],{}))[1][n]=np.array([float(l[30+8*i:38+8*i]) for i in range(3)])
RING={'A':'N9 C8 N7 C5 C6 N1 C2 N3 C4','G':'N9 C8 N7 C5 C6 N1 C2 N3 C4','C':'N1 C2 N3 C4 C5 C6','T':'N1 C2 N3 C4 C5 C6'}
def unit(v):return v/np.linalg.norm(v)
cand=[]
for m in models:
    B=sorted(k for k in m if k[0]=='B');C=sorted(k for k in m if k[0]=='C')
    if not B:continue
    for i in range(2,len(B)-2):
        a,b=m[B[i]],m[C[len(C)-1-i]];assert (a[0]+b[0]) in('AT','TA','GC','CG'),(a[0],b[0])
        pts=np.array([x[1][n] for x in(a,b) for n in RING[x[0]].split()]);c=pts.mean(0);z=np.linalg.svd(pts-c)[2][2]
        for me,ot in((a,b),(b,a)):
            y=unit(ot[1]["C1'"]-me[1]["C1'"]);o=(ot[1]["C1'"]+me[1]["C1'"])/2
            zz=z-y*np.dot(z,y);zz=unit(zz)
            if np.dot(zz,me[1]["C3'"]-me[1]["C5'"])<0:zz=-zz   # this strand runs 5' to 3' along +z
            x=np.cross(y,zz);x=unit(x);F=np.array([x,y,zz]);cand.append((me[0],{n:F@(p-o) for n,p in me[1].items()}))
print(len(cand),'pieces', {k:sum(c[0]==k for c in cand) for k in 'ACGT'})
rise,tw=3.38,np.radians(360/10.5)
def place(p,i,dx):  # move into helix frame, then up the stairs
    q=p+np.array([dx,0,0]);t=i*tw;c,s=np.cos(t),np.sin(t);return np.array([c*q[0]-s*q[1],s*q[0]+c*q[1],q[2]+i*rise])
BB=["P","OP1","OP2","O5'","C5'","C4'","O4'","C3'","O3'","C2'","C1'"]
best=None
for k,(b,at) in enumerate(cand):
    if not all(n in at for n in BB):continue
    # which way it turns depends on the sign of x: try both
    for dx in np.arange(-7,7,.25):
        d=np.linalg.norm(place(at["P"],1,dx)-place(at["O3'"],0,dx));r=np.hypot(at['P'][0]+dx,at['P'][1])
        e=abs(d-1.6)*2+abs(r-9.3)*.5
        if best is None or e<best[0]:best=(e,k,dx,d,r)
print('best',best)
e,k,dx,d,r=best;bb=cand[k][1]
def fit(A,B):
    a,b=A.mean(0),B.mean(0);u,s,v=np.linalg.svd((A-a).T@(B-b));D=np.diag([1,1,np.sign(np.linalg.det(u@v))]);R=(u@D@v).T;return R,b-R@a
out={}
for t in 'ACGT':
    S=[c[1] for c in cand if c[0]==t];names=[n for n in S[0] if n not in BB and n[0] in 'CNO' and "'" not in n]
    if t=='T':names=[n for n in names if n!='C7']+(['C7'] if 'C7' in S[0] else [])
    M={n:np.mean([s[n] for s in S],0) for n in names+["C1'"]}
    # flatten the base and hang it on the shared backbone
    P=np.array([M[n] for n in names]);P[:,2]-=P[:,2].mean();P[:,2]*=.25
    gl=bb["C1'"]-M["C1'"]
    at=[[n,*np.round(M2,3).tolist()] for n,M2 in zip(names,P+np.array([dx,0,0]))]
    out[t]=at
back=[[n,*np.round(bb[n]+np.array([dx,0,0]),3).tolist()] for n in BB]
print({t:[a[0] for a in out[t]] for t in out})
for t in out:
    N=np.array([a[1:] for a in out[t] if a[0]==('N9' if t in 'AG' else 'N1')][0]);print(t,'sugar to base',np.linalg.norm(N-np.array(back[-1][1:])))
# hydrogen bonds
def comp(p):return np.array([p[0],-p[1],-p[2]])
g=lambda t,n:np.array([a[1:] for a in out[t] if a[0]==n][0])
print('A-T',np.linalg.norm(g('A','N1')-comp(g('T','N3'))),np.linalg.norm(g('A','N6')-comp(g('T','O4'))),'G-C',np.linalg.norm(g('G','N1')-comp(g('C','N3'))),np.linalg.norm(g('G','O6')-comp(g('C','N4'))),np.linalg.norm(g('G','N2')-comp(g('C','O2'))))
open(sys.argv[2],'w').write("'use strict';\n/* Atoms of the four letters of DNA and the backbone they share: name, x, y, z in ångströms. Made by src/dna.py from Protein Data Bank entry 1LCD. */\nconst DNA_BACK="+json.dumps(back,separators=(',',':'))+",\nDNA_BASE="+json.dumps(out,separators=(',',':'))+";\n")
