# Top-down albedo + normal tiles rendered from the film's own leaf litter, moss and fern geometry (run with bpy python)
from paths import FILM, WORK, PAGE
import sys; sys.path.insert(0,FILM+'/src'); sys.argv=['x',FILM+'/build/geo']
import bpy, numpy as np, math, bl
from bl import *
import mats as MT
import geo_consts
O=WORK+'/'
def setup(w,h,scale,spp=24,cx=0,cy=0):
    sc=bpy.context.scene; r=sc.render; r.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=False; c.max_bounces=1; r.film_transparent=True
    r.resolution_x,r.resolution_y,r.resolution_percentage=w,h,100
    cd=bpy.data.cameras.new('o'); cd.type='ORTHO'; cd.ortho_scale=scale; cd.clip_end=10; o=obj(cd,'o'); o.location=(cx,cy,2); sc.camera=o
    vl=sc.view_layers[0]; vl.use_pass_diffuse_color=True; vl.use_pass_normal=True; vl.use_pass_z=True; vl.use_pass_ambient_occlusion=True; vl.use_pass_transmission_color=True
    f=r.image_settings
    if hasattr(f,'media_type'): f.media_type='MULTI_LAYER_IMAGE'
    f.file_format='OPEN_EXR_MULTILAYER'; f.color_depth='16'; r.use_file_extension=False
    w_=bpy.data.worlds.new('w'); sc.world=w_; w_.light_settings.distance=.05; w_.use_nodes=True
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
def shot(n): bpy.context.scene.render.filepath=O+n+'.exr'; bpy.ops.render.render(write_still=True); print('@@',n,flush=True)
what=__import__('os').environ['TILE']
clear()
if what=='litter':
    P=1.5; setup(2048,2048,P)
    for q,(k,dz) in enumerate((('H0',0),('H1',.012))):
        me=part('carpet',k,MT.leaf())
        for i in range(-1,2):
            for j in range(-1,2): obj(me,f'c{q}{i}{j}',Matrix.Translation((i*P+(.41 if q else 0),j*P+(.63 if q else 0),dz)))
    v=np.array([[-3,-3,-.004],[3,-3,-.004],[3,3,-.004],[-3,3,-.004]]); obj(mesh('g',v,np.array([[0,1,2,3]]),v[:,:2]/1.5*2,dict(c=np.zeros(4)),MT.humus()))
    shot('litter')
if what=='moss':
    P=.30; setup(1024,1024,P)
    g=np.random.default_rng(3); n=900; x,y=g.uniform(0,P,n),g.uniform(0,P,n); ix=g.integers(0,5,n); a=g.uniform(0,6.28,n); s=g.uniform(.9,1.6,n); z=g.uniform(-.003,.003,n)
    T=[(i*P-P/2,j*P-P/2) for i in (-1,0,1) for j in (-1,0,1)]; X=np.concatenate([np.stack([x+t[0],y+t[1],z],1) for t in T]); k=(np.abs(X[:,:2])<P/2+.04).all(1); tl=lambda q: np.tile(q,9)[k]
    ms=[part('moss',f'M{i}',MT.green('moss',(.020,.040,.006),(.172,.232,.040),.34,.6,1.4,along=0)) for i in range(5)]
    scatter('m',ms,X[k],np.stack([0*tl(a),0*tl(a),tl(a)],1),tl(s),tl(ix)); v=np.array([[-3,-3,-.004],[3,-3,-.004],[3,3,-.004],[-3,3,-.004]]); m,t=material('dk'); t.n('ShaderNodeOutputMaterial',{0:t.n('ShaderNodeBsdfDiffuse',{0:(.02,.035,.008,1)})}); obj(mesh('g',v,np.array([[0,1,2,3]]),v[:,:2],dict(c=np.zeros(4)),m))
    shot('moss')
if what=='fern':
    setup(1024,512,1.04,cx=.5)
    d=np.load(O+'fernflat.npz'); obj(mesh('f',d['v'],d['f'],d['uv'],dict(c=d['c']),MT.green('fern',(.050,.115,.014),(.075,.150,.018),.42,.6,1.45,spec=.15)))
    shot('fern')
