import * as THREE from "three";

/**
 * The Minecraft-mode stage (PLAN-003 §2): one full-screen quad that draws scene A and blends into scene B.
 * - cover-fit of a 16:9 still, camera zoom + pan in "scene-rect" units (the same numbers move the HTML content)
 * - depth parallax from the scene's depth map (white = near): near things follow the cursor more
 * - transition: A pushes towards its focus with radial blur and a light bloom while B resolves far → near
 */

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tA, tB, dA, dB;
uniform float hasDA, hasDB, uMix, uTime, uReduced;
uniform vec2 uScale;              // viewport size / scene rect size (cover fit)
uniform vec3 camA, camB;          // zoom, pan x, pan y (scene-rect fractions, +y = down)
uniform vec2 focusA;              // where A pushes in (image uv, +y = up)
uniform vec2 uMouse;              // -1..1, +y = down
uniform vec3 lightB;
uniform vec2 uRes;                // drawing buffer size in pixels
uniform float uSharp;             // unsharp-mask strength (more while zoomed in)
varying vec2 vUv;

float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

vec2 toImg(vec2 uv, vec3 cam){
  vec2 r = (uv - 0.5) * uScale - vec2(cam.y, -cam.z);
  return 0.5 + r / cam.x;
}
float depthA(vec2 p){ return hasDA > 0.5 ? texture2D(dA, p).r : clamp(1.0 - p.y * 0.9, 0.0, 1.0); }
float depthB(vec2 p){ return hasDB > 0.5 ? texture2D(dB, p).r : clamp(1.0 - p.y * 0.9, 0.0, 1.0); }

vec3 sampleA(vec2 uv, vec3 cam){
  vec2 p = toImg(uv, cam);
  float d = depthA(p);
  p -= vec2(uMouse.x, -uMouse.y) * 0.012 * (d - 0.35) / cam.x;
  return texture2D(tA, clamp(p, 0.001, 0.999)).rgb;
}
vec3 sampleB(vec2 uv, vec3 cam, out float d){
  vec2 p = toImg(uv, cam);
  d = depthB(p);
  p -= vec2(uMouse.x, -uMouse.y) * 0.012 * (d - 0.35) / cam.x;
  return texture2D(tB, clamp(p, 0.001, 0.999)).rgb;
}

