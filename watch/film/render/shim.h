#pragma once
#include <cmath>
#include <algorithm>
#include <cstdint>
#define DEV const
#define THR
#define CON const
#define FN static inline
typedef unsigned uint;
typedef float float2 __attribute__((ext_vector_type(2)));
typedef float float3 __attribute__((ext_vector_type(3)));
static inline float2 F2(float a,float b){return (float2){a,b};}
static inline float3 F3(float a,float b,float c){return (float3){a,b,c};}
using std::min;using std::max;using std::floor;using std::sqrt;using std::fabs;using std::sin;using std::cos;using std::exp;using std::pow;using std::atan2;
static inline float clamp(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline float3 mix(float3 a,float3 b,float t){return a+(b-a)*t;}
static inline float2 min(float2 a,float2 b){return F2(min(a.x,b.x),min(a.y,b.y));}
static inline float dot(float3 a,float3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float dot(float2 a,float2 b){return a.x*b.x+a.y*b.y;}
static inline float3 cross(float3 a,float3 b){return F3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float length(float3 a){return sqrt(dot(a,a));}
static inline float3 normalize(float3 a){return a*(1.f/sqrt(max(dot(a,a),1e-30f)));}
struct RTCSceneTy;
extern RTCSceneTy* g_scene;
#define CTXP RTCSceneTy* AS, DEV float* vb, DEV uint* ib, DEV uint* mb, DEV uint* mt, DEV float* xf, DEV uint* im
#define CTXA AS,vb,ib,mb,mt,xf,im
struct Hit; 
static bool trace(CTXP,float3 o,float3 d,float tmin,float tmax,uint mask,Hit& h);
static bool occl(CTXP,float3 o,float3 d,float tmin,float tmax,uint mask);
