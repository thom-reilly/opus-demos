import numpy as np
pi=np.pi; D=pi/180
def P(r,a,o=(0,0)): return np.array([o[0]+r*np.cos(a*D),o[1]+r*np.sin(a*D)])
O=np.zeros(2); B=P(6.09,130); T=P(4.95,20); F=P(4.25,-75,T); E=P(3.96,-140,F); ESC_DIR=188; 
dp=2.1/np.cos(30*D); dw=3.3; PAL=P(dp,ESC_DIR,E); W=P(dp+dw,ESC_DIR,E)
X=P(3.555,200,B); U=P(2.45,225,X)
def circ(a,ra,b,rb,s):
    d=np.linalg.norm(b-a); x=(d*d+ra*ra-rb*rb)/2/d; h=np.sqrt(ra*ra-x*x); e=(b-a)/d; return a+e*x+s*h*np.array([-e[1],e[0]])
V1=circ(U,2.45,O,11.2,-1); 
if V1[1]>U[1]: V1=circ(U,2.45,O,11.2,1)
V2=min((circ(U,2.45,V1,3.0,s) for s in(-1,1)),key=lambda q:q[1])
MW=P(2.8,60)
if __name__=='__main__':
    for k in 'O B T F E PAL W X U V1 V2 MW'.split(): print(k,np.round(globals()[k],2),round(float(np.hypot(*globals()[k])),2))
    print(np.hypot(*(V2-W)),np.hypot(*(V2-B)))
