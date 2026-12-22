/** The sky, written once: drawn behind the world, mirrored in the water, and used as the colour of the haze. */
const SKY = /* glsl */ `
uniform vec3 uTop, uMid, uFog, uGlow, uDisc, uLight, uSunCol; uniform float uDay, uNight, uTime;
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + 1.), f.x), f.y); }
vec3 skyGrad(vec3 d) {
  float y = max(d.y, 0.);
  vec3 c = mix(uFog, uMid, smoothstep(0., .26, y)); c = mix(c, uTop, smoothstep(.12, .6, y));
  float az = max(dot(normalize(d.xz + 1e-4), normalize(uDisc.xz)), 0.);
  return c + uGlow * (pow(az, 5.) * .75 + .05) * exp(-y * 6.5);
}
/** Two curtains of light in moving vertical bands: green low down, violet at the top. */
vec3 aurora(vec3 d) {
  if (uNight < .02 || d.y < .1) return vec3(0.);
  float a = atan(d.x, -d.z), sum = 0., tip = 0.;
  for (int i = 0; i < 2; i++) {
    float k = float(i), t = uTime * (.05 + k * .02);
    float base = .3 + k * .2 + .09 * sin(a * (1.9 + k) + t + k * 2.) + .035 * sin(a * 6.3 - t * 2.3 + k);
    float cell = floor((a + .05 * sin(a * 5. + t)) * 46.);
    float ray = .2 + .8 * vnoise(vec2(cell * .37 + t * 3., k * 9. + t));
    float v = (d.y - base) / (.13 + .2 * ray);
    float body = smoothstep(-.03, .05, v) * exp(-max(v, 0.) * 3.4) * ray;
    body *= smoothstep(.22, .62, vnoise(vec2(a * 1.6 + k * 5. + t * .6, 3. + k)));
    sum += body * (1. - k * .4); tip += body * smoothstep(.2, 1.3, v);
  }
  return (vec3(.06, 1.15, .42) * sum + vec3(.55, .1, .85) * tip * .8) * uNight * 1.5;
}
vec3 skyFull(vec3 d) { return skyGrad(d) + aurora(d); }`;

/** Baked sky, torch and sun light, with live shadows close by, all tinted by the time of day. */
const LIGHT = /* glsl */ `
uniform vec3 uSky; uniform float uHand, uFar, uRich; uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM;
float sunAt(vec3 w, vec3 n, float baked) {
  if (uRich < .5) return baked;
  vec3 p = (uShadowM * vec4(w + n * .07, 1.)).xyz; vec2 e = abs(p.xy - .5) * 2.; float m = max(e.x, e.y);
  if (m > .98 || p.z > 1.) return baked;
  float s = 0., k = 1.2 / 1536.; p.z -= .0007;
  s += texture(uShadow, p + vec3(-k, -.4 * k, 0.)); s += texture(uShadow, p + vec3(.4 * k, -k, 0.)); s += texture(uShadow, p + vec3(k, .4 * k, 0.)); s += texture(uShadow, p + vec3(-.4 * k, k, 0.));
  return mix(s * .25, baked, smoothstep(.82, .98, m));
}
vec3 lit(vec3 tex, vec4 l, vec3 n, float dist, vec3 w) {
  float shade = n.y > .5 ? 1. : n.y < -.5 ? .55 : abs(n.z) > .5 ? .84 : .7;
  vec3 c = uSky * pow(l.x, 1.35) * shade;
  float cloud = uRich > .5 ? 1. - .38 * smoothstep(.52, .7, vnoise((w.xz + vec2(uTime * .9, 0.)) / 15.)) * uDay : 1.;
  c += uSunCol * sunAt(w, n, l.z) * max(dot(n, uLight), 0.) * smoothstep(.1, .75, l.x) * cloud;
  float flick = 1. + .035 * sin(uTime * 7. + w.x) * sin(uTime * 3.1 + w.z);
  float t = l.y * flick + uHand * max(0., 1. - dist / 13.) * .9;
  c += vec3(1.45, .78, .34) * pow(clamp(t, 0., 1.2), 2.1) * 1.2 * mix(.8, 1., shade);
  c += vec3(.018, .021, .03);
  return tex * c * l.w;
}`;
/** Tone, a little extra colour, then display encoding. Every shader ends here, so the whole picture is graded alike. */
const TONE = /* glsl */ `
vec3 tone(vec3 c) { c = max(c, 0.); c = c / (1. + c * .22); float g = dot(c, vec3(.3, .59, .11)); c = max(mix(vec3(g), c, 1.13), 0.); return pow(c, vec3(.4545)); }`;
const HAZE = /* glsl */ `
vec3 finish(vec3 c, float dist, vec3 air) { return tone(mix(c, air, max(smoothstep(uFar * .42, uFar, dist), .1 * smoothstep(8., uFar * .5, dist)))); }`;
const NORMAL = `vec3 faceN(float f) { return f < .5 ? vec3(1,0,0) : f < 1.5 ? vec3(-1,0,0) : f < 2.5 ? vec3(0,1,0) : f < 3.5 ? vec3(0,-1,0) : f < 4.5 ? vec3(0,0,1) : vec3(0,0,-1); }`;

