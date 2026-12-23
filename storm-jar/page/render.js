// The picture: a jar on a table, ray traced glass, and the simulated air ray marched inside it. One unit = 6 km of sky.
const VLIB = LIB + `
const float H = 2.5;
uniform sampler2D A, B, LT, E, K, RN; uniform int LN, LM, LC; uniform vec2 LAS;
vec3 cellOf(vec3 p) { return vec3((p.xz * .5 + .5) * float(N), p.y / H * float(M)).xzy; }
vec4 light(vec3 p) { vec3 q = vec3((p.xz * .5 + .5) * float(LN), p.y / H * float(LM)).xzy; float y = clamp(q.y - .5, 0., float(LM) - 1.001), j = floor(y); vec2 h = clamp(q.xz, .5, float(LN) - .5); int a = int(j), b = a + 1;
  return mix(textureLod(LT, (h + float(LN) * vec2(a % LC, a / LC)) * LAS, 0.), textureLod(LT, (h + float(LN) * vec2(b % LC, b / LC)) * LAS, 0.), y - j); }
float cloud(float qc) { return 1. - exp(-max(qc - .015, 0.) * 1.); }
`;
const ROOM = `
const vec3 LAMP = normalize(vec3(.80, .52, .42)), WIN = normalize(vec3(-.60, .36, -.70));
const vec3 LAMPC = vec3(1., .69, .40), WINC = vec3(.33, .52, .80);
float box(vec2 p, vec2 b, float s) { vec2 d = smoothstep(b + s, b - s, abs(p)); return d.x * d.y; }
float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 room(vec3 d, float blur) {
  vec3 c = mix(vec3(.014, .019, .022), vec3(.028, .036, .040), smoothstep(-.3, .9, d.y));
  c += vec3(.20, .115, .055) * exp(-2.6 * (1. - dot(d, normalize(vec3(.42, .02, -.85)))) * 4.) * .55;
  float a = atan(d.x, -d.z), e = d.y;                                     // the window: four panes at dusk
  vec2 w = vec2(a + .60, e - .22); float s = .025 + blur; float f = box(w, vec2(.31, .33), s) * (1. - box(vec2(w.x, 0), vec2(.012, 1.), s * .7) * .85) * (1. - box(vec2(0, w.y - .04), vec2(1., .012), s * .7) * .85);
  c += f * mix(vec3(.46, .34, .33), vec3(.10, .21, .42), smoothstep(-.30, .28, w.y)) * .27;
  c += LAMPC * 26. * smoothstep(.9925 - blur * .2, .9995, dot(d, LAMP));   // the lamp
  for (int i = 0; i < 11; i++) { float k = float(i); vec2 q = vec2(-.42 + k * .165 + .03 * h11(k), .47 + .055 * cos(k * .9 + .4)); float r = length(vec2(a, e) - q); c += vec3(1., .60, .28) * (.22 + .25 * h11(k + 9.)) * smoothstep(.034 + blur * .3, .024, r) * (.8 + .5 * smoothstep(.012, .03, r)); }
  return c; }
`;
const RS = {
  // light that reaches each point: lamp, sky above, lightning, window (optical depths, and lightning as brightness)
  light: VLIB + `uniform vec3 lamp, win; uniform vec4 bp[12]; uniform int SN, SM, SC, nb; uniform sampler2D VA; out vec4 o;
  float dens(vec3 p) { vec4 a = S(A, p); return cloud(a.z) * 30. + min(a.w, 8.) * .9; }
  float tau(vec3 p, vec3 d, float s) { float t = 0., l = s * .5; for (int i = 0; i < 9; i++) { vec3 q = p + d * l; if (length(q.xz) > .98 || q.y > H || q.y < 0.) break; t += dens(cellOf(q)) * s; l += s; s *= 1.28; } return t; }
  void main() { ivec2 f = ivec2(gl_FragCoord.xy), g = f / SN; int j = g.y * SC + g.x; o = vec4(0); if (j >= SM) return; vec3 p = (vec3(f.x - g.x * SN, j, f.y - g.y * SN) + .5) / vec3(SN, SM, SN); p = vec3(p.x * 2. - 1., p.y * H, p.z * 2. - 1.);
    o.x = tau(p, lamp, .035); o.y = tau(p, vec3(0, 1, 0), .05); o.w = tau(p, win, .045);
    float b = 0.; for (int i = 0; i < nb; i++) { vec3 d = bp[i].xyz - p; float r = length(d), m = 0.; for (int k = 1; k < 4; k++) m += dens(cellOf(p + d * float(k) * .25)); b += exp(-m * r * .055) / (r * r + .03); } o.z = b / 12.; }`,
  // the clouds, at reduced resolution, with a new sampling offset every frame
  vol: VLIB + ROOM + `uniform vec3 ro, lamp, win; uniform mat3 cam; uniform vec2 res; uniform float tf, jit, flash, xr, ph; uniform int ST; uniform highp sampler3D NZ; layout(location=0) out vec4 o; layout(location=1) out vec4 od;
  float hg(float c, float g) { return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .25; }
  float detail(vec3 q) { return texture(NZ, q * 1.15).x * .6 + texture(NZ, q * 2.9).x * .4; }
  void main() { vec3 rd = normalize(cam * vec3((gl_FragCoord.xy / res * 2. - 1.) * vec2(res.x / res.y, 1) * tf, -1)); o = vec4(0, 0, 0, 1); od = vec4(9);
    float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - .965, h = b * b - a * c; if (h < 0.) return; h = sqrt(h); float t0 = max((-b - h) / a, 0.), t1 = (-b + h) / a;
    float y0 = -ro.y / rd.y, y1 = (H - ro.y) / rd.y; t0 = max(t0, min(y0, y1)); t1 = min(t1, max(y0, y1)); if (t1 <= t0) return;
    float ds = 2.3 / float(ST), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + jit * .61803399), t = t0 + ds * n, T = 1., dw = 0., dz = 0.; vec3 L = vec3(0);
    float cl = dot(rd, lamp), cw = dot(rd, win); vec3 pl = LAMPC * 15. * vec3(mix(hg(cl, .75), hg(cl, -.25), .45), hg(cl, .3), .25 * .8), pw = vec3(0); float p1 = mix(hg(cl, .72), hg(cl, -.25), .5), p2 = hg(cl, .3), q1 = mix(hg(cw, .72), hg(cw, -.25), .5), q2 = hg(cw, .3);
    float wa = abs(ph * 2. - 1.), wb = 1. - wa;
    for (int i = 0; i < ST && t < t1 && T > .012; i++) { vec3 p = ro + rd * t, q = cellOf(p); vec4 s = S(A, q); float cd = cloud(s.z);
      if (cd < .004 && s.w < .02 && xr < .01) { t += ds * 1.6; continue; }
      vec3 e1 = S(E, q).xyz * 2. / float(N), e2 = S(K, q).xyz * 2. / float(N); float nz = detail(p + e1) * wa + detail(p + e2 + .37) * wb;
      float hi = p.y / H, er = mix(.60, .46, hi) * (1. - cd * .42), d = clamp((cd - er * nz) / (1. - er * nz + .001), 0., 1.) * mix(62., 34., smoothstep(.55, .8, hi));
      float st = texture(NZ, vec3(p.x * 3.4, p.y * .22 + float(0), p.z * 3.4)).x; st = mix(st, nz, smoothstep(.25, .5, hi)); float r = min(s.w, 9.) * (.15 + 1.5 * smoothstep(.35, .8, st)) * mix(.30, .7, smoothstep(.2, .4, hi));
      vec4 l = light(p); float sg = d + r; vec3 em = vec3(0);
      vec3 li = LAMPC * 4.6 * (exp(-l.x) * p1 * 1.25 + .30 * exp(-l.x * .32) * p2 + .09 * exp(-l.x * .09) * .08)
              + WINC * 3.4 * (exp(-l.w) * q1 + .32 * exp(-l.w * .3) * q2 + .10 * exp(-l.w * .09) * .08)
              + mix(vec3(.012, .015, .021), vec3(.036, .046, .062), hi) * (.18 + .82 * exp(-l.y * .22)) + vec3(.022, .018, .013) * exp(-hi * 7.);
      li *= mix(1., .72 + .55 * smoothstep(0., .6, d / 40.), .7);
      li += vec3(.62, .70, 1.) * flash * .6 * l.z / (1. + .035 * l.z);
      if (xr > .01) { vec2 q2 = S(B, q).xy; float ch = q2.x + q2.y; sg *= mix(1., .16, xr); li *= mix(1., .55, xr); vec3 cc = ch > 0. ? vec3(1., .20, .07) : vec3(.08, .38, 1.); em = cc * xr * min(abs(ch), 4.) * 2.4; }
      float dt1 = exp(-sg * ds); vec3 src = sg > .0001 ? li * (1. - dt1) : vec3(0); L += T * (src + em * ds); float w = T * (1. - dt1); dw += w; dz += w * t; T *= dt1; t += ds; }
    o = vec4(L, T); od = vec4(dw > .001 ? dz / dw : (t0 + t1) * .5); }`,
  taa: `#version 300 es
  precision highp float; uniform sampler2D X, Y, Hs; uniform vec2 res; uniform vec3 ro, ro2; uniform mat3 cam, cam2; uniform float tf, mixv; out vec4 o;
  void main() { ivec2 f = ivec2(gl_FragCoord.xy); vec2 uv = gl_FragCoord.xy / res; vec4 c = texelFetch(X, f, 0), lo = c, hi = c, sum = vec4(0); for (int i = 0; i < 9; i++) { vec4 v = texelFetch(X, clamp(f + ivec2(i % 3, i / 3) - 1, ivec2(0), ivec2(res) - 1), 0); lo = min(lo, v); hi = max(hi, v); sum += v; }
    vec3 rd = normalize(cam * vec3((uv * 2. - 1.) * vec2(res.x / res.y, 1) * tf, -1)), p = ro + rd * texelFetch(Y, f, 0).x, q = transpose(cam2) * (p - ro2); vec2 h = q.xy / -q.z / tf / vec2(res.x / res.y, 1) * .5 + .5;
    bool off = any(lessThan(h, vec2(0))) || any(greaterThan(h, vec2(1))); vec4 g = clamp(texture(Hs, h), lo, hi); o = mix(off ? sum / 9. : g, mix(c, sum / 9., .5), off ? 1. : mixv); }`,
  // table, ground, glass, lid
  scene: VLIB + ROOM + `uniform sampler2D CL; uniform vec3 ro; uniform mat3 cam; uniform vec2 res, spotW; uniform float tf, ang, flash, fl2, xr, heat, touch, tsec; uniform vec3 lampS, winS; uniform highp sampler3D NZ; out vec4 o;
  float n2(vec2 p) { return texture(NZ, vec3(p, .5)).x; }
  float n2(vec2 p, float z) { return texture(NZ, vec3(p, z)).x; }
  vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }
  float outer(vec2 q) { // jar silhouette (radius, height), signed distance
    float y = q.y, R = y < 2.50 ? 1.065 : mix(1.065, .80, smoothstep(2.50, 2.92, y)); float base = 0.; vec2 d = vec2(q.x - R, 0.); float r = .16; 
    float s = (q.x - R) * (y > 2.5 && y < 2.92 ? .80 : 1.); vec2 k = vec2(q.x - (1.065 - r), -(y + .16) + r); float bot = min(max(k.x, k.y), 0.) + length(max(k, 0.)) - r; float top = y - 3.12; return max(max(s, top), y < .4 ? bot : -9.); }
  float lid(vec2 q, float a) { float rg = .008 * sin(a * 90.) * smoothstep(2.93, 2.96, q.y) * smoothstep(3.19, 3.15, q.y); vec2 d = abs(q - vec2(0, 3.075)) - vec2(.875 - .03, .165 - .03); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - .03 - rg; }
  float map(vec3 p) { vec2 q = vec2(length(p.xz), p.y); return min(outer(q), lid(q, atan(p.x, p.z))); }
  vec3 nrm(vec3 p) { vec2 e = vec2(.002, -.002); return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
  vec3 wood(vec2 p, out float gl) { float id = floor(p.y / .62), v = fract(p.y / .62) - .5; p.x += h11(id) * 9.; float g = n2(vec2(p.x * .10, p.y * 1.1), h11(id + 3.)), g2 = n2(vec2(p.x * .35, p.y * 5.)), ring = sin((g * 9. + p.y * 5.) * 6.2831); 
    vec3 c = mix(vec3(.150, .070, .032), vec3(.33, .175, .085), .5 + .28 * ring * g2 + .35 * (g - .5)); c *= .78 + .4 * h11(id + 7.); c *= 1. - .38 * smoothstep(.55, .8, n2(vec2(p.x * .7, p.y * 14.))); float gap = smoothstep(.5, .486, abs(v)); gl = gap * (.55 + .5 * g2); return c * mix(.12, 1., gap); }
  vec3 table(vec3 p, vec3 rd) { float gl; vec3 al = wood(p.xz + vec2(3, .3), gl); float r = length(p.xz); vec2 ld = normalize(-LAMP.xz); vec3 lp = vec3(3.4, 3.4, 1.9), l = lp - p; float at = 16. / dot(l, l); 
    float along = dot(p.xz, ld), ac = abs(dot(p.xz, vec2(-ld.y, ld.x))); float sh = smoothstep(1.16, .92, ac) * smoothstep(-.2, .5, along) * smoothstep(5.2, 1.2, along);
    float edge = exp(-pow((ac - .98) / .07, 2.)) * smoothstep(.3, .9, along) * smoothstep(3.8, 1.2, along), foc = exp(-pow(ac / (.05 + .10 * abs(along - 2.3)), 2.)) * smoothstep(1., 1.6, along) * smoothstep(4.4, 2.2, along);
    float ao = smoothstep(.98, 1.75, r) * .75 + .25; vec3 c = al * LAMPC * at * max(normalize(l).y, 0.) * .85 * (1. - .72 * sh + .5 * edge + .5 * foc * (1. - .7 * smoothstep(0., .4, flash)));
    c += al * WINC * .30 * mix(.35, 1., smoothstep(1., 2.4, r)) + al * vec3(.05, .045, .04); c *= ao; c += al * vec3(.62, .70, 1.) * flash * fl2 * 1.1 / (.4 + r * r * .8);
    vec3 n = normalize(vec3((n2(p.xz * 1.7) - .5) * .05, 1, (n2(p.xz * vec2(1., 6.)) - .5) * .07)), rr = reflect(rd, n); float f = .04 + .5 * pow(1. - max(dot(-rd, n), 0.), 5.); c += room(rr, .12) * f * gl * 1.2; return c; }
  vec3 ground(vec3 p, vec3 rd) { vec2 g = rot(p.xz, ang); float r = length(p.xz); vec3 q = vec3(g.x, .004, g.y);
    vec2 w = g + .05 * vec2(n2(g * .8), n2(g * .8 + .4)); vec2 u = rot(w, .5) * vec2(12., 9.); u.x += floor(u.y) * .37; vec2 id = floor(u), fu = fract(u); vec2 pr = floor(u * .5); float hm = h11(pr.x * 2.3 + pr.y * 8.1); if (hm < .45) { id = pr + 50.; fu = fract(u * .5); } else if (hm < .65) { id = vec2(id.x, pr.y + 90.); fu.y = fract(u.y * .5); } float hs = h11(id.x * 3.1 + id.y * 17.7), h2 = h11(id.x * 7.7 + id.y * 5.3);
    vec3 c = hs < .3 ? vec3(.115, .165, .050) : hs < .55 ? vec3(.260, .235, .095) : hs < .8 ? vec3(.165, .200, .070) : vec3(.205, .140, .080); c *= .8 + .4 * h2; float row = n2(g * 9.); c = mix(vec3(dot(c, vec3(.33))), c, .72) * (.72 + .5 * row);
    float hedge = min(min(fu.x, 1. - fu.x) / 12., min(fu.y, 1. - fu.y) / 9.); c = mix(c * .55, c, smoothstep(.0012, .003, hedge));
    float wd = smoothstep(.56, .60, n2(g * .55 + .2) * .8 + n2(g * 3.) * .2); float cr = n2(g * 7.); c = mix(c, vec3(.022, .050, .020) * (.5 + 1.6 * cr), wd);
    float rv = abs(g.y - .38 * sin(g.x * 2.3 + .5) - .10 * sin(g.x * 7.) + .12), wat = smoothstep(.030, .024, rv); c = mix(c, vec3(.11, .13, .05), smoothstep(.055, .03, rv) * .7); c = mix(c, vec3(.012, .022, .028), wat);
    vec2 tc = g - vec2(-.42, .38); float tr = length(tc) + .10 * (n2(g * 1.6) - .5), tn = smoothstep(.27, .17, tr); vec2 s = rot(tc, .3) * 34., si = floor(s), sf = fract(s) - .5; float bh = h11(si.x * 5.3 + si.y * 11.1), bl = step(max(abs(sf.x), abs(sf.y)), .34) * step(.25, bh); c = mix(c, mix(vec3(.075, .072, .070), mix(vec3(.24, .11, .075), vec3(.27, .26, .25), h11(bh * 91.)), bl), tn * (1. - wat));
    float rd1 = min(abs(g.x + .42 + .12 * sin(g.y * 3.)), abs(g.y - .38 - .16 * sin(g.x * 2.4 + 1.))); c = mix(c, vec3(.19, .18, .17), smoothstep(.0085, .0055, rd1) * (1. - wat * .3));
    vec4 ra = texture(RN, g * .5 + .5); float wet = clamp(ra.y * .22, 0., 1.); c *= mix(1., .48, wet); vec4 l = light(vec3(g.x, .02, g.y));
    vec3 e = c * (LAMPC * 1.15 * (exp(-l.x) + .10 * exp(-l.x * .1)) + WINC * .5 * (exp(-l.w) + .2) + vec3(.07, .08, .10) * exp(-l.y * .15)) + c * vec3(.62, .70, 1.) * flash * l.z * 1.;
    vec3 nn = normalize(vec3(n2(g * 6.) - .5, 9. - 4. * wat, n2(g * 6. + .3) - .5)); float f = .03 + .7 * pow(1. - max(dot(-rd, nn), 0.), 5.); vec3 rf = reflect(rd, nn); e += f * max(wat, wet * .55) * (vec3(.10, .13, .17) + LAMPC * 7. * pow(max(dot(rf, LAMP), 0.), 60.) * exp(-l.x) + vec3(.6, .7, 1.) * flash * l.z);
    float dk = smoothstep(.0, 2.2, l.x + l.y * .4) * .75 + .25; float lamp1 = step(.52, h11(bh * 37.)) * smoothstep(.34, .0, length(sf)); e += vec3(1., .62, .25) * tn * bl * lamp1 * 1.5 * dk; float st = smoothstep(.0085, .003, rd1) * step(.6, fract((g.x + g.y) * 26.)); e += vec3(1., .55, .2) * st * .55 * dk * (1. - wat);
    vec2 hs2 = g - spotW; float hr = length(hs2), k = hr / .31; e *= mix(vec3(1), vec3(1.25, .55, .36), heat * .8 * exp(-k * k)); float ring = exp(-pow((hr - .30) / .012, 2.)); e += vec3(1., .26, .05) * heat * (.34 * exp(-k * k) * (1. + .3 * sin(tsec * 2.3 + hr * 30.)) + ring * (.10 + .9 * touch));
    return e; }
  vec3 soil(vec3 p) { vec2 g = rot(p.xz, ang); float a = atan(g.x, g.y) * .9, d = -p.y; float n = n2(vec2(a, d * 2.)), m = n2(vec2(a * 3., d * 9.)); vec3 c = mix(vec3(.10, .055, .030), vec3(.23, .145, .085), smoothstep(.02, .085, d + .035 * (n - .5))); c = mix(c, vec3(.17, .165, .16) * (.6 + m), smoothstep(.095, .115, d + .03 * (n - .5))); c = mix(vec3(.05, .09, .03), c, smoothstep(.004, .012, d)); vec3 nn = normalize(vec3(p.x, 0, p.z)); return c * (.55 + .8 * m) * (LAMPC * 1.7 * max(dot(nn, LAMP), 0.) + WINC * .9 * max(dot(nn, WIN), 0.) + .05 + vec3(.5, .6, 1.) * flash * fl2 * .5); }
  void main() { vec2 uv = gl_FragCoord.xy / res; vec3 rd = normalize(cam * vec3((uv * 2. - 1.) * vec2(res.x / res.y, 1) * tf, -1)); const float TY = -.165;
    float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), rr = dot(ro.xz, ro.xz), bp = sqrt(max(rr - b * b / a, 0.));
    vec3 col, dbg = rd; float tt = rd.y < 0. ? (TY - ro.y) / rd.y : 1e9; bool hit = false; float t = 0.; vec3 p, n;
    if (bp < 1.09) { t = max((-b - sqrt(max(b * b - a * (rr - 1.19), 0.))) / a, 0.); if (ro.y > 3.241) t = max(t, (3.241 - ro.y) / min(rd.y, -1e-4)); for (int i = 0; i < 96; i++) { p = ro + rd * t; float d = map(p); if (d < .0012) { hit = true; break; } t += d * .9; if (t > 14. || t * a > -b + 1.2 * sqrt(a) || p.y > 3.6 && rd.y > 0. || p.y < -.4) break; } if (t > tt) hit = false; }
    // what is behind the glass, bent a little near the edges
    vec3 bd = rd; if (hit) { float k = bp / 1.065; vec2 sd = normalize(ro.xz + rd.xz * (-b / a) + 1e-5); bd = normalize(rd - vec3(sd.x, 0, sd.y) * .55 * pow(k, 9.)); }
    if (bd.y < 0. && ro.y > TY) { vec3 q = ro + bd * ((TY - ro.y) / bd.y); float far = smoothstep(5., 13., length(q - ro) - 3.); col = mix(table(q, bd), room(bd, .05), far); } else col = room(bd, .05);
    if (hit) { vec2 q = vec2(length(p.xz), p.y); n = nrm(p); 
      if (lid(q, atan(p.x, p.z)) < .003) { vec3 r = reflect(rd, n); float br = n2(n.y > .7 ? vec2(q.x * 6., .3) : vec2(p.y * 7., .3)); r = normalize(r + (n.y > .7 ? vec3(0) : vec3(0, (br - .5) * .25, 0))); vec3 F0 = vec3(.80, .62, .36); float ao = smoothstep(2.88, 2.99, p.y) * .7 + .3; col = F0 * (room(r, .16) * 1.25 + LAMPC * .55 * max(dot(n, LAMP), 0.) + WINC * .16 * max(dot(n, WIN), 0.) + .02) * ao; col += F0 * LAMPC * 1.6 * pow(max(dot(r, LAMP), 0.), 26.); col += F0 * vec3(.6, .7, 1.) * flash * fl2 * .16 * (n.y < .5 ? 1. : .1); }
      else { float Ro = 1.065, Ri = .995, cb = min(bp, Ro - .002); float path = 2. * (sqrt(Ro * Ro - cb * cb) - sqrt(max(Ri * Ri - cb * cb, 0.))); vec3 tint = exp(-vec3(.95, .42, .62) * path * .72); 
        col *= tint; // ground and soil inside
        float c2 = rr - .985 * .985, h2 = b * b - a * c2; vec3 in1 = col; bool inside = false;
        if (h2 > 0.) { float ta = (-b - sqrt(h2)) / a, tb = (-b + sqrt(h2)) / a; vec3 pa = ro + rd * ta; if (pa.y < 0. && pa.y > -.13) { in1 = soil(pa); inside = true; } else if (pa.y >= 0. && rd.y < 0.) { float tg = -ro.y / rd.y; if (tg < tb) { in1 = ground(ro + rd * tg, rd); inside = true; } } }
        if (inside) col = in1 * mix(vec3(1), tint, .8);
        vec4 cl = texture(CL, uv); col = col * cl.a + cl.rgb * mix(vec3(1), tint, .7);
        float ct = max(dot(-rd, n), 0.), f = .04 + .96 * pow(1. - ct, 5.); vec3 r = reflect(rd, n); vec3 rf = room(r, .015); if (r.y < 0.) rf = mix(vec3(.10, .055, .03), rf, .3); col += min(rf, 5.) * f;
        vec3 pb = ro + rd * ((-b + sqrt(max(b * b - a * (rr - Ri * Ri), 0.))) / a); { float in2 = smoothstep(0., .1, pb.y) * smoothstep(2.75, 2.2, pb.y); vec3 nb = -normalize(vec3(pb.x, 0, pb.z)); vec3 r2 = reflect(rd, nb); float f2 = .04 + .9 * pow(1. - max(dot(-rd, nb), 0.), 5.); col += min(room(r2, .03), 5.) * f2 * .55 * in2 * texture(CL, uv).a * tint; }
        float em = smoothstep(.93, 1.05, bp); col += (vec3(.10, .16, .15) * (LAMPC * .9 * max(dot(normalize(vec3(n.x, 0, n.z)), LAMP), 0.) + WINC * .9 * max(dot(n, WIN), 0.)) + vec3(.35, .42, .62) * flash * fl2 * .3) * em; }
    }
    o = vec4(max(col, 0.), 1); }`,
  post: `#version 300 es
  precision highp float; uniform sampler2D X, Y; uniform vec2 res; uniform float jit; out vec4 o; vec3 aces(vec3 x) { return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  vec3 tm(vec2 u) { return aces(texture(X, u).rgb * 1.05); } float lu(vec2 u) { return sqrt(dot(tm(u), vec3(.3, .59, .11))); }
  vec3 smoothEdge(vec2 u) { vec2 e = 1. / res; float a = lu(u + e * vec2(-1, 1)), b = lu(u + e), c = lu(u - e), d = lu(u + e * vec2(1, -1)), m = lu(u), lo = min(m, min(min(a, b), min(c, d))), hi = max(m, max(max(a, b), max(c, d))); if (hi - lo < .06) return texture(X, u).rgb;
    vec2 k = vec2(c + d - a - b, a + c - b - d); k = clamp(k / (min(abs(k.x), abs(k.y)) + .03), -6., 6.) * e; return .25 * (texture(X, u + k * .17).rgb + texture(X, u - k * .17).rgb + texture(X, u + k * .5).rgb + texture(X, u - k * .5).rgb); }
  void main() { vec2 uv = gl_FragCoord.xy / res; vec3 c = smoothEdge(uv) + texture(Y, uv).rgb * .16; vec2 v = uv - .5; c *= 1. - .75 * dot(v, v); c = pow(aces(c * 1.05), vec3(1. / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy + jit * 17., vec2(12.9898, 78.233))) * 43758.5453) - .5) / 90.; o = vec4(c, 1); }`,
  bloom: `#version 300 es
  precision highp float; uniform sampler2D X; uniform vec2 res; uniform float th; out vec4 o; void main() { vec2 uv = gl_FragCoord.xy / res, e = .75 / res; vec4 c = vec4(0); for (int i = 0; i < 4; i++) c += texture(X, uv + e * vec2((i & 1) == 1 ? 1. : -1., i > 1 ? 1. : -1.)); c *= .25; if (th > 0.) c.rgb *= smoothstep(th, th * 2.2, max(c.r, max(c.g, c.b))); o = vec4(min(c.rgb, 40.), 1); }`,
  add: `#version 300 es
  precision highp float; uniform sampler2D X; uniform vec2 res; uniform float k; out vec4 o; void main() { vec2 uv = gl_FragCoord.xy / res, e = 1. / vec2(textureSize(X, 0)); vec4 c = texture(X, uv) * 2.; for (int i = 0; i < 4; i++) c += texture(X, uv + e * vec2((i & 1) == 1 ? 1. : -1., i > 1 ? 1. : -1.)); o = vec4(c.rgb / 6. * k, 1); }`,
};
// lightning channels as camera-facing ribbons, dimmed by the cloud between them and the eye
const VSL = VLIB.replace(/ivec3 cell\(\).*\n/, '');
const BV = VSL + `uniform vec3 ro; uniform mat3 cam; uniform vec2 res; uniform float tf, tl, wpx; in vec3 a, b; in vec4 k; out float u, v, T; 
  void main() { int c = gl_VertexID % 6; float e = c == 1 || c == 2 || c == 4 ? 1. : 0., s = c == 2 || c == 4 || c == 5 ? 1. : -1.; vec3 p = mix(a, b, e), qa = transpose(cam) * (a - ro), qb = transpose(cam) * (b - ro); vec2 asp = vec2(res.x / res.y, 1); vec2 sa = qa.xy / -qa.z / tf / asp, sb = qb.xy / -qb.z / tf / asp, d = normalize((sb - sa) * asp + 1e-6); 
    float w = k.y * wpx; vec2 pos = mix(sa, sb, e) + (vec2(-d.y, d.x) * s + d * (e * 2. - 1.) * .3) * w * 2. / res; gl_Position = vec4(pos, 0, 1); u = s; v = k.y * smoothstep(k.x - .5, k.x + 2., tl);
    float t = 0.; vec3 dr = ro - p; float L = min(length(dr), 2.2); dr = normalize(dr); for (int i = 0; i < 14; i++) { vec3 q = p + dr * L * (float(i) + .5) / 14.; if (length(q.xz) > .98) break; vec4 x = S(A, cellOf(q)); t += (cloud(x.z) * 34. + x.w * .7) * L / 14.; } T = exp(-t * .8); }`;
