import numpy as np, struct, sys
from mesh import *; from layout import *
from shapely.geometry import LineString
Ms=[];names=[];mask=[]
def part(name,m,vis=1): Ms.append(m);names.append(name);mask.append(vis)
def at(m,x=0,y=0,z=0,a=0): return Mesh().merge(m,Tr(x,y,z,a))
G=dict(BAR=(72,.145),CP=(12,.145),CW=(80,.11),TP=(10,.11),TW=(75,.10),FP=(10,.10),FW=(80,.09),EP=(8,.09),RAT=(72,.09),XP=(7,.09),XW=(63,.07),UP=(7,.07),UW=(63,.07),VP=(7,.07),VW=(30,.1),ROT=(254,.1),CAN=(14,.1),MWH=(42,.1),MP=(12,2.8*2/60),HW=(48,2.8*2/60))
def rg(k): return G[k][0]*G[k][1]/2
# ---------- fixed: main plate -------------------------------------------------
plate=Mesh()
pl=disc(0,0,12.45,256)
for c in(O,T,F,E,PAL,W,X,U,V1,V2): pl=pl.difference(disc(*c,.30))
pl=pl.difference(disc(*B,5.35,200)); 
ext(pl,-1.0,0,.07,2,23,0,plate); ext(disc(*B,5.4,200),-1.0,-.35,.0,22,23,0,plate)
ext(disc(0,0,14.55,256).difference(disc(0,0,12.6,256)),-1.0,1.55,.06,5,23,0,plate) # rotor track
part('plate',plate)
def jewel(m,x,y,z,r=.34,ch=.50,hole=.085,gold=True):
    j=Mesh(); rev([(hole,-.26),(r,-.26),(r,-.03),(r-.03,0),(r*.62,.0),(hole+.07,-.10),(hole,-.13),(hole,-.26)],7,72,j)
    if gold: rev([(r,-.3),(ch,-.3),(ch,.0),(ch-.04,.045),(r+.05,.045),(r,-.0),(r,-.3)],[8]*6,72,j)
    m.merge(j,Tr(x,y,z))
jw=Mesh()
for c in(O,T,F,E,PAL,X,U,V1,V2,W): jewel(jw,*c,0.0,.26,.30,gold=False)
def screw(m,x,y,z,r=.42,a=0.3):
    h=Mesh(); d=disc(0,0,r,64); sl=box(-r*2,-.075,r*2,.075); ext(d.difference(sl),0,.16,.035,6,6,6,h); ext(d,-.1,.045,0,6,6,6,h); m.merge(h,Tr(x,y,z,a))
def foot(m,x,y,z0,z1,r=.55): rev([(r+.12,z0),(r+.12,z0+.12),(r,z0+.2),(r,z1)],23,64,m)
br=Mesh(); sc=Mesh()
def bridge(blobs,links,holes,z0,z1,screws,mat=1,sm=.45,bev=.13,feet=True):
    g=unary_union([disc(*c,r,96) for c,r in blobs]+[line([tuple(a),tuple(b)],w) for a,b,w in links]); g=smooth(g,sm).simplify(.002)
    for c,r in holes: g=g.difference(disc(*c,r,96))
    for c in screws: g=g.difference(disc(*c,.50,96))
    ext(g,z0,z1,bev,mat,23,0,br,bb=.03)
    for i,c in enumerate(screws):
        if feet: foot(br,*c,0,z0+.02)
        ext(disc(*c,.52),z0,z1-.30,.0,23,23,23,br); screw(sc,*c,z1-.26,a=1.1+i*2.399)
    return g
tf=[P(11.35,6),P(11.35,-38),P(11.35,-73)]
g1=bridge([(O,1.75),(T,1.0),(F,1.0),(E,.95),(MW,.75)]+[(c,1.0) for c in tf[:2]],[(O,T,.7),(T,F,.6),(F,E,.5),(T,tf[0],.72),(F,tf[1],.72),(O,MW,.6)],[(T,.5),(F,.5),(E,.5),(O,.75)],1.95,2.5,tf[:2])
for c in(T,F,E): jewel(jw,*c,2.5)
bf=[P(11.4,92),P(11.55,158),P(11.4,203)]
g2=bridge([(B,1.5),(X,.85),(U,.8),(V1,.78),(V2,.8)]+[(c,1.0) for c in bf],[(B,bf[0],.8),(B,X,.7),(X,U,.42),(U,V1,.40),(U,V2,.42),(X,bf[1],.6),(V2,bf[2],.6)],[(c,.5) for c in(X,U,V1,V2)]+[(B,.95)],2.35,2.9,bf,mat=1)
for c in(X,U,V1,V2): jewel(jw,*c,2.9)
cf=[P(11.72,224),P(11.72,262)]
mid=P(10.2,243)
g3=bridge([(W,1.25)]+[(c,.78) for c in cf],[(W,cf[0],.62),(W,cf[1],.62)],[(W,.62)],3.3,3.95,cf,sm=.6)
# balance endstone: ruby cap in a gold setting with a shock spring
j=Mesh(); rev([(0.0001,-.12),(.40,-.12),(.40,.03),(.33,.10),(.0001,.13)],7,96,j); rev([(.42,-.3),(.62,-.3),(.62,.0),(.57,.06),(.47,.06),(.42,.0),(.42,-.3)],8,96,j)
lyre=unary_union([disc(0,0,.50).difference(disc(0,0,.43)),line([(-.46,0),(-.15,.17),(.15,.17),(.46,0)],.03),line([(-.46,0),(-.15,-.17),(.15,-.17),(.46,0)],.03)]); ext(lyre,.10,.15,.01,8,8,8,j); jw.merge(j,Tr(*W,3.95,.5))
# hairspring stud carrier
HA=150*D; HR=2.2; st=W+HR*np.array([np.cos(HA),np.sin(HA)])
sg=unary_union([line([tuple(W+.95*(st-W)/HR),tuple(st)],.22),disc(*st,.36)]).union(disc(*W,1.0)).difference(disc(*W,.66)); ext(smooth(sg,.1),3.10,3.28,.04,4,23,0,br)
ext(affinity.rotate(box(-.13,-.10,.13,.10),HA/D,origin=(0,0)),0,.5,.02,23,23,0,br) if 0 else None
br.merge(ext(box(-.16,-.13,.16,.13),2.66,3.2,.025,23,23,0),Tr(st[0]+.15*np.cos(HA),st[1]+.15*np.sin(HA),0,HA))
part('bridges',br); part('screws',sc); part('jewels',jw)
# barrel arbor + drum etc ----------------------------------------------------
def shaft(m,segs): # list of (r,z0,z1)
    p=[(0.0001,segs[0][1])]
    for r,a,b in segs: p+=[(r,a),(r,b)]
    p.append((0.0001,segs[-1][2])); rev(p,23,48,m)
