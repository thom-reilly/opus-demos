#!/bin/sh
# safari.sh SECONDS DIR...   memory the page takes in Safari's engine. Mac with Xcode tools only. Run in this folder: sh safari.sh 60 ../page
s=$1; shift; swiftc -O -o "${TMPDIR:-/tmp}/v8safari" safari.swift 2>&1 | grep error; p=8123
for d in "$@"; do p=$((p+1)); (cd "$d" && exec python3 -m http.server $p --bind 127.0.0.1 >/dev/null 2>&1) & k=$!; sleep 1; echo "== $d"; "${TMPDIR:-/tmp}/v8safari" "http://127.0.0.1:$p/" $s; kill $k; done
