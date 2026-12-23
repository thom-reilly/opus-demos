"""Cylinder block (the hero casting), plugs, main caps, main and cam bearings."""
from kit import *
from layout import *
from parts_bottom_deck import BOLTS,COOL,DOWEL,CHINA_Z
from parts_bottom_iface import *
from parts_bottom_sdf import field_normals
X0,X1=BLOCK_X
_part=part
def part(key,s,*a,**k):
    return _part(key,s if isinstance(s,dict) else s.simplify(.03),*a,**k)
MB=33.65; GAL_Z=153.; LG=(128.,92.5)   # main bearing bore, main oil gallery height, lifter gallery (u,v)
def bk(sd,s):
    """tool drawn with x along the crank, y=v, z=u -> world"""
    return X(s.mirror((0,1,0)) if sd>0 else s,bank_M(sd))
def ax(r,x0,x1,y,z,n=32): return T(along_x(cyl(r,x1-x0,0,n)),x0,y,z)
def drill(a,b,r,n=14):
    a,b=np.asarray(a,float),np.asarray(b,float);return X(cyl(r,np.linalg.norm(b-a),0,n),frame(a,b-a))
def field(g):
    x,y,z=g.x,g.y,g.z; ay=np.abs(y)
    def bk_uvx(sd): return S45*(sd*y+z),S45*(z-sd*y),x-sd*BANK_OFF
    def chain(sd,r,slab,xs,k):
        u,v,xo=bk_uvx(sd); f=None
        for q in(-3,-1,1,3):
            d=np.sqrt((xo-q*PITCH/2)**2+v*v)-r; f=d if f is None else np.minimum(f,d)
        return smin(f,np.maximum(np.abs(v)-slab,np.abs(xo)-xs),k),u,v,xo
    ob=None;J=None;stub=None;bw={}
    for sd in(1,-1):
        c,u,v,xo=chain(sd,72.5,65.,205.,10)
        body=smax(c,np.maximum(96-u,u-236),10)
        deck=smax(smax(np.maximum(210-u,u-236),np.abs(v+3.5)-78.5,6),np.abs(xo)-231,8)     # deck flange -82..75
        b=smin(body,deck,14)
        for x_ in(0,2*PITCH/2,-2*PITCH/2):      # core plug bosses
            b=smin(b,smax(np.sqrt((xo-x_)**2+(u-160)**2)-27.5,np.maximum(-v-73.,v+40),4),8)
        # head bolt columns show as soft ribs on the outside wall
        for bx,bv,_ in BOLTS:
            if bv<0: b=smin(b,smax(np.sqrt((xo-bx)**2+(v-max(bv,-66))**2)-9.5,np.maximum((198 if abs(bx) in(0,PITCH) else 150)-u,u-236),8),9)
        for bx,bv,_ in BOLTS:
            if bv>0: c=smin(c,smax(np.sqrt((xo-bx)**2+(v-62.5)**2)-10.6,165-u,6),7)
        c=smin(c,np.maximum(np.maximum(np.abs(v-66.)-9.,92-u),np.maximum(X0-2-x,x-X1-2)),4)
        b=np.minimum(b,smax(np.maximum(c,96-u),np.maximum(z-CHINA_Z-3,u-236),5))
        bw[sd]=smin(np.maximum(c,u-236),np.maximum(np.maximum(208-u,u-236),np.abs(v+3.5)-78.5),9)
        ob=b if ob is None else np.minimum(ob,b)
        # water jacket
        j,_,_,_=chain(sd,66.,58.,196.,8)
        j=smax(j,np.maximum(116-u,u-217),9); j=smax(j,x-240,3)
        bar=None
        for q in(-3,-1,1,3):
            d=np.sqrt((xo-q*PITCH/2)**2+v*v)-56.;bar=d if bar is None else smin(bar,d,5)
        j=smax(j,-bar,4)
        for bx,bv,L in BOLTS:
            lo={'long':168,'medium':178,'short':190}[L];w=1 if bv>0 else -1
            col=smax(np.sqrt((xo-bx)**2+(v-bv)**2)-9.3,lo-u+.0*x,5); web=np.maximum(np.maximum(np.abs(xo-bx)-4,np.minimum(w*bv,54)-w*v),lo+4-u)
            j=smax(j,-smin(col,web,4),4)
        if sd<0: j=smax(j,27-np.sqrt(np.maximum(np.abs(x-FPUMP['c'][0])-22,0)**2+(y-FPUMP['c'][1])**2+(z-FPUMP['c'][2])**2),4)
        J=j if J is None else np.minimum(J,j)
        s=None
        for q in(-3,-1,1,3):
            d=np.maximum(np.sqrt((xo-q*PITCH/2)**2+v*v)-56.2,93-u);s=d if s is None else np.minimum(s,d)
        stub=s if stub is None else np.minimum(stub,s)
    # crankcase body, centre and end walls
    cen=smax(np.maximum(ay-103,np.abs(z-10)-74),np.maximum(X0-x,x-X1)-2,8)
    mid=np.maximum(smax(ay-100,ay+z-308,6),np.maximum(-10-z,z-CHINA_Z-3)); mid=np.maximum(mid,np.maximum(X0-x,x-X1)-2)
    # end plates only fill between the banks
    O=smin(smin(ob,cen,16),mid,8)
    rail=smax(sd_box(x+8,y,z+56,256,119.5,8,3),np.maximum(X0-x,x-X1)-2,2); O=smin(O,rail,9)
    for m in MAIN_X[1:4]:                      # crankcase ribs in line with the main bearings
        O=smin(O,sd_box(x-m,ay-103,z+12,4.5,8,44,3),9)
    for m in(168.,-112.+56): O=smin(O,sd_box(x-m,ay-103,z+20,3.5,5,34,3),8)
    # engine mount pads
    m=MOUNT;d=None
    for dx,dz in m['bolts']: q=np.sqrt((x-m['x']-dx)**2+(z-m['z']-dz)**2)-13;d=q if d is None else smin(d,q,26)
    O=smin(O,smax(d,np.maximum(ay-m['y']-2.5,85-ay),4),9)
    # rear bellhousing flange plate
    P=[(120,-66),(150,-52),(197,-4),(199,20),(186,72),(172,130),(150,140),(118,164),(76,211),(60,216),(0,216)]
    P=np.array(P+[(-a,b) for a,b in P[::-1][1:]],float); O=smin(O,smax(poly(y,z,P)-1.5,np.maximum(X0-2-x,x-X0-13),4),7)
    for a,b in BELL['bolts']: O=smin(O,smax(np.sqrt((ay-a)**2+(z-b)**2)-13.5,np.maximum(X0-2-x,x-X0-20),4),6)
    for zz,yy in((30.,150.),(118.,118.)): O=smin(O,sd_seg(x,ay,z,(X0+8,yy+25,zz),(X0+75,yy-32,zz-8),5,4),10)   # gussets
    # water inlet bosses on the front face
    w=WPORT; ob_=np.sqrt((ay-w['y'])**2+(np.maximum(np.abs(z-w['z'])-w['bolts_dz'],0))**2)-15; ob_=smin(ob_,np.sqrt((ay-w['y'])**2+(z-w['z'])**2)-22.5,8)
    O=smin(O,smax(ob_,np.maximum(x-X1-2.5,190-x),4),8)
    # starter pad
    s=STARTP; O=smin(O,smax(sd_box(x+229,y+158,z+24,17.5,52,17,9),0*x-99,1),10)
    # fuel pump pad
    c=np.array(FPUMP['c']);n=np.array(FPUMP['n']);t=(x-c[0]),(y-c[1]),(z-c[2]);h=t[1]*n[1]+t[2]*n[2];p=t[1]*n[2]-t[2]*n[1]
    O=smin(O,smax(np.sqrt(np.maximum(np.abs(t[0])-20,0)**2+p*p)-18,np.maximum(h-2.5,-30-h),4),8)
    # oil filter boss and the two cast-in oil passages leading to it
    f=FILT;O=smin(O,smax(np.sqrt((x-f['x'])**2+(y-f['y'])**2)-44,np.maximum(f['z']-2-z,z+32),6),6)
    O=smin(O,sd_seg(x,y,z,(f['x'],f['y'],-28),(f['x'],100,8),31,25),14)
    O=smin(O,sd_seg(x,y,z,(-256,112,24),(f['x'],112,24),9.5),7);O=smin(O,sd_seg(x,y,z,(-256,112,4),(f['x'],112,4),9.5),7)
    # dipstick boss
    O=smin(O,sd_seg(x,y,z,(-226,121,-6),(-226,104,-32),10,11),7)
    # ---- inside, tool 1: crankcase + valley (raw iron)
    C=smax(smax(ay-95.5,ay+z-150,14),z-143.5,8)
    bh=None
    for i,q in enumerate(MAIN_X):
        lo,hi=(q-12.4,X1+5) if i==0 else (X0-5,q+12.4) if i==4 else(q-12.4,q+12.4)
        d=np.maximum(lo-x,x-hi)
        if i in(1,2,3): d=smax(d,np.maximum(-5.-z,0*x-99),2)
        bh=d if bh is None else np.minimum(bh,d)
    # windows in the three inner bulkheads beside the cam let air and oil move between bays
    C=smax(C,-bh,7); C=smax(C,-stub,4); C=np.maximum(C,-70-z)
    V=smax(smax(-1.2-bw[1],-1.2-bw[-1],8),151-z,9); V=smax(V,np.maximum(x-232,-226-x),9); V=np.maximum(V,z-225)
    bos=np.sqrt(y*y+(z-GAL_Z)**2)-10.5
    for sd in(1,-1):
        u,v,xo=bk_uvx(sd);bos=smin(bos,np.sqrt((u-LG[0])**2+(v-LG[1])**2)-8.6,5)
        for c in range(1,9):
            if side(c)==sd:
                for k in'IE': bos=smin(bos,smax(np.sqrt((x-valve_x(c,k))**2+np.where(v<LIFT_V,0,v-LIFT_V)**2)-16.8,np.maximum(u-146.4,v-140),4),6)
    bos=smin(bos,sd_seg(x,y,z,(-219,-25,155),(-219,25,155),7.5),5)
    for q in MAIN_X[1:4]: bos=smin(bos,smax(np.abs(x-q)-4,np.maximum(z-172,ay-60),3),8)     # cross ribs over the cam bearings
    for sd in(1,-1): u,v,xo=bk_uvx(sd);V=np.maximum(V,64-v)
    for sd in(1,-1): u,v,xo=bk_uvx(sd);V=smin(V,np.maximum(np.maximum(75.2-v,195-u),np.maximum(np.maximum(x-231,-225-x),z-225)),3)
    V=smax(V,-bos,6)
    for sd in(1,-1):
        u,v,xo=bk_uvx(sd)
        for c in range(1,9):
            if side(c)==sd:
                for k in'IE': V=smin(V,smax(np.sqrt((x-valve_x(c,k))**2+(v-LIFT_V)**2)-14.,np.maximum(147.2-u,u-172),2),4)
    return O,np.minimum(C,V),J
