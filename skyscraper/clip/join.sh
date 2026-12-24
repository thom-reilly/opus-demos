#!/bin/sh
# joins out/a..k.mp4 into out/film.mp4 (no sound) and splits it into parts
cd "$(dirname "$0")/../out" || exit 1
for n in a b c d e f g h i j k; do echo "file '$PWD/$n.mp4'"; done > list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c:v libx264 -preset slow -crf 19 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -r 60 film.mp4
split -b 3900000 -d film.mp4 film.; ls -la film.*; shasum -a 256 film.mp4
