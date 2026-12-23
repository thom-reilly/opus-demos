import os,json,re; from PIL import Image,ImageDraw,ImageFont,ImageFilter
here=os.path.dirname(os.path.abspath(__file__)); os.makedirs(here+'/caps',exist_ok=True); W,H=2560,1440
M=json.load(open(here+'/../out/meta.json')); T=[0]
for n in M['nf']: T.append(T[-1]+n/M['fps'])
I='/usr/share/fonts/opentype/inter/InterDisplay-%s.otf'
C=[("This watch is stopped.",1.1,T[1]-.2),("Gravity swings a weight.",T[1]+.7,T[1]+3.0),("The weight winds a spring.",T[2]-1.7,T[3]-.6),("After 19½ turns, the spring wins.",T[3]+.9,T[4]+.55),("16× slow motion. Simulated, not animated.",T[4]+1.5,T[4]+5.0),("Five beats a second.",T[5]+.6,T[6]-.2),("No camera. No 3D software. Just code.",T[7]+3.1,999)]
json.dump([[a,b] for _,a,b in C],open(here+'/caps/caps.json','w'))
for i,(s,a,b) in enumerate(C):
    big=b>900; f=ImageFont.truetype(I%('Medium' if not big else 'SemiBold'),68 if not big else 100); im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); w=d.textlength(s,font=f); x=(W-w)/2; y=H-190 if not big else H/2-64
    sh=Image.new('L',(W,H),0); ImageDraw.Draw(sh).text((x,y),s,font=f,fill=255); sh=sh.filter(ImageFilter.GaussianBlur(16)).point(lambda v:min(150,int(v*1.6))); im.putalpha(sh); t=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(t).text((x,y),s,font=f,fill=(246,243,238,255)); im=Image.alpha_composite(im,t); im.save(f'{here}/caps/c{i}.png')
src=''.join(open(here+'/'+p).read() for p in('core.h','../sim/sim.cpp','../geo/scene.py')); src=re.sub(r'\s+',' ',src); src=src.encode('ascii','ignore').decode()
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',15); cw=f.getlength('M'); lh=17; cols=int(2560/cw)+1; rows=(1440+420)//lh; im=Image.new('L',(2560,rows*lh),0); d=ImageDraw.Draw(im)
for r in range(rows): d.text((0,r*lh),src[r*cols:(r+1)*cols],font=f,fill=255)
im=im.resize((1920,int(im.height*.75)),Image.LANCZOS); im.save(here+'/caps/code.png'); print(im.size,cols*rows,'chars', T)