def poly(y,z,P):
    """signed distance to a polygon in the y,z plane"""
    y=np.broadcast_to(y,(1,y.shape[1],z.shape[2]));d=np.full(y.shape,1e9,np.float32);s=np.zeros(y.shape,int)
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)];e=b-a;wy,wz=y-a[0],z-a[1];h=np.clip((wy*e[0]+wz*e[1])/(e@e),0,1);d=np.minimum(d,np.hypot(wy-h*e[0],wz-h*e[1]))
        up=(a[1]<=z)&(b[1]>z);dn=(a[1]>z)&(b[1]<=z);cr=e[0]*wz-e[1]*wy;s+=(up&(cr>0))*1-(dn&(cr<0))*1
    return np.where(s!=0,-d,d)
def oilways():
    o=[];F=FILT
    o.append(ax(5.2,X0-1,227.4,0,GAL_Z,14))
    for sd in(1,-1): p=bank(sd,*LG);o.append(ax(4.,-222,X1+1,p[1],p[2],12))
    a,b=bank(1,*LG),bank(-1,*LG);o.append(drill((-219,b[1],b[2]),(-219,a[1],a[2]),3.4))
    for q in MAIN_X:
        o+=[drill((q,0,GAL_Z),(q,0,CAM_Z+24),3.6),drill((q,0,CAM_Z-24),(q,0,30),3.6),T(along_x(tube(CAMBORE+3.,CAMBORE-1,5,-2.5,24)),q,0,CAM_Z)]
    o+=[drill((-243,56,-1),(-243,56,8),4.6),drill((-243,52,4),(-243,112,4),4.6),drill((-243-4,112,4),(F['x']+3,112,4),4.6),drill((F['x'],145,F['z']-3),(F['x'],110,6),4.6),
        drill((F['x'],168,F['z']-3),(F['x'],168,-30),6.),drill((F['x'],168,-32),(F['x'],110.5,26),4.8),drill((F['x']+3,112,24),(-254,112,24),4.8),drill((-250,112,24),(-250,22,155),4.8),drill((-250,24,GAL_Z),(-250,0,GAL_Z),4.6)]
    return union(o)
