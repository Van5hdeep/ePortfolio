import * as THREE from "three";
import { BLOCKS, drawTextures, layer, layerColour, rng } from "./blocks";
import { D, H, MINE, W, blocks, buildWorld, fillMine, get, heights, idx, put } from "./world";
import { CHUNK, FAR, SUN, buildChunk, buildFar, computeLight, lightAt, relight } from "./mesh";
import { airFrag, airVert, beamFrag, beamVert, blobFrag, blobVert, blockFrag, blockVert, cloudFrag, cloudVert, depthFrag, haloFrag, haloVert, skyFrag, skyVert, thingFrag, thingVert } from "./shaders";
import { KEYS, NAMES, STOPS } from "./route";
import { CROWD, Zoo, pose, type Mob } from "./mobs";

/** One picture, sign or poster in the world. facing: 0 +x, 1 -x, 2 lying flat, 4 +z, 5 -z. */
export type Pic = { id: string; at: [number, number, number]; facing: number; w: number; h: number; src?: string; draw?: (c: CanvasRenderingContext2D, w: number, h: number) => void; res?: number; frame?: string; label?: string;
  /** For logos: drawn on this colour with a margin. */ back?: string;
  /** 0 to 1: how much the picture shows its own colours instead of the room's light. */ glow?: number };
export type EngineEvent =
  | { type: "place"; i: number } | { type: "move" } | { type: "hover"; label: string } | { type: "use"; id: string }
  | { type: "block"; name: string } | { type: "lock"; on: boolean } | { type: "fade"; on: boolean } | { type: "broke"; name: string } | { type: "hit"; name: string } | { type: "step"; name: string; force: number } | { type: "call"; kind: string; pan: number; far: number } | { type: "lost" } | { type: "slow" };
export type TimeMode = "journey" | "day" | "night";
/** Walking speed along the path, in blocks a second. */
const WALK = 5.4;
/** Where the walker looks on the way: [left, up] in radians. Ahead, left, the sky, ahead, right, up to the right, the ground ahead. */
/** Follows a target with an eased start and an eased stop (a critically damped spring). `time` is roughly how long it takes. */
type Eased = { x: number; v: number };
function ease2(e: Eased, to: number, time: number, dt: number) { const w = 2 / time, q = w * dt, k = 1 / (1 + q + 0.48 * q * q + 0.235 * q * q * q), c = e.x - to, m = (e.v + w * c) * dt; e.v = (e.v - w * m) * k; e.x = to + (c + m) * k; }
type Opts = { canvas: HTMLCanvasElement; touch: boolean; name: [string, string]; pics: Pic[]; uses: Record<string, { id: string; label: string }>; on: (e: EngineEvent) => void };

/** The giant tree: any part of it opens the contact window, from the ground too. */
const TREE = { x: 31.5, z: 34.5 };
const onTree = (x: number, y: number, z: number) => { const d = Math.hypot(x + 0.5 - TREE.x, z + 0.5 - TREE.z); if (d > 15.5 || y < 14 || (y < 19 && d > 4.4)) return false; const n = BLOCKS[get(x, y, z)].name; return n === "Oak Log" || n.endsWith("Leaves") || (y > 18 && (n === "Oak Fence" || n === "Lantern")); };
const ease = (t: number) => t * t * (3 - 2 * t);
const c3 = (r: number, g: number, b: number) => new THREE.Vector3(r, g, b);
/** Sky and light through the walk: morning, afternoon, sunset, polar night. Colours are linear light. disc = the sun; light = where shadows come from (the moon at night). */
const TIMES = [
  { s: 0, day: 1, night: 0, top: c3(0.13, 0.33, 0.85), mid: c3(0.28, 0.52, 0.93), fog: c3(0.58, 0.76, 0.95), glow: c3(0.25, 0.18, 0.08), sun: c3(2.15, 1.85, 1.32), sky: c3(0.5, 0.63, 0.88), disc: c3(0.62, 0.62, 0.48), light: c3(0.62, 0.62, 0.48) },
  { s: 4, day: 1, night: 0, top: c3(0.13, 0.31, 0.82), mid: c3(0.3, 0.5, 0.9), fog: c3(0.64, 0.74, 0.88), glow: c3(0.3, 0.2, 0.08), sun: c3(2.2, 1.8, 1.2), sky: c3(0.5, 0.6, 0.82), disc: c3(0.1, 0.9, 0.42), light: c3(0.1, 0.9, 0.42) },
  { s: 6, day: 1, night: 0, top: c3(0.12, 0.24, 0.7), mid: c3(0.42, 0.45, 0.76), fog: c3(0.92, 0.66, 0.5), glow: c3(0.75, 0.34, 0.1), sun: c3(2.3, 1.5, 0.82), sky: c3(0.48, 0.52, 0.72), disc: c3(-0.72, 0.5, 0.2), light: c3(-0.72, 0.55, 0.2) },
  { s: 7, day: 0.7, night: 0.3, top: c3(0.05, 0.055, 0.32), mid: c3(0.4, 0.13, 0.42), fog: c3(1.0, 0.36, 0.3), glow: c3(1.5, 0.55, 0.1), sun: c3(1.9, 0.86, 0.38), sky: c3(0.4, 0.34, 0.54), disc: c3(-0.93, 0.12, -0.3), light: c3(-0.86, 0.34, 0.12) },
  { s: 8, day: 0.06, night: 1, top: c3(0.009, 0.013, 0.075), mid: c3(0.12, 0.024, 0.23), fog: c3(0.52, 0.11, 0.3), glow: c3(2.9, 0.95, 0.1), sun: c3(0.34, 0.42, 0.72), sky: c3(0.13, 0.145, 0.33), disc: c3(0.05, -0.04, -1), light: c3(-0.6, 0.62, 0.5) },
].map((t) => ({ ...t, disc: t.disc.normalize(), light: t.light.normalize() }));
const SHADOW = 1536, REACH = 46, LAKE = 13.875;

export class Engine {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(68, 1, 0.08, 420);
  private u = {
    uTex: { value: null as THREE.DataArrayTexture | null }, uTime: { value: 0 }, uWave: { value: 1 }, uDay: { value: 1 }, uHand: { value: 0 }, uFar: { value: 100 },
    uSky: { value: c3(0.5, 0.6, 0.8) }, uSunCol: { value: c3(1, 1, 1) }, uFog: { value: c3(0.6, 0.7, 0.9) },
    uTop: { value: c3(0, 0, 0) }, uMid: { value: c3(0, 0, 0) }, uGlow: { value: c3(0, 0, 0) }, uDisc: { value: SUN.clone() }, uLight: { value: SUN.clone() }, uNight: { value: 0 }, uRich: { value: 0 },
    uShadow: { value: null as THREE.Texture | null }, uShadowM: { value: new THREE.Matrix4() }, uMirror: { value: null as THREE.Texture | null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 },
    uPx: { value: 400 }, uCam: { value: new THREE.Vector3() }, uSnow: { value: 0 }, uOut: { value: 0 },
  };
  /** Live shadows and the mirror in the lake: only in the Fancy setting on computers. */
  private rich = false; private detail = 1; private late = 0; /** share of frames shown at 100 Hz or more, so fast screens are judged by their own pace */ private quick = 0; private depth!: Record<"solid" | "cut", THREE.ShaderMaterial>; private shadowRT?: THREE.WebGLRenderTarget; private sunCam = new THREE.OrthographicCamera(-REACH, REACH, REACH, -REACH, 1, 260); private mirrorRT?: THREE.WebGLRenderTarget; private mirrorCam = new THREE.PerspectiveCamera();
  private waters: THREE.Mesh[] = []; private far: THREE.Mesh[] = []; private zoo?: Zoo; private blobs?: THREE.InstancedMesh; private air?: THREE.Points; private tag?: THREE.Sprite; private skies: THREE.Mesh[] = [];
  private mats!: Record<"solid" | "cut" | "water", THREE.ShaderMaterial>;
  private chunks = new Map<string, THREE.Mesh[]>();
  private pics: { pic: Pic; group: THREE.Group; face: THREE.Mesh; mat: THREE.ShaderMaterial; loaded: boolean; box: THREE.Box3 }[] = [];
  private mobs: Mob[] = []; private outline: THREE.LineSegments; private crack?: THREE.Mesh; private cracks: THREE.Texture[] = []; private bits?: THREE.Points; private bitV: number[] = []; private bitAge = 9;
  private raf = 0; private last = 0; private dead = false; private t = 0; private slow = 0; private frames = 0; private watch = true;
  /** walk progress */
  private s = 0; private want = 0; private pace = 0; private steps = 0; private glanceT = 0; private glance: Eased = { x: 0, v: 0 }; private glanceAt = 9; private side = 0; private swayX: Eased = { x: 0, v: 0 }; private swayY: Eased = { x: 0, v: 0 }; private offX: Eased = { x: 0, v: 0 }; private offY: Eased = { x: 0, v: 0 }; private dirV = new THREE.Vector3(); private tracks: { n: number; len: number[]; real: number[]; view: number[][] }[] = [];
  /** scrolling: when it last happened, how far this push has gone, and whether it is spent because a place was reached */ private nudged = -1e4; private push = 0; private held = false; private freeAt = 0; private under = false; private compiling: Promise<unknown> = Promise.resolve(); private place = -1; private travelling = false;
  private off = { x: 0, y: 0, tx: 0, ty: 0 }; private pointer = { x: 0, y: 0, over: false, down: false };
  private hover = ""; private aim = ""; private dig = { key: "", t: 0 };
  private title = true; private paused = false; private timeMode: TimeMode = "journey"; private dayS = 0; private fov = 68; private dprCap = 1.5; private hand = 0; private tallFov = 74;
  explore = false; private pos = new THREE.Vector3(); private vel = new THREE.Vector3(); private yaw = 0; private pitch = 0; private keys = new Set<string>(); private ground = false;
  /** time to the next creature call, who called last, and the length walked in Explore */ private hush = 2.5; private lastCall = ""; private greetAt = -99; private met = false; private said = new Set<string>(); private strode = 0;
  private greet = 0; private tmp = new THREE.Vector3(); private ray = new THREE.Raycaster();

