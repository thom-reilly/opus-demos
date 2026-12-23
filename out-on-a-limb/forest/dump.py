from paths import FILM, WORK, PAGE
import sys; sys.path.insert(0,FILM+'/src'); sys.argv=['x']
import bl,bpy,numpy as np,json
def dev(spp=32,denoise=True,w=64,h=64): return bpy.context.scene
bl.device=dev
import scene; scene.device=dev
F=scene.Film(16); bpy.context.scene.frame_set(200)
out={'obj':{},'scat':{}}
for o in bpy.data.objects:
    p=o.name
    if p.startswith(('tr_','sp','la','br','my','bcap','bstem','acap','agill','astem','awart','log','acorn','nest','pile')) and not p.endswith('_pts') and o.users_scene and len(o.data.vertices if hasattr(o.data,'vertices') else [])>0:
        out['obj'][p]=[o.data.name,[round(v,5) for r in o.matrix_world for v in r]]
    if o.modifiers and o.users_scene and 's' in o.modifiers:
        me=o.data; n=len(me.vertices); g=lambda k,c: np.empty(n*c,np.float32)
        co=np.empty(n*3,np.float32); me.vertices.foreach_get('co',co); r=np.empty(n*3,np.float32); me.attributes['rot'].data.foreach_get('vector',r); s=np.empty(n*3,np.float32); me.attributes['scl'].data.foreach_get('vector',s); ix=np.empty(n,np.int32); me.attributes['idx'].data.foreach_get('value',ix)
        out['scat'][p]=n; np.savez(f'{WORK}/scat_{p}.npz',co=co.reshape(-1,3),rot=r.reshape(-1,3),scl=s.reshape(-1,3),idx=ix)
json.dump(out,open(WORK+'/dump.json','w')); print(out['scat']); print(len(out['obj'])); print([k for k in out['obj'] if not k.startswith('tr_')][:120]); print([o.name for o in bpy.data.objects if o.users_scene and not o.name.startswith(('tr_','sp','la','br','my'))][:120])
