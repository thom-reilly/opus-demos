set -e
cd "$(dirname "$0")"
clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin-memset -fno-builtin-memcpy -nostdlib -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--allow-undefined -Wl,-z,stack-size=262144 -Wno-everything -o sim.wasm sim.cpp
echo "// sim.cpp compiled to WebAssembly (see the source notes); loaded by main.js
window.SIM_WASM=\"$(base64 < sim.wasm | tr -d "\n")\";" > page/sim-wasm.js
ls -l sim.wasm