drum=Mesh(); o=gear_outline(*G['BAR']); ext(o.difference(disc(0,0,4.5,200)),.25,.55,.025,3,25,8,drum); ext(disc(0,0,4.66,200).difference(disc(0,0,4.42,200)),.55,1.6,.05,3,3,8,drum); ext(crossed(disc(0,0,4.5,200),4.2,1.5,6,.5,fil=.25),.1,.3,.03,3,3,8,drum); part('barrel',drum)
rat=Mesh(); o=gear_outline(*G['RAT']).difference(disc(0,0,.4)); ext(crossed(o,2.78,1.15,5,.42,fil=.2),1.9,2.04,.03,5,23,0,rat); shaft(rat,[(1.15,.3,1.75),(.62,1.75,2.45),(.55,2.45,2.62)]); 
d=disc(0,0,.88); ext(d.difference(box(-2,-.13,2,.13)),2.75,3.02,.06,6,6,6,rat); ext(d,2.5,2.80,0,6,6,6,rat); part('ratchet',rat)
def wheel(name,wk,wz,pk,pz,shaftsegs,spokes=5,rim=.38,sw=.17,mat=3,wsw=.14):
    m=Mesh()
    if wk: N,mo=G[wk]; o=gear_outline(N,mo).difference(disc(0,0,.10)); r=rg(wk); ext(crossed(o,r-1.35*mo-rim,.52,spokes,sw,fil=.13),wz[0],wz[1],.018,mat,25 if mat==3 else 23,8 if mat==3 else 0,m); rev([(.40,wz[0]-.03),(.40,wz[1]+.05),(.34,wz[1]+.09),(.1,wz[1]+.09)],23,64,m)
    if pk: N,mo=G[pk]; ext(gear_outline(N,mo,'p'),pz[0],pz[1],.02,23,0,0,m)
    shaft(m,shaftsegs); part(name,m)
wheel('center','CW',(1.65,1.79),'CP',(.2,.62),[(.12,-.3,.0),(.4,.0,.2),(.3,.2,2.6)])
wheel('third','TW',(1.2,1.33),'TP',(1.55,1.88),[(.08,-.2,0),(.22,.02,1.9),(.08,1.9,2.47)])
wheel('fourth','FW',(.3,.42),'FP',(1.1,1.45),[(.08,-.2,0),(.2,.02,1.9),(.08,1.9,2.85)])
esc=Mesh()
geo={l.split()[0]:np.array(list(map(float,l.split()[1:]))) for l in open('../sim/esc_geom.txt')}
mir=lambda q:np.asarray(q).reshape(-1,2)*[-1,1]
def rotp(p,a): c,s=np.cos(a),np.sin(a); p=np.asarray(p); return np.stack([p[...,0]*c-p[...,1]*s,p[...,0]*s+p[...,1]*c],-1)
# escape wheel: 15 club teeth. sim frame is mirrored in x -> world
teeth=[]; tt=geo['tooth'].reshape(-1,2); toe=np.array([geo['dims'][3],0]); R0=geo['dims'][0]
heel=R0*np.array([np.cos(4*D),np.sin(4*D)])
for k in range(15):
    club=[toe,heel,heel+[-.10,.012],[1.80,.085],[1.62,.15],[1.42,.30],[1.36,.10],[1.42,-.06],[1.62,-.035],[1.84,-.07+.0]]; club[-1]=toe+(-np.cos(26*D)*np.array([1,0])+np.sin(26*D)*np.array([0,1]))*.20; club[-2]=np.array([1.62,.075])
    cub=lambda a,b,c,d,n=26:[(1-t)**3*np.array(a)+3*t*(1-t)**2*np.array(b)+3*t*t*(1-t)*np.array(c)+t**3*np.array(d) for t in np.linspace(0,1,n)]
    pr=lambda r,a:np.array([r*np.cos(a*D),r*np.sin(a*D)]); fr=toe+np.array([-np.cos(26*D),np.sin(26*D)])*.14; bk=heel+[-.09,.004]
    club=[toe,heel]+cub(bk,bk+[-.22,.01],pr(1.47,8.5),pr(1.47,14))+[pr(1.2,14),pr(1.2,-10)]+cub(pr(1.47,-10.1),pr(1.47,-3.5),fr+[-.26,.02],fr)
    teeth.append(Polygon(rotp(club,k*24*D)).buffer(0))