def machining():
    C=[];mm=lambda s:C.append(M(s,'machined'))
    for sd in(1,-1):
        mm(bk(sd,box(-400,400,-140,92,DECK,DECK+60)))
        for c in range(1,9):
            if side(c)!=sd: continue
            x=cyl_x(c);C.append(M(bk(sd,T(cyl(BORE/2+.02,DECK-90,92,96),x)),'ground'));mm(bk(sd,T(cyl(BORE/2-.2,1.2,DECK-1,96,BORE/2+1),x)))
            for k in'IE': C.append(M(bk(sd,T(cyl(LIFT_R+.1,52,96,20),valve_x(c,k),LIFT_V)),'ground'));mm(bk(sd,T(cyl(LIFT_R-.1,1.3,145.2,24,LIFT_R+1.2),valve_x(c,k),LIFT_V)))
        xc=sd*BANK_OFF
        for bx,bv,L in BOLTS: d={'long':46,'medium':38,'short':28}[L];mm(bk(sd,T(rev([(0,DECK-d-3),(5.7,DECK-d),(5.7,DECK-1.2),(6.9,DECK+.3),(0,DECK+.3)],16),xc+bx,bv)))
        for bx,bv in COOL: C.append(M(bk(sd,T(cyl(5,22,DECK-20,12),xc+bx,bv)),'jacket'))
        for bx,bv in DOWEL: mm(bk(sd,T(cyl(4.05,12,DECK-11,18),xc+bx,bv)))
        for bx in(0,PITCH,-PITCH):    # core plug holes, drilled from outside
            mm(bk(sd,X(cyl(20.7,32,-8,40),frame((xc+bx,-73.,160.),(0,1,0)))));mm(bk(sd,X(cyl(29,9,0,40),frame((xc+bx,-82.,160.),(0,1,0)))))
        y=sd*WPORT['y'];z=WPORT['z'];d0=236 if sd>0 else 208
        C.append(M(ax(WPORT['r'],d0,X1+1,y,z,32),'jacket'))
        for q in(-1,1): mm(ax(4.95,X1-16,X1+1,y,z+q*WPORT['bolts_dz'],18))
        for dx,dz in MOUNT['bolts']: mm(drill((MOUNT['x']+dx,sd*126,MOUNT['z']+dz),(MOUNT['x']+dx,sd*106.5,MOUNT['z']+dz),5.2))
        for dx,dz in MOUNT['bolts']: mm(X(cyl(15,14,0,28),frame((MOUNT['x']+dx,sd*124.,MOUNT['z']+dz),(0,sd,0))))
        for a,b in BELL['bolts']: mm(ax(5.3,X0-1,X0+(24 if a<100 else 40),sd*a,b,18))
        mm(ax(7.9,X0-1,X0+9,sd*BELL['dowel'][0],BELL['dowel'][1],24))
        for xx in RAILX: mm(T(cyl(4.3,18,PAN_Z-1,16),xx,sd*111.5))
        for q in MAIN_X: mm(T(cyl(5.9,59,-1,20),q,sd*48));mm(T(cyl(5.9,4,58,20,0),q,sd*48))
    mm(box(X1,X1+40,-260,260,-90,240));mm(box(X0-40,X0,-260,260,-90,240));mm(box(-400,400,-200,200,PAN_Z-40,PAN_Z))
    top=box(-400,400,-104,104,CHINA_Z,CHINA_Z+60)
    mm(top-union(*[bk(s,box(-400,400,-140,75.4,150,300)) for s in(1,-1)]))
    webs=[box(q-12.6,q+12.6,-300,300,-99,300) for q in MAIN_X]
    mm(cut(union([bk(side(c),T(cyl(58,16,81.5,64),cyl_x(c))) for c in range(1,9)]),webs,ax(33,-300,300,0,CAM_Z)))
    mm(cut(ax(29.6,-212,212,0,CAM_Z,48),[box(q-12.6,q+12.6,-300,300,-99,300) for q in MAIN_X[1:4]]))      # room for the cam lobes
    mm(union([bk(side(c),T(cext(rect(93,40,8),81.5,96,1.5),cyl_x(c))) for c in range(1,9)]))     # clearance for the pin bosses at bottom dead centre
    # line bore, cam bore, cap slots
    mm(ax(MB,X0-1,X1+1,0,0,64));mm(ax(49.2,X0-1,-249.8,0,0,56));mm(ax(CAMBORE,X0-1,X1+1,0,CAM_Z,48));mm(ax(27.6,X0-1,X0+7,0,CAM_Z,64))
    for q in MAIN_X[1:4]: mm(box(q-20,q+20,-66,66,-60,0))
    mm(box(MAIN_X[0]-20,X1+1,-66,66,-70,0));mm(box(X0-1,MAIN_X[4]+20,-66,66,-70,0))
    for q in MAIN_X: mm(box(q-8.6,q-3.9,MB-2.5,MB+1.6,-1,5))        # bearing tang notch
    # distributor bore, gear pocket, oil pump shaft hole
    d=DIST;mm(T(cyl(16.2,95,CAM_Z+17,40),d['x'],d['y']));mm(T(cyl(18.3,40,CAM_Z-22,36),d['x'],d['y']));mm(T(cyl(6.3,130,-20,24),d['x'],d['y']));mm(T(cyl(4.3,24,CHINA_Z-22,16),d['x'],-58))
    for a,b in THRUST['bolts']: mm(ax(4.2,X1-16,X1+1,a,b,16))
    for a,b in COVERB: mm(ax(3.3,X1-14,X1+1,a,b,16))
    s=STARTP;mm(box(s['x'][0]-4,s['x'][1]+4,-216,-122,s['z']-40,s['z']))
    for a,b in s['bolts']: mm(T(cyl(5.2,27,s['z']-1,16),a,b))
    f=FPUMP;c=np.array(f['c']);n=np.array(f['n']);mm(X(ext(rect(78,38,18.9),0,14),frame(c,n)));mm(X(cyl(f['r'],62,-60,32),frame(c,n)))
    for q in(-1,1): mm(X(cyl(4.2,20,-19,16),frame(c+[q*f['bolts_dx'],0,0],n)))
    F=FILT;mm(T(cyl(60,20,F['z']-20,48),F['x'],F['y']));C.append(M(T(tube(34,20,5,F['z']-1,48),F['x'],F['y']),'oilway'))
    mm(drill((-226,127,2.),(-226,88,-58),4.7))
    for xx in(168,112,56,0,-56,-112,-168):
        for s in(1,-1): mm(T(cyl(4.2,22,136,16),xx+s*7,s*15.5))
    for xx in(222.,-214.): mm(T(cyl(6,60,100,20),xx,0) if 0 else T(cyl(6,24,134,20),xx-2,22 if xx>0 else 40))
    return C
