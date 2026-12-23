#!/bin/bash
# run.sh W H SPP TAG CRF : resumable
cd "$(dirname "$0")/../geo"; PY=${PY:-python3}; mkdir -p ../out; N=$($PY -c "import json;print(json.load(open('meta.json'))['n'])")
caffeinate -i ../render/rtm film.bin film_frames.bin ../out/raw_$4 0 $N $1 $2 $3 || exit 1
caffeinate -i $PY ../render/film.py $1 $2 ../out/raw_$4 ../out/lock_$4.mp4 $5
