"""Cylinder head casting, head gasket, head bolts."""
import time;t0=time.time()
from top_lib import *
H=2.
g=Grid((-234,234),(-130,86),(226,318),H);x,y,u=g.x,g.y,g.z;v=-y
# ---- passages first: exact solids, then distance fields from them for even walls
EP=[decim(exhaust_port(a),1400) for a in XE];IP=[intake_port(a,24,28) for a in XI];ch=[T(decim(chamber(1 if i%2==0 else -1),1300),XC[i]) for i in range(4)]
print('gap ex port/chamber',min(EP[i].min_gap(ch[i],20) for i in range(4)),'port/port',min(IP[i].min_gap(EP[j],40) for i in range(4) for j in range(4)))
dE=dist_to(g,union(EP));dI=dist_to(g,union(IP));dC=dist_to(g,union(ch));dP=np.minimum(dE,dI);print('fields',round(time.time()-t0,1))
def col(px,pv,r,u0,u1): return np.maximum(np.sqrt((x-px)**2+(v-pv)**2)-r,np.maximum(u0-u,u-u1))
def ax(M,r,z0,z1):
    """capped cylinder field along local z of a head-local frame"""
    d=M[:3,2];o=M[:3,3];dx,dy,dz=x-o[0],y-o[1],u-o[2];t=dx*d[0]+dy*d[1]+dz*d[2];q=np.sqrt(np.maximum(dx*dx+dy*dy+dz*dz-t*t,0));return np.maximum(q-r,np.maximum(z0-t,t-z1))
def rail_sd(c):
    """signed distance to a plan outline"""
    from scipy.ndimage import distance_transform_edt as E
    from skimage.draw import polygon2mask
    P=max(c.to_polygons(),key=len);k=4;X_=np.arange(0,H*g.shape[0]-.01,H/k)+g.o[0];W_=np.arange(0,H*g.shape[1]-.01,H/k)+g.o[1]
    m=polygon2mask((len(X_),len(W_)),np.c_[(P[:,0]-X_[0])/(H/k),(-P[:,1]-W_[0])/(H/k)]);d=(E(~m)-E(m))*H/k;return d[::k,::k][:,:,None].astype(np.float32)
RO=rail_sd(opening());RX=rail_sd(rail_outer())
# ---- outside
sh=np.interp(v.ravel(),[-90,-80,-40,-8,4,20],[279,281,287,292,303,316])[None,:,None].astype(np.float32)          # sloping shoulder above the exhaust ports
core=np.maximum(sd_box(x,v-22.,u-270,227.,88.,41.8,5.),u-sh);core=np.maximum(core,np.minimum(RX,u-301.))
deckf=sd_box(x,v-15.5,u-236,227.,92.5,8.,3.)                                                                        # thick deck flange
body=smin(core,deckf,9.);body=smin(body,np.maximum(dE-6.5,228-u),9.)
lip=np.maximum(np.maximum(RX,305.-u),u-313.5);wall=np.maximum(np.maximum(RX,-RO-6),np.maximum(np.maximum(u-313.5,268-u),v-107.5))
body=smin(body,wall,6.);body=np.minimum(body,lip)
for px,pv,L in HB:
    if pv<0: body=smin(body,col(px,pv,10.8,230,bolt_seat(px,pv)+1.5),7.)
    elif abs(px)>200: body=smin(body,col(px,pv,11.,230,301.5),3.)
for px in XP: body=smin(body,ax(plug_loc(px),17.,8,34.),8.)
for px,pu in EXB: body=smin(body,np.maximum(np.sqrt((x-px)**2+(u-pu)**2)-9.6,np.maximum(-83-v,v+52)),7.)
for a in XE: body=smin(body,sd_box(x-a,v+74,u-262,24.5,9.,24,8.),6.)
body=np.maximum(body,-83-v);body=np.maximum(body,v-np.where(u>304.9,128.,107.5));body=np.maximum(body,np.abs(x)-229.5)
# ---- valve gallery under the cover (its own tool, so it stays raw iron while the outside is painted)
fl=np.interp(v.ravel(),[-10,20,84,97,130],[291,292.5,291.5,308.6,309])[None,:,None].astype(np.float32)
boss=np.minimum(dI-5.,dE-6.)
for a in XE+XI: boss=smin(boss,ax(valve_loc(a),18.5,44,SPRING_SEAT+.8),5.);boss=smin(boss,ax(stud_loc(a),10.8,-62,-27.),7.)
for px,pv,L in HB:
    if pv>0 and abs(px)<200: boss=smin(boss,col(px,pv,11.,280,301.5),5.)