RAILX=[-236.,-184.,-128.,-72.,-16.,40.,96.,152.,206.,236.]
from parts_bottom_cover import COVERB
def caps():
    """one inner cap (origin at main centre), and the deep front and rear caps in world coordinates"""
    def prof(w=65.8,h=62.): return cs([(-w,-h+22),(-w+3,-h+17),(-40,-h+13),(-30,-h+2),(-26,-h),(26,-h),(30,-h+2),(40,-h+13),(w-3,-h+17),(w,-h+22),(w,-.1),(-w,-.1)])
    def yzext(c,x0,x1,b=1.2): return T(cext(c,x0,x1,b).transform(np.array([[0,0,1,0],[1,0,0,0],[0,1,0,0]],float)),0,0,0)
    out=[]
    for i,(a,b) in enumerate([(-12.3,12.3),(MAIN_X[0]-12.3,X1-.1),(X0+.1,MAIN_X[4]+12.3)]):
        xm=0 if i==0 else MAIN_X[0] if i==1 else MAIN_X[4]
        s=M(yzext(prof() if i==0 else rect(131.6,61.8,2,0,-31.),a,b),'iron')
        t=[M(ax(MB,a-1,b+1,0,0,64),'machined'),M(box(xm-8.6,xm-3.9,-MB-1.6,-MB+2.5,-5,1),'machined'),M(box(a-1,b+1,-90,90,-.3,9),'machined')]
        for y in(-48,48): t+=[M(T(cyl(5.9,90,-80,24),xm,y),'machined'),M(T(cyl(12.5,40,-49.-40,32),xm,y),'machined')]
        if i==1: t+=[M(ax(3.3,X1-14,X1+1,y_,-48.,16),'machined') for y_ in(-60.,60.)]
        if i==2: t+=[M(ax(49.2,X0-1,-249.8,0,0,64),'machined'),M(T(cyl(6.3,90,-80,24),DIST['x'],DIST['y']),'machined')]
        if i:  # sealing face for pan, end-seal groove
            t.append(M(box(a-2,b+2,-90,90,-80,-61.9),'machined'))
        if i==2:
            t+=[M(drill((-218,0,-63),(-218,0,-46),4.6),'oilway'),M(drill((-218,0,-48),(-243,0,-48),4.6) ,'oilway'),M(drill((-243,-3,-48),(-243,56,-48),4.6),'oilway'),M(drill((-243,56,-51),(-243,56,2),4.6),'oilway')]
            t+=[M(T(cyl(4.4,16,-63,18),*p),'machined') for p in PUMPB]
        out.append(cut(s,t))
    return out
