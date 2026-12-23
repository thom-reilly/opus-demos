#!/bin/bash
# Rebuilds every engine part and writes page/engine.json and page/engine-model.json.
# Needs: pip install numpy scipy scikit-image trimesh networkx mapbox_earcut rtree fast_simplification "manifold3d<4"
set -e; cd "$(dirname "$0")"; mkdir -p out; export PY=${PY:-python3} JOBS=${JOBS:-4}
run(){ printf '%s\n' "$@" | xargs -P "$JOBS" -I{} sh -c '$PY {}.py > out/{}.log 2>&1 && echo "done {}" || { echo "FAILED {}: see geo/out/{}.log"; exit 255; }'; }
# shared bolt patterns and mounting points
run parts_bottom_deck parts_bottom_iface top_iface
run parts_bottom_block parts_top_head parts_bottom_crank parts_top_valvetrain parts_bottom_oil parts_bottom_piston parts_top_covers parts_top_exhaust parts_access_pump parts_access_starter parts_access_alt parts_induction parts_induction_carb parts_induction_dist
# these need points from the parts above
run parts_induction_air flows_top parts_access_stand
$PY pack.py