eo=unary_union(teeth+[disc(0,0,1.45,160)]); eo=eo.simplify(.0002).difference(disc(0,0,.10)); eo=crossed(eo,1.22,.42,4,.15,fil=.10); eo=affinity.scale(eo,-1,1,origin=(0,0))
ext(eo,.95,1.08,.016,23,0,0,esc); rev([(.33,.93),(.33,1.12),(.28,1.15),(.1,1.15)],23,64,esc)
ext(gear_outline(*G['EP'],'p'),.22,.55,.015,23,0,0,esc); shaft(esc,[(.075,-.2,0),(.17,.02,1.9),(.075,1.9,2.47)]); part('escape',esc)
# pallet lever (origin at its pivot, sim +y = toward balance)
pal=Mesh(); sA=mir(geo['stoneA']);sB=mir(geo['stoneB']); PA=Polygon(sA).buffer(0);PB=Polygon(sB).buffer(0)
def back(s): i=np.argsort(-np.hypot(*s.T)); c=s.mean(0); return c
def stone_body(s): # stone extends backward through the lever arm
    return s
L=geo['dims'][5]; h=geo['dims'][6]/2; fr=[]
hw=.13
arms=[]
for s in(sA,sB):
    # locking/let-off corners are the two nearest the wheel (lowest radial); back = the other two mean
    o_=s-[0,-dp]; r=np.hypot(*o_.T); idx=np.argsort(-r); bk=s[idx[:2]].mean(0); fr_=s[idx[2:]].mean(0); mid_=.42*fr_+.58*bk; arms+= [line([(0,0),tuple(mid_*np.array([.55,.40])),tuple(mid_)],.13),Polygon(s).buffer(.10).difference(line([tuple(fr_-(bk-fr_)),tuple(fr_+.38*(bk-fr_))],1.0))]
fork=Polygon([(-.07,.2),(.07,.2),(.075,L-.95),(.20,L-.60),(.37,L-.42),(.375,L-.02),(.33,L+.13),(.22,L+.03),(h+.02,L),(h,L-.02),(h,L-.42),(-h,L-.42),(-h,L-.02),(-h-.02,L),(-.22,L+.03),(-.33,L+.13),(-.375,L-.02),(-.37,L-.42),(-.20,L-.60),(-.075,L-.95)])
lev=unary_union(arms+[fork,disc(0,0,.33),line([(0,0),(0,1.5)],.10)]); lev=lev.buffer(.05).buffer(-.05); lev=lev.difference(PA.buffer(.004)).difference(PB.buffer(.004)).difference(disc(0,0,.08)); lev=lev.difference(Polygon([(-h,L-.42),(h,L-.42),(h,L+.5),(-h,L+.5)]))
ext(lev,.93,1.11,.022,4,0,0,pal); ext(PA,.86,1.17,.015,7,7,7,pal); ext(PB,.86,1.17,.015,7,7,7,pal); shaft(pal,[(.07,-.2,0),(.15,.05,1.35),(.07,1.35,1.75)]); rev([(.2,1.10),(.2,1.16),(.15,1.19)],23,48,pal); part('pallet',pal)
# pallet cock (small, frosted)
pc=Mesh(); a_=(ESC_DIR+90)*D; e_=np.array([np.cos(a_),np.sin(a_)]);
# balance --------------------------------------------------------------------
bal=Mesh(); ro,ri_=3.28,2.84; spk=disc(0,0,.62)
arm=unary_union([disc(0,0,2.9,128)]); body=crossed(disc(0,0,ro,256),ri_,.62,3,.34,rot=pi/2,fil=.16,taper=.6); body=body.difference(disc(0,0,.16))
rimp=disc(0,0,ro,256).difference(disc(0,0,ri_,256)); ext(rimp,2.05,2.52,.06,10,10,8,bal); ext(crossed(disc(0,0,ri_+.2,256),ri_,.62,3,.34,rot=pi/2,fil=.16,taper=.6).difference(disc(0,0,.16)),2.16,2.38,.045,10,10,8,bal)
for i in range(18):
    a=i*20*D+10*D
    if abs((i*20+10-90)%120)<9 or abs((i*20+10-90)%120)>111: pass
    s=Mesh(); rev([(.0001,0.0),(.075,0),(.075,.08),(.17,.08),(.17,.27),(.145,.30),(.0001,.30)],8,64,s); 
    R_=np.eye(4); c,q=np.cos(a),np.sin(a); R_[:3,:3]=np.array([[q,0,c],[-c,0,q],[0,-1,0]]) @ np.eye(3); 
    R_[:3,0]=[-q,c,0]; R_[:3,1]=[0,0,1]; R_[:3,2]=[c,q,0]; R_[:3,3]=[ro*c-.02*c,ro*q-.02*q,2.285]; bal.merge(s,R_)