void main(){
  vec2 uv = vUv;
  float m = uMix;
  vec3 col;
  if (m <= 0.0001) {
    col = sampleA(uv, camA);
    if (uSharp > 0.001) {
      vec2 px = 1.0 / uRes;
      vec3 n = sampleA(uv + vec2(px.x, 0.0), camA) + sampleA(uv - vec2(px.x, 0.0), camA) + sampleA(uv + vec2(0.0, px.y), camA) + sampleA(uv - vec2(0.0, px.y), camA);
      col = clamp(col + uSharp * (col - n * 0.25), 0.0, 1.0);
    }
  } else {
    // A: push in towards its focus with a radial blur that grows with speed
    vec3 a = vec3(0.0);
    float push = uReduced > 0.5 ? 0.0 : m * m;
    vec3 ca = vec3(camA.x * (1.0 + push * 0.75), camA.y + (0.5 - focusA.x) * push * 0.5, camA.z - (0.5 - focusA.y) * push * 0.5);
    vec2 dir = (uv - focusA) * 0.035 * push;
    for (int i = 0; i < 6; i++) a += sampleA(uv - dir * float(i) / 5.0, ca);
    a /= 6.0;
    // B: arrives from slightly further back and resolves far → near through its depth map
    float d;
    vec3 cb = vec3(camB.x * (1.0 + (1.0 - m) * (uReduced > 0.5 ? 0.0 : 0.18)), camB.y, camB.z);
    vec3 b = sampleB(uv, cb, d);
    float reveal = uReduced > 0.5 ? m : smoothstep(0.0, 0.22, m * 1.3 - d * 0.9);
    col = mix(a, b, reveal);
    // light bloom at the crossing, in B's light
    float bell = sin(3.14159 * m);
    col += lightB / 255.0 * 0.22 * bell * smoothstep(0.35, 1.0, dot(col, vec3(0.33)));
    // drifting embers in B's light
    vec2 cell = floor(gl_FragCoord.xy / 4.0);
    float h = hash(cell);
    float tw = step(0.9985, h) * (0.5 + 0.5 * sin(uTime * 6.0 + h * 40.0));
    col += lightB / 255.0 * tw * bell * 0.8;
  }
  // lens: vignette + fine grain
  col *= mix(0.68, 1.0, smoothstep(1.2, 0.35, length((uv - 0.5) * vec2(1.25, 1.0)) * 1.4));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 97.0) - 0.5) * 0.022;
  gl_FragColor = vec4(col, 1.0);
}`;

type Tex = { img: THREE.Texture | null; depth: THREE.Texture | null };
export type StageScene = { large: string; small: string; depth: string; focus: [number, number]; light: string };
export type StageFrame = {
  a: number; b: number; mix: number;
  camA: [number, number, number]; camB: [number, number, number];
  mouse: [number, number]; time: number; sharp?: number;
};

export function createMcStage(canvas: HTMLCanvasElement, list: StageScene[], opts: { reduced: boolean; hiDpi: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.hiDpi ? 2 : 1.25));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // pass image colours straight through
  const blank = new THREE.DataTexture(new Uint8Array([20, 18, 16, 255]), 1, 1);
  blank.needsUpdate = true;
  const u = {
    tA: { value: blank as THREE.Texture }, tB: { value: blank as THREE.Texture },
    dA: { value: blank as THREE.Texture }, dB: { value: blank as THREE.Texture },
    hasDA: { value: 0 }, hasDB: { value: 0 }, uMix: { value: 0 }, uTime: { value: 0 }, uReduced: { value: opts.reduced ? 1 : 0 },
    uScale: { value: new THREE.Vector2(1, 1) }, camA: { value: new THREE.Vector3(1, 0, 0) }, camB: { value: new THREE.Vector3(1, 0, 0) },
    focusA: { value: new THREE.Vector2(0.5, 0.5) }, uMouse: { value: new THREE.Vector2() }, lightB: { value: new THREE.Vector3(255, 220, 180) }, uRes: { value: new THREE.Vector2(1, 1) }, uSharp: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.Camera();

  const loader = new THREE.TextureLoader();
  const cache = new Map<number, Tex>();
  // the 2720px picture on any desktop-size screen (zooming into a wall needs the detail); phones get the small one
  const big = window.innerWidth * Math.min(window.devicePixelRatio, 2) > 1000;
  const prep = (t: THREE.Texture) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  const load = (i: number): Tex => {
    let t = cache.get(i);
    if (t) return t;
    t = { img: null, depth: null };
    cache.set(i, t);
    const s = list[i];
    const entry = t;
    loader.load(big ? s.large : s.small, (x) => { entry.img = prep(x); }, undefined, () => loader.load(s.small, (x) => { entry.img = prep(x); }));
    loader.load(s.depth, (x) => { entry.depth = prep(x); });
    return t;
  };
  load(0);

  const size = { w: 1, h: 1 };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    size.w = w; size.h = h;
    renderer.getDrawingBufferSize(u.uRes.value);
    const A = 16 / 9, sw = w / h > A ? w : h * A, sh = w / h > A ? w / A : h;
    u.uScale.value.set(w / sw, h / sh);
  };
  resize();

  const render = (f: StageFrame) => {
    const A = load(f.a), B = load(f.b);
    if (f.b + 1 < list.length) load(f.b + 1); // keep the next scene decoded
    for (const [i, t] of cache) if (Math.abs(i - f.a) > 2) { t.img?.dispose(); t.depth?.dispose(); cache.delete(i); }
    u.tA.value = A.img ?? blank; u.dA.value = A.depth ?? blank; u.hasDA.value = A.depth ? 1 : 0;
    u.tB.value = B.img ?? blank; u.dB.value = B.depth ?? blank; u.hasDB.value = B.depth ? 1 : 0;
    u.uMix.value = f.mix;
    u.uSharp.value = f.sharp ?? 0;
    u.camA.value.set(...f.camA); u.camB.value.set(...f.camB);
    const fa = list[f.a].focus;
    u.focusA.value.set(fa[0] / 100, 1 - fa[1] / 100);
    const lb = list[f.b].light.split(",").map(Number);
    u.lightB.value.set(lb[0], lb[1], lb[2]);
    u.uMouse.value.set(f.mouse[0], f.mouse[1]);
    u.uTime.value = f.time;
    renderer.render(scene, camera);
  };

  return {
    render, resize,
    /** True once the scene's image is on the GPU (used to hold the intro until the hero is ready). */
    ready: (i: number) => !!cache.get(i)?.img,
    dispose() { cache.forEach((t) => { t.img?.dispose(); t.depth?.dispose(); }); blank.dispose(); mat.dispose(); renderer.dispose(); },
  };
}
