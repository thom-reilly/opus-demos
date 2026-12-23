#!/bin/bash
# Makes everything the renderer needs: the lock parts, the simulated picking, the camera and the sound.
# Needs Node, and Python with: pip install numpy scipy manifold3d mapbox_earcut matplotlib pillow
set -e; cd "$(dirname "$0")/geo"; PY=${PY:-python3}
$PY build.py film
node track.js && node tones.js
$PY anim.py film && $PY audio.py
