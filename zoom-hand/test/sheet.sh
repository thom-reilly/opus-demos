#!/bin/bash
# several stills in one picture: test/sheet.sh OUT WxH "u" "u;js" ...   (split over 3 browsers)
cd "$(dirname "$0")/.."; O=$1; W=$2; shift 2; rm -rf $O; mkdir -p $O; n=$#; i=0; for k in 0 1 2; do a=(); j=0; for g in "$@"; do [ $((j*3/n)) = $k ] && a+=("$g"); j=$((j+1)); done; [ ${#a[@]} -gt 0 ] && (timeout 110 node test/shot.js $O/$k $W "${a[@]}" 2>&1) & done; wait
python3 test/join.py $O