const BF = `#version 300 es
precision highp float; in float u, v, T; uniform float fl; out vec4 o; void main() { float c = exp(-u * u * 26.), g = exp(-abs(u) * 4.) * .16; o = vec4((vec3(1.) * c * 9. + vec3(.42, .50, 1.) * g * 7.) * v * T * fl, 1); }`;
const PV = VSL + `uniform vec3 ro; uniform mat3 cam; uniform vec2 res; uniform float tf, tsec, flash; out float al; out vec3 cl;
  float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  void main() { float i = float(gl_VertexID / 2), e = float(gl_VertexID & 1), r = sqrt(h1(i)) * .95, a = h1(i + .31) * 6.2831, sp = .55 + .25 * h1(i + .7), y = fract(h1(i + .5) - tsec * sp * .62) * 1.15; vec3 p = vec3(r * cos(a), y, r * sin(a)); vec4 s = S(A, cellOf(p)); p.y += e * .045 * (.7 + sp); 
    vec3 q = transpose(cam) * (p - ro); gl_Position = vec4(q.xy / -q.z / tf / vec2(res.x / res.y, 1), 0, 1); al = smoothstep(.05, 2.5, s.w) * (1. - smoothstep(.02, .3, s.z)) * smoothstep(.0, .05, y); vec4 l = light(vec3(p.x, y, p.z)); cl = vec3(.95, .70, .46) * exp(-l.x * .5) * 1.3 + vec3(.18, .24, .32) + vec3(.6, .7, 1.) * flash * l.z * .25; if (al < .01) gl_Position = vec4(9); }`;
