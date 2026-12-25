import json,sys
from PIL import Image,ImageDraw
d=json.load(open(sys.argv[1]));W,H=1400,900;im=Image.new('RGB',(W,H),'white');g=ImageDraw.Draw(im);t0=d['tr'][0][0];T=d['tr'][-1][0]-t0
def line(pts,y0,h,lo,hi,c):g.line([((t-t0)/T*W,y0+h-(v-lo)/(hi-lo)*h) for t,v in pts],fill=c,width=2)
e=[x[1] for x in d['tr']];line(d['tr'],10,280,min(e),max(e),'black')
for i,c,lo,hi,y in((1,'red',0,140,300),(2,'orange',0,140,300),(4,'blue',0,140,300),(5,'green',0,140,300),(3,'red',0,160,600),(6,'green',0,160,600)):line([(p[0],p[i]) for p in d['pv']],y,280,lo,hi,c)
im.save(sys.argv[2])
