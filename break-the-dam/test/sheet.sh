#!/bin/bash
# several stills at once in one picture: test/sheet.sh OUT WxH "js" "js" ...   (each is its own browser, 4 at a time; "a~b~c" makes several pictures one after another in one browser)
cd "$(dirname "$0")/.."; O=$1; W=$2; shift 2; rm -rf $O; mkdir -p $O; i=0
for g in "$@"; do i=$((i+1)); (IFS='~'; timeout ${T:-110} node test/shot.js $O/$(printf %02d $i) $W $g 2>&1) & [ $((i%4)) = 0 ] && wait; done; wait
python3 test/join.py $O
