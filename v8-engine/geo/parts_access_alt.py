"""Alternator and brackets. Local frame (a,b,c)=(Y-ALT.y, Z-ALT.z, X)."""
from access_util import *
AX=(ALT['y'],ALT['z']);RA=-CRANK_PULLEY_R/ALT['r_pulley'];PR=ALT['r_pulley']
ROT=dict(axis=AX,anim='spin',cut='keep',tags=dict(ratio=round(RA,5)),sys='electric')
EX=lambda d:dict(explode=(1,-.55,.25,d))
SL=36;NP=12;S0,S1=264.,288.     # stator stack
BA=[.15+i*pi/2 for i in range(4)];BR=66.6
LUG=(-23.,-77.);ADJ=(58.,52.)    # pivot lug and belt-tension lug
def ring(n,r0,r1,w0,w1,c0,c1,off=0): # wedge windows
    P=[(r0,-w0),(r1,-w1),(r1,w1),(r0,w0)];q=[(r*np.cos(a),r*np.sin(a)) for r,a in P];s=ext(cs(orient(q)).offset(-1.5,m3.JoinType.Miter,2.).offset(1.5,m3.JoinType.Round,2.,6),c0,c1);return [Rz(s,off+i*2*pi/n) for i in range(n)]
# ---- stator
lam=circle(62.5,n=48)-circle(46.,n=36)
slot=[(45,-1.3),(47.2,-1.3),(48,-2.75),(58.3,-2.75),(58.3,2.75),(48,2.75),(47.2,1.3),(45,1.3)]
import math
def r2(P,a): c,s=math.cos(a),math.sin(a);return [(x*c-y*s,x*s+y*c) for x,y in P]
lam=lam-CS.batch_boolean([cs(r2(slot,(i+.5)*2*pi/SL)) for i in range(SL)]+[circle(3.2,BR*np.cos(a)-0,BR*np.sin(a),20) for a in BA],m3.OpType.Add)
st=ext(lam,S0,S1)-union([tube(64,62.1,.6,c,48) for c in np.arange(S0+4.5,S1-3,5.)])
reg('alt_stator_core',M(st,'steel'),'Stator core','A stack of thin steel sheets with 36 slots for the copper wire. Thin sheets are used because a solid ring would heat up from electric currents swirling inside the steel.',axis=AX,cut='clip',sys='electric',order=.27,**EX(330))
def hairpins(slots,r_in,r_out,c0,c1,span,rise,n,wire,seg=8,phase=.5,N=None,ends=(1,1),kink=.12):
    """one V-shaped end turn from slot i (inner layer) to i+span (outer layer), each with half of its straight legs"""
    out=[];mid=(c0+c1)/2
    for i in slots:
        for e in (0,1):
            if not ends[e]: continue
            t=np.r_[0,[.12,.5-kink],.5,[.5+kink,.88],1.];a=(i+phase+span*np.clip((t-.04)/.92,0,1))*2*pi/N;R=r_in+(r_out-r_in)*np.clip((t-.5+kink)/(2*kink),0,1)
            h=4+(rise-4)*(1-np.abs(2*t-1)**1.25);h[[0,-1]]=0.5
            a=np.r_[a[0],a,a[-1]];R=np.r_[R[0],R,R[-1]];h=np.r_[-(c1-c0)/2,h,-(c1-c0)/2]
            if e: # far end links the outer layer back to the inner one, so the coils form one continuous wave
                R=r_in+r_out-R
            C=(c1+h) if e==0 else (c0-h);out.append(pipe(np.c_[R*np.cos(a),R*np.sin(a),C],wire,seg))
    return out
