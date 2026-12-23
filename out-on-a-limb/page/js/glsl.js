// Shader building blocks shared by every material: ground height, two shadow maps, light and haze.

export const GROUND = /* glsl */`
float groundZ(vec2 p){
  float d = length(p), x = p.x, y = p.y;
  float z = .034*sin(x*1.7+.8)*cos(y*1.3-.4) + .022*sin(x*3.1-y*2.3+1.1) + .011*sin(x*6.3+y*5.1);
  z = z*clamp(d/1.2, 0., 1.) + .075*exp(-max(d-.38, 0.)/.34);
  float far = clamp((d-6.)/20., 0., 1.), h = clamp((d-45.)/130., 0., 1.);
  return z + far*(.55*sin(x*.13+1.)*cos(y*.11) + .35*sin(x*.05-y*.07)) + 15.*h*h*(3.-2.*h)*(1.+.35*sin(atan(y, x)*3.+1.));
}
vec3 groundN(vec2 p){
  float e = .02; return normalize(vec3(groundZ(p-vec2(e,0.))-groundZ(p+vec2(e,0.)), groundZ(p-vec2(0.,e))-groundZ(p+vec2(0.,e)), 2.*e));
}
`;

export const HASH = /* glsl */`
float hash1(float n){ return fract(sin(n*12.9898)*43758.5453); }
vec2 hash2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))))*43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  float a = hash2(i).x, b = hash2(i+vec2(1.,0.)).x, c = hash2(i+vec2(0.,1.)).x, d = hash2(i+vec2(1.,1.)).x;
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
`;

// Leaves thin out smoothly with distance: a tree keeps the first k of its (shuffled) leaves and each one grows to fill the gap.
export const KEEP = /* glsl */`
uniform float uLod, uQuality;
float keepOf(float dist){ return clamp(pow(6./max(dist, .01), 1.5)*uQuality, .004, 1.); }
`;

export const LIGHT = /* glsl */`
precision highp sampler2DShadow;
uniform vec3 uEye, uSun, uSunCol, uSky, uGroundCol, uHaze;
uniform float uBeta, uTime, uNight;
uniform sampler2DShadow uCan, uNear;
uniform mat4 uCanM, uNearM;
uniform float uCanSpan, uNearSpan;
uniform vec4 uPaw[2];
uniform float uIndoor;

float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }

const vec2 DISC[12] = vec2[12](vec2(-.326,-.406), vec2(-.840,-.074), vec2(-.696,.457), vec2(-.203,.621), vec2(.962,-.195), vec2(.473,-.480), vec2(.519,.767), vec2(.185,-.893), vec2(.507,.064), vec2(.896,.412), vec2(-.322,-.933), vec2(-.792,-.598));
// Shadow of the whole canopy, drawn once for each time of day. Soft, as leaves far overhead cast it.
float canopyTaps(vec3 P, float radius, int n){
  vec3 s = (uCanM*vec4(P, 1.)).xyz*.5 + .5;
  vec2 e = abs(s.xy - .5);
  float outside = smoothstep(.46, .5, max(e.x, e.y)), r = radius/uCanSpan, sum = 0., z = outside > .999 ? .995 : s.z - .0012;
  for (int i = 0; i < n; i++) sum += texture(uCan, vec3(fract(s.xy + DISC[i]*r), z));
  return mix(sum/float(n), .30, outside*.55);
}
float canopyShadow(vec3 P, float radius){ return canopyTaps(P, radius, 12); }
float nearShadow(vec3 P){
  vec3 s = (uNearM*vec4(P, 1.)).xyz*.5 + .5;
  vec2 e = abs(s.xy - .5);
  float f = max(smoothstep(.42, .5, max(e.x, e.y)), smoothstep(uNearSpan*.29, uNearSpan*.39, distance(P, uEye))); // fades around the eye, not around the map, which is redrawn in jumps
  if (f >= 1. || s.z > 1.) return 1.;
  float r = .0040/uNearSpan, sum = 0.;
  for (int i = 0; i < 6; i++) sum += texture(uNear, vec3(s.xy + DISC[i*2]*r, s.z - .0006));
  return mix(sum/6., 1., f);
}
float sunAt(vec3 P){ return canopyShadow(P + uSun*.015, .034)*nearShadow(P + uSun*.0015); }

float pawContact(vec3 P){
  float c = 1.;
  #ifndef SELF
  for (int i = 0; i < 2; i++){ float d = length(P - uPaw[i].xyz); c *= 1. - uPaw[i].w*.72*exp(-d*d/.00034); }
  #endif
  return c;
}
vec3 lightAt;
vec3 ambient(vec3 N, float ao){
  vec3 a = mix(uGroundCol, uSky, smoothstep(-1., 1., N.z))*ao;
  #ifdef INSIDE
  vec3 h = vec3(.31, 0., 6.56) - lightAt; float d = length(h);
  a = mix(a, (uSky*1.7 + uSunCol*.10)*(.22 + max(dot(N, h/d), 0.))*exp(-d*3.0)*ao*1.5, uIndoor);
  #endif
  return a;
}
// alb: reflected colour, tr: colour of light that comes through, gloss: strength of the sheen
vec3 lit(vec3 P, vec3 N, vec3 alb, vec3 tr, float ao, float gloss, float sun){
  vec3 V = normalize(uEye - P); float nl = dot(N, uSun); lightAt = P;
  float amb = pawContact(P);
  vec3 c = alb*(uSunCol*sun*max(nl, 0.) + ambient(N, ao*amb)) + tr*(uSunCol*sun*max(-nl, 0.) + ambient(-N, ao*amb)*.55);
  if (gloss > 0.){
    vec3 H = normalize(V + uSun); float nh = max(dot(N, H), 0.), fr = .04 + .96*pow(1. - max(dot(V, H), 0.), 5.);
    c += uSunCol*sun*gloss*fr*2.2*pow(nh, 28.)*step(0., nl);
    float rim = pow(1. - max(dot(N, V), 0.), 4.); c += uSky*ao*amb*gloss*rim*.35;
  }
  return c;
}
// Even part of the haze. The sunlit part, with its shafts, is added after the picture is drawn.
vec3 haze(vec3 c, vec3 P){
  vec3 r = P - uEye; float d = length(r); r /= max(d, 1e-5);
  float f = 1. - exp(-uBeta*max(d - 1., 0.));
  return mix(c, uHaze*(.9 + .45*r.z), f);
}
// Bump detail without stored tangents.
vec3 bump(vec3 P, vec3 N, vec2 uv, vec3 t, float k){
  vec3 dx = dFdx(P), dy = dFdy(P); vec2 ux = dFdx(uv), uy = dFdy(uv);
  vec3 q = cross(dy, N), w = cross(N, dx); vec3 T = q*ux.x + w*uy.x, B = q*ux.y + w*uy.y;
  float s = inversesqrt(max(max(dot(T,T), dot(B,B)), 1e-20));
  return normalize(T*s*t.x*k + B*s*t.y*k + N*t.z);
}
`;
