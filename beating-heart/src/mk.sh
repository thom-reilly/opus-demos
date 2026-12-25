#!/bin/sh
# builds page/heart.dat from heart.cpp (needs a C++ compiler)
cd "$(dirname "$0")" && c++ -O3 -march=native -ffast-math -std=c++17 -pthread heart.cpp -o /tmp/heartgen && /tmp/heartgen /tmp/heart.raw && gzip -9nc /tmp/heart.raw > ../page/heart.dat && ls -l ../page/heart.dat
