#!/bin/bash
# sheet.sh W H NS shots...   parallel
W=$1;H=$2;NS=$3;shift 3
printf "%s\n" "$@" | xargs -P ${PAR:-2} -n ${N:-6} node shot.js $W $H $NS out/s | grep -v ' err 0'
