#!/bin/bash
# builds the Metal renderer; downloads the OIDN denoiser library next to it (no system install)
set -e; cd "$(dirname "$0")"
[ -d oidn-2.3.3.arm64.macos ] || curl -sL https://github.com/RenderKit/oidn/releases/download/v2.3.3/oidn-2.3.3.arm64.macos.tar.gz | tar xz
O=$PWD/oidn-2.3.3.arm64.macos
clang++ -std=c++17 -O3 -fobjc-arc -w -I$O/include main_metal.mm -o rtm -framework Metal -framework Foundation -L$O/lib -lOpenImageDenoise -Wl,-rpath,$O/lib
echo built
