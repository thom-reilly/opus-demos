#!/bin/sh
# join.sh DIR : joins DIR/a..h.mp4, each cut to its length in len.json, into DIR/film.mp4 (no sound)
H=$(cd "$(dirname "$0")" && pwd); cd "$1" || exit 1; : > list.txt
for n in a b c d e f g h; do t=$(python3 -c "import json;print(json.load(open('$H/len.json'))['$n'])"); printf "file '%s/%s.mp4'\noutpoint %s\n" "$PWD" $n $t >> list.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c:v libx264 -preset slow -crf 19 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -r 60 film.mp4
