# Joins src/ into the one-file game: page/index.html
import os
H=os.path.dirname(os.path.abspath(__file__));r=lambda f:open(os.path.join(H,'src',f)).read()
js=''.join(r(f)+'\n' for f in ['quality.js','world.js'])+'const W = makeWorld();\n'+''.join(r(f)+'\n' for f in ['shaders.js','render.js','props.js','creature.js','audio.js','game.js'])
os.makedirs(os.path.join(H,'page'),exist_ok=True)
h=r('index.tpl.html').replace('//@@',js)
open(os.path.join(H,'page','index.html'),'w').write(h)
# clip/rec.py films this copy, which also exposes the sound and the captions
open(os.path.join(H,'clip','clip.html'),'w').write(h.replace('window.__dd = { THREE','window.__dd = { Snd, say, THREE'))
