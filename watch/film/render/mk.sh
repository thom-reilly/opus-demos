cd $(dirname $0); E=../../third/embree; O=../../third/oidn-2.3.3.x86_64.linux
clang++ -std=c++17 -O3 -march=native -ffast-math -fno-finite-math-only -w -I$E/include -I$O/include main_embree.cpp -o rt -L$E/lib -lembree4 -L$O/lib -lOpenImageDenoise -Wl,-rpath,$PWD/$E/lib:$PWD/$O/lib -lpthread
