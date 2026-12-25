set -e
cd "$(dirname "$0")"
for n in wave foam; do [ -f $n.cpp ] || continue
clang++ --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin-memset -fno-builtin-memcpy -fno-builtin-sinf -nostdlib -fno-exceptions -fno-rtti -fvisibility=hidden -Wl,--no-entry -Wl,--export-dynamic -Wl,-z,stack-size=262144 -Wno-everything -o $n.wasm $n.cpp
echo "// $n.cpp compiled to WebAssembly
var ${n^^}_WASM=\"$(base64 -w0 $n.wasm)\";" > ../page/$n-wasm.js; ls -l $n.wasm; done