export const blockVert = /* glsl */ `
attribute vec4 aTex, aLight; attribute float aWave; uniform float uWave;
varying vec3 vUv, vN, vW, vAir; varying vec4 vLight; varying float vDist;
${NORMAL}${SKY}
void main() {
  vec4 w = modelMatrix * vec4(position / 16., 1.);
  float wave = floor(aWave + .5);
  if (wave > .5 && uWave > .5) {
    // gusts roll across the land; leaves sway, grass and flowers bend further, flames flicker
    float gust = .45 + 1.1 * smoothstep(.35, .8, vnoise(w.xz * .06 + vec2(uTime * .35, uTime * .12)));
    float s = wave > 2.5 ? 1.5 * gust : wave > 1.5 ? 2.2 : gust, q = wave > 1.5 && wave < 2.5 ? 2.2 : 1.;
    w.x += (sin(uTime * 1.7 * q + w.x * .9 + w.z * .7 + w.y) * .05 + (wave > 2.5 ? .05 * gust : 0.)) * s; w.z += cos(uTime * 1.4 * q + w.x * .6 + w.z * 1.1) * .045 * s;
  }
  vUv = vec3(aTex.xy / 16., aTex.z); vLight = aLight; vN = faceN(aTex.w); vW = w.xyz;
  vec4 v = viewMatrix * w; vDist = length(v.xyz); vAir = skyGrad(normalize(w.xyz - cameraPosition));
  gl_Position = projectionMatrix * v;
}`;

