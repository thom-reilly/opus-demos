#!/bin/bash
# quick look at the clip: test/sparse.sh OUT "shot:every" ...
cd "$(dirname "$0")/.."; O=$1; shift; rm -rf $O; for a in "$@"; do timeout 170 python3 clip/rec.py $O ${WH:-1920x1080} ${a#*:} ${a%:*} & done; wait
python3 - $O <<'P'
import sys,glob;from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/*.jpg'));W,H=800,450;n=3;o=Image.new('RGB',(W*n,H*-(-len(f)//n)))
for i,x in enumerate(f):o.paste(Image.open(x).resize((W,H)),((i%n)*W,(i//n)*H))
o.save(sys.argv[1]+'/sheet.png');print(len(f))
P
