#!/bin/bash
# run.sh W H SPP TAG CRF : resumable. renders all frames, the wireframe pass, then the graded film.
cd "$(dirname "$0")/../geo"; W=$1 H=$2 S=$3 T=$4; PY=${PY:-/usr/bin/python3}
[ -f ../out/film.bin ] || $PY anim.py all || exit 1
N=$(python3 -c "print(1)" >/dev/null 2>&1; $PY -c "import json;m=json.load(open('../out/meta.json'));print(sum(m['nf']),sum(m['nf'])+m['tail'])"); set -- $N
caffeinate -i ../render/rtm scene.bin ../out/wire.bin ../out/wire_$T $1 $2 $W $H 4 1 || exit 1
# the slow-motion shot gets more samples: its still, dark background shows shimmer first
[ -n "$S5" ] && { caffeinate -i ../render/rtm scene.bin ../out/film.bin ../out/raw_$T 403 619 $W $H $S5 || exit 1; }
caffeinate -i ../render/rtm scene.bin ../out/film.bin ../out/raw_$T 0 $2 $W $H $S || exit 1
AUDIO=$PWD/../out/audio.wav CRF=${CRF:-15} caffeinate -i $PY ../render/film.py $W $H ../out/raw_$T ../out/wire_$T ../out/watch_$T.mp4 && ls -la ../out/watch_$T.mp4