w=hairpins(range(0,1),50.2,55.9,S0,S1,3,13.,0,2.15,6,N=SL)
ph=M(union(w),'winding')
reg('alt_winding',ph,'Stator winding','Three separate copper windings, each one third of a step behind the last. As the magnets sweep past they push current back and forth in each one, more than 500 times a second at highway speed.',axis=AX,cut='clip',sys='electric',inst=[dict(at=rotz(i*2*pi/SL),label='Stator winding, phase %s'%'ABC'[i%3]) for i in range(SL)],order=.27,**EX(330))
# ---- rotor
def finger():
    na,nc=5,6;P=np.zeros((nc,na,3));t=np.zeros((nc,na));N=np.zeros_like(P);cc=np.linspace(259.,292.5,nc)
    for i,c in enumerate(cc):
        f=(c-259)/33.5;ha=(12.6-6.3*f)*D;ro=45.4 if 0<i<nc-1 else 44.9;ri=33.5+6.5*f
        for j,q in enumerate(np.linspace(-1,1,na)):
            an=q*ha;P[i,j]=((ro+ri)/2*np.cos(an),(ro+ri)/2*np.sin(an),c);N[i,j]=(np.cos(an),np.sin(an),0);t[i,j]=ro-ri
    return slab(P,N,t)
arm=ext(cs([(0,-9),(30,-7.5),(43.5,-9.2),(44.9,-4.5),(45.1,0),(44.9,4.5),(43.5,9.2),(30,7.5),(0,9)]),259,266.5)
claw=union([Rz(finger()+arm,i*pi/3) for i in range(6)]+[cyl(21,16.8,259,40)])-cyl(9.55,60,250,40)
fl=np.diag([1.,-1,-1,1.]);cm=(259+292.5)/2
A2=rotz(pi/6)@fl;z0=bb(claw)[:,2].mean()
A2[2,3]=2*(S0+S1)/2-2*z0
reg('alt_claw_pole',M(claw,'steel'),'Rotor claw pole','Two of these steel claws interlock like fingers. One set becomes six north magnetic poles and the other six south poles, so the magnetism flips 12 times per turn.',inst=[dict(label='Rotor claw pole, north'),dict(at=A2,label='Rotor claw pole, south')],order=.27,**EX(400),**ROT)
fz=[(21.2,267.2),(31.5,267.2)];k=9;zz=np.linspace(267.6,284.4,2*k+1)
prof=[(21.2,267.2),(31.6,267.2)]+[(32.2 if i%2 else 31.5,z) for i,z in enumerate(zz)]+[(31.6,284.8),(21.2,284.8)]
reg('alt_field_coil',M(rev(prof,32),'winding'),'Rotor field coil','A coil of thin wire hidden inside the claws. Just 4 amps through it turns the whole rotor into a magnet, and changing that small current controls the full 60 amp output.',order=.27,**EX(400),**ROT)
shaft=rev([(0,238.4),(7,238.4),(7.6,239),(7.6,252),(9.5,252.2),(9.5,302.8),(8.52,303),(8.52,361),(8,361),(8,374.4),(7.2,375.2),(0,375.2)],32)
reg('alt_shaft',M(shaft,'ground'),'Alternator shaft','Spins about 2.3 times for every turn of the engine. At full engine speed that is well over 12,000 rpm.',order=.27,**EX(400),**ROT)
slip=M(rev([(7.65,239.4),(12,239.4),(12,257.6),(9.6,257.6),(9.6,251.9),(7.65,251.9)],28),'plastic')
slip=cut(slip,tube(13,11.2,5.2,240.2,28),tube(13,11.2,5.2,247.2,28))+M(tube(12.8,11.2,5.0,240.3,28,.3),'copper')+M(tube(12.8,11.2,5.,247.3,28,.3),'copper')
slip=slip+M(pipe([(11.4,0,257),(15,0,258),(19,0,258)],.8,6),'copper')
reg('alt_slip_rings',slip,'Slip rings','Two smooth copper bands that carry current into the spinning coil. The brushes slide on them millions of times without wearing a groove, because the current is so small.',order=.27,**EX(400),**ROT)
# ---- bearings
def bearing(key,ri,ro,c0,wd,nb,rb,lab,info,ex):
    rm=(ri+ro)/2;cc=c0+wd/2;ar=lambda s:[(rm+s*(rb+.05)*np.sin(t),cc+(rb+.05)*np.cos(t)) for t in np.linspace(.95,pi-.95,5)]
    outer=rev([(ro,c0),(ro,c0+wd),(rm+rb*.62,c0+wd)]+ar(1)+[(rm+rb*.62,c0)],32);inner=rev([(ri,c0),(rm-rb*.62,c0)]+ar(-1)[::-1]+[(rm-rb*.62,c0+wd),(ri,c0+wd)],32)
    return M(outer,'machined'),M(inner,'ground')
