# adds the walker's own footsteps to the page's step sounds: boot0..7 in leaves, log0..3 on wood
from paths import FILM, WORK, PAGE
import json, base64, numpy as np, boot as B, sys
F=sys.argv[1] if len(sys.argv)>1 else PAGE+'/data/steps.json'; J=[d for d in json.load(open(F)) if d['n'][:-1] not in ('boot','log')]; g=np.random.default_rng(21)
P=dict(n=150,span=.14,thump=.6,tf=160,top=7000,rus=.3)
for n,f,k in (('boot',lambda:B.boot(g,P),8),('log',lambda:B.log(g),4)):
    for i in range(k): x=f(); J.append(dict(n=f'{n}{i}',r=32000,b=base64.b64encode((x*32767).astype('<i2').tobytes()).decode()))
json.dump(J,open(F,'w'),separators=(',',':'))
