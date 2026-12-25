#!/bin/bash
# several stills at once in one picture: test/sheet.sh OUT WxH "shot;shot" "shot;shot" ...   (each group is its own browser)
cd "$(dirname "$0")/.."; O=$1; W=$2; shift 2; rm -rf $O; i=0
for g in "$@"; do i=$((i+1)); (IFS=';'; node test/shot.js $O/$i $W $g 2>&1 | grep -v -e Driver -e ERR_FAILED) & done; wait
python3 test/join.py $O
