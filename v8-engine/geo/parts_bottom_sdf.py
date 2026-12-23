"""Field-exact normals for cast surfaces: lets a decimated casting shade as smoothly as the full field."""
import numpy as np
from kit import *
def sample(g,f,p):
    from scipy.ndimage import map_coordinates
    return map_coordinates(f,((p-g.o)/g.h).T,order=1,mode='nearest')
def field_normals(mesh,g,table,far=1.6,maxang=50):
    """table {material:(field,sign)}; keeps the mesh normal where the surface is not the field's zero set"""
    v=mesh['v'].astype(float);n=mesh['n'].astype(float)/127
    for mat,(f,sg) in table.items():
        f=np.broadcast_to(f,g.shape);i=np.flatnonzero(mesh['m']==MID[mat]);p=v[i];d=sample(g,f,p);G=np.zeros((len(i),3));e=g.h*.5
        for a in range(3): o=np.zeros(3);o[a]=e;G[:,a]=sample(g,f,p+o)-sample(g,f,p-o)
        L=np.linalg.norm(G,axis=1);G=sg*G/np.maximum(L,1e-6)[:,None];ok=(np.abs(d)<far)&(L>e*.5)&((G*n[i]).sum(1)>np.cos(np.radians(maxang)));n[i[ok]]=G[ok]
    mesh['n']=np.round(n*127).astype(np.int8);return mesh