fo,fi=bearing('f',8.6,21.,304.5,11.,8,3.6,'','',0)
reg('alt_front_bearing',fi,'Front bearing inner ring','Takes the sideways pull of the belt. It is sealed and greased for life.',order=.26,**EX(500),**ROT)
reg('alt_front_bearing_balls',M(T(MF.sphere(3.6,20),14.8,0,310),'ground'),'Bearing ball','Eight hardened balls, rounder than almost anything else on the engine.',inst=[dict(at=rotz(a)) for a in np.arange(8)*pi/4],order=.26,**EX(500),**{**ROT,'tags':dict(ratio=round(RA*.37,5))})
reg('alt_front_bearing_ring',fo,'Front bearing outer ring','Held still in the front housing while the balls roll inside it.',axis=AX,cut='clip',sys='electric',order=.26,**EX(500))
# ---- housings: die-cast aluminium, cut to show the works
def boss(r,p,c0,c1): return ccyl(r,c1-c0,c0,.8,14).translate((p[0],p[1],0))
BP_=[(BR*np.cos(a),BR*np.sin(a)) for a in BA]
fh=rev([(25.5,302.3),(25.5,316.2),(24.5,317.2),(9.6,317.2),(9.6,316),(21.05,316),(21.05,303.6),(23.4,302.3)],40)      # bearing cup with front lip
fh=fh+rev([(23,309.5),(23,313),(50,313),(60,310.5),(64.8,305),(65.8,300),(65.8,285),(62.75,285),(62.75,288.2),(61.6,288.4),(61.6,299.5),(60.6,303),(57,306.8),(49,309.5)],48)
fh=cut(fh,ring(10,30,56,.185,.225,300,320,pi/10),ring(10,61,70,.17,.17,292,301,pi/10))
rib=[Rz(rbox(22,57,-2.1,2.1,306.,315.2,0,.8),i*2*pi/10) for i in range(10)];fh=union(fh,rib)
fl1=ext(CS.batch_hull([circle(11.5,*LUG,20),circle(8,-34,-52,20),circle(8,0,-60,20)]),292.2,303.8);fl2=ext(CS.batch_hull([circle(9.5,*ADJ,20),circle(7,52,34,20),circle(7,34,52,20)]),294.2,303.8)
fh=cut(union(fh,[boss(6.4,p,285,308) for p in BP_],(fl1+fl2)-cyl(61.7,60,270,64)),[T(cyl(2.65,60,280,16),*p,0) for p in BP_],T(cyl(5.2,60,270,24),*LUG,0),T(cyl(4.3,60,270,24),*ADJ,0),cyl(61.7,14,285.5,64),cyl(62.75,3.4,284.9,48),(cyl(61.7,14,285.5,64).trim_by_plane((0,0,-1),-299.4)))
FC=[(23.3*np.cos(a),23.3*np.sin(a)) for a in np.arange(3)*2*pi/3+.3]
reg('alt_front_housing',M(fh,'alu'),'Alternator front housing','A thin aluminium shell that holds the front bearing. The windows let the fan pull air through, because the copper inside can run hotter than boiling water.',axis=AX,cut='clip',sys='electric',order=.26,**EX(455))
rh=rev([(24.2,236.),(24.2,233.4),(62,234.2),(64.8,237),(65.8,241),(65.8,267),(62.75,267),(62.75,263.8),(61.6,263.6),(61.6,241.5),(60.6,238.8),(58.5,237.4),(46,237)],48)+rev([(0,230.6),(13.6,230.6),(14.6,231.6),(24.4,233.4),(24.4,236.6),(16.,236.6),(16.,238.6),(11.5,238.6),(11.5,234.),(0,234.)],32)
rh=union(cut(rh,ring(12,31,56,.10,.17,225,239.5,pi/12),ring(12,60,70,.14,.14,245,256,pi/12)),[boss(6.4,p,239,267) for p in BP_])
rh=cut(rh,[T(cyl(2.56,60,241.5,16),*p,0) for p in BP_],cyl(61.7,22.2,241.5,64),cyl(62.75,4,263.8,48),T(cyl(4.7,20,226,20),-44,26,0),[T(cyl(2.2,20,226,12),x_,y_,0) for x_,y_ in((33,-15),(33,15))])
reg('alt_rear_housing',M(rh,'alu'),'Alternator rear housing','Carries the rear bearing and all the electrical parts. Its metal also acts as the ground wire: the return current flows through the housing into the engine block.',axis=AX,cut='clip',sys='electric',order=.28,**EX(195))
nb=16;reg('alt_rear_bearing',M(tube(11.4,7.7,3.6,234.4,32,.3)-union([T(cyl(.9,5,234,8),9.6*np.cos(a),9.6*np.sin(a),0) for a in np.arange(nb)*2*pi/nb]),'ground') if 0 else M(union(tube(11.4,10.6,4,234.3,28),[T(cyl(1.2,3.8,234.4,8),9.35*np.cos(a),9.35*np.sin(a),0) for a in np.arange(nb)*2*pi/nb]),'ground'),'Rear needle bearing','Slim steel rollers carry the back end of the shaft, where there is no belt pull.',axis=AX,cut='keep',sys='electric',order=.28,**EX(225))
sh2=0
tb=rev([(0,243.5),(2,243.5),(2.45,244),(2.45,308.2),(0,308.2)],14)+T(hexhead(8,4.6),0,0,308.1)+T(ccyl(5.6,1.2,0,.3,20),0,0,308.05)
reg('alt_through_bolt',M(tb,'zinc'),'Through bolt','Four long bolts squeeze the front housing, the steel stator and the rear housing together like a sandwich.',axis=AX,inst=[dict(at=move(*p,0)) for p in BP_],sys='electric',order=.25,**EX(560))
# ---- electrics in the rear housing
def arcplate(r0,r1,a0,a1,c0,c1,rr=2): t=np.linspace(a0,a1,18);return ext(cs(orient(np.r_[np.c_[r0*np.cos(t),r0*np.sin(t)],np.c_[r1*np.cos(t),r1*np.sin(t)][::-1]])).offset(-rr,m3.JoinType.Miter,2.).offset(rr,m3.JoinType.Round,2.,10),c0,c1)
def dio(a0,a1):
    AA=np.linspace(a0+.33,a1-.33,3);pl=cut(M(arcplate(27.5,59.5,a0,a1,240.4,243.2),'alu_mach'),[T(cyl(6.36,20,235,24),46*np.cos(t),46*np.sin(t),0) for t in AA])
    return union([pl]+[M(Rz(box(29.5,34.5,-.55,.55,243,248.5),t),'alu_mach') for t in np.linspace(a0+.06,a1-.06,16)]),AA
