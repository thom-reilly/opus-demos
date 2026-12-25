#!/bin/sh
# sheet.sh EVERY shots... : sparse stills of each shot on one page, out/sheet_X.jpg
H=$(cd "$(dirname "$0")" && pwd); E=$1; shift; cd "$H/.."; mkdir -p out; for s in "$@"; do rm -rf out/s_$s; (python3 clip/rec.py out/s_$s 540x675 $E $s; ffmpeg -y -loglevel error -pattern_type glob -i "out/s_$s/*.jpg" -vf "scale=324:-1,tile=6x5" -frames:v 1 out/sheet_$s.jpg) & done; wait
