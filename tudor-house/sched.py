import json,os
# (phase shot list) name, duration s ; sub-phases as fractions inside each shot
SHOTS=[('intro',9),('site',10),('dig',10),('footings',11),('fwalls',13),('drain',11),('slab',12),('floor1',13),('backfill',6),('walls1',14),('floor2',11),('roof',13),('sheath',11),('chimney',6),('roofing',14),('windows',11),('rough',19),('insul',11),('drywall',9),('brick',12),('stucco',14),('interior',19),('grounds',9),('final',8),('hero',22)]
def load():
    if os.path.exists('durations.json'):
        d=json.load(open('durations.json'));return [(n,d.get(n,x)) for n,x in SHOTS]
    return SHOTS
SUB={ # shot -> {phase:(f0,f1)}
 'footings':{'footings':(.02,.97)},'fwalls':{'fwalls':(.02,.98)},'drain':{'drain':(.03,.97)},'slab':{'slab':(.02,.97)},
 'floor1':{'floor1':(.02,.98)},'walls1':{'walls1':(.02,.97)},'floor2':{'floor2':(.02,.98)},'roof':{'roof':(.02,.98)},
 'sheath':{'sheath':(.0,.6),'wrb':(.55,1.),'roofdeck':(.1,.75)},'chimney':{'chimney':(.0,1.)},
 'roofing':{'roofdry':(.0,.42),'shingle':(.36,1.),'fascia':(-.35,-.05)},'windows':{'windows':(.05,.95)},
 'rough':{'plumb':(.06,.45),'hvac':(.30,.72),'elec':(.62,1.)},'insul':{'insul':(.05,.95)},'drywall':{'drywall':(.02,.98)},
 'brick':{'brick':(.0,1.)},'stucco':{'lath':(.0,.3),'scratch':(.22,.45),'brown':(.40,.60),'finish':(.56,.76),'timber':(.70,1.)},
 'interior':{'paint':(.0,.22),'floors':(.14,.46),'cab':(.34,.70),'trim':(.45,.80),'fixt':(.62,.92),'furn':(.80,1.)},
 'grounds':{'garslab':(-9.,-8.5),'drive':(.0,.45),'lawn':(.25,.8),'plant':(.45,1.)},'dig':{'dig':(.08,.98)},'site':{'site':(.05,.98)},'backfill':{'backfill':(.05,.95)}}
def make():
    T={};S={};t=0
    for n,d in load(): S[n]=(t,t+d);t+=d
    for sh,m in SUB.items():
        a,b=S[sh];
        for p,(f0,f1) in m.items(): T[p]=(a+(b-a)*f0,a+(b-a)*f1)
    a,b=S['backfill'];T['garslab']=(b-1.8,b)       # garage slab goes in once the backfill is compacted
    a,b=S['chimney'];T['fascia']=(a+.6,b)
    return T,S,t
