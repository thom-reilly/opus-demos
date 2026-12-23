from paths import FILM, WORK, PAGE
import re,sys,numpy as np
s=open(FILM+'/src/geo_floor.py').read()
s=s[:s.index("for w in WHAT: globals()")]
s=s.replace("th = np.radians(8 + (92 + 14 * q) * f ** 1.25); d = np.stack([np.sin(th), .10 * np.sin(3 * f + q) * f, np.cos(th)], -1)","th = np.radians(90+0*f); d = np.stack([np.sin(th), 0*f, np.cos(th)], -1)")
s=s.replace("save(f'{OUT}/fern.npz', **parts)","return parts")
sys.path.insert(0,FILM+'/src'); sys.argv=['x',FILM+'/build/tex',WORK]
g={}; exec(s,g); p=g['fern']()['F1']; print(p['v'].min(0),p['v'].max(0)); np.savez(WORK+'/fernflat.npz',**p)