D1,A1=dio(.62,.62+2.5);D2,A2_=dio(.62+2.56,.62+2.56+2.22);p=(46,0,0)
kw=dict(axis=AX,cut='whole',sys='electric',order=.28,**EX(265))
reg('alt_heatsink_pos',D1,'Output diode plate','A finned aluminium plate that carries three diodes and leads straight to the battery terminal. The fins sit in the airflow because the diodes waste about 1 volt as heat.',center=True,**kw)
reg('alt_heatsink_neg',D2,'Ground diode plate','The matching plate for the other three diodes. It is joined to the metal case, which leads back to the battery.',center=True,**kw)
dd=union([M(T(rev([(0,239.6),(5.6,239.6),(6.3,240.2),(6.3,244.6),(5.2,245.4),(0,245.4)],24),*p),'steel'),M(T(rev([(0,245.3),(2.8,245.3),(2.2,247.4),(0,247.6)],16),*p),'black'),M(pipe([(46,0,247),(47,0,248.3),(50,0,248.4)],.85,7),'copper')])
reg('alt_diode',dd,'Diode','A one-way valve for electricity. Six of them turn the back-and-forth current from the windings into the steady current a battery needs.',inst=[dict(at=rotz(t),label='Output diode' if i<3 else 'Ground diode') for i,t in enumerate([*A1,*A2_])],**kw)
# brush holder at angle 0 (+a side): two brushes pressed inward on the rings
bh=rbox(19.5,40,-7.5,7.5,239.4,253.6,1.5,.8);bh=cut(bh,box(18,37.5,-3.2,3.2,240.6,245.1),box(18,37.5,-3.2,3.2,247.6,252.1),box(22,36,2,9,241.6,244.2),box(22,36,2,9,248.6,251.2))
bh=bh+rbox(39.5,46,-15,15,239.4,243,2,.6)-union([T(cyl(2.3,9,237,14),43,s*11,0) for s in(1,-1)])
reg('alt_brush_holder',M(bh,'plastic'),'Brush holder','A plastic block that guides the two carbon brushes. The windows show how much brush is left: they usually outlast 150,000 km.',axis=AX,cut='clip',sys='electric',center=True,order=.28,**EX(240))
br=M(cut(rbox(12.95,26,-3,3,-2.1,2.1,.4,.3),T(Rx(cyl(12.85,30,-15,32),0),0,0,0)),'black')+M(pipe([(25,0,0),(29,1.2,.8),(33,-1.2,-.8),(38,0,0)],.5,6),'copper')
reg('alt_brush',br,'Carbon brush','A small block of soft carbon pressed on the copper ring by a spring. Carbon carries current and lubricates itself, so it needs no oil.',axis=AX,c0=0,inst=[dict(at=move(0,0,242.85)),dict(at=move(0,0,249.85))],cut='keep',sys='electric',order=.28,**EX(240))
reg('alt_brush_spring',M(Ry(coil(2.0,.3,11,6,6,10),pi/2).translate((26.2,0,0)),'spring'),'Brush spring','Keeps the brush touching the ring with about the weight of a small apple.',axis=AX,c0=0,inst=[dict(at=move(0,0,242.85)),dict(at=move(0,0,249.85))],cut='keep',sys='electric',order=.28,**EX(240))
# battery stud on the output plate
bs=M(rev([(0,221.8),(2.6,221.8),(3,222.2),(3,236.5),(4.55,236.8),(4.55,239.4),(0,239.4)],20),'copper')+M(T(tube(9,3.05,2.2,230.9,24),0,0,0)+tube(4.5,3.05,4.6,232.8,20),'red')+M(T(hexhead(10,4.6),0,0,225.9)-cyl(2.9,20,220,16),'brass')
reg('alt_battery_stud',T(bs,-44,26,0),'Battery terminal','The output bolt. All the power the car uses while running leaves through here: headlights, ignition, and recharging the battery.',axis=AX,center=True,cut='keep',sys='electric',order=.27,**EX(130))
# ---- fan and pulley outside
def ab(a0):
    P=np.zeros((5,3,3));N=np.zeros_like(P)
    for i,r in enumerate(np.linspace(30,59,5)):
        an=a0+.0*r
        for j,c in enumerate((321.4,326,330.5-(r<33)*3)): P[i,j]=(r*np.cos(an),r*np.sin(an),c);N[i,j]=(-np.sin(an),np.cos(an),0)
    return slab(P,N,1.5)
