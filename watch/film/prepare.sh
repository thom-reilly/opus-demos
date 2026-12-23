#!/bin/bash
# Makes everything the renderer needs: the simulated motion, the watch parts, the sound and the camera data.
# Needs a C++ compiler and Python with: pip install numpy scipy shapely mapbox_earcut matplotlib pillow
set -e; cd "$(dirname "$0")"; PY=${PY:-python3}; mkdir -p out
c++ -O3 -march=native -ffast-math -o sim/simulate sim/sim.cpp
(cd sim && W0=.09 ./simulate 50 full.bin | tail -1)   # 50 seconds of watch time, starting from stopped
(cd geo && $PY scene.py && $PY anim.py meta && $PY anim.py all)
$PY audio/audio.py
