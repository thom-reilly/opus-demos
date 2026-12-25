import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/*/*.png'));I=[Image.open(x).convert('RGB') for x in f];w,h=I[0].size;k=960/w if w>h else 420/w;w,h=int(w*k),int(h*k);n=2 if w>h else 4
s=Image.new('RGB',(w*n,h*-(-len(I)//n)))
for i,m in enumerate(I): s.paste(m.resize((w,h)),(i%n*w,i//n*h));print(i,f[i])
s.save(sys.argv[1]+'/sheet.png')