PUMPB=[(-219.,20.)]
if __name__=='__main__':
    import time;t0=time.time()
    g=Grid((X0-8,X1+8),(-226,226),(-72,236),2.5);O,I,J=field(g)
    sm=lambda f,t,m:M(g.solid(f,1.).simplify(t),m);FO,FI,FJ=O,I,J;O=sm(O,1.,'paint');I=sm(I,.62,'iron');J=sm(J,1.7,'jacket');print('fields',O.num_tri(),I.num_tri(),J.num_tri(),time.time()-t0)
    B=cut(cut(O,I,J).simplify(.2),M(oilways(),'oilway'),*machining());parts_=B.decompose();print('pieces',[round(p.volume()) for p in parts_][:6],time.time()-t0)
    B=max(parts_,key=lambda p:p.volume())
    st=dict(anim='static',order=1.)
    me=field_normals(finish(B.simplify(.14),32),g,dict(iron=(FI,-1),jacket=(FJ,-1)),maxang=32);me=field_normals(me,g,dict(paint=(FO,1)),far=2.)
    part('block',me,'Cylinder block','The backbone of the engine: one iron casting, poured around sand cores that leave the water passages inside. It weighs about 70 kg bare, and its cylinder walls are finished to within about a hundredth of a millimetre.',cut='clip',sys='structure coolant oil bottom',explode=(0,0,1,0),**st)
    # core plugs: pressed steel cups
    cup=M(rev([(0,3),(15,3),(18,4.2),(19,6),(19.2,10.5),(20.65,10.5),(20.65,5),(19.8,1.8),(17.5,.6),(0,.6)],48),'brass')
    I=[]
    for sd in(1,-1):
        for bx in(0,PITCH,-PITCH): p=bank(sd,160,-73,sd*BANK_OFF+bx);d=bank(sd,0,1);I.append(dict(M=frame(p,d),explode=(*(-d),90)))
    part('core_plug',cup,'Core plug','A pressed-in brass cup that closes a hole left by the sand core when the block was cast. People call them freeze plugs because ice can push them out, though that is luck, not their job.',inst=I,cut='whole',sys='structure coolant',order=.62,explode=(0,1,0,90))
    I=[];pl=M(rev([(0,-9),(4.6,-9),(5.1,-8),(5.15,0),(0,0)],24)-ext(CS.circle(2.8,6),-5,1),'steel')
    a,b=bank(1,*LG),bank(-1,*LG)
    I=[dict(M=frame((X0+.4,0,GAL_Z),(-1,0,0)),explode=(-1,0,0,60))]
    part('gallery_plug',pl,'Oil gallery plug','The oil passages are drilled right through the block from end to end, then the open ends are closed with small plugs. Leave one out and the engine has almost no oil pressure.',inst=I,sys='oil structure',order=.72,explode=(1,0,0,60))
    pl2=pl.scale((.78,.78,.9)).as_original();pl2=M(rev([(0,-8),(3.6,-8),(3.95,-7),(3.95,0),(0,0)],24)-ext(CS.circle(2.2,6),-4,1),'steel')
    part('lifter_gallery_plug',pl2,'Lifter gallery plug','Closes the drilled passage that carries oil along a row of eight valve lifters.',inst=[dict(M=frame((X1-.4,q[1],q[2]),(1,0,0))) for q in(a,b)],sys='oil structure',order=.72,explode=(1,0,0,60))
    cp=M(T(along_x(rev([(0,.1),(27.4,.1),(27.4,1.25),(0,1.25)],56)),X0,0,CAM_Z),'steel')
    part('cam_plug',cp,'Rear camshaft plug','A thin steel disc that seals the back end of the camshaft tunnel so oil cannot reach the clutch or gearbox.',sys='structure oil valvetrain',order=.72,explode=(-1,0,0,60),cut='clip')
    dw=M(rev([(2.8,-10),(3.6,-10),(4,-9.4),(4,5.4),(3.6,6),(2.8,6)],24),'steel')
    part('head_dowel',dw,'Head locating dowel','A hollow steel peg that makes sure the cylinder head lands in exactly the right place before the bolts go in. There are two per side.',inst=[dict(M=(lambda A:(A.__setitem__((slice(0,3),3),bank(s,DECK,v,s*BANK_OFF+x)),A)[1])(bank_M(s))) for s in(1,-1) for x,v in DOWEL],sys='structure',order=.95,explode=(0,0,1,0))
    c0,c1,c2=caps()
    txt='Holds the crankshaft up in the block. Every power stroke tries to push the crank out of the bottom of the engine with several tonnes of force, and these caps are what stop it.'
    part('main_cap',c0,'Main bearing cap',txt,inst=[dict(M=frame((q,0,0),(0,0,1))) for q in MAIN_X[1:4]],sys='bottom structure',order=.8,explode=(0,0,-1,230),cut='clip')
    part('main_cap_front',c1,'Front main bearing cap',txt+' This one also seals the front end of the oil pan.',sys='bottom structure',order=.8,explode=(0,0,-1,230),cut='clip')
    part('main_cap_rear',c2,'Rear main bearing cap',txt+' This one also carries the oil pump and half of the rear oil seal.',sys='bottom structure oil',order=.8,explode=(0,0,-1,230),cut='clip')
    bl=bolt(11.1,106,17.5,8.5,16,washer=11.6)
    part('main_bolt',bl,'Main cap bolt','Ten of these hold the crankshaft in. Each is tightened to about 95 newton metres, which stretches the bolt slightly so it pulls like a very stiff spring.',inst=[dict(M=frame((q,s*48,-49.1),(0,0,-1))) for q in MAIN_X for s in(1,-1)],sys='bottom structure',order=.76,explode=(0,0,-1,320))
    # main bearing shells: steel back, soft face, oil groove and hole in the upper half
    def shell(ro,ri,w,up):
        h=CS.square((200,100)).translate((-100,.05));r=lambda a,b,w,z=0:ext((circle(a,n=96)-circle(b,n=96))^h,-w/2,w/2)
        s=M(r(ro,ri,w),'steel');s=s-M(ext(circle(ri+.45,n=96),-w,w),'babbitt')+M(r(ri+.45,ri,w),'babbitt')
        s=s+M(box(ri+.4,ro+1.3,.05,4,-w*.35,-w*.35+4)^ext(circle(ro+1.3,n=96),-20,20),'steel')
        if up: s=s-M(ext(circle(ri+.9,n=96),-2,2)-ext(circle(ri-5,n=96),-3,3),'babbitt')-M(X(cyl(3,20,20,20),frame((0,0,0),(0,1,0))),'babbitt')
        return s
    def place(q,up): A=np.eye(4);A[:3,:3]=np.array([[0,0,1.],[1,0,0],[0,1,0]]) if up else np.array([[0,0,1.],[-1,0,0],[0,-1,0]]);A[0,3]=q;return A
    info='A thin steel half-ring with a soft metal face. The crank never touches it when running: it floats on a film of oil thinner than a human hair.'
    part('main_bearing_upper',shell(MB-.05,MAIN_R+.06,23.6,1),'Main bearing, upper half',info+' The groove feeds oil on to the connecting rods.',inst=[dict(M=place(q,1)) for q in MAIN_X],cut='clip',sys='bottom oil',order=.93,explode=(0,0,1,0))
    part('main_bearing_lower',shell(MB-.05,MAIN_R+.06,23.6,0),'Main bearing, lower half',info,inst=[dict(M=place(q,0)) for q in MAIN_X],cut='clip',sys='bottom oil',order=.8,explode=(0,0,-1,185))
    cb=M(along_x(tube(CAMBORE-.05,CAM_JR+.05,15.,-7.5,64,.4)),'babbitt')-M(T(cyl(3,60,-30,20)),'babbitt')
    part('cam_bearing',cb,'Camshaft bearing','A pressed-in ring the camshaft turns in. Oil arrives through its hole from the gallery above. Five of them carry the cam.',inst=[dict(M=frame((q,0,CAM_Z),(0,0,1))) for q in MAIN_X[:4]],cut='clip',sys='valvetrain oil',order=.95,explode=(0,0,1,0))
    part('cam_bearing_rear',cb-M(T(cyl(18.3,60,-30,36),DIST['x']-MAIN_X[4],DIST['y']),'machined'),'Rear camshaft bearing','The last of the five camshaft bearings. Its edge is relieved to clear the gear that drives the distributor and oil pump.',inst=[dict(M=frame((MAIN_X[4],0,CAM_Z),(0,0,1)))],cut='clip',sys='valvetrain oil',order=.95,explode=(0,0,1,0))
    save('bottom_block');print(time.time()-t0)