for a in XC: boss=smin(boss,sd_box(x-a,v-60,u-290,2.5,40.,12.,1.5),5.)
gal=smax(RO+.6,fl-u,7.);gal=smax(gal,-boss,6.);gal=np.maximum(gal,u-317.)
# ---- water jacket: everything inside an even skin
J=smax(body+6.8,-(gal-5.6),5.);J=smax(J,-(dP-4.6),6.);J=smax(J,-(dC-5.6),6.);J=np.maximum(J,238.2-u);J=smax(J,v-85.,4.);J=np.maximum(J,np.abs(x)-221.)
def keep(q):
    global J;J=smax(J,-q,4.)
for px,pv,L in HB: keep(np.sqrt((x-px)**2+(v-pv)**2)-9.8)
for a in XE+XI: keep(ax(pr_loc(a),9.4,40,260));keep(ax(valve_loc(a),10.6,10,62));keep(ax(stud_loc(a),9.,-60,-20))
for px in XP: keep(ax(plug_loc(px),16.2,PLUG_SEAT-6,60));keep(ax(plug_loc(px),11.5,-4,PLUG_SEAT))
for px,pv in DRN: keep(np.sqrt((x-px)**2+(v-pv)**2)-8.8)
for px in BOLT_X: keep(np.maximum(np.sqrt((x-px)**2+(u-BOLT_U)**2)-8.5,86-v))
for px,pu in EXB: keep(np.maximum(np.sqrt((x-px)**2+(u-pu)**2)-8.6,v+58))
for s in(1,-1): J=smin(J,np.maximum(sd_box(x-s*213,v-91,u-272,8.5,18.,13.,4.),75-v),5.)                              # crossover to the intake
for px,pv in COOLH: J=np.minimum(J,col(px,pv,5.,234.,244.))
from scipy.ndimage import gaussian_filter
blur=lambda f,k:gaussian_filter(np.clip(np.broadcast_to(f,g.shape),-8,8).astype(np.float32),k)
body,gal,J=blur(body,.6),blur(gal,.6),blur(J,.8)
cast=M(decim(g.solid(body,1.),13000),'paint');galS=M(decim(g.solid(gal,1.),8000),'iron');jk=M(decim(max(g.solid(J,1.).decompose(),key=lambda q:q.volume()),9000),'jacket')
jm=jk.to_mesh();np.savez('out/_jacket.npz',v=np.asarray(jm.vert_properties)[:,:3],t=np.asarray(jm.tri_verts));print('cast',cast.num_tri(),'gal',galS.num_tri(),'jacket',jk.num_tri(),round(time.time()-t0,1))
# ---- machining
W=lambda s,m='machined':M(s,m)
mc=[W(box(-240,240,-140,100,200,DECKH)),W(box(-240,240,-150,-106,200,305.6)),W(box(-240,240,80,100,200,330)),W(box(-240,240,-140,100,RAIL,330))]
hole=[]
for px,pv,L in HB:
    s=bolt_seat(px,pv);hole+=[W(cyl(5.8,120,220,24).translate((px,-pv,0))),W(cyl(11.6 if pv>0 else 11.,40,s,28).translate((px,-pv,0)))]
for px,pv in COOLH: hole.append(M(cyl(5.,10,DECKH-4,18).translate((px,-pv,0)),'jacket'))
for px,pv in DOW: hole.append(W(cyl(4.1,8.5,DECKH-1,18).translate((px,-pv,0))))
for px,pv in DRN: hole.append(M(cyl(DRN_R,80,225,18).translate((px,-pv,0)),'oilway'))
for a in XE+XI:
    ro=(EX_R if a in XE else IN_R)+.95;L=valve_loc(a)
    hole+=[W(X(cyl(ro+.08,9.05+6,-6.,52),L)),W(X(cyl(7.33,60,20,22),L)),W(X(cyl(17.2,12,SPRING_SEAT-.1,40),L))]      # seat ring counterbore, guide bore, spring seat
    hole+=[W(X(cyl(5.05,40,-46.,16),stud_loc(a))),W(X(cyl(12.2,30,-29.,30),stud_loc(a))),W(X(cyl(6.1,200,30,20),pr_loc(a)))]   # stud hole, boss face, pushrod passage