ang=np.cumsum([.40,.52,.44,.56,.42,.5,.46,.58,.41,.53,.47,.99]);ang=ang/ang[-1]*2*pi
af=rev([(8.6,330.2),(36,330.2),(60,329.6),(60.4,330.4),(60,331.6),(36,332.2),(8.6,332.2)],48);af=union(af,[ab(a) for a in ang]);af=cut(af,[T(cyl(4.2,9,327,18),21*np.cos(a),21*np.sin(a),0) for a in np.arange(6)*pi/3])
reg('alt_fan',M(af,'steel'),'Alternator fan','Sucks air through the alternator. The blades are spaced unevenly on purpose, so the fan makes a soft whoosh instead of a siren note.',order=.22,**EX(565),**ROT)
reg('alt_spacer',M(tube(12.5,8.6,11.9,318.1,32,.4),'steel'),'Fan spacer','Sets the gap between fan and housing.',order=.23,**EX(530),**ROT)
ap=vrim(PR,3.,2.4,n=40)+rev([(8.6,332.4),(16,332.4),(17,333.4),(17,341),(PR-10,341.5),(PR-8.2,344),(PR-8.2,354),(PR-10,356.5),(17,357),(16,360.2),(15.4,360.8),(8.6,360.8)],32)
reg('alt_pulley',M(ap,'zinc'),'Alternator pulley','Smaller than the crank pulley, so the alternator spins 2.3 times faster than the engine. That is why it can charge the battery even at idle.',order=.2,**{**ROT,'sys':'electric drive'},**EX(620))
nt=M(cut(T(hexhead(22,9),0,0,363)+tube(14,8.1,1.9,361,30,.3),cyl(8.1,30,355,28)),'zinc')
reg('alt_nut',nt,'Pulley nut','Clamps pulley, fan and front bearing together on the shaft.',order=.19,**EX(660),**ROT)
# ---- brackets: pivot bracket on the right head's front face, slotted brace to the water pump
XH=HEAD_X[1]-BANK_OFF+2.5        # front face of the right head
def hv_(u,v): p=bank(-1,u,v);return (p[1]-AX[0],p[2]-AX[1])
HB=[hv_(244.,-52.),hv_(246.,-12.)];pj=json.load(open('out/head_front.json')) if __import__('os').path.exists('out/head_front.json') else None
pl_=CS.batch_hull([circle(12,*HB[0],28),circle(12,*LUG,28)])+CS.batch_hull([circle(12,*HB[1],28),circle(12,*LUG,28)])+CS.batch_hull([circle(9,*HB[1],28),circle(9,*HB[0],28)])
pl_=pl_.offset(-6,m3.JoinType.Round,2.,12).offset(6,m3.JoinType.Round,2.,12)
hc_=(np.array(HB[0])+HB[1]+np.array(LUG))/3
brk=cext(pl_,XH+.2,XH+9.5,1.)-T(cyl(6.5,40,XH-10,28),*hc_,0);brk=brk+T(rev([(0,XH+8),(14,XH+8),(11,XH+16),(9.6,XH+30),(9.6,291.6),(9,292.1),(0,292.1)],32),*LUG,0)
for h in HB: # webs from the plate up to the tube
    d=np.array(h)-LUG;L_=np.linalg.norm(d);w=T(Rx(ext(cs(orient([(0,XH+8),(L_*.72,XH+8),(8.5,XH+50),(0,XH+50)])),-2.4,2.4),pi/2),0,0,0);brk=brk+T(Rz(w,np.arctan2(d[1],d[0])),*LUG,0)
