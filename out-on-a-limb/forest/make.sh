#!/bin/sh
# Rebuilds page/data, page/img and page/snd from the Squirrel View film's own code. You only need this to change the wood itself; the game runs without it.
#   FILM: a copy of https://github.com/Zambrini/squirrel-view-opus-5-6 in which steps 1 to 4 of its make.sh have been run (textures, shapes, eye path, tone curve). The hours of rendering after that are not needed.
#   BPY:  a Python 3.13 with Blender inside it: pip install bpy==5.1.0
#   PY:   a Python with numpy 2, scipy, opencv-python, OpenEXR and Pillow. ffmpeg must be installed.
set -e
cd "$(dirname "$0")"; export FILM="${FILM:-$PWD/squirrel-view-opus-5-6}"; BPY=${BPY:-python3.13}; PY=${PY:-python3}
$BPY fernflat.py                                              # one fern frond, laid flat
for t in litter moss fern; do TILE=$t $BPY tiles.py; done     # leaf litter, moss and fern seen from above, as pictures
$BPY dump.py                                                  # where the film puts every tree, limb, fern and patch of moss
$BPY paw_skin.py                                              # the squirrel's arm with fewer triangles
$PY maps.py                                                   # page/img
$PY export.py                                                 # page/data/forest.json
$PY sounds.py                                                 # page/snd and page/data/steps.json
$PY steps.py                                                  # a person's footsteps, added to steps.json