shaft(bal,[(.06,-.2,.0),(.13,.02,1.2),(.16,1.2,2.1),(.36,2.1,2.2),(.30,2.2,2.6),(.13,2.6,3.55),(.06,3.55,3.80)])
rev([(.13,2.68),(.36,2.68),(.38,2.70),(.38,2.95),(.36,2.97),(.13,2.97)],8,64,bal) # collet
rl=disc(0,0,.86).difference(disc(0,0,.12)); pinp=Polygon(mir(geo['pin'])).buffer(0); rl=rl.difference(pinp.buffer(.004)); ext(rl,1.24,1.40,.03,23,23,0,bal); rev([(.12,1.0),(.40,1.0),(.40,1.24)],23,64,bal); ext(pinp,.86,1.42,.01,7,7,7,bal); part('balance',bal)
# winding train ----------------------------------------------------------------
wheel('X','XW',(2.12,2.22),'XP',(1.82,2.08),[(.07,-.2,0),(.16,.02,2.34),(.07,2.34,2.87)],spokes=4,rim=.30,sw=.15,mat=22)
wheel('U','UW',(1.86,1.97),'UP',(2.06,2.28),[(.07,-.2,0),(.14,.02,2.34),(.07,2.34,2.87)],spokes=4,rim=.30,sw=.15,mat=22)
def vwheel(nm,up,lo):
    a=Mesh(); N,mo=G['VW']; ext(crossed(gear_outline(N,mo).difference(disc(0,0,.2)),1.12,.5,3,.22,fil=.12),2.12,2.24,.018,3,25,8,a); part(up,a)
    b=Mesh(); N,mo=G['VP']; ext(gear_outline(N,mo,'p'),1.80,2.06,.015,23,0,0,b); shaft(b,[(.07,-.2,0),(.15,.02,2.34),(.07,2.34,2.87)]); part(lo,b)
vwheel('V','V1u','V1l'); vwheel('V','V2u','V2l')
# click + spring on the ratchet: fixed post, moves by code
ck=Mesh(); 
part_click=Polygon([(-.05,.22),(.16,.22),(.95,.10),(1.30,-.02),(1.28,-.13),(.90,-.13),(.15,-.24),(-.1,-.22)]).union(disc(0,0,.27)); ext(part_click,1.9,2.06,.03,4,0,0,ck); shaft(ck,[(.11,1.6,2.15)]); d=disc(0,0,.22); ext(d.difference(box(-1,-.04,1,.04)),2.06,2.18,.03,6,6,6,ck); part('click',ck)
# rotor ------------------------------------------------------------------------
rot=Mesh(); N,mo=G['ROT']; ro_=12.7
inner=[]; pitch=2*pi/N
for i in range(N):
    a=i*pitch; h_=pitch*.24
    for r,x in((ro_+.13,-pitch*.5),(ro_+.12,-h_*1.25),(ro_,-h_),(ro_-.08,-h_*.72),(ro_-.115,-h_*.3),(ro_-.115,h_*.3),(ro_-.08,h_*.72),(ro_,h_),(ro_+.12,h_*1.25)): inner.append((r*np.cos(a+x+pitch/2),r*np.sin(a+x+pitch/2)))
ext(disc(0,0,13.75,360).difference(Polygon(inner)),2.02,2.26,.03,5,23,0,rot)
def arcband(r0,r1,a0,a1,n=200): a=np.linspace(a0,a1,n); return Polygon(np.r_[np.c_[r0*np.cos(a),r0*np.sin(a)],np.c_[r1*np.cos(a),r1*np.sin(a)][::-1]])
band=arcband(13.02,14.42,-pi/2,pi/2,360).buffer(-.12,quad_segs=8).buffer(.12,quad_segs=8)
pan=arcband(13.30,14.14,-pi/2+.05,-.50,160).buffer(-.1).buffer(.1); pan2=arcband(13.30,14.14,.50,pi/2-.05,160).buffer(-.1).buffer(.1)
ext(band.difference(unary_union([pan,pan2])),1.68,3.05,.07,26,27,8,rot); ext(unary_union([pan,pan2]).buffer(.01),2.6,2.97,.0,21,21,21,rot)
def arctext(m,s,h,rad,ang,z,dz,mat,spacing=.12,out=True):
    ps,w=text_poly(s,h,spacing=spacing); 
    for g,x,cw in ps:
        if g.is_empty: continue
        t=(x+cw/2-w/2)/rad; a=ang-t if out else ang+t; g=affinity.translate(g,-cw/2,0 if out else 0); g=affinity.rotate(g,(a-pi/2 if out else a+pi/2)/D,origin=(0,0)); rr=rad if out else rad; g=affinity.translate(g,rr*np.cos(a),rr*np.sin(a)); ext(g,z,z+dz,0.0,mat,mat,mat,m)
arctext(rot,'OPUS 5.6  ·  ONLY CODE',.62,13.43,0,3.045,.02,14)
part('rotor',rot)
# motion work + hands ------------------------------------------------------------
can=Mesh(); ext(gear_outline(*G['CAN'],'p'),2.62,2.98,.02,23,0,0,can); shaft(can,[(.42,2.55,4.62),(.36,4.62,4.70)])
def hand(Lh,w,tail,hub): # skeleton leaf with luminous tip
    t=np.linspace(0,1,60); wd=w*np.sin(pi*np.clip(t,0,1)**.8)**.75*.5+.05*(1-t)+.03; x=.6+t*(Lh-.6); leaf=Polygon(np.r_[np.c_[x,wd],np.c_[x,-wd][::-1]]); hole=leaf.buffer(-.13).intersection(box(1.2,-2,Lh*.62,2)).buffer(-.04).buffer(.04); lum=leaf.buffer(-.13).intersection(box(Lh*.66,-2,Lh*.93,2)).buffer(-.03).buffer(.03)
    return unary_union([leaf,disc(0,0,hub),line([(0,0),(-tail,0)],.12),line([(0,0),(1.2,0)],.16)]).difference(hole).difference(lum).difference(disc(0,0,.36)),lum