brk=cut(brk,[T(cyl(5.3,40,XH-10,24),*h,0) for h in HB],[T(cyl(10.,60,XH+9.4,24),*h,0) for h in HB],T(cyl(5.25,200,XH-5,24),*LUG,0))
reg('alt_bracket',M(brk,'paint2'),'Alternator bracket','Bolts to the front of the cylinder head. The alternator swings on the long bolt through its tube, which is how the belt is tightened.',axis=AX,center=True,sys='electric',order=.3,explode=(1,-.55,.25,110))
bb_=bolt(10,32.2 if pj else 9.2,hh=6.5,washer=9.6,thread=10)
reg('alt_bracket_bolt',bb_,'Bracket bolt','Holds the bracket to the cylinder head.',axis=AX,c0=0,inst=[dict(at=move(*h,XH+9.45)) for h in HB],sys='electric',order=.3,explode=(1,-.55,.25,160))
pb=T(bolt(10,84.6,hh=6.5,washer=9.8,thread=14),0,0,303.9)
reg('alt_pivot_bolt',pb,'Pivot bolt','The hinge of the alternator. Loosen it a little and the whole alternator can swing out to tighten the belt.',axis=AX,inst=[dict(at=move(*LUG,0))],sys='electric',order=.25,explode=(1,-.55,.25,600))
# brace: arc slot centred on the pivot
pv=np.array(LUG);ad=np.array(ADJ);R_=np.linalg.norm(ad-pv);a0=np.arctan2(*(ad-pv)[::-1]);pump=np.array([-30.-AX[0],61+WATER_PUMP['z']-AX[1]])
arcp=lambda w,x0,x1,n=10:(lambda t:CS.batch_boolean([CS.batch_hull([circle(w,*(pv+R_*np.array([np.cos(p),np.sin(p)])),12),circle(w,*(pv+R_*np.array([np.cos(q),np.sin(q)])),12)]) for p,q in zip(t[:-1],t[1:])],m3.OpType.Add))(np.linspace(x0,x1,n))
e_=pv+R_*np.array([np.cos(a0-.34),np.sin(a0-.34)])
strap=arcp(10.5,a0+.1,a0-.34)+CS.batch_hull([circle(10.5,*e_,20),circle(8.5,*((e_+pump)/2+np.array([0,2])),20)])+CS.batch_hull([circle(8.5,*((e_+pump)/2+np.array([0,2])),20),circle(11,*pump,28)])
strap=strap.offset(-7,m3.JoinType.Round,2.,12).offset(7,m3.JoinType.Round,2.,12)
sb=cext(strap-arcp(4.5,a0+.06,a0-.27)-circle(4.4,*pump,24),305.7,309.7,.7)
reg('alt_brace',M(sb,'zinc'),'Tensioning brace','The curved slot follows the alternator as it swings on its pivot. Slide it out, tighten the bolt, and the belt is tight. A correct V belt still moves about a thumb width when pressed.',axis=AX,center=True,sys='electric drive',order=.24,explode=(1,-.2,.75,430))
reg('alt_brace_bolt',bolt(8,23,hh=5.5,washer=9.2,thread=9),'Brace bolt','One end is fixed to the water pump, the other clamps the alternator in its slot.',axis=AX,c0=0,inst=[dict(at=move(*ADJ,309.8)),dict(at=move(*pump,309.8))],sys='electric drive',order=.23,explode=(1,-.2,.75,490))
reg('alt_brace_nut',nut(8,6.5)-cyl(4.1,20,-5,16) if 0 else nut(8.4,6.5,13,'zinc'),'Brace nut','Threads on behind the alternator ear.',axis=AX,c0=0,inst=[dict(at=move(*ADJ,287.4))],sys='electric drive',order=.24,explode=(1,-.55,.25,380))
json.dump(dict(note='alternator bracket bolts into the FRONT face of the RIGHT head, bank coords (u,v), M10',x=HEAD_X[1]-BANK_OFF,bolts_uv=[[244.,-52.],[246.,-12.]],hole_r=5.3,depth=22),open('out/alt_iface.json','w'))
for k,p in PARTS.items():
    if not k.startswith(('alt_br',)) or k.startswith('alt_brush'): d=p['explode'][3];setex(k,(1.25*d-100,-200.,90.))
normex();save('access_alt')
