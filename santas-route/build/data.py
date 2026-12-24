# Builds page/dots.bin (250,000 dots, 4,000 homes each), page/towns.json (search list) and the textures.
import json,numpy as np,sys,struct
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom
Image.MAX_IMAGE_PIXELS=None;R=np.random.default_rng(24)
D=sys.argv[1];O=sys.argv[2];TG=D+'/three-globe-2.45.7/package/example/'
# share of people under 15, percent, approximate (UN WPP 2024 order of magnitude)
U=dict(NG=41,IN=24.5,CN=16,US=17.5,ID=24.5,PK=36.5,BR=19.7,BD=25.5,RU=17,MX=24,ET=39,JP=11.4,PH=28,EG=32.5,CD=46.5,VN=22.5,IR=23,TR=21.5,DE=14,TH=15,GB=17.2,TZ=42.7,FR=16.6,ZA=26,IT=12,KE=37,MM=24,CO=20.5,KR=10.6,UG=44,SD=40.5,ES=13,DZ=30,IQ=36.5,AR=22,AF=43,YE=40.5,PL=15,CA=15.4,MA=26,AO=44.7,UA=14,SA=24,UZ=31,PE=25,MY=22,GH=36.5,MZ=43,NP=28,MG=39,CI=41,VE=26,CM=41.5,NE=47,AU=18,KP=19,SY=29,ML=46.5,BF=43,TW=12,LK=22,MW=42,ZM=42,KZ=29,CL=17,TD=47,RO=16,SO=47,SN=39,GT=32,NL=15,KH=29,ZW=40.5,RW=38,GN=41.5,BJ=42,BI=45,TN=24,BO=30,HT=32,BE=16,JO=32,DO=26.5,CU=15.5,SS=42,SE=17,HN=30,CZ=15.5,AZ=22.5,GR=13,PG=34,PT=12.8,HU=14.5,TJ=37,AE=17,BY=16.5,IL=27.5,TG=40,AT=14.4,CH=15,SL=39,LA=30,TM=30,KG=33,LY=27,PY=28,NI=29,BG=14,RS=14.4,SV=25,CG=41,DK=16,SG=12,FI=15,NO=16.5,CF=48,SK=15.7,PS=39,NZ=18.5,IE=19,LR=40.5,MR=41.5,PA=25.5,KW=20,HR=14,GE=21,ER=39,UY=18.5,MN=31.5,BA=14,JM=19,AM=20,AL=16.5,QA=15.5,LT=14.7,NA=36.5,GM=42,BW=32,GA=36,LS=34,SI=14.7,GW=40,LV=15,TL=35,XK=22,EE=16,MU=15,SZ=35,DJ=30.5,FJ=28.5,CY=16,GY=28.5,BT=22,SB=39,LU=16,ME=18,SR=26,IS=18,VU=38,PR=12,EC=25,CR=19,LB=26,OM=27,MK=16.5,MD=18.5,GQ=38,EH=25,TT=19,BZ=28,NC=21,GL=20)
g=json.load(open(TG+'country-polygons/ne_110m_admin_0_countries.geojson'))['features'];fix={'France':'FR','Norway':'NO','Kosovo':'XK','N. Cyprus':'CY','Somaliland':'SO'}
P={}
for f in g:
    p=f['properties'];c=p['ISO_A2'] if p['ISO_A2']!='-99' else fix.get(p['NAME'],'');P[c]=P.get(c,0)+p['POP_EST']
C=json.load(open(D+'/t/cities.json'));cc=np.array([x[1] for x in C]);pop=np.array([x[3] for x in C],float);lon=np.array([x[4] for x in C],float);lat=np.array([x[5] for x in C],float)
W=np.zeros(len(C));tot=0
for c in np.unique(cc):
    m=cc==c;w=pop[m]**.93+2500;N=P.get(c,pop[m].sum()*1.3)*U.get(c,24)/100;W[m]=w/w.sum()*N;tot+=N