g,l=hand(12.4,.95,2.6,.72); ext(g,4.50,4.64,.045,8,8,8,can); ext(l,4.52,4.62,.0,15,15,15,can); ext(disc(0,0,.36),4.5,4.72,.05,8,8,8,can); part('minute',can)
hr=Mesh(); ext(crossed(gear_outline(*G['HW']).difference(disc(0,0,.46)),1.85,.75,4,.2,fil=.12),2.98,3.10,.018,3,25,8,hr); rev([(.62,3.1),(.62,4.3)],23,64,hr); g,l=hand(8.0,1.25,1.6,.86); ext(g.difference(disc(0,0,.46)),4.12,4.27,.05,8,8,8,hr); ext(l,4.14,4.25,.0,15,15,15,hr); part('hour',hr)
mw=Mesh(); ext(crossed(gear_outline(*G['MWH']).difference(disc(0,0,.12)),1.72,.5,4,.18,fil=.12),2.64,2.77,.018,3,25,8,mw); ext(gear_outline(*G['MP'],'p'),2.77,3.14,.02,23,0,0,mw); shaft(mw,[(.12,2.5,3.2)]); d=disc(0,0,.26); ext(d.difference(box(-1,-.05,1,.05)),3.16,3.30,.03,6,6,6,mw); part('minwheel',mw)
sh=Mesh(); ext(unary_union([disc(0,0,.22),Polygon([(-.75,.05),(2.05,.02),(2.05,-.02),(-.75,-.05)]),disc(-.72,0,.14)]),2.86,2.92,.012,6,6,6,sh); part('second',sh)
# seconds ring
sr=Mesh(); ring=disc(*F,2.42,160).difference(disc(*F,1.98,160)); ext(ring,2.56,2.64,.02,14,23,0,sr)
for i in range(60):
    a=i*6*D; r0=2.08 if i%5 else 2.03; q=affinity.rotate(box(r0,-.012 if i%5 else -.022,2.34,.012 if i%5 else .022),a/D,origin=(0,0)); ext(affinity.translate(q,*F),2.638,2.646,0,15,15,15,sr)
for a in(20,140,255): rev([(.10,1.9 if a!=140 else 2.45),(.10,2.6)],23,24,sr) if 0 else None
# ---------- case, dial flange ---------------------------------------------------
fl=Mesh(); rev([(14.62,1.0),(14.62,3.35),(14.75,3.42),(16.25,4.55),(16.3,4.8)][::-1],[14,14,0,14],256,fl)
sl=np.arctan2(4.55-3.42,16.25-14.75)
def onslope(m,ang,r):
    z=3.42+(r-14.75)*np.tan(sl); c,s=np.cos(ang),np.sin(ang); M=np.eye(4); M[:3,0]=[c*np.cos(sl),s*np.cos(sl),np.sin(sl)]; M[:3,1]=[-s,c,0]; M[:3,2]=[-c*np.sin(sl),-s*np.sin(sl),np.cos(sl)]; M[:3,3]=[r*c,r*s,z]; fl.merge(m,M)
for i in range(60):
    a=pi/2-i*6*D
    if i%5: m=Mesh(); ext(box(-.32,-.035,.32,.035),0,.02,0,15,15,15,m); onslope(m,a,15.75)
    else:
        for off in((-.26,.26) if i==0 else (0,)): m=Mesh(); w=.21; ext(box(-.95,-w,.70,w),0,.34,.07,4,8,8,m); ext(box(-.72,-.09,.46,.09),.338,.35,0,15,15,15,m); onslope(m,a+off/15.4,15.45)
part('flange',fl); part('secring',sr)
cs=Mesh()
rev([(17.6,-3.3),(19.2,-2.9),(20.15,-1.6),(20.15,3.55),(20.0,3.75),(19.75,3.85),(19.70,4.15),(19.45,4.45),(17.55,5.95),(17.25,6.02),(16.95,5.95),(16.5,5.45),(16.38,5.4),(16.38,3.0)],[24,24,23,24,24,24,24,24,24,24,24,24,24],360,cs)
rev([(.001,-3.3),(17.6,-3.3)],24,200,cs); rev([(14.55,1.6),(14.55,-1.2),(0.001,-1.2)],22,200,cs) 
from scipy.interpolate import splprep,splev
def curve(p,n=70): k,_=splprep(np.array(p,float).T,s=0,k=min(3,len(p)-1)); return np.array(splev(np.linspace(0,1,n),k)).T
lugp=Polygon(np.r_[curve([(16.6,3.3),(19.3,3.25),(21.9,2.25),(23.9,.25),(24.9,-1.9)]),curve([(24.95,-2.5),(24.7,-3.05),(24.1,-3.15)],12),curve([(23.4,-2.9),(22.2,-2.0),(20.6,-1.75),(18.5,-1.8),(16.6,-1.8)])])
lg=ext(lugp,0,2.6,.20,4,24,24)
for sx in(-1,1):
    for sy in(-1,1):
        x0=10.2 if sx>0 else -12.8; M=np.eye(4); M[:3,0]=[0,sy,0];M[:3,1]=[0,0,1];M[:3,2]=[1,0,0]; M[:3,3]=[x0,0,0]
        v,n,t,m=lg.arr(); cs.add(v@M[:3,:3].T+M[:3,3],n@M[:3,:3].T,t,m)