  constructor(private o: Opts) {
    this.r = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: "high-performance" });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders encode their own output
    this.r.autoClear = true;
    this.outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.65 }));
    this.outline.visible = false;
    this.scene.add(this.outline);
    o.canvas.addEventListener("webglcontextlost", this.lost);
    document.addEventListener("pointerlockchange", this.lockChange);
    document.addEventListener("mousemove", this.look);
    window.addEventListener("keydown", this.key); window.addEventListener("keyup", this.key); window.addEventListener("blur", this.blur);
  }
  private lost = (e: Event) => { e.preventDefault(); if (!this.dead) this.o.on({ type: "lost" }); };

  /** Builds everything in short slices so the loading bar keeps moving. */
  async load(progress: (k: number) => void) {
    const breathe = () => new Promise<void>((r) => setTimeout(r));
    let t0 = performance.now();
    const pump = async (g: Generator<unknown>, from: number, to: number, steps: number) => { let i = 0; for (const _ of g) { void _; i++; if (performance.now() - t0 > 60) { progress(from + (to - from) * Math.min(1, i / steps)); await breathe(); t0 = performance.now(); if (this.dead) return; } } };
    await pump(buildWorld(this.o.name), 0, 0.2, 10);
    if (this.dead) return;
    await pump(computeLight(), 0.2, 0.45, 30);
    if (this.dead) return;
    const tex = drawTextures(), arr = new THREE.DataArrayTexture(tex.data, 16, 16, tex.count);
    Object.assign(arr, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestMipmapLinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4, needsUpdate: true });
    this.u.uTex.value = arr;
    const mk = (k: "solid" | "cut" | "water") => new THREE.ShaderMaterial({ defines: { WATER_LAYER: `${layer("water")}.` }, uniforms: this.u, vertexShader: blockVert, fragmentShader: blockFrag(k), transparent: k === "water", depthWrite: k !== "water" });
    this.mats = { solid: mk("solid"), cut: mk("cut"), water: mk("water") };
    const deep = (cut: boolean) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: blockVert, fragmentShader: depthFrag(cut), colorWrite: false });
    this.depth = { solid: deep(false), cut: deep(true) };
    const list: [number, number][] = [];
    for (let z = D / CHUNK - 1; z >= 0; z--) for (let x = 0; x < W / CHUNK; x++) list.push([x, z]);
    for (let i = 0; i < list.length; i++) {
      this.meshChunk(...list[i]);
      if (performance.now() - t0 > 60) { progress(0.45 + 0.5 * (i / list.length)); await breathe(); t0 = performance.now(); if (this.dead) return; }
    }
    this.crackTextures(tex.data, tex.count);
    this.addSky(); this.addClouds(); this.addFar(); await breathe(); if (this.dead) return;
    this.addMobs(); this.addBits(); this.addAir();
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel") || "monospace";
    await Promise.race([document.fonts.load(`40px ${fam}`), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
    if (this.dead) return;
    this.o.pics.forEach((p) => this.addPic(p)); this.addTag(fam);
    this.resize();
    this.compiling = this.r.compileAsync(this.scene, this.cam).catch(() => {});
    await this.compiling;
    if (this.dead) return;
    this.frame(performance.now());
    progress(1);
  }

  private meshChunk(cx: number, cz: number) {
    const key = `${cx},${cz}`;
    this.chunks.get(key)?.forEach((m) => { m.geometry.dispose(); this.scene.remove(m); this.waters = this.waters.filter((w) => w !== m); });
    const g = buildChunk(cx, cz), out: THREE.Mesh[] = [];
    (["solid", "cut", "water"] as const).forEach((k, i) => {
      const geo = g[k];
      if (!geo) return;
      const m = new THREE.Mesh(geo, this.mats[k]);
      m.position.set(cx * CHUNK, 0, cz * CHUNK); m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = i === 2 ? 5 : i; if (i === 2) this.waters.push(m); else m.layers.enable(1);
      this.scene.add(m); out.push(m);
    });
    this.chunks.set(key, out);
  }

  private thing(defines: Record<string, string>, extra: Record<string, THREE.IUniform> = {}) {
    return new THREE.ShaderMaterial({ defines, uniforms: { ...this.u, uLit: { value: new THREE.Vector4(1, 0, 1, 1) }, uHi: { value: 0 }, ...extra }, vertexShader: thingVert, fragmentShader: thingFrag });
  }
  private lightOf(m: THREE.ShaderMaterial, x: number, y: number, z: number, least = 0) { const l = lightAt(Math.floor(x), Math.floor(y), Math.floor(z)); (m.uniforms.uLit.value as THREE.Vector4).set((l >> 4) / 15, Math.max(least, (l & 15) / 15), (l >> 4) > 13 ? 0.7 : 0, 1); }

  private addPic(pic: Pic) {
    const group = new THREE.Group(), map = pic.draw ? this.canvasTex(pic) : new THREE.Texture();
    const mat = this.thing({ PICTURE: "" }, { uMap: { value: map }, uGlowing: { value: pic.glow ?? 0 } });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(pic.w, pic.h), mat);
    face.position.z = 0.09; face.visible = !!pic.draw;
    group.add(face);
    const n = [[1, 0], [-1, 0], [0, 0], [0, 0], [0, 1], [0, -1]][pic.facing];
    if (pic.frame) {
      const wood = this.thing({ COLOURS: "" }), g = new THREE.BoxGeometry(pic.w + 0.24, pic.h + 0.24, 0.12), c = new THREE.Color().setStyle(pic.frame, THREE.LinearSRGBColorSpace), cols: number[] = [];
      for (let i = 0; i < 24; i++) cols.push(c.r, c.g, c.b);
      g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      const f = new THREE.Mesh(g, wood); f.position.z = 0.02; group.add(f);
      this.lightOf(wood, pic.at[0] + n[0] * 0.6, pic.at[1], pic.at[2] + n[1] * 0.6, 0.5);
    }
    group.position.set(...pic.at); if (pic.facing === 2) group.rotation.set(-Math.PI / 2, -Math.PI / 2, 0, "YXZ"); else group.rotation.y = [Math.PI / 2, -Math.PI / 2, 0, 0, 0, Math.PI][pic.facing];
    this.lightOf(mat, pic.at[0] + n[0] * 0.6, pic.at[1], pic.at[2] + n[1] * 0.6, 0.72);
    this.scene.add(group); group.updateMatrixWorld(true);
    this.pics.push({ pic, group, face, mat, loaded: !pic.src, box: new THREE.Box3().setFromObject(group) });
  }
  private canvasTex(pic: Pic) {
    const c = document.createElement("canvas"), res = pic.res ?? 96;
    c.width = Math.round(pic.w * res); c.height = Math.round(pic.h * res);
    pic.draw!(c.getContext("2d")!, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  /** Screenshots and certificates download only when you get near them. */
  private loadNear() {
    this.pics.forEach((p) => {
      if (p.loaded || p.group.position.distanceTo(this.cam.position) > 46) return;
      p.loaded = true;
      if (p.pic.back) { void this.loadLogo(p); return; }
      const show = (t: THREE.Texture) => { if (this.dead) { t.dispose(); return; } t.anisotropy = 4; p.mat.uniforms.uMap.value = t; p.face.visible = true; };
      fetch(p.pic.src!).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: "flipY" })).then((b) => { const t = new THREE.Texture(b as unknown as HTMLImageElement); t.flipY = false; t.needsUpdate = true; show(t); }).catch(() => { new THREE.TextureLoader().load(p.pic.src!, show); });
    });
  }

  /** Logos are SVG: drawn at a set size so they stay sharp in every browser. */
  private async loadLogo(p: (typeof this.pics)[number]) {
    try {
      const svg = (await (await fetch(p.pic.src!)).text()).replace(/<svg[^>]*>/, (t) => t.replace(/\s(width|height)="[^"]*"/g, "").replace("<svg", '<svg width="512" height="512"'));
      const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await img.decode();
      if (this.dead) return;
      const c = document.createElement("canvas"), g = c.getContext("2d")!, n = 512, m = 62; c.width = c.height = n;
      g.fillStyle = p.pic.back!; g.fillRect(0, 0, n, n); g.fillStyle = "rgba(74,48,24,.28)"; g.fillRect(m + 8, m + 12, n - m * 2, n - m * 2); g.drawImage(img, m, m, n - m * 2, n - m * 2);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; p.mat.uniforms.uMap.value = t; p.face.visible = true;
    } catch { p.loaded = false; }
  }

  private addSky() {
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth });
    const s = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m); s.frustumCulled = false; s.renderOrder = 3; this.scene.add(s);
  }
  private addClouds() {
    const r = rng(9), N = 44, C = 9, on = new Uint8Array(N * N), pos: number[] = [], shade: number[] = [];
    for (let i = 0; i < 95; i++) { const a = Math.floor(r() * N), b = Math.floor(r() * N), w = 2 + Math.floor(r() * 4), d = 1 + Math.floor(r() * 3); for (let x = a; x < Math.min(N, a + w); x++) for (let z = b; z < Math.min(N, b + d); z++) on[z * N + x] = 1; }
    const q = (p: number[][], s: number) => { [0, 1, 2, 0, 2, 3].forEach((i) => { pos.push(...p[i]); shade.push(s); }); };
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      if (!on[z * N + x]) continue;
      const a = x * C, b = (x + 1) * C, c = z * C, d = (z + 1) * C, at = (i: number, j: number) => i >= 0 && j >= 0 && i < N && j < N && on[j * N + i];
      q([[a, 0, c], [b, 0, c], [b, 0, d], [a, 0, d]], 0.8);
      if (!at(x - 1, z)) q([[a, 0, c], [a, 0, d], [a, 4, d], [a, 4, c]], 0.88); if (!at(x + 1, z)) q([[b, 0, d], [b, 0, c], [b, 4, c], [b, 4, d]], 0.88);
      if (!at(x, z - 1)) q([[b, 0, c], [a, 0, c], [a, 4, c], [b, 4, c]], 0.93); if (!at(x, z + 1)) q([[a, 0, d], [b, 0, d], [b, 4, d], [a, 4, d]], 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("shade", new THREE.Float32BufferAttribute(shade, 1));
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: cloudVert, fragmentShader: cloudFrag });
    // two decks: the high one is smaller and drifts more slowly
    [[-150, 86, -120, 1], [-120, 118, -170, 0.72]].forEach(([x, y, z, k]) => { const c = new THREE.Mesh(g, m); c.scale.set(k, k, k); c.position.set(x, y, z); c.renderOrder = 4; c.frustumCulled = false; this.scene.add(c); this.skies.push(c); });
  }
  /** Mountains and open water past the end of the world. */
  private addFar() {
    const g = buildFar(), wide = { ...this.u, uFar: { value: 330 } };
    const land = new THREE.Mesh(g.land, new THREE.ShaderMaterial({ uniforms: wide, vertexShader: blockVert, fragmentShader: this.mats.solid.fragmentShader }));
    const water = new THREE.Mesh(g.water, new THREE.ShaderMaterial({ defines: this.mats.water.defines, uniforms: wide, vertexShader: blockVert, fragmentShader: this.mats.water.fragmentShader, transparent: true, depthWrite: false }));
    for (const m of [land, water]) { m.position.set(FAR.x, 0, FAR.z); m.frustumCulled = false; this.scene.add(m); this.far.push(m); }
    water.renderOrder = 5; this.waters.push(water);
  }
  private addMobs() {
    const zoo = (this.zoo = new Zoo(this.u));
    const add = (k: string, x: number, z: number, turn: number, o: Parameters<Zoo["make"]>[4] = {}) => { const m = zoo.make(k, x, z, turn, o); m.mesh.layers.enable(1); this.mobs.push(m); this.scene.add(m.mesh); };
    // Overworld
    add("pig", 42, 212, 0.6, { roam: 3.5 }); add("sheep", 38.5, 207, 1.4, { roam: 3.5 }); add("hen", 44, 218, 0.4, { roam: 2 }); add("cow", 53.6, 213.5, -0.9, { roam: 1.6 }); add("horse", 56, 208, -1.1, { roam: 2.5 }); add("bee", 43.5, 215, 1, { y: 15.5 }); add("sheep", 54, 203, -0.6, { roam: 2 });
    // cave: they only watch
    add("warden", 41.6, 154.4, 0.5); add("creeper", 43.4, 175.6, 2.4); add("skeleton", 54.4, 172, -1.9); add("zombie", 54.6, 158.6, -1.2); add("spider", 52.6, 176.4, 3.6); add("slime", 44.6, 153.6, 0.6);
    // workshop, wall and village
    add("smith", 64.6, 119.8, -1.2); add("cat", 54, 127, -1.4, { roam: 1.2 }); add("wolf", 41.5, 94, 1.2, { roam: 1.5 }); add("sheep", 52, 98, -1, { roam: 3 });
    add("golem", 54.2, 44.2, -1.2, { roam: 1.6 }); add("librarian", 54.4, 52.6, -1.5, { roam: 0.8 }); add("farmer", 61.5, 33.5, -1.4); add("hen", 53, 38, 1, { roam: 2 }); add("smith", 41, 51.8, 0.9, { roam: 1 }); add("cat", 44, 52, 0.4, { roam: 1 });
    add("enderman", 25, 47, 1.9); add("witch", 41.4, 29.4, 1.2); add("bee", 43, 41, 0.5, { y: 15.8 });
    // campfire: the avatar with everyone behind
    add("me", 48.5, 17.2, 0, { wave: true }); CROWD.forEach(([k, x, z, turn, y]) => add(k, x, z, turn, { y, wave: true }));
    this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: blobVert, fragmentShader: blobFrag, transparent: true, depthWrite: false }), this.mobs.length);
    this.blobs.frustumCulled = false; this.blobs.renderOrder = 4; this.scene.add(this.blobs);
  }
  /** The name above the avatar. */
  private addTag(fam: string) {
    const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 512; c.height = 84;
    g.fillStyle = "rgba(8,8,14,.5)"; g.fillRect(0, 0, 512, 84); g.font = `66px ${fam}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(0,0,0,.6)"; g.fillText("Vanshdeep Mishra", 260, 48); g.fillStyle = "#ffffff"; g.fillText("Vanshdeep Mishra", 256, 44);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); this.tag.scale.set(1.9, 0.31, 1); this.tag.position.set(48.5, 16.72, 17.2); this.tag.renderOrder = 7; this.scene.add(this.tag);
  }
  /** Lantern halos, shafts of sunlight, and whatever is in the air. */
  private addAir() {
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const, pos: number[] = [], size: number[] = [];
    for (let i = 0; i < blocks.length; i++) {
      const b = BLOCKS[blocks[i]]; if (b.glow < 14) continue;
      const x = i % W, z = Math.floor(i / W) % D, y = Math.floor(i / (W * D));
      if (![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([p, q, r]) => !BLOCKS[get(x + p, y + q, z + r)].opaque)) continue;
      pos.push(x + 0.5, y + (b.shape === "lantern" ? 0.35 : b.shape === "torch" ? 0.6 : 0.5), z + 0.5); size.push(b.shape === "fire" ? 6 : b.shape === "cube" ? 3.6 : 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 1));
    const halo = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: haloVert, fragmentShader: haloFrag, ...add })); halo.renderOrder = 6; halo.frustumCulled = false; this.scene.add(halo);
    const r = rng(31), p2 = new Float32Array((this.o.touch ? 140 : 300) * 3).map(() => r() - 0.5), g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.BufferAttribute(p2, 3));
    this.air = new THREE.Points(g2, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: airVert, fragmentShader: airFrag, transparent: true, depthWrite: false })); this.air.renderOrder = 6; this.air.frustumCulled = false; this.scene.add(this.air);
    const from: number[] = [], to: number[] = [], k: number[] = [];
    ([[[48.5, 20, 193], [48, 14.1, 180], 2], [[38.4, 20, 77], [46, 14.1, 78.5], 0.9], [[38.4, 20, 84], [46, 14.1, 85], 0.9], [[33, 27, 42], [44, 14.1, 40], 1.2], [[34, 28, 35], [45, 14.1, 33], 0.9], [[33, 27, 28], [42, 14.1, 26], 1.2], [[59, 20.5, 119], [52, 14.1, 120], 0.8]] as [number[], number[], number][]).forEach(([a, b, w]) => { for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { from.push(...a); to.push(...b); k.push(x, y, w); } });
    const g3 = new THREE.BufferGeometry(); g3.setAttribute("position", new THREE.Float32BufferAttribute(from, 3)); g3.setAttribute("aEnd", new THREE.Float32BufferAttribute(to, 3)); g3.setAttribute("aK", new THREE.Float32BufferAttribute(k, 3));
    const beams = new THREE.Mesh(g3, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: beamVert, fragmentShader: beamFrag, side: THREE.DoubleSide, ...add })); beams.renderOrder = 6; beams.frustumCulled = false; this.scene.add(beams); this.skies.push(beams);
  }
  private addBits() {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(24 * 3), 3));
    this.bits = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, sizeAttenuation: true })); this.bits.visible = false; this.bits.frustumCulled = false; this.scene.add(this.bits);
  }
  private crackTextures(data: Uint8Array, count: number) {
    for (let i = 0; i < 4; i++) { const t = new THREE.DataTexture(data.slice((count - 4 + i) * 1024, (count - 3 + i) * 1024), 16, 16); t.magFilter = THREE.NearestFilter; t.needsUpdate = true; this.cracks.push(t); }
    this.crack = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), this.thing({ PICTURE: "" }, { uMap: { value: this.cracks[0] } })); this.crack.visible = false; this.scene.add(this.crack);
  }

  /* ---------------------------------------------------------------- control */
  start() { if (!this.raf && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  setTitle(on: boolean) { this.title = on; if (!on) { this.place = -1; } }
  setPaused(on: boolean) { this.paused = on; if (on) { this.keys.clear(); this.pointer.down = false; } }
  setTime(m: TimeMode) { this.timeMode = m; }
  setHand(on: boolean) { this.hand = on ? 1 : 0; }
  setFov(v: number) { this.fov = v; }
  setQuality(fancy: boolean) { this.u.uWave.value = fancy ? 1 : 0; this.u.uFar.value = fancy ? (this.o.touch ? 84 : 104) : 62; this.dprCap = fancy ? (this.o.touch ? 1.25 : 1.5) : 1; this.rich = fancy && !this.o.touch; this.u.uRich.value = this.rich ? 1 : 0; if (!this.rich) { this.u.uMirrorOn.value = 0; this.u.uShadow.value = null; } this.skies.forEach((c) => { c.visible = fancy; }); this.resize(); }
  watchSpeed(on: boolean) { this.watch = on; this.slow = 0; this.frames = 0; }
  /** Share of the screen covered by the reading panel, so the view centres on what is left. */
  setPanel(x: number, y: number) { this.off.tx = x; this.off.ty = y; }
  resize() {
    const c = this.o.canvas, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.dprCap, Math.sqrt(1.7e6 / (w * h))) * this.detail); this.r.setSize(w, h, false); this.cam.aspect = w / h;
    const px = this.r.getPixelRatio() * 0.5; this.mirrorRT?.setSize(Math.max(2, Math.round(w * px)), Math.max(2, Math.round(h * px)));
  }
  /** Scrolling or swiping. A small push sets off for the next place; the walk always stops there, and only a new push goes on. */
  nudge(d: number, start?: boolean) {
    const now = performance.now(), fresh = start ?? now - this.nudged > 150; this.nudged = now;
    if (this.explore || this.title || this.travelling) return;
    if (fresh) { this.push = 0; this.held = now < this.freeAt; }
    if (this.held) return;
    if (this.push * d < 0) this.push = 0;
    this.push += d; if (Math.abs(this.push) < 0.07) return;
    const here = Math.round(this.s), stood = this.want === here && !this.under; // arrived, not just close
    const to = d > 0 ? (stood ? here : Math.floor(this.s)) + 1 : (stood ? here : Math.ceil(this.s)) - 1;
    this.want = Math.max(0, Math.min(STOPS - 1, to));
  }
  go(i: number) {
    if (this.explore) this.leaveExplore();
    const far = Math.abs(i - this.s);
    if (far < 0.02 && this.place === i) return;
   
    if (far <= 1.6) { this.want = i; return; }
    if (this.travelling) return;
    this.travelling = true; this.o.on({ type: "fade", on: true });
    setTimeout(() => { this.pace = this.glance.x = this.glance.v = 0; this.under = false; this.s = i > this.s ? i - 0.35 : i + 0.35; this.want = i; this.travelling = false; this.o.on({ type: "fade", on: false }); }, 280);
  }
  point(x: number, y: number, over = true) {
    // Off the scene (over a panel or outside the window) the view eases back to straight ahead.
    this.pointer.over = over; if (!over) { this.pointer.x = this.pointer.y = 0; return; }
    const b = this.o.canvas.getBoundingClientRect(); this.pointer.x = ((x - b.left) / b.width) * 2 - 1; this.pointer.y = 1 - ((y - b.top) / b.height) * 2;
  }
  press(down: boolean) { this.pointer.down = down; if (!down) this.dig = { key: "", t: 0 }; }
  /** A click or tap on the world. */
  use() { const hit = this.pick(); if (hit?.use) this.o.on({ type: "use", id: hit.use }); }
  resetMine() { fillMine(); for (const c of new Set([[3, 13], [3, 12]].map(String))) { const [x, z] = c.split(",").map(Number); this.meshChunk(x, z); } }
  mapPixels() {
    const px = new Uint8ClampedArray(W * D * 4), cache = new Map<number, number[]>();
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      let y = H - 1; while (y > 0 && (!blocks[idx(x, y, z)] || BLOCKS[blocks[idx(x, y, z)]].shape === "cross")) y--;
      const l = BLOCKS[blocks[idx(x, y, z)]].top; if (!cache.has(l)) cache.set(l, layerColour(l));
      let n = H - 1; if (z > 0) while (n > 0 && (!blocks[idx(x, n, z - 1)] || BLOCKS[blocks[idx(x, n, z - 1)]].shape === "cross")) n--;
      const k = z === 0 || n === y ? 0.9 : y > n ? 1.08 : 0.72, c = cache.get(l)!, o = (z * W + x) * 4;
      px[o] = c[0] * k; px[o + 1] = c[1] * k; px[o + 2] = c[2] * k; px[o + 3] = 255;
    }
    return { px, w: W, h: D };
  }
  where() { const d = this.cam.getWorldDirection(this.tmp); return { x: this.cam.position.x, z: this.cam.position.z, a: Math.atan2(d.x, -d.z), s: this.s }; }

  /* ---------------------------------------------------------------- explore */
  enterExplore() {
    const p = this.cam.position, d = this.cam.getWorldDirection(new THREE.Vector3());
    this.pos.set(p.x, 14.02, p.z); while (this.blocked(this.pos) && this.pos.y < H) this.pos.y += 1;
    this.vel.set(0, 0, 0); this.yaw = Math.atan2(-d.x, -d.z); this.pitch = Math.asin(d.y);
    this.explore = true; this.keys.clear(); this.setPanel(0, 0); this.lockPointer();
  }
  lockPointer() { try { const p = this.o.canvas.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => this.o.on({ type: "lock", on: false })); } catch { this.o.on({ type: "lock", on: false }); } }
  /** Explore: travel to a place. */
  warp(i: number) { const k = KEYS.find((q) => q.s === i)!; this.pos.set(k.at[0], 14.02, k.at[2]); while (this.blocked(this.pos) && this.pos.y < H) this.pos.y += 1; this.vel.set(0, 0, 0); this.yaw = Math.atan2(k.at[0] - k.look[0], k.at[2] - k.look[2]); this.pitch = 0; this.dayS = i; }
  leaveExplore() {
    if (!this.explore) return;
    this.explore = false; this.keys.clear();
    if (document.pointerLockElement === this.o.canvas) document.exitPointerLock();
    let best = 0, bd = 1e9; KEYS.forEach((k) => { if (Number.isInteger(k.s)) { const e = Math.hypot(k.at[0] - this.pos.x, k.at[2] - this.pos.z); if (e < bd) { bd = e; best = k.s; } } });
    this.s = this.want = best; this.place = -1;
  }
  private lockChange = () => { if (this.explore) this.o.on({ type: "lock", on: document.pointerLockElement === this.o.canvas }); };
  private look = (e: MouseEvent) => { if (!this.explore || this.paused || document.pointerLockElement !== this.o.canvas) return; this.yaw -= e.movementX * 0.0022; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - e.movementY * 0.0022)); };
  private blur = () => this.keys.clear();
  private key = (e: KeyboardEvent) => {
    if (!this.explore || this.paused) return;
    const k = e.code;
    if (!["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "ShiftLeft"].includes(k)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (e.type === "keydown") this.keys.add(k); else this.keys.delete(k);
  };
  private blocked(p: THREE.Vector3) {
    for (let x = Math.floor(p.x - 0.3); x <= Math.floor(p.x + 0.3); x++) for (let z = Math.floor(p.z - 0.3); z <= Math.floor(p.z + 0.3); z++) for (let y = Math.floor(p.y); y <= Math.floor(p.y + 1.79); y++) { const b = BLOCKS[get(x, y, z)]; if (b.solid && (b.shape !== "slab" || p.y < y + 0.5)) return true; }
    return false;
  }
  private walkAbout(dt: number) {
    const k = this.keys, f = +(k.has("KeyW") || k.has("ArrowUp")) - +(k.has("KeyS") || k.has("ArrowDown")), r = +(k.has("KeyD") || k.has("ArrowRight")) - +(k.has("KeyA") || k.has("ArrowLeft"));
    const sp = (k.has("ShiftLeft") ? 7.2 : 4.4) / (f && r ? 1.414 : 1), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), wet = BLOCKS[get(Math.floor(this.pos.x), Math.floor(this.pos.y + 0.4), Math.floor(this.pos.z))].shape === "water";
    const tx = (-sin * f + cos * r) * sp * (wet ? 0.5 : 1), tz = (-cos * f - sin * r) * sp * (wet ? 0.5 : 1), g = 1 - Math.exp(-dt * (this.ground ? 14 : 4));
    this.vel.x += (tx - this.vel.x) * g; this.vel.z += (tz - this.vel.z) * g;
    if (wet) this.vel.y += ((k.has("Space") ? 3 : -1.5) - this.vel.y) * Math.min(1, dt * 6); else this.vel.y = Math.max(-50, this.vel.y - 28 * dt);
    if (k.has("Space") && this.ground) { this.vel.y = 8.6; this.ground = false; }
    const p = this.pos, was = p.clone();
    for (const axis of ["x", "z"] as const) {
      p[axis] += this.vel[axis] * dt;
      if (this.blocked(p)) { p.y += 0.55; if (this.ground && !this.blocked(p)) continue; p.y -= 0.55; p[axis] = was[axis]; this.vel[axis] = 0; }
    }
    p.x = Math.max(1.5, Math.min(W - 1.5, p.x)); p.z = Math.max(1.5, Math.min(D - 1.5, p.z));
    const fell = this.vel.y, stood = this.ground; p.y += this.vel.y * dt; this.ground = false;
    if (this.blocked(p)) { if (this.vel.y < 0) { p.y = was.y; const h = Math.ceil(p.y * 2 - 0.01) / 2 - 0.5; for (const y of [h, h + 0.5]) { p.y = y + 0.001; if (!this.blocked(p)) break; } if (this.blocked(p)) p.y = was.y; this.ground = true; } else p.y = was.y; this.vel.y = 0; }
    if (p.y < -5) p.set(48.5, 15, 226);
    if (this.ground || wet) this.strode += Math.hypot(p.x - was.x, p.z - was.z);
    if (this.ground && !stood && fell < -4) { this.strode = 0; this.foot(p.x, p.y + 0.4, p.z, Math.min(1.8, 0.7 - fell * 0.06)); } else if (this.strode > 2.1) { this.strode = 0; this.foot(p.x, p.y + 0.4, p.z, k.has("ShiftLeft") ? 1.25 : 1); }
    this.cam.position.set(p.x, p.y + 1.62, p.z); this.cam.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    let near = -1, nd = 15; KEYS.forEach((q) => { if (Number.isInteger(q.s)) { const e = Math.hypot(q.at[0] - p.x, q.at[2] - p.z); if (e < nd) { nd = e; near = q.s; } } });
    if (near >= 0 && near !== this.place) { this.place = near; this.o.on({ type: "place", i: near }); }
  }

  /** A footfall on whatever is below. */
  private foot(x: number, y: number, z: number, force: number) {
    const X = Math.floor(x), Z = Math.floor(z);
    for (let h = Math.floor(y), n = 0; h >= 0 && n < 8; h--, n++) { const b = BLOCKS[get(X, h, Z)]; if (b.name && (b.solid || b.shape === "carpet" || b.shape === "water")) { this.o.on({ type: "step", name: b.name, force }); return; } }
  }
  /** Now and then a creature nearby calls; at the campfire they greet one after another. */
  private calls(dt: number) {
    if (this.paused || this.title || this.travelling) return;
    this.hush -= dt; if (this.hush > 0) return;
    const c = this.cam.position, party = this.greet > 0.3 && this.t - this.greetAt < 6, near = this.mobs.filter((m) => m.kind !== "me" && m.kind !== this.lastCall && !(party && this.said.has(m.kind)) && m.mesh.position.distanceTo(c) < 24);
    const still = !this.explore && Math.abs(this.pace) < 0.1; this.hush = party ? 0.4 + Math.random() * 0.35 : (still ? 7 : 3.5) + Math.random() * (still ? 8 : 4);
    if (!near.length) return;
    // the nearer of two picks speaks, so what you see is mostly what you hear
    const pick = () => near[Math.floor(Math.random() * near.length)], a = pick(), b = pick(), m = a.mesh.position.distanceTo(c) < b.mesh.position.distanceTo(c) ? a : b;
    const v = m.mesh.position.clone().sub(c), far = Math.min(1, v.length() / 26); v.normalize(); this.lastCall = m.kind; this.said.add(m.kind);
    this.o.on({ type: "call", kind: m.kind, pan: v.dot(new THREE.Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion)), far });
  }

  /* ---------------------------------------------------------------- walk */
  private sample(s: number, at: THREE.Vector3, dir: THREE.Vector3) {
    const tall = this.cam.aspect < 0.9, n = KEYS.length;
    let i = 0; while (i < n - 2 && s > KEYS[i + 1].s) i++;
    const t = Math.max(0, Math.min(1, (s - KEYS[i].s) / (KEYS[i + 1].s - KEYS[i].s)));
    const P = (j: number) => { const k = KEYS[Math.max(0, Math.min(n - 1, j))]; return (tall && k.tall) || k.at; };
    const Q = (j: number) => { const k = KEYS[Math.max(0, Math.min(n - 1, j))], a = P(j), l = (tall && k.tallLook) || k.look; return new THREE.Vector3(l[0] - a[0], l[1] - a[1], l[2] - a[2]).normalize(); };
    // cardinal spline with low tension: smooth, but never swings wide into a wall
    const cr = (a: number, b: number, c: number, d: number) => { const m1 = (c - a) * 0.32, m2 = (d - b) * 0.32, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c + (t3 - t2) * m2; };
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    at.set(cr(a[0], b[0], c[0], d[0]), cr(a[1], b[1], c[1], d[1]), cr(a[2], b[2], c[2], d[2]));
    // the view turns through a bend in one go: it only comes to rest where the turn changes direction, and never swings past
    const Y = (j: number) => { const q = Q(j); return Math.atan2(-q.x, -q.z); }, X = (j: number) => Math.asin(Q(j).y), wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
    const flow = (v0: number, before: number, now: number, after: number) => { const m = (p: number, q: number) => (p * q > 0 ? (2 * p * q) / (p + q) : 0), m1 = m(before, now), m2 = m(now, after), t2 = t * t, t3 = t2 * t; return v0 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * now + (t3 - t2) * m2; };
    const y = [Y(i - 1), Y(i), Y(i + 1), Y(i + 2)], x = [X(i - 1), X(i), X(i + 1), X(i + 2)], k = ease(t);
    dir.set(flow(x[1], x[1] - x[0], x[2] - x[1], x[3] - x[2]), flow(y[1], wrap(y[1] - y[0]), wrap(y[2] - y[1]), wrap(y[3] - y[2])), 0);
    if (tall) this.tallFov = (KEYS[i].tallFov ?? 74) + ((KEYS[i + 1].tallFov ?? 74) - (KEYS[i].tallFov ?? 74)) * k;
  }
  /** Used by the route check. */
  cameraAt(s: number, aspect: number) { const old = this.cam.aspect; this.cam.aspect = aspect; const a = new THREE.Vector3(), d = new THREE.Vector3(); this.sample(s, a, d); this.cam.aspect = old; return [a.x, a.y, a.z]; }
  solidAt(x: number, y: number, z: number) { return BLOCKS[get(Math.floor(x), Math.floor(y), Math.floor(z))].solid; }
  /** Jump straight to a stop (stills, tests). */
  jump(s: number) { this.pace = this.glance.x = this.glance.v = 0; this.under = false; this.s = this.want = this.dayS = s; this.title = false; this.place = -1; this.off.x = this.offX.x = this.off.tx; this.off.y = this.offY.x = this.off.ty; this.offX.v = this.offY.v = 0; }

  /** The path measured out once per screen shape: how far along each step lies (bends count extra, so they are taken slower) and its true length. */
  private track() {
    const tall = this.cam.aspect < 0.9, old = this.tracks[+tall]; if (old) return old;
    const n = 1600, ds = (STOPS - 1) / n, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), step = [0], bend = [0], len = [0], real = [0];
    this.sample(0, a, d); let yaw = d.y;
    for (let i = 1; i <= n; i++) { this.sample(i * ds, b, d); step.push(a.distanceTo(b)); bend.push(Math.abs(Math.atan2(Math.sin(d.y - yaw), Math.cos(d.y - yaw))) * 4); a.copy(b); yaw = d.y; }
    const soft = (v: number[]) => v.map((_, i) => { let s = 0, c = 0; for (let k = Math.max(1, i - 14); k <= Math.min(n, i + 14); k++) { s += v[k]; c++; } return s / c; });
    const slow = soft(soft(bend));
    for (let i = 1; i <= n; i++) { len.push(len[i - 1] + Math.max(1e-4, step[i] + slow[i])); real.push(real[i - 1] + step[i]); }
    // The same path again in even steps, with its corners rounded off. At the places themselves it is left exactly as it was.
    const stops = [...Array(STOPS).keys()].map((i) => len[Math.round(i / ds)]), m = Math.ceil(len[n] / 0.05), STEP = len[n] / m, view: number[][] = [];
    let turned = 0, last = 0;
    for (let i = 0, j = 0; i <= m; i++) {
      const at = Math.min(len[n], i * STEP); while (j < n - 1 && len[j + 1] < at) j++;
      this.sample((j + (at - len[j]) / (len[j + 1] - len[j])) * ds, a, d); turned = i ? turned + Math.atan2(Math.sin(d.y - last), Math.cos(d.y - last)) : d.y; last = d.y; view.push([a.x, a.y, a.z, d.x, turned]);
    }
    const round = (v: number[][]) => v.map((p, i) => { const r = Math.floor(Math.min(1.3, ...stops.map((q) => Math.abs(q - i * STEP) * 0.45)) / STEP); if (r < 1 || i + r > m || i < r) return p; const s = [0, 0, 0, 0, 0]; for (let k = -r; k <= r; k++) for (let q = 0; q < 5; q++) s[q] += v[i + k][q]; return s.map((x) => x / (2 * r + 1)); });
    return (this.tracks[+tall] = { n, len, real, view: round(round(view)) });
  }
  private along(s: number, v: number[], n: number) { const x = Math.max(0, Math.min(n, (s / (STOPS - 1)) * n)), i = Math.min(n - 1, Math.floor(x)); return v[i] + (v[i + 1] - v[i]) * (x - i); }

  private walk(dt: number) {
    const { n, len, real, view } = this.track(), a = this.tmp, d = this.dirV, at = this.along(this.s, len, n), gap = this.along(this.want, len, n) - at, left = Math.abs(gap);
    // One steady walking pace, however hard the visitor scrolls: ease in, walk, ease out exactly at the place.
    const top = Math.sign(gap) * Math.min(WALK, Math.sqrt(6 * left), left * 5 + 0.08), was = this.along(this.s, real, n);
    this.pace += Math.max(-5.5 * dt, Math.min(5.5 * dt, top - this.pace)); if (left < 2 && Math.abs(this.pace) > Math.abs(top) && this.pace * gap > 0) this.pace = top;
    if (left < 0.004) { this.s = this.want; this.pace = 0; }
    else {
      const to = at + (Math.abs(this.pace * dt) > left && this.pace * gap > 0 ? gap : this.pace * dt);
      let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= to) lo = m; else hi = m; }
      this.s = Math.max(0, Math.min(STOPS - 1, ((lo + Math.max(0, Math.min(1, (to - len[lo]) / (len[hi] - len[lo])))) / n) * (STOPS - 1)));
    }
    // Arrived while the visitor is still scrolling: stay here until they scroll again.
    if (left > 0.12) this.under = true; else if (this.under) { this.under = false; const now = performance.now(); if (now - this.nudged < 900) { this.held = true; this.freeAt = now + 1000; } }
    this.sample(this.s, a, d);
    if (this.s !== this.want) { const x = Math.min(view.length - 1.001, (this.along(this.s, len, n) / len[n]) * (view.length - 1)), i = Math.floor(x), f = x - i, p = view[i], q = view[i + 1], v = (k: number) => p[k] + (q[k] - p[k]) * f; a.set(v(0), v(1), v(2)); d.set(v(3), v(4), 0); }
    const moved = Math.abs(this.along(this.s, real, n) - was), pace = Math.min(1, Math.abs(this.pace) / WALK), tread = Math.floor(this.steps / 2.4); this.steps += moved; const lift = Math.sin((this.steps * Math.PI) / 2.4);
    if (Math.floor(this.steps / 2.4) !== tread && pace > 0.12) this.foot(a.x, a.y, a.z, 0.55 + pace * 0.45);
    // The walker looks straight ahead. Once in a while, on a long stretch, they glance to one side.
    if (pace > 0.6) this.glanceT += dt; if (this.glanceT > this.glanceAt && left > 9) { this.glanceT = 0; this.glanceAt = 11 + Math.random() * 8; this.side = (this.side > 0 ? -1 : 1) * (0.16 + Math.random() * 0.1); }
    const look = this.glanceT < 1.3 && left > 5 ? this.side : 0;
    ease2(this.glance, look, 0.55, dt); const o = !this.o.touch; ease2(this.swayX, o ? this.pointer.x : 0, 0.35, dt); ease2(this.swayY, o ? this.pointer.y : 0, 0.35, dt);
    this.cam.position.set(a.x, a.y + lift * lift * 0.035 * pace, a.z);
    this.cam.rotation.set(Math.min(1.2, d.x + this.swayY.x * 0.018), d.y + this.glance.x - this.swayX.x * 0.03, 0, "YXZ");
    const near = Math.round(this.s), there = Math.abs(this.s - near) < 0.13;
    if (there && near !== this.place) { this.place = near; this.o.on({ type: "place", i: near }); }
    else if (!there && this.place !== -1) { this.place = -1; this.o.on({ type: "move" }); }
  }

  /* ---------------------------------------------------------------- pointing at things */
  private pick() {
    this.cam.updateMatrixWorld();
    if (this.explore) this.ray.setFromCamera(new THREE.Vector2(0, 0), this.cam); else this.ray.setFromCamera(new THREE.Vector2(this.pointer.x, this.pointer.y), this.cam);
    const o = this.ray.ray.origin, d = this.ray.ray.direction, reach = this.explore ? 7 : 30, tree = Math.hypot(o.x - TREE.x, o.z - TREE.z) < 32 ? 48 : 0, long = Math.max(reach, tree);
    // walk through the grid to the first block hit
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z), far = 1e9, onIt = false, hit: [number, number, number] | null = null;
    const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z), dx = Math.abs(1 / d.x), dy = Math.abs(1 / d.y), dz = Math.abs(1 / d.z);
    let mx = (sx > 0 ? x + 1 - o.x : o.x - x) * dx, my = (sy > 0 ? y + 1 - o.y : o.y - y) * dy, mz = (sz > 0 ? z + 1 - o.z : o.z - z) * dz, t = 0;
    for (let i = 0; i < 150 && t < long; i++) {
      const b = BLOCKS[get(x, y, z)];
      if (tree && onTree(x, y, z)) { onIt = true; far = t; break; }
      if (i && b.name && b.shape !== "water" && b.shape !== "carpet") { if (t < reach) hit = [x, y, z]; far = t; break; }
      if (mx < my && mx < mz) { t = mx; mx += dx; x += sx; } else if (my < mz) { t = my; my += dy; y += sy; } else { t = mz; mz += dz; z += sz; }
    }
    let use = "", label = "", pic = -1;
    if (onIt) { use = "contact"; label = "Open the contact links"; }
    this.pics.forEach((p, i) => { if (!p.pic.label) return; const at = this.ray.ray.intersectBox(p.box, this.tmp), sign = p.pic.id.startsWith("link:"); if (at) { const e = at.distanceTo(o); if (e < Math.min(far + 0.3, sign || p.pic.id === "contact" ? long : reach)) { far = e; use = sign && this.explore ? "contact" : p.pic.id; label = sign && this.explore ? "Open the contact links" : p.pic.label!; pic = i; hit = null; } } });
    if (hit) { const u = this.o.uses[(hit as number[]).join(",")]; if (u) { use = u.id; label = u.label; } }
    return { hit: hit as [number, number, number] | null, use, label, pic };
  }
  private inMine([x, y, z]: [number, number, number]) { return x >= MINE.x0 && x <= MINE.x1 && z >= MINE.z0 && z <= MINE.z1 && y >= MINE.y0 && y <= MINE.y1; }
  private interact(dt: number) {
    const live = !this.paused && !this.title && (this.explore || (this.pointer.over && Math.abs(this.pace) < 0.6)), h = live ? this.pick() : null;
    this.pics.forEach((p, i) => { p.mat.uniforms.uHi.value = h?.pic === i ? 1 : 0; });
    const mine = h?.hit && !h.use && this.inMine(h.hit) && this.cam.position.distanceTo(this.tmp.set(h.hit[0] + 0.5, h.hit[1] + 0.5, h.hit[2] + 0.5)) < (this.explore ? 6 : 20);
    const label = h?.use ? h.label : mine ? "Hold to break" : "";
    if (label !== this.hover) { this.hover = label; this.o.on({ type: "hover", label }); }
    const name = h?.hit ? BLOCKS[get(...h.hit)].name : "";
    if (this.explore && name !== this.aim) { this.aim = name; this.o.on({ type: "block", name }); }
    const box = h?.hit && (this.explore || mine || h.use);
    this.outline.visible = !!box; if (box) this.outline.position.set(h.hit![0] + 0.5, h.hit![1] + 0.5, h.hit![2] + 0.5);
    this.crack!.visible = false;
    if (mine && this.pointer.down) {
      const [x, y, z] = h!.hit!, key = `${x},${y},${z}`;
      if (this.dig.key !== key) this.dig = { key, t: 0 };
      const before = Math.floor(this.dig.t * 6); this.dig.t += dt / 0.7;
      if (Math.floor(this.dig.t * 6) !== before) this.o.on({ type: "hit", name: BLOCKS[get(x, y, z)].name });
      if (this.dig.t >= 1) this.smash(x, y, z);
      else { const m = this.crack!; m.visible = true; m.position.set(x + 0.5, y + 0.5, z + 0.5); (m.material as THREE.ShaderMaterial).uniforms.uMap.value = this.cracks[Math.min(3, Math.floor(this.dig.t * 4))]; }
    }
  }
  private smash(x: number, y: number, z: number) {
    const b = BLOCKS[get(x, y, z)], c = layerColour(b.side);
    put(x, y, z, 0); relight(x, y, z); this.dig = { key: "", t: 0 };
    const cx = x >> 4, cz = z >> 4;
    this.meshChunk(cx, cz);
    if (x % 16 === 15) this.meshChunk(cx + 1, cz); if (x % 16 === 0) this.meshChunk(cx - 1, cz); if (z % 16 === 15) this.meshChunk(cx, cz + 1); if (z % 16 === 0) this.meshChunk(cx, cz - 1);
    const p = this.bits!.geometry.attributes.position as THREE.BufferAttribute; this.bitV = [];
    for (let i = 0; i < 24; i++) { p.setXYZ(i, x + 0.15 + Math.random() * 0.7, y + 0.15 + Math.random() * 0.7, z + 0.15 + Math.random() * 0.7); this.bitV.push((Math.random() - 0.5) * 3, Math.random() * 3.4, (Math.random() - 0.5) * 3); }
    p.needsUpdate = true; (this.bits!.material as THREE.PointsMaterial).color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.LinearSRGBColorSpace); this.bits!.visible = true; this.bitAge = 0;
    this.o.on({ type: "broke", name: b.name });
  }

  /* ---------------------------------------------------------------- frame */
  private animate(dt: number) {
    if (this.bitAge < 0.7) { this.bitAge += dt; const p = this.bits!.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 24; i++) { this.bitV[i * 3 + 1] -= 12 * dt; p.setXYZ(i, p.getX(i) + this.bitV[i * 3] * dt, Math.max(14.05, p.getY(i) + this.bitV[i * 3 + 1] * dt), p.getZ(i) + this.bitV[i * 3 + 2] * dt); } p.needsUpdate = true; if (this.bitAge >= 0.7) this.bits!.visible = false; }
    this.skies.forEach((c, i) => { if (i < 2) c.position.x = [-150, -120][i] + ((this.t * [0.7, 0.42][i]) % 60); });
    const end = !this.title && (this.explore ? this.cam.position.z < 42 : this.s > 7.25), M = new THREE.Matrix4(), blob = this.blobs!;
    if (end && !this.met) { this.greetAt = this.t; this.hush = 0.6; this.said.clear(); } this.met = end; this.greet += ((end ? 1 : 0) - this.greet) * Math.min(1, dt * 2.5); if (this.tag) this.tag.visible = this.cam.position.z < 60 && !this.title;
    this.mobs.forEach((m, n) => {
      const p = m.mesh.position, near = Math.abs(m.home[1] - this.cam.position.z) < 62;
      m.mesh.visible = near; if (!near) { blob.setMatrixAt(n, M.makeScale(0, 0, 0)); return; }
      let go = 0;
      if (m.roam && !m.to) { m.wait -= dt; if (m.wait < 0) { const a = Math.random() * 6.28, q = Math.random() * m.roam, x = m.home[0] + Math.cos(a) * q, z = m.home[1] + Math.sin(a) * q; let clear = Math.abs(x - 48.5) > 3.4 && heights[Math.floor(z) * W + Math.floor(x)] === 13; for (let k = 0; k <= 6 && clear; k++) clear = !this.solidAt(p.x + ((x - p.x) * k) / 6, 14.2, p.z + ((z - p.z) * k) / 6); if (clear) m.to = [x, z]; m.wait = 2 + Math.random() * 5; } }
      if (m.to) { const x = m.to[0] - p.x, z = m.to[1] - p.z, l = Math.hypot(x, z); if (l < 0.1) m.to = null; else { let da = Math.atan2(x, z) - m.mesh.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); m.mesh.rotation.y += da * Math.min(1, dt * 5); if (Math.abs(da) < 0.6) { p.x += (x / l) * dt * 0.9; p.z += (z / l) * dt * 0.9; go = 1; } } }
      m.phase += dt * 8 * go; m.go += (go - m.go) * Math.min(1, dt * 8);
      pose(m, this.t, m.go, m.wave ? Math.max(0, Math.min(1, this.greet * 1.8 - (m.own / 6.28) * 0.8)) : 0);
      this.lightOf(m.mat, p.x, m.y + 1, p.z);
      const w = m.k.wide * 1.25; blob.setMatrixAt(n, M.makeScale(w, 1, w).setPosition(p.x, 14.03, p.z));
    });
    blob.instanceMatrix.needsUpdate = true; blob.visible = !this.rich;
    const c = this.cam.position, sky = lightAt(Math.floor(c.x), Math.floor(c.y), Math.floor(c.z)) >> 4;
    this.u.uCam.value.copy(c); this.u.uSnow.value = THREE.MathUtils.smoothstep(38 - c.z, 0, 10); this.u.uOut.value += ((sky > 12 && !this.title ? 1 : 0) - this.u.uOut.value) * Math.min(1, dt * 3);
    this.far.forEach((f) => { f.visible = c.z < 125; });
  }
  private daylight(dt: number) {
    const s = this.timeMode === "day" ? 0 : this.timeMode === "night" ? 8 : this.title ? 6.7 : this.explore ? this.dayS : this.s;
    this.dayS += (s - this.dayS) * Math.min(1, dt * 2.5);
    let i = 0; while (i < TIMES.length - 2 && this.dayS > TIMES[i + 1].s) i++;
    const a = TIMES[i], b = TIMES[i + 1], k = Math.max(0, Math.min(1, (this.dayS - a.s) / (b.s - a.s))), u = this.u;
    u.uDay.value = a.day + (b.day - a.day) * k; u.uSky.value.lerpVectors(a.sky, b.sky, k); u.uSunCol.value.lerpVectors(a.sun, b.sun, k); u.uFog.value.lerpVectors(a.fog, b.fog, k); u.uTop.value.lerpVectors(a.top, b.top, k); u.uMid.value.lerpVectors(a.mid, b.mid, k); u.uGlow.value.lerpVectors(a.glow, b.glow, k); u.uNight.value = a.night + (b.night - a.night) * k;
    u.uDisc.value.lerpVectors(a.disc, b.disc, ease(k)).normalize(); if (this.rich) u.uLight.value.lerpVectors(a.light, b.light, ease(k)).normalize(); else u.uLight.value.copy(SUN);
  }
  frame(now: number) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)); this.last = now;
    if (!this.paused) this.t += dt;
    this.u.uTime.value = this.t; this.u.uHand.value += (this.hand - this.u.uHand.value) * Math.min(1, dt * 6);
    if (this.title) { const a = this.t * 0.045; this.cam.position.set(53, 26, 55); this.cam.rotation.set(0.02, 0.42 + Math.sin(a) * 0.3, 0, "YXZ"); }
    else if (this.explore) { if (!this.paused) this.walkAbout(dt); } else this.walk(dt);
    this.daylight(dt); this.animate(this.paused ? 0 : dt); this.calls(dt);
    const o = this.off; ease2(this.offX, o.tx, 0.6, dt); ease2(this.offY, o.ty, 0.6, dt); o.x = this.offX.x; o.y = this.offY.x;
    const w = this.cam.aspect * 1000;
    this.cam.fov = this.explore ? this.fov : this.cam.aspect < 0.9 ? (this.title ? 74 : this.tallFov) : 62;
    if (Math.abs(o.x) + Math.abs(o.y) > 0.001) this.cam.setViewOffset(w, 1000, (o.x * w) / 2, (o.y * 1000) / 2, w, 1000); else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
    this.interact(dt);
    if (++this.frames % 20 === 1 && !this.title) this.loadNear();
    if (this.frames % 6 === 1) this.cull();
    this.cam.updateMatrixWorld(); this.u.uPx.value = this.r.domElement.height / 2;
    if (this.rich) { const turn = this.frames % 4; if (turn === 1 || !this.u.uShadow.value) this.shade(); if (turn % 2 === 0 || !this.mirrorRT) this.mirror(); }
    this.r.render(this.scene, this.cam);
  }
  /** Draws the scene from the sun (or moon) into a depth picture: what the light can't reach is in shadow. */
  private shade() {
    if (!this.shadowRT) { const d = new THREE.DepthTexture(SHADOW, SHADOW, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.magFilter = d.minFilter = THREE.LinearFilter; this.shadowRT = new THREE.WebGLRenderTarget(SHADOW, SHADOW, { depthTexture: d, generateMipmaps: false }); }
    const c = this.sunCam, u = this.u, dir = this.cam.getWorldDirection(new THREE.Vector3()), at = this.tmp.copy(this.cam.position); at.x += dir.x * 24; at.z += dir.z * 24; at.y = 16;
    c.position.copy(u.uLight.value); c.up.set(0, 1, 0); c.lookAt(0, 0, 0); c.updateMatrixWorld();
    // move in whole steps of the shadow picture, so edges don't crawl while walking
    const q = at.clone().applyMatrix4(c.matrixWorldInverse), step = (REACH * 2) / SHADOW; q.x = Math.round(q.x / step) * step; q.y = Math.round(q.y / step) * step;
    c.position.copy(q.applyMatrix4(c.matrixWorld)).addScaledVector(u.uLight.value, 130); c.layers.set(1); c.updateMatrixWorld(); c.updateProjectionMatrix();
    u.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const swap = (deep: boolean) => this.chunks.forEach((ms) => ms.forEach((m) => { const k = m.renderOrder; if (k < 2) m.material = (deep ? this.depth : this.mats)[k ? "cut" : "solid"]; }));
    u.uShadow.value = null; swap(true); this.r.setRenderTarget(this.shadowRT); this.r.render(this.scene, c); this.r.setRenderTarget(null); swap(false); u.uShadow.value = this.shadowRT.depthTexture;
  }
  /** Near the lake the scene is drawn once more, upside down and at half size, for the reflection. */
  private mirror() {
    const u = this.u, on = !this.title && this.cam.position.z < 50; u.uMirrorOn.value = on ? 1 : 0; if (!on) return;
    if (!this.mirrorRT) { this.mirrorRT = new THREE.WebGLRenderTarget(Math.round(this.r.domElement.width / 2), Math.round(this.r.domElement.height / 2), { generateMipmaps: false }); }
    const c = this.mirrorCam, m = this.cam, e = c.projectionMatrix.elements, d = m.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion);
    c.position.set(m.position.x, 2 * LAKE - m.position.y, m.position.z); c.up.set(-up.x, up.y, -up.z); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.updateMatrixWorld();
    c.projectionMatrix.copy(m.projectionMatrix); e[8] *= -1; e[12] *= -1;
    u.uMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // tilt the near plane onto the water, so nothing below the surface shows in the mirror
    const n = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAKE - 0.02).applyMatrix4(c.matrixWorldInverse), clip = new THREE.Vector4(n.normal.x, n.normal.y, n.normal.z, n.constant);
    const q = new THREE.Vector4((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const seen = this.waters.map((w) => w.visible); this.waters.forEach((w) => { w.visible = false; }); if (this.tag) this.tag.visible = false; const px = u.uPx.value; u.uPx.value = px / 2; u.uMirror.value = null;
    this.r.setRenderTarget(this.mirrorRT); this.r.render(this.scene, c); this.r.setRenderTarget(null);
    this.waters.forEach((w, i) => { w.visible = seen[i]; }); if (this.tag) this.tag.visible = true; u.uPx.value = px; u.uMirror.value = this.mirrorRT.texture;
  }
  /** Chunks past the fog are not drawn at all. */
  private cull() {
    const p = this.cam.position, far = this.u.uFar.value + 14;
    this.chunks.forEach((ms) => ms.forEach((m) => { m.visible = Math.hypot(m.position.x + 8 - p.x, m.position.z + 8 - p.z) < far; }));
  }
  private loop = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) { this.last = now; return; }
    const gap = now - this.last;
    if (this.watch && this.detail < 0.65 && this.frames > 30 && gap < 400) { this.slow += gap > 26 ? 1 : -0.6; this.slow = Math.max(0, this.slow); if (this.slow > 50) { this.watch = false; this.o.on({ type: "slow" }); } }
    // late frames: draw a little less sharply before giving up any effects
    if (this.frames > 30 && gap < 400) { this.quick += ((gap < 11 ? 1 : 0) - this.quick) * 0.03; this.late = Math.max(0, this.late + (gap > (this.quick > 0.5 ? 14 : 21) ? 1 : -0.12)); if (this.late > 12 && this.detail > (gap > 21 ? 0.65 : 0.8)) { this.late = 0; this.detail -= 0.13; this.resize(); } }
    this.frame(now);
  };
  info() { const i = this.r.info, gl = this.r.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, gpu: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : "", place: NAMES[Math.round(this.s)], s: this.s, rich: this.rich, far: this.u.uFar.value }; }
  dispose() {
    if (this.dead) return;
    this.dead = true; this.stop();
    document.removeEventListener("pointerlockchange", this.lockChange); document.removeEventListener("mousemove", this.look);
    window.removeEventListener("keydown", this.key); window.removeEventListener("keyup", this.key); window.removeEventListener("blur", this.blur);
    if (document.pointerLockElement === this.o.canvas) document.exitPointerLock();
    // wait for a shader compile that is still running, then free everything
    this.compiling.then(() => this.free());
  }
  private free() {
    this.scene.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose(); const k = m.material as THREE.ShaderMaterial | undefined; if (k && "dispose" in k) { (k.uniforms?.uMap?.value as THREE.Texture | undefined)?.dispose?.(); k.dispose(); } });
    this.cracks.forEach((t) => t.dispose()); this.u.uTex.value?.dispose(); this.zoo?.skin.dispose(); (this.tag?.material.map as THREE.Texture | null)?.dispose(); this.shadowRT?.depthTexture?.dispose(); this.shadowRT?.dispose(); this.mirrorRT?.dispose(); if (this.depth) { this.depth.solid.dispose(); this.depth.cut.dispose(); }
    this.o.canvas.removeEventListener("webglcontextlost", this.lost);
    this.r.dispose(); this.r.forceContextLoss();
  }
}