print('kids under 15 before scaling, billions',tot/1e9);NAME='kids'
N=250000;W=W/W.sum();k=R.multinomial(N,W);i=np.repeat(np.arange(len(C)),k)
# spread: people live around the place, further out for bigger places
land=np.asarray(Image.open(TG+'img/earth-water.png').convert('L').resize((4096,2048)),float);print('water px mean',land.mean(),'sahara',land[int((90-23)/180*2048),int((180+10)/360*4096)])
sea=lambda lo,la:land[np.clip(((90-la)/180*2048).astype(int),0,2047),((lo+180)/360*4096).astype(int)%4096]>128
s=(.05+.05*np.log10(1+pop[i]/3000))*(1+(k[i]>30)*.25);lo=lon[i].copy();la=lat[i].copy();todo=np.ones(N,bool)
for t in range(14):
    n=todo.sum()
    if not n:break
    r=np.abs(R.normal(0,1,n))*s[todo]*(1.25+R.exponential(.6,n))*.72;a=R.uniform(0,6.2832,n)
    if t>10:r*=.15
    y=lat[i[todo]]+r*np.sin(a);x=lon[i[todo]]+r*np.cos(a)/np.cos(np.radians(y));la[todo]=y;lo[todo]=x
    b=sea(x,y);j=np.flatnonzero(todo);todo[:]=False;todo[j[b]]=True
print('left in water',todo.sum());lo=(lo+180)%360-180
night=np.asarray(Image.open(TG+'img/earth-night.jpg').convert('RGB'),float);lum=np.clip((night[...,0]-.35*night[...,2]-7)/78,0,1)
q=gaussian_filter(lum,1.0);b=q[np.clip(((90-la)/180*2048).astype(int),0,2047),((lo+180)/360*4096).astype(int)%4096];b=np.clip(b*1.6,0.02,1)**.6
# sort by 2 degree cell, so nearby dots sit together in the file, random inside
cell=(np.floor((90-la)/2).astype(int)*180+np.floor((lo+180)/2).astype(int));o=np.lexsort((R.random(N),cell));lo,la,b=lo[o],la[o],b[o]
X=np.round((lo+180)/360*65535).astype('<u2');Y=np.round((90-la)/180*65535).astype('<u2');open(O+'/dots.bin','wb').write(X.tobytes()+Y.tobytes()+np.round(b*255).astype('u1').tobytes())
# door to door distance estimate: .7124*sqrt(n*A) per 1/4 degree cell (Beardwood, Halton, Hammersley)
c4=np.floor((90-la)*4).astype(int)*1440+np.floor((lo+180)*4).astype(int);u,n=np.unique(c4,return_counts=True);A=(27.8**2)*np.cos(np.radians(90-(u//1440+.5)/4));L=(.7124*np.sqrt(n*4000*A)).sum()
T=34*3600;H=N*4000;print('homes',H,'door to door km %.3g'%L,'mean hop m',L*1000/H,'homes/s',H/T,'speed km/s',L/T,'mph %.3g'%(L/T*2236.94),'g %.3g'%(4*L*1000/H/(T/H)**2/9.81))
# towns for the search
A2={}
T=[x for x in C if x[3]>=40000 or (x[1] in('US','CA','GB','IE','AU','NZ') and x[3]>=15000)];T.sort(key=lambda x:-x[3]);z=sorted({x[6] for x in T});print(len(T),len(z));zi={a:n for n,a in enumerate(z)}
json.dump({'z':z,'t':[[x[0],x[1],x[2] if x[1] in('US','CA','AU') else '',round(x[4],2),round(x[5],2),zi[x[6]]] for x in T]},open(O+'/towns.json','w'),ensure_ascii=False,separators=(',',':'))
if len(sys.argv)>3:
    Image.fromarray((lum*255).astype('u1')).save(O+'/lights.webp',quality=82,method=6)
    Image.open(TG+'img/earth-blue-marble.jpg').save(O+'/land.webp',quality=74,method=6)
    a=Image.open(TG+'clouds/clouds.png').convert('RGBA').getchannel('A');h=Image.open(TG+'img/earth-topology.png').convert('L').resize((4096,2048),Image.BICUBIC);w=Image.fromarray(land.astype('u1'))
    Image.merge('RGB',(a,h,w)).save(O+'/sky.webp',quality=80,method=6)
