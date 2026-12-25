import sys,glob;import numpy as np;from PIL import Image
D=sys.argv[1];o=[]
for f in sorted(glob.glob(D+'/*.raw')):
    a=np.fromfile(f,np.uint8).reshape(2,208,208,4)[:, ::-1];c=a[0].copy();rgb=np.zeros((208,208,3),np.uint8);rgb[...,0]=np.clip(a[0][...,0].astype(int)*1.3,0,255);rgb[...,1]=np.maximum(a[0][...,1],a[0][...,3]);rgb[...,2]=np.maximum(a[0][...,2],np.clip(abs(a[1][...,2].astype(int)-128)*8,0,255));o.append(np.concatenate([rgb,a[1][...,:3]],0))
Image.fromarray(np.concatenate(o,1)).save(D+'/sheet.png')