cr=Mesh(); k=gear_outline(34,.19,'p'); k=k.buffer(.06).buffer(-.06); ext(k,0,3.0,.22,24,24,24,cr); rev([(1.9,-1.2),(1.9,0)],24,64,cr); M=np.eye(4); M[:3,0]=[0,1,0];M[:3,1]=[0,0,1];M[:3,2]=[1,0,0];M[:3,3]=[21.0,0,1.0]; cs.merge(cr,M); part('case',cs)
xt=Mesh(); rev([(16.34,4.95),(16.34,6.1),(16.0,6.35),(.001,6.35)],13,256,xt); rev([(.001,4.95),(16.34,4.95)],13,200,xt); part('crystal',xt,2)
# strap ----------------------------------------------------------------------------
def strap(sy):
    M=Mesh(); s=np.linspace(0,1,260); y=20.9+s*62; zc=np.interp(y,[20,22.5,25.5,29,34,90],[-.6,-.75,-1.7,-2.35,-2.62,-2.62]); from scipy.ndimage import gaussian_filter1d; zc=gaussian_filter1d(zc,9,mode='nearest'); th_=np.interp(y,[20,40,60],[2.0,1.45,1.25]); hwid=np.interp(y,[20,60],[9.95,8.6]); u=np.linspace(-1,1,61)
    prof=np.clip(1-np.abs(u)**7,0,1)**.5; dome=.30*np.exp(-(u/.62)**4)
    V=np.stack([hwid[:,None]*u[None],np.repeat(sy*y[:,None],61,1),zc[:,None]+th_[:,None]*(.5*prof+dome*.9)[None]-.0],-1); 
    # stitch groove
    e=np.exp(-((np.abs(u)-.86)/.02)**2)*.10; V[...,2]-=e[None]
    gu=np.gradient(V,axis=0); gv=np.gradient(V,axis=1); N=np.cross(gv,gu)*(1 if sy>0 else -1); N*=np.sign(N[...,2:3]+1e-9)
    I=np.arange(260*61).reshape(260,61); a,b,c,d_=I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]; t=np.stack([np.stack([a,b,c],-1),np.stack([a,c,d_],-1)],2).reshape(-1,3); M.add(V.reshape(-1,3),N.reshape(-1,3),t,16)
    # stitches
    yy=np.arange(23.2,82,1.55)
    for q in yy:
        i=np.interp(q,y,np.arange(260)); i0=int(i); j=int(.93*30+30)
        for sx in(-1,1):
            j=np.argmin(abs(u-sx*.86)); p=V[i0,j]; p2=V[min(i0+4,259),j]; d=p2-p; d/=np.linalg.norm(d); cap_=Mesh(); rr=.17; pr=[(0.0001,-.52)]+[(rr*np.sin(k/5*pi/2),-.40-.12*np.cos(k/5*pi/2)) for k in range(1,6)]+[(rr*np.cos(k/5*pi/2),.40+.12*np.sin(k/5*pi/2)) for k in range(0,5)]+[(.0001,.52)]
            rev(pr,17,14,cap_); z=d; x=np.cross([0,0,1.],z);x/=np.linalg.norm(x); yv=np.cross(z,x); R=np.eye(4);R[:3,0]=x;R[:3,1]=yv;R[:3,2]=z;R[:3,3]=p+[0,0,.10]; M.merge(cap_,R)
    return M
sp=strap(1); sp.merge(strap(-1)); part('strap',sp)
# spring bars hidden. stone + water ------------------------------------------------
rng=np.random.default_rng(5)
def vnoise(x,y,seed):
    r=np.random.default_rng(seed); G_=r.random((256,256)); xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);fx=x-xi;fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy); g=lambda a,b:G_[a%256,b%256]
    return (g(xi,yi)*(1-fx)+g(xi+1,yi)*fx)*(1-fy)+(g(xi,yi+1)*(1-fx)+g(xi+1,yi+1)*fx)*fy
def fb(x,y,s,o=6): return sum(.5**(i+1)*vnoise(x*2.03**i+i*7,y*2.03**i+3*i,s+i) for i in range(o))
WL=-.02
def hstone(x,y):
    a=fb(x*.035,y*.035,1,4); w=fb(x*.09,y*.09,11,3); q=(a*3.0+w*.9+.012*x-.006*y)*2.6; st=np.floor(q); f=q-st; u=np.clip((f-.80)/.20,0,1); stp=st+u*u*(3-2*u); base=.34*(stp-4.6)+.05*(fb(x*.10,y*.08,60,2)-.5); k=np.clip((base-WL-.04)/.12,0,1); return base+k*(.13*(fb(x*.22,y*.16,60,5)-.42)+.035*(fb(x*1.3,y*1.3,70,3)-.5))
SZ=-3.42
def tile(x0,x1,nx,y0,y1,ny,M,cut=None):
    xs=np.linspace(x0,x1,nx);ys=np.linspace(y0,y1,ny);x,y=np.meshgrid(xs,ys,indexing='ij'); h=hstone(x,y); r=np.hypot(x,y); lim=.0; h=np.minimum(h,np.where(np.abs(x)<11,0.02,9)); h=np.minimum(h,np.where(r<22,.05,9)); wet=h<WL; H=np.where(wet,WL,h); e=.02
    hx=(hstone(x+e,y)-hstone(x-e,y))/(2*e);hy=(hstone(x,y+e)-hstone(x,y-e))/(2*e); men=np.clip((h-WL)/.05,0,1); hx=hx*men;hy=hy*men
    N=np.stack([np.where(wet,0,-hx),np.where(wet,0,-hy),np.ones_like(x)],-1); V=np.stack([x,y,H+SZ],-1); I=np.arange(nx*ny).reshape(nx,ny); a,b,c,d=I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]; t=np.stack([np.stack([a,b,c],-1),np.stack([a,c,d],-1)],2).reshape(-1,3); M.add(V.reshape(-1,3),N.reshape(-1,3),t,18); return wet.mean()
