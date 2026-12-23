#!/bin/bash
# Compiles the live simulation to WebAssembly.
cd "$(dirname "$0")" && clang++ --target=wasm32 -O3 -nostdlib -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--allow-undefined -Wno-everything -o ../page/sim.wasm sim.cpp