const PF = `#version 300 es
precision highp float; in float al; in vec3 cl; uniform float k; out vec4 o; void main() { o = vec4(cl * al * k, 1); }`;

function noise3(n = 64) { // tiling Perlin-Worley, the usual cloud texture
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, out = new Uint8Array(n ** 3), f = new Float32Array(n ** 3);
  const worley = (c, amp) => { const P = Array.from({ length: c ** 3 }, () => [rnd(), rnd(), rnd()]), s = n / c; for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / s, Y = y / s, Z = z / s, a = X | 0, b = Y | 0, d = Z | 0; let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = P[((d + k + c) % c * c + (b + j + c) % c) * c + (a + i + c) % c], u = a + i + q[0] - X, v = b + j + q[1] - Y, w = d + k + q[2] - Z, r = u * u + v * v + w * w; if (r < m) m = r; } f[(z * n + y) * n + x] += amp * Math.min(Math.sqrt(m), 1); } };
  worley(4, .55); worley(8, .3); worley(16, .15); let lo = 9, hi = 0; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < f.length; i++) out[i] = 255 * (f[i] - lo) / (hi - lo); return out; }

class View {
  constructor(sim) { const gl = this.gl = sim.gl, s = this.s = sim; this.az = .15; this.el = .13; this.dist = 8.; this.pad = { r: 0, b: 0, t: 0 }; this.zoom = 1; this.frame = 0; this.ang = 0; this.xr = 0; this.steps = 90; this.vs = .6; this.fl = 0; this.bolt = null; this.touch = 0; this.flw = 0; this.tsec = 0;
    this.p = {}; for (const k in RS) this.p[k] = s.prog(k, RS[k]); this.p.bolt = s.prog('bolt', BF, BV); this.p.rain = s.prog('rain', PF, PV);
    const t = this.nz = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 64, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, noise3()); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const l = s.L[1]; this.lu = { LN: l.n, LM: l.m, LC: l.c, LAS: l.u.AS }; this.LT = s.tex(l.c * l.n, Math.ceil(l.m / l.c) * l.n, gl.RGBA16F); this.vb = gl.createBuffer(); this.vao = gl.createVertexArray(); this.vao0 = gl.createVertexArray(); this.bp = new Float32Array(48); this.bn = 0; }
  size(w, h) { const { gl, s } = this; if (this.w === w && this.h === h && this.kv === this.vs) return; this.kv = this.vs; (this.T || []).forEach(t => { t.fbs && t.fbs.forEach(f => gl.deleteFramebuffer(f)); gl.deleteTexture(t); }); this.w = w; this.h = h; const a = Math.max(8, w * this.vs | 0), b = Math.max(8, h * this.vs | 0), F = gl.RGBA16F; this.vol = s.tex(a, b, F); this.dep = s.tex(a, b, F); this.hist = [s.tex(a, b, F), s.tex(a, b, F)]; this.hdr = s.tex(w, h, F); this.bl = []; for (let i = 1; i < 7; i++) this.bl.push(s.tex(Math.max(2, w >> i), Math.max(2, h >> i), F)); this.T = [this.vol, this.dep, ...this.hist, this.hdr, ...this.bl]; this.cut = true; }
  strike(b) { // seg: list of channel pieces in metres
    const { gl } = this, W = p => [p[0] / 6000 - 1, p[1] / 6000, p[2] / 6000 - 1], d = new Float32Array(b.seg.length * 10); let mx = 0; b.seg.forEach((s, i) => { d.set([...W(s.a), ...W(s.b), s.t, s.w, 0, 0], i * 10); mx = Math.max(mx, s.t); }); this.bolt = { n: b.seg.length, mx, t: 0, cg: !!b.ground }; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); const P = this.p.bolt; this.s.use(P); [['a', 3, 0], ['b', 3, 12], ['k', 4, 24]].forEach(([n, c, o]) => { const l = gl.getAttribLocation(P.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(this.vao0);
    const m = b.seg.filter(s => s.w > .3); this.bn = 12; for (let i = 0; i < 12; i++) this.bp.set([...W(m[Math.floor((i + .5) * m.length / 12)].b), 1], i * 4); }
  camera() { const { az, el, dist } = this, ce = Math.cos(el), se = Math.sin(el), d = [Math.sin(az) * ce, se, Math.cos(az) * ce], x = [Math.cos(az), 0, -Math.sin(az)], y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]]; const asp = this.w / this.h, P = this.pad, fh = 1 - P.b - P.t, fw = 1 - P.r; // frame the jar in the part of the screen the controls leave free
    const tf = this.tf = Math.max(2.02 / fh, (P.w || 1.27) / (asp * fw)) / 8 * this.zoom, sx = P.r * asp * tf * dist, ty = 1.47 - (P.b - P.t) * tf * dist; return { ro: [d[0] * dist + x[0] * sx, d[1] * dist + ty, d[2] * dist + x[2] * sx], m: [...x, ...y, ...d] }; }
  ray(u, v) { const c = this.camera(), a = (u * 2 - 1) * this.w / this.h * this.tf, b = (v * 2 - 1) * this.tf, m = c.m, r = [0, 1, 2].map(i => m[i] * a + m[3 + i] * b - m[6 + i]), l = Math.hypot(...r); return { o: c.ro, d: r.map(x => x / l) }; }
  toSim(x, z) { const c = Math.cos(this.ang), s = Math.sin(this.ang); return [c * x + s * z, c * z - s * x]; }
  draw(dt, target = null) { const { gl, s, p } = this, w = this.w, h = this.h, c = this.camera(), full = [w, h], jit = this.frame % 64; this.frame++; this.tsec += dt; const r2 = v => { const q = this.toSim(v[0], v[2]); return [q[0], v[1], q[1]]; }, nm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
    const lamp = r2(nm([.80, .52, .42])), win = r2(nm([-.60, .36, -.70])), ro = r2(c.ro), rm = [0, 3, 6].flatMap(i => r2(c.m.slice(i, i + 3)));
    let fl = 0, tl = 0; const B = this.bolt; if (B) { B.t += dt; const lead = .10; tl = B.t < lead ? B.t / lead * B.mx : 1e4; const q = B.t - lead; fl = q < 0 ? .10 : [[0, 1], [.13, .75], [.24, .5]].reduce((a, [t, k]) => a + (q > t ? k * Math.exp(-(q - t) / .055) : 0), .10 * Math.exp(-q / .3)); if (this.calm) fl = q < 0 ? .1 : .45 * Math.min(1, q / .1) * Math.exp(-q / .3); fl *= B.cg ? 1 : .72; if (B.t > 1) { this.bolt = null; fl = 0; } } this.fl = fl;
    const base = { N: s.N, M: s.M, C: s.C, AS: [1 / s.W, 1 / s.Hh], dx: s.dx, PR: s.PR, A: s.A[0], B: s.B[0], E: s.E[0], K: s.K[0], RN: s.R[0], LT: this.LT, ...this.lu, tf: this.tf, flash: fl, jit, xr: this.xr, tsec: this.tsec };
    const go = (n, out, o) => { const P = p[n]; s.use(P); if (out) s.fb(out); else { gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); } s.set(P, o); if (P.u.NZ) { gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_3D, this.nz); gl.uniform1i(P.u.NZ[0], 12); } if (P.u.cam) gl.uniformMatrix3fv(P.u.cam[0], false, o.cm); if (P.u.cam2) gl.uniformMatrix3fv(P.u.cam2[0], false, o.cm2); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.bindVertexArray(this.vao0); gl.disable(gl.BLEND); const { LT, ...lb } = base; const l = s.L[1];
    go('light', [this.LT], { ...lb, lamp, win, bp: this.bp, nb: this.bolt ? this.bn : 0, SN: l.n, SM: l.m, SC: l.c });
    const vr = [this.vol.w, this.vol.h], pv = this.pv || { ro, m: rm }; go('vol', [this.vol, this.dep], { ...base, ro, cm: rm, lamp, win, res: vr, ST: this.steps, ph: s.phase || 0 });
    go('taa', [this.hist[1]], { X: this.vol, Y: this.dep, Hs: this.hist[0], res: vr, ro, cm: rm, ro2: pv.ro, cm2: pv.m, tf: this.tf, mixv: this.cut ? 1 : fl > .02 ? .5 : .14 }); this.hist.reverse(); this.pv = { ro, m: rm }; this.cut = false;
    go('scene', [this.hdr], { ...base, ro: c.ro, cm: c.m, res: full, CL: this.hist[0], ang: this.ang, fl2: this.bolt ? 1 : 0, heat: s.heat, spotW: [s.spot[0] / 6000, s.spot[1] / 6000], touch: this.touch });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const P = p.rain; s.use(P); s.set(P, { ...base, ro, res: full, k: .16 * Math.min(1.6, h / 1000) * (1 - this.xr * .7) }); gl.uniformMatrix3fv(P.u.cam[0], false, rm); gl.drawArrays(gl.LINES, 0, this.drops || 14000);
    if (this.bolt) { const Q = p.bolt; s.use(Q); s.set(Q, { ...base, ro, res: full, tl, wpx: Math.max(3.2, h / 210), fl: Math.min(1.3, fl * 1.5 + .12) }); gl.uniformMatrix3fv(Q.u.cam[0], false, rm); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.bolt.n); gl.bindVertexArray(this.vao0); }
    gl.disable(gl.BLEND); this.bl.forEach((t, i) => go('bloom', [t], { X: i ? this.bl[i - 1] : this.hdr, res: [t.w, t.h], th: i ? 0 : .8 })); gl.enable(gl.BLEND); for (let i = this.bl.length - 1; i > 0; i--) go('add', [this.bl[i - 1]], { X: this.bl[i], res: [this.bl[i - 1].w, this.bl[i - 1].h], k: .85 }); gl.disable(gl.BLEND);
    go('post', null, { X: this.hdr, Y: this.bl[0], res: full, jit }); }
}
