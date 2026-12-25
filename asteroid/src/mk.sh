set -e
cd "$(dirname "$0")"
clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin-memset -fno-builtin-memcpy -nostdlib -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,-z,stack-size=131072 -Wno-everything -o air.wasm air.cpp
echo "// air.cpp compiled to WebAssembly; loaded by air.js
var AIR_WASM=\"$(base64 -w0 air.wasm)\";" > ../page/air-wasm.js
ls -l air.wasm