for px in XP: hole.append(W(X(rev([(0,-6),(7.05,-6),(7.05,PLUG_SEAT-1),(8.4,PLUG_SEAT),(11.8,PLUG_SEAT),(11.8,75),(0,75)],32),plug_loc(px))))
drill=lambda r,d:rev([(0,2),(r,2),(r,-d),(0,-d-r*.6)],16)     # blind hole going down -z
for px in BOLT_X: hole.append(W(X(drill(4.35,18),frame((px,-106,BOLT_U),(0,-1,0)))))
for px,pu in EXB: hole.append(W(X(drill(4.35,18),frame((px,80,pu),(0,1,0)))))
for s in(1,-1):
    for v_,u_ in((-28,262),(20,258),(48,284)): hole.append(W(X(drill(4.3,5.5),frame((s*227,-v_,u_),(s,0,0)))))     # accessory holes in both ends
CS_=COVER_BOLTS
for px,pv in CS_: hole.append(W(cyl(2.6,12,304,14).translate((px,-pv,0))))
head=cut(cast,[galS]+mc);head=cut(head,[jk]);head=cut(head,[M(q,'export') for q in EP]+[M(q,'inport') for q in IP]);head=cut(head,[W(q) for q in ch]+hole)
D=head.decompose();print('head pieces cc',[round(q.volume()/1000,2) for q in D[:6]]);head=max(D,key=lambda q:q.volume());print(head.num_tri());head=head.simplify(.1);print('head',head.num_tri(),'kg',head.volume()*7.2e-6,round(time.time()-t0,1))
part('head',head,'Cylinder head','The iron lid of four cylinders. Air comes in through its curved ports, burns in the four chambers underneath and leaves on the other side, while water runs through hidden passages all around. Left and right are the same casting, just turned end for end.',binst(np.eye(4),1,0,230),cut='clip',sys='air exhaust coolant valvetrain structure',order=.55)
# ---- gasket
c=rect(453,154,6,0,-2.8);HC=[(a,b,3.2 if b>0 else 4.2) for a,b in COOLH]
c=c-CS.batch_boolean([circle(5.9,a,b,18) for a,b,_ in HB]+[circle(r,a,b,14) for a,b,r in HC]+[circle(4.3,a,b,24) for a,b in DOW]+[circle(52,a,0,48) for a in XC],m3.OpType.Add)
Z0,Z1=DECK+.06,DECKH-.06;gk=M(ext(xv(c),Z0+.12,Z1-.12),'gasket');bolth=[M(cyl(5.9,4,DECK-1,18).translate((a,-b,0)),'gasket') for a,b,_ in HB]
for q in [M(rev([(52.,Z0),(55.4,Z0),(55.7,Z0+.2),(55.7,Z1-.2),(55.4,Z1),(52.,Z1),(51.6,Z0+.44)],48).translate((a,0,0)),'steel') for a in XC]+[M(tube(r+1.5,r,Z1-Z0-.06,Z0+.03,14).translate((a,-b,0)),'copper') for a,b,r in HC]: gk=(gk-q)+q
gk=cut(gk,bolth)
part('head_gasket',gk.simplify(.035),'Head gasket','A sandwich barely 1 mm thick that seals fire, oil and water from each other at the same time. The steel ring around each bore holds back about 60 times normal air pressure.',binst(np.eye(4),1,0,75),cut='clip',sys='structure coolant',order=.57)
# ---- head bolts, 7/16 inch
n={}
for px,pv,L in HB: n.setdefault(bolt_seat(px,pv),[]).append((px,pv))
for s,l in n.items():
    nm={300.:'long',287.:'medium',262.:'short'}[s];b=bolt(11.,s-DECK+26.,16.,8.,24,10.2)
    b=M((b-rev([(0,8.),(4,9.7),(0,10)],24)).simplify(.16),'darksteel')
    part('head_bolt_'+nm,b,'Head bolt ('+nm+')','Seventeen of these clamp each head to the block, tightened in a set order from the middle outwards. Together they pull with a force of roughly 60 to 70 tonnes.',[dict(M=HM[k]@at(a,q,s+.1),explode=ex(k,1,0,350)) for k in(1,-1) for a,q in l],cut='whole',sys='structure',order=.52)
save('top_head');print(round(time.time()-t0,1))