stn=Mesh(); gx=np.linspace(-140,140,60); X_,Y_=np.meshgrid(gx,gx,indexing='ij'); I=np.arange(3600).reshape(60,60); a_,b_,c_,d_=I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]
stn.add(np.stack([X_,Y_,np.full_like(X_,SZ)],-1),np.tile([0,0,1.],(3600,1)),np.stack([np.stack([a_,b_,c_],-1),np.stack([a_,c_,d_],-1)],2).reshape(-1,3),18); part('stone',stn)
# beads of water on polished black stone
dr=Mesh(); put=[]; cell={}
def bead(x,y,rad):
    nt=40 if rad>.35 else 22; np_=11 if rad>.35 else 7; th=np.arange(nt)*2*pi/nt; hh=rad*(.62-.16*min(1,rad/1.6))*rng.uniform(.9,1.1); q=rng.uniform(0,6.28,3); w=1+min(.13,.05+.06*rad)*np.sin(2*th+q[0])+.05*min(1,rad)*np.sin(3*th+q[1])+.03*min(1,rad)*np.sin(5*th+q[2])
    t=np.linspace(0,pi/2,np_); rr=np.r_[.93,np.sin(pi/2-t)[:-1]**.92]; zz=np.r_[-.04,hh*np.sin(t[:-1])]; V=np.stack([np.outer(rr,w*np.cos(th))*rad,np.outer(rr,w*np.sin(th))*rad,np.repeat(zz[:,None],nt,1)],-1); n=len(rr); V=np.r_[V.reshape(-1,3),[[0,0,hh]],[[0,0,-.04]]]; T_=[]
    for i in range(n-1):
        for j in range(nt): k=(j+1)%nt; T_+=[(i*nt+j,i*nt+k,(i+1)*nt+k),(i*nt+j,(i+1)*nt+k,(i+1)*nt+j)]
    for j in range(nt): k=(j+1)%nt; T_+=[((n-1)*nt+j,(n-1)*nt+k,n*nt),(k,j,n*nt+1)]
    T_=np.array(T_); N_=np.zeros_like(V); fn=np.cross(V[T_[:,1]]-V[T_[:,0]],V[T_[:,2]]-V[T_[:,0]])
    for c in range(3): np.add.at(N_,T_[:,c],fn)
    dr.add(V+[x,y,SZ],N_,T_,19)
tries=0
sizes=np.sort(np.r_[rng.uniform(1.3,2.5,26),rng.uniform(.6,1.3,120),rng.uniform(.25,.6,600),rng.uniform(.07,.25,2600)])[::-1]
for rad in sizes:
    for _ in range(12):
        R0=22+78*rng.random()**.8; a0=rng.uniform(0,2*pi); x,y=R0*np.cos(a0),R0*np.sin(a0)
        if (abs(x)<11.6+rad) or np.hypot(x,y)<21+rad or (abs(y)<3.4+rad and 0<x<26): continue
        c=(int(np.floor(x/5)),int(np.floor(y/5))); ok=True
        for i in(-1,0,1):
            for j in(-1,0,1):
                for(u,v,w) in cell.get((c[0]+i,c[1]+j),[]):
                    if (u-x)**2+(v-y)**2<(1.16*(w+rad)+.05)**2: ok=False
        if ok: cell.setdefault(c,[]).append((x,y,rad)); bead(x,y,rad); break
part('drops',dr)
# dust and one or two fibres on the movement
du=Mesh()
def zsurf(p):
    q=Point(*p)
    for g,z in((g3,3.95),(g2,2.9),(g1,2.5)):
        if g.buffer(-.18).contains(q): return z
    return 0. if np.hypot(*p)<12.2 and np.hypot(*(p-B))>5.5 else None
n=0
while n<420:
    p=rng.uniform(-12.3,12.3,2); z=zsurf(p)
    if z is None: continue
    if z==0 and rng.random()<.6: continue
    r=rng.uniform(.004,.011)*(1 if rng.random()<.93 else 1.8); m=Mesh(); k=5; V=rng.normal(size=(12,3)); V/=np.linalg.norm(V,axis=1,keepdims=True); from scipy.spatial import ConvexHull; Hh=ConvexHull(V); m.add(V*r*rng.uniform(.6,1.2,(12,1)),V,Hh.simplices,20); du.merge(m,Tr(p[0],p[1],z+r*.6)); n+=1
for _ in range(9):
    while True:
        p=rng.uniform(-11,11,2); z=zsurf(p)
        if z: break
    a=rng.uniform(0,6.28); c=rng.uniform(-3,3); pts=[p]
    for i in range(14): a+=c*.05; pts.append(pts[-1]+.035*np.array([np.cos(a),np.sin(a)]))
    ext(LineString(pts).buffer(.0035,quad_segs=2),z+.004,z+.011,0,20,20,20,du)
