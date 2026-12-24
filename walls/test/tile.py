import sys
from PIL import Image
o,n,*f=sys.argv[1:];n=int(n);I=[Image.open(x) for x in f];w,h=I[0].size;r=(len(I)+n-1)//n;T=Image.new('RGB',(w*n,h*r))
for i,x in enumerate(I):T.paste(x,(i%n*w,i//n*h))
T.save(o,quality=88)