export const blockFrag = (kind: "solid" | "cut" | "water") => /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uTex; varying vec3 vUv, vN, vW, vAir; varying vec4 vLight; varying float vDist;
${kind === "water" ? "uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform float uMirrorOn;" : ""}
${SKY}${LIGHT}${TONE}${HAZE}
void main() {
  ${kind === "solid" ? "" : "if (vDist > uFar) discard;"}
  ${kind === "water" ? `
  vec3 tex = pow(texture(uTex, vec3(fract(vW.xz * .5 + vec2(uTime * .02, 0.)), ${"WATER_LAYER"})).rgb, vec3(2.2));
  vec3 dir = normalize(vW - cameraPosition);
  float calm = 1. / (1. + vDist * .03);
  vec2 s = vec2(sin(vW.x * 1.7 + uTime * .9 + sin(vW.z * .8)) + .6 * sin(vW.z * 3.1 - uTime * 1.3 + vW.x), cos(vW.z * 1.9 + uTime * .8 + sin(vW.x * .7)) + .6 * cos(vW.x * 2.7 + uTime * 1.1)) * .035 * calm;
  s += (vec2(vnoise(vW.xz * 2.4 + uTime * .5), vnoise(vW.zx * 2.4 - uTime * .45)) - .5) * .09 * calm;
  vec3 n = normalize(vec3(s.x, 1., s.y)), r = reflect(dir, n); r.y = abs(r.y);
  float fres = .05 + .95 * pow(1. - max(dot(-dir, n), 0.), 2.6);
  vec3 sky = skyFull(r);
  if (uMirrorOn > .5) { vec4 q = uMirrorM * vec4(vW, 1.); vec2 uv = q.xy / q.w + vec2(s.x * .22, s.y * .55); sky = pow(texture2D(uMirror, clamp(uv, .002, .998)).rgb, vec3(2.2)); }
  vec3 deep = mix(vec3(.02, .03, .09), tex * .75, .25 + .75 * uDay);
  vec3 c = lit(deep, vec4(vLight.xyz, 1.), vec3(0., 1., 0.), vDist, vW) + sky * fres * mix(.35, 1., vLight.x);
  c += uSunCol * pow(max(dot(reflect(dir, n), uLight), 0.), 140.) * 2.2 * vLight.z;
  // foam in small squares where the water meets the land
  float edge = 1. - vLight.w, f = step(.62, edge + .3 * vnoise(floor(vW.xz * 8.) * .7 + uTime * .5) - .12 * sin(uTime * 1.2 + vW.x));
  c = mix(c, (uSky + uSunCol * .3) * .8, f * .55);
  gl_FragColor = vec4(finish(c, vDist, vAir), mix(mix(.78, .97, fres), .9, f));` : `
  vec4 t = texture(uTex, vec3(vUv.xy, floor(vUv.z + .5)));
  ${kind === "cut" ? "if (t.a < .5) discard;" : ""}
  vec3 tex = pow(t.rgb, vec3(2.2));
  vec3 c = lit(tex, vLight, vN, vDist, vW);
  ${kind === "cut" ? "c += tex * uSunCol * .22 * pow(max(dot(normalize(vW - cameraPosition), uLight), 0.), 3.) * vLight.x; // light coming through leaves" : ""}
  gl_FragColor = vec4(finish(c, vDist, vAir), 1.);`}
}`;

/** Depth only, for the shadows. */
export const depthFrag = (cut: boolean) => /* glsl */ `
precision highp sampler2DArray; uniform sampler2DArray uTex; varying vec3 vUv;
void main() { ${cut ? "if (texture(uTex, vec3(vUv.xy, floor(vUv.z + .5))).a < .5) discard;" : ""} gl_FragColor = vec4(1.); }`;

/** Pictures and signs: ordinary geometry with one light value for the whole object. */
export const thingVert = /* glsl */ `
varying vec2 vUv; varying vec3 vN, vC, vW, vAir; varying float vDist;
#ifdef COLOURS
attribute vec3 color;
#endif
${SKY}
void main() {
  vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
  #ifdef COLOURS
  vC = color;
  #else
  vC = vec3(1.);
  #endif
  vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vAir = skyGrad(normalize(w.xyz - cameraPosition));
  vec4 v = viewMatrix * w; vDist = length(v.xyz); gl_Position = projectionMatrix * v;
}`;
export const thingFrag = /* glsl */ `
uniform vec4 uLit; uniform float uHi; varying vec2 vUv; varying vec3 vN, vC, vW, vAir; varying float vDist;
#ifdef PICTURE
uniform sampler2D uMap; uniform float uGlowing;
#endif
${SKY}${LIGHT}${TONE}${HAZE}
void main() {
  vec4 t = vec4(vC, 1.);
  #ifdef PICTURE
  t = texture2D(uMap, vUv); if (t.a < .4) discard;
  #endif
  vec3 c = lit(pow(t.rgb, vec3(2.2)), uLit, normalize(vN), vDist, vW);
  #ifdef PICTURE
  c = mix(c, pow(t.rgb, vec3(2.2)) * 1.2, uGlowing);
  #endif
  gl_FragColor = vec4(finish(c * (1. + uHi * .5), vDist, vAir), 1.);
}`;

/** Creatures: one draw each. Every corner belongs to a bone; the pose is a turn per bone around its joint. */
export const BONES = 12;
export const mobVert = /* glsl */ `
attribute float aBone; uniform vec3 uRot[${BONES}], uPiv[${BONES}];
varying vec2 vUv; varying vec3 vN, vW, vAir; varying float vDist;
${SKY}
mat3 turn(vec3 r) { vec3 s = sin(r), c = cos(r); return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.) * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x); }
void main() {
  int b = int(aBone + .5); mat3 m = turn(uRot[b]);
  vec4 w = modelMatrix * vec4(m * (position - uPiv[b]) + uPiv[b], 1.);
  vUv = uv; vN = normalize(mat3(modelMatrix) * (m * normal)); vW = w.xyz; vAir = skyGrad(normalize(w.xyz - cameraPosition));
  vec4 v = viewMatrix * w; vDist = length(v.xyz); gl_Position = projectionMatrix * v;
}`;
export const mobFrag = /* glsl */ `
uniform vec4 uLit; uniform sampler2D uSkin; varying vec2 vUv; varying vec3 vN, vW, vAir; varying float vDist;
${SKY}${LIGHT}${TONE}${HAZE}
void main() {
  vec4 t = texture2D(uSkin, vUv); if (t.a < .2) discard;
  vec3 tex = pow(t.rgb, vec3(2.2)), n = normalize(vN);
  vec3 c = lit(tex, uLit, n, vDist, vW) + tex * uSky * .25 * uLit.x;
  c = mix(c, tex * 2.2, step(t.a, .7)); // glowing eyes
  gl_FragColor = vec4(finish(c, vDist, vAir), 1.);
}`;
/** Soft round shadow under a creature, for the lighter setting. */
export const blobFrag = /* glsl */ `varying vec2 vUv; void main() { float a = smoothstep(.5, .1, length(floor(vUv * 14.) / 13. - .5)); gl_FragColor = vec4(0., 0., .02, a * .42); }`;
export const blobVert = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;

export const skyVert = /* glsl */ `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`;
export const skyFrag = /* glsl */ `
varying vec3 vD;
${SKY}${TONE}
vec2 square(vec3 d, vec3 to) { vec3 r = normalize(cross(to, vec3(0., 1., 0.))), u = cross(r, to); return vec2(dot(d, r), dot(d, u)) / max(dot(d, to), .001); }
void main() {
  vec3 d = normalize(vD), c = skyFull(d);
  if (uNight > .01 && d.y > .02) {
    vec3 a = abs(d), q = d / max(a.x, max(a.y, a.z)); // stars sit on a cube, so they stay square
    vec2 g = (a.x > a.y && a.x > a.z ? q.yz + 3. : a.y > a.z ? q.xz + 9. : q.xy + 17.) * 95., i = floor(g), f = fract(g) - .5;
    float h = hash1(i), sz = .1 + .26 * hash1(i + 7.), on = step(.985, h) * step(max(abs(f.x), abs(f.y)), sz);
    c += on * mix(vec3(.6, .75, 1.), vec3(1., .85, .95), hash1(i + 3.)) * (.5 + .5 * sin(uTime * 1.6 + h * 900.)) * 1.5 * uNight * smoothstep(.04, .32, d.y);
    c += vec3(.30, .16, .5) * .2 * uNight * smoothstep(.45, .8, vnoise(d.xz * 3. + d.y)) * smoothstep(.1, .5, d.y);
  }
  if (dot(d, uDisc) > 0.) { vec2 s = square(d, uDisc); float m = max(abs(s.x), abs(s.y)); if (m < .055) c = mix(vec3(3., 2.7, 2.), vec3(3.2, 1.5, .6), smoothstep(1., .5, uDay)); else c += (uSunCol * uDay * .12 + uGlow * .35) * pow(max(0., 1. - m / .5), 3.); }
  if (uNight > .3 && dot(d, uLight) > 0.) { vec2 s = square(d, uLight); float m = max(abs(s.x), abs(s.y)); if (m < .05) c = vec3(.9, .95, 1.05) * (hash1(floor(s * 80.) + 5.) > .72 ? .72 : 1.) * uNight; else c += vec3(.2, .26, .4) * pow(max(0., 1. - m / .3), 3.) * uNight; }
  gl_FragColor = vec4(tone(c), 1.);
}`;

export const cloudVert = /* glsl */ `attribute float shade; varying float vS, vD; varying vec3 vAir; ${SKY} void main() { vS = shade; vec4 w = modelMatrix * vec4(position, 1.); vAir = skyGrad(normalize(w.xyz - cameraPosition)); vec4 v = viewMatrix * w; vD = length(v.xyz); gl_Position = projectionMatrix * v; }`;
export const cloudFrag = /* glsl */ `uniform vec3 uSky, uFog, uGlow, uSunCol; uniform float uDay, uNight; varying float vS, vD; varying vec3 vAir; ${TONE}
void main() { vec3 c = (uSky * .85 + uSunCol * .28 * uDay + uFog * .35) * vS + (uGlow * .25 + vec3(.55, .16, .24) * uNight) * (1.55 - vS); float f = smoothstep(130., 250., vD); gl_FragColor = vec4(tone(mix(c, vAir, f)), .84 * (1. - f)); }`;

/** Warm halo around every lantern, torch and fire. */
export const haloVert = /* glsl */ `attribute float aSize; uniform float uPx, uTime, uDay; varying float vA; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); float d = length(v.xyz); v.xyz *= 1. - .7 / max(d, 1.); vA = mix(.5, .2, uDay) * smoothstep(75., 30., d) * smoothstep(.8, 3.5, d) * (1. + .06 * sin(uTime * 6. + position.x * 3.)); gl_Position = projectionMatrix * v; gl_PointSize = aSize * uPx * projectionMatrix[1][1] / -v.z; }`;
export const haloFrag = /* glsl */ `varying float vA; void main() { float r = 1. - min(1., length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vec3(1., .56, .2) * (r * r * r + .25 * r) * vA, 1.); }`;

/** Blossom, falling leaves, snow and fireflies: one cloud of points that follows the walker, moved in the shader. */
export const airVert = /* glsl */ `uniform float uTime, uPx, uSnow, uNight, uOut; uniform vec3 uCam; varying vec4 vC; void main() {
  float k = position.x * 7.3 + position.z * 3.1, bug = step(.86, fract(k)) * (1. - uSnow); vec3 box = vec3(34., 16., 34.);
  vec3 p = position * box + vec3(sin(uTime * .5 + k * 6.) * 1.2 + uTime * .5, -uTime * mix(.55, 1.05, uSnow) * (.7 + fract(k * 3.) * .6), cos(uTime * .4 + k * 5.) * 1.2);
  p.y = mix(p.y, position.y * box.y + sin(uTime * .6 + k * 9.) * 1.5, bug);
  p = mod(p - uCam + box * .5, box) - box * .5 + uCam; p.y = mix(p.y, 14.4 + fract(k * 5.) * 3. + sin(uTime * .9 + k) * .5, bug);
  vec4 v = viewMatrix * vec4(p, 1.); float d = length(v.xyz);
  vec3 c = mix(fract(k * 11.) < .5 ? vec3(.95, .62, .75) : vec3(.42, .62, .24), vec3(.95, .97, 1.), uSnow); c = mix(c, vec3(1., .95, .35), bug);
  float a = mix(mix(.75, .55, uNight), .9, uSnow); a = mix(a, uNight * smoothstep(-.1, .9, sin(uTime * 2. + k * 30.)), bug);
  vC = vec4(c * mix(1., .75, uNight * (1. - bug)), a * uOut * smoothstep(17., 11., d) * smoothstep(2., 4.5, d) * step(14., p.y));
  gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, (bug > .5 ? .09 : mix(.12, .075, uSnow)) * uPx * projectionMatrix[1][1] / -v.z); }`;
export const airFrag = /* glsl */ `varying vec4 vC; void main() { if (vC.a < .02) discard; gl_FragColor = vC; }`;

/** Shafts of sunlight: soft strips that always turn their flat side to the viewer. */
export const beamVert = /* glsl */ `attribute vec3 aEnd; attribute vec3 aK; varying vec2 vK; varying float vD; void main() { vec3 p = mix(position, aEnd, aK.y), dir = normalize(aEnd - position), side = normalize(cross(dir, normalize(cameraPosition - p))); p += side * aK.x * aK.z * (1. + aK.y * .5); vK = aK.xy; vec4 v = viewMatrix * vec4(p, 1.); vD = length(v.xyz); gl_Position = projectionMatrix * v; }`;
export const beamFrag = /* glsl */ `uniform vec3 uSunCol; uniform float uDay, uTime; varying vec2 vK; varying float vD; void main() { float e = 1. - abs(vK.x); float a = e * e * (1. - vK.y) * smoothstep(0., .08, vK.y) * smoothstep(1.5, 6., vD) * smoothstep(60., 30., vD) * uDay * uDay * (.85 + .15 * sin(uTime * .7 + vK.x * 4.)); gl_FragColor = vec4(uSunCol * vec3(1., .92, .7) * a * .1, 1.); }`;
