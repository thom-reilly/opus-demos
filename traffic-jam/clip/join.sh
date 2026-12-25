#!/bin/sh
# usage: join.sh DIR  - joins DIR/a..g.mp4 into DIR/film.mp4 (no sound)
cd "$1" || exit 1
for n in a b c d e f g; do echo "file '$PWD/$n.mp4'"; done > list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c:v libx264 -preset medium -crf 19 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -r 60 film.mp4
