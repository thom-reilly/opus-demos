"""Deck pattern shared with the cylinder heads. Writes out/deck_holes.json. x is relative to the bank centre (world x = side*BANK_OFF + x), v as in layout."""
import json,os
from layout import *
P2=PITCH/2
# Moved from the first draft where that could not be made: a bolt at the bore centre line (v=-58) cuts the bore wall and the plug, v=-76 breaks out of the head (edge v=-80), x=+-223.5 breaks out of its end (+-227)
BOLTS=[(x,62.,'long') for x in(-219.,-2*P2,0.,2*P2,219.)]+[(x,-50.,'medium') for x in(-219.,-2*P2,0.,2*P2,219.)]+[(s*(P2+30),-58.,'medium') for s in(1,-1)]+[(s*(3*P2-30),-58.,'medium') for s in(1,-1)]+[(x,-71.,'short') for x in(-2*P2,0.,2*P2)]
COOL=[]
for k in(-3,-1,1,3):
    for s in(-1,1):
        e=36. if k*s==3 else 42.
        for v in(-48. if e==36 else -46.,48. if e==36 else 46.): COOL.append((k*P2+s*e,v))
DRAIN=[(-208.,86.),(208.,86.)]
DOWEL=[(-195.,-68.),(195.,-68.)]
CHINA_Z=214.
if __name__=='__main__':
    R=lambda q:[[round(a,2) for a in p[:2]] for p in q]
    allh=[(x,v,5.8,'b') for x,v,_ in BOLTS]+[(x,v,5.,'c') for x,v in COOL]+[(x,v,4.,'d') for x,v in DOWEL]
    w=min((np.hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2],a,b) for i,a in enumerate(allh) for b in allh[:i]); print('min web between holes',w)
    print('min web to bore',min((np.hypot(a[0]-k*P2,a[1])-a[2]-BORE/2,a,k) for a in allh for k in(-3,-1,1,3)))
    os.makedirs('out',exist_ok=True); json.dump(dict(note='bank coords; x relative to bank centre (world x = side*BANK_OFF + x). THIS is what the block is drilled to; it differs from the v=-58/-76 draft, which cut into the bores, plugs and head edge. Thread M11, clearance hole r 5.8 in the head. Drains: holes in the HEAD floor; they drop straight into the open valley (block deck ends at v=75).',
        bolts=[dict(x=round(x,2),v=v,d=11,len=l) for x,v,l in BOLTS],coolant=dict(r=5.,pts=R(COOL)),oil_drain=dict(r=6.,pts=R(DRAIN)),dowels=dict(r=4.,proud=6.,pts=R(DOWEL)),
        block=dict(deck_v=[-82.,75.],valley_end_wall_z=CHINA_Z,front_end_wall_x=[232.,246.],rear_end_wall_x=[-262.,-226.],note='intake end rails sit on flat end walls at z=214 (leave ~3 mm for the end seals); distributor drops through a bored boss in the rear wall at DIST x,y')),open('out/deck_holes.json','w'),indent=1)
