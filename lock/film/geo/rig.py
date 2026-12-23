import numpy as np, json, os
pi=np.pi; D=pi/180; R=6.35; X0=5; P=3.96; DL=4.6; ROOM=17.3; SEAT=-1.05
here=os.path.dirname(os.path.abspath(__file__)); names=json.load(open(here+'/names.json')); NI=len(names)+2
from cam import *
def T(x=0,y=0,z=0): M=np.eye(4); M[:3,3]=[x,y,z]; return M
def Rx(a): c,s=np.cos(a),np.sin(a); M=np.eye(4); M[1:3,1:3]=[[c,-s],[s,c]]; return M
def Ry(a): c,s=np.cos(a),np.sin(a); M=np.eye(4); M[0,0]=c;M[0,2]=s;M[2,0]=-s;M[2,2]=c; return M
def Sc(x=1,y=1,z=1): return np.diag([x,y,z,1.])
AWAY=T(0,0,-900)
# instance list for the film: one row of the state track -> transforms
INST=['body','bodyF','plug','plugF','cam','ball0','ball1','shackle']+['spring%d'%i for i in range(5)]+['heel']+['key%d'%i for i in range(5)]+['driver%d'%i for i in range(5)]+['pick','wrench','stone']
def pose(s,front=None,tools=1,n=5):
    """s: th,tension,px,pz,ball,sh, zk*5, zd*5"""
    th,ten,px,pz,ball,sh=s[:6]; zk=s[6:11]; zd=s[11:16]; Q=Rx(th); o={}
    F=AWAY if front is None else front
    o['body']=np.eye(4); o['bodyF']=F; o['plug']=Q; o['plugF']=F@Q; o['cam']=Q; bz=9.525-1.7*ball; o['ball0']=T(31,0,bz); o['ball1']=T(31,0,-bz); o['shackle']=T(sh); o['heel']=T(12.2,0,-15)@Sc((27.4+sh-12.2)/14.6)
    for i in range(5):
        x=X0+P*i; o['key%d'%i]=Q@T(x,0,R+zk[i]-KEYL[i]); z=R+zd[i]; o['driver%d'%i]=T(x,0,z); o['spring%d'%i]=T(x,0,z+DL)@Sc(1,1,(ROOM-z-DL)/8)
    a=.35*np.arctan2(pz+1.6,px+9) if px>-6 else 0; o['pick']=Q@T(px,0,pz)@Ry(-a) if tools else AWAY; o['wrench']=Q@Rx(.05*ten)@T(0 if tools else -60)
    o['stone']=np.eye(4); return o
KEYL=[R-d-SEAT for d in (1.5,.75,1.95,1.1,1.7)]
def mesh_of(n): return n[:-1] if n[:-1] in('spring','driver') else n
