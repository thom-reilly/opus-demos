#!/bin/bash
# Full 1080p render at 24 fps. Two workers take alternate 10-second pieces. Safe to re-run: finished pieces are kept.
# Run "python3 gen.py" first. Adds audio/mix.m4a if you have made one; otherwise the film is silent.
cd "$(dirname "$0")" || exit 1
O=out/f1080; mkdir -p $O
node film_render.js 1920 1080 32 24 $O 16 $(seq -s, 0 2 34 | sed 's/,$//') > out/f1080_a.log 2>&1 & a=$!
node film_render.js 1920 1080 32 24 $O 16 $(seq -s, 1 2 34 | sed 's/,$//') > out/f1080_b.log 2>&1 & b=$!
wait $a; ra=$?; wait $b; rb=$?
[ $ra = 0 ] && [ $rb = 0 ] || { echo "a worker failed, see out/f1080_*.log"; exit 1; }
node film_render.js 1920 1080 32 24 $O 16 || exit 1
S=(); [ -f audio/mix.m4a ] && S=(-i audio/mix.m4a -map 0:v -map 1:a -c:a copy)
ffmpeg -v error -y -i $O/video.mp4 "${S[@]}" -c:v libx264 -preset slow -b:v 7500k -maxrate 12M -bufsize 20M -pix_fmt yuv420p -movflags +faststart out/tudor-house-1080p.mp4 && ls -l out/tudor-house-1080p.mp4
