from paths import FILM, WORK, PAGE
import numpy as np
def load(): d=np.load(WORK+'/pawlow.npz'); return d['v'],d['f'],None
if __name__=='__main__':
    import bpy; d=np.load(FILM+'/build/geo/paw.npz'); me=bpy.data.meshes.new('p'); me.from_pydata(d['V'].astype(float)*1000,[],d['F'].tolist()); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=.085; g=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(g).to_mesh(); e.calc_loop_triangles()
    v=np.array([q.co for q in e.vertices])/1000; f=np.array([list(t.vertices) for t in e.loop_triangles]); np.savez(WORK+'/pawlow.npz',v=v,f=f); print(v.shape,f.shape)
