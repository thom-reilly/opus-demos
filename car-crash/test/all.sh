#!/bin/bash
# many crashes at once, one line each: test/all.sh ["mph wall belt bag crumple" ...]
cd "$(dirname "$0")/.."; [ $# = 0 ] && set -- "35 0 1 1 1" "35 0 0 0 1" "35 0 0 1 1" "35 0 1 0 1" "35 0 1 1 0" "10 0 1 1 1" "50 0 1 1 1" "80 0 1 1 1" "35 1 1 1 1" "35 2 1 1 1" "35 3 1 1 1" "60 3 1 1 1"
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c 'node test/phys.js {} ${H:-1} 1000 ${N:-300} | tail -1 | sed "s/^/[{}] /"' | sort
