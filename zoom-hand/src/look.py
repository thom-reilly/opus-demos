# quick look at the shape without a browser: look.py out.png
import sys,numpy as np;from PIL import Image;from handshape import *
H=700;W=520;s=.42;ys,xs=np.mgrid[0:H,0:W];p=np.stack([(xs-W/2)*s-8,(H*.5-ys)*s+68,np.full(xs.shape,70.)],-1);t=np.zeros(xs.shape);on=np.ones(xs.shape,bool)
for i in range(60):
    q=p[on].copy();q[:,2]-=t[on];d=sdf(q);t[on]+=d*.9;f=np.zeros_like(on);f[on]=(d>.05)&(t[on]<150);on=f
    if not on.any():break
p[...,2]-=t;hit=t<140;q=p[hit];e=.6;n=np.stack([sdf(q+np.eye(3)[i]*e)-sdf(q-np.eye(3)[i]*e) for i in range(3)],-1);n/=np.linalg.norm(n,axis=1)[:,None]
ao=np.clip(.35+.65*sum(np.clip(sdf(q+n*h)/h,0,1) for h in(3,8,16))/3,0,1)
L=np.array([-.55,.6,.58]);L/=np.linalg.norm(L);c=(.12+.95*np.clip(n@L,0,1)+.18*np.clip(n[:,0],0,1))*ao
im=np.full((H,W,3),(60,95,100),np.uint8);im[hit]=np.clip(c[:,None]*np.array([235,180,150]),0,255);Image.fromarray(im).save(sys.argv[1])