part('dust',du)
# ---------- springs (solved, not drawn) -------------------------------------------
def hairspring():
    from numpy.linalg import solve
    Nt=9.5; a,b=.40,HR; n=1600; ph=np.linspace(0,1,n); 
    phi=ph*2*pi*Nt; r=a+(b-a)*ph; s=np.cumsum(np.r_[0,np.hypot(np.diff(r*np.cos(phi)),np.diff(r*np.sin(phi)))]); Ls=s[-1]; S=np.linspace(0,Ls,n); phS=np.interp(S,s,phi); off=HA-2*pi*Nt; x0=(a+(b-a)*phS/(2*pi*Nt)); X=np.c_[x0*np.cos(phS+off),x0*np.sin(phS+off)]
    d=np.gradient(X,S,axis=0); tang=np.unwrap(np.arctan2(d[:,1],d[:,0])); ds=S[1]; kap=np.diff(tang)/ds
    end=X[-1].copy(); tend=tang[-1]
    def integ(beta,p):
        c,q=np.cos(beta),np.sin(beta); x=np.array([c*X[0,0]-q*X[0,1],q*X[0,0]+c*X[0,1]]); 
        # fixed point: force terms use previous iterate of the shape
        Y=integ.Y; k=kap+p[0]+p[1]*Y[:-1,1]+p[2]*Y[:-1,0]; t=np.r_[tang[0]+beta,tang[0]+beta+np.cumsum(k)*ds]; tm=(t[1:]+t[:-1])/2; Z=np.r_[x[None],x+np.cumsum(np.c_[np.cos(tm),np.sin(tm)],0)*ds]; return Z,t
    integ.Y=X.copy(); Z0,t0=integ(0,np.zeros(3)); end=Z0[-1]; tend=t0[-1]
    out={}
    for sg_ in(1,-1):
        p=np.zeros(3); integ.Y=X.copy()
        for deg in range(0,312,3):
            be=sg_*deg*D
            for it in range(12):
                Z,t=integ(be,p); e=np.r_[Z[-1]-end,t[-1]-tend]; integ_old=integ.Y; J=np.zeros((3,3))
                for q in range(3): dp_=np.zeros(3); dp_[q]=1e-6; Z2,t2=integ(be,p+dp_); J[:,q]=(np.r_[Z2[-1]-end,t2[-1]-tend]-e)/1e-6
                p=p-solve(J,e); Z,t=integ(be,p); integ.Y=Z
                if np.abs(e).max()<1e-7 and it>1: break
            out[sg_*deg]=Z[::2].copy()
        print('hairspring',sg_*deg,'residual',np.abs(e).max(),'min gap r',np.hypot(*Z.T).min(),np.hypot(*Z.T).max())
    ks=sorted(out); return np.array([out[k] for k in ks],np.float32),ks[0]*D,3*D
def mainspring():
    Ro,Ra,h,Ls=4.36,1.16,.105,300.; T=[]; 
    for iw in range(41):
        w=iw*.05; N0=None
        n=np.linspace(0,1,3000)
        # packed coils on the wall, then a bridge to coils on the arbor
        def shape(n1,nb,na): 
            Nt=n1+nb+na; q=n*Nt; r1=Ro-h*np.minimum(q,n1); rs=Ro-h*n1; re=Ra+h*na; u=np.clip((q-n1)/nb,0,1); r=np.where(q<n1,r1,np.where(q<n1+nb,rs+(re-rs)*(u*.75+.25*u*u*(3-2*u)),re-h*(q-n1-nb))); return r,q*2*pi
        na=1.5+w*.9; nb=4.0+w*.4
        lo,hi=1.,26.
        for _ in range(50):
            m=(lo+hi)/2; r,p=shape(m,nb,na); L_=np.sum(np.hypot(np.diff(r),r[1:]*np.diff(p))); lo,hi=(m,hi) if L_<Ls else (lo,m)
        r,p=shape(m,nb,na)
        # inner end must sit at arbor angle 2 pi w: nudge the free bridge
        T.append((r,p,m+nb+na))
    base=T[0][2]; out=[]
    for iw,(r,p,Nt) in enumerate(T):
        w=iw*.05; tgt=base+w; p=p*(tgt/Nt) ; a=-(p) ; a=a-a[0]+1.0 ; a=1.0+p ; out.append(np.c_[r*np.cos(a),r*np.sin(a)][::2])
    print('mainspring turns',base); return np.array(out,np.float32),0.,.05
import os,pickle
if os.path.exists('spr.pkl') and 'springs' not in sys.argv: hs,ms=pickle.load(open('spr.pkl','rb'))
else: hs=hairspring(); ms=mainspring(); pickle.dump((hs,ms),open('spr.pkl','wb'))
def write(fn):
    vb=[];ib=[];mb=[];mt=[];vo=to=0
    for m in Ms:
        v,n,t,k=m.arr(); vb.append(np.c_[v,n]);ib.append(t);mb.append(k);mt.append((vo,to,len(v),len(t)));vo+=len(v);to+=len(t)
    f=open(fn,'wb'); f.write(struct.pack('<4I',0x57544348,vo,to,len(Ms))); np.concatenate(vb).astype('<f4').tofile(f);np.concatenate(ib).astype('<u4').tofile(f);np.concatenate(mb).astype('<u4').tofile(f);np.array(mt,'<u4').tofile(f);np.array(mask,'<u4').tofile(f)
    for (tab,a0,st),z0,z1,th,mat in((hs,2.78,2.88,.032,11),(ms,.42,1.52,.085,12)): f.write(struct.pack('<2I2f3fI',tab.shape[0],tab.shape[1],a0,st,z0,z1,th,mat)); tab.tofile(f)
    f.close(); open('names.txt','w').write('\n'.join(names)); print('verts',vo,'tris',to,'parts',len(Ms))
write('scene.bin')
