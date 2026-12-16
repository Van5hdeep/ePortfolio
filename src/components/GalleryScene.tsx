"use client";
/* eslint-disable react-hooks/immutability -- R3F idiom: per-frame uniform/position mutation and one-time random buffers, deliberately outside React state. */
import { Suspense, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera, View, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { galleryIndex, projects } from "@/content/projects";

const COVERS = projects.map((p) => p.cover);
useTexture.preload(COVERS);

export type GalleryState = {
  // written by DOM handlers
  pointer: { x: number; y: number; inside: boolean }; // px relative to view top-left
  target: { x: number; y: number }; // world units (y up)
  dragging: boolean;
  // written by the scene
  hover: { idx: number; cx: number; cy: number; w: number; h: number; vw: number; vh: number } | null;
  speed: number;
};

const VERT = /* glsl */ `
  uniform vec2 uVel;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    vec2 v = clamp(uVel, vec2(-70.0), vec2(70.0));
    float s = 3.14159265;
    p.y += sin(uv.x * s) * v.x * 0.55;
    p.x += sin(uv.y * s) * v.y * 0.55;
    p.xy *= 1.0 - min(length(v) * 0.0016, 0.08);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHover;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(uMap, vUv).rgb;
    float edge = smoothstep(0.0, 0.02, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
    float b = mix(0.62, 1.08, uHover);
    c *= b;
    c = mix(vec3(0.22), c, edge); // thin hairline border
    gl_FragColor = vec4(c, 1.0);
  }
`;

const mod = (n: number, m: number) => ((n % m) + m) % m;

function Cards({ g }: { g: React.RefObject<GalleryState> }) {
  const size = useThree((s) => s.size);
  const textures = useTexture(COVERS);
  const W = size.width;
  const H = size.height;
  const mobile = W < 768;
  const cw = mobile ? Math.min(250, W * 0.7) : Math.min(400, W * 0.3);
  const ch = cw / 1.6;
  const gap = mobile ? 24 : 44;
  const cellW = cw + gap;
  const cellH = ch + gap;
  const cols = Math.ceil(W / cellW) + 3;
  const rows = Math.ceil(H / cellH) + 3;
  const count = cols * rows;

  const { geo, mats } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(cw, ch, 24, 16);
    const mats = Array.from({ length: count }, () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { uMap: { value: textures[0] }, uVel: { value: new THREE.Vector2() }, uHover: { value: 0 } },
      }),
    );
    return { geo, mats };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cw, ch, count]);

  useMemo(() => {
    textures.forEach((t) => {
      t.anisotropy = 4;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
    });
  }, [textures]);

  const refs = useMemo(() => Array.from({ length: count }, () => ({ idx: -1 })), [count]);
  const meshes = useMemo(() => new Array<THREE.Mesh | null>(count).fill(null), [count]);
  const pos = useMemo(() => ({ x: 0, y: 0, vx: 0, vy: 0 }), []);

  useFrame((_, dt) => {
    const st = g.current;
    const k = 1 - Math.exp(-dt * 9);
    const px = pos.x, py = pos.y;
    pos.x += (st.target.x - pos.x) * k;
    pos.y += (st.target.y - pos.y) * k;
    // velocity in px per 60fps-frame
    const f = Math.min(dt, 0.05) * 60 || 1;
    pos.vx += ((pos.x - px) / f - pos.vx) * 0.35;
    pos.vy += ((pos.y - py) / f - pos.vy) * 0.35;
    st.speed = Math.hypot(pos.vx, pos.vy);

    const si = -Math.ceil(pos.x / cellW) - Math.floor(cols / 2);
    const sj = -Math.ceil(pos.y / cellH) - Math.floor(rows / 2);
    const wx = st.pointer.x - W / 2;
    const wy = H / 2 - st.pointer.y;
    let hover: GalleryState["hover"] = null;

    for (let b = 0; b < rows; b++) {
      for (let a = 0; a < cols; a++) {
        const n = b * cols + a;
        const m = meshes[n];
        if (!m) continue;
        const i = si + a;
        const j = sj + b;
        const x = i * cellW + pos.x;
        const y = j * cellH + pos.y + (mod(i, 3) - 1) * cellH * 0.28;
        m.position.set(x, y, 0);
        const idx = galleryIndex(i, j);
        if (refs[n].idx !== idx) {
          refs[n].idx = idx;
          mats[n].uniforms.uMap.value = textures[idx];
        }
        const isHover = st.pointer.inside && !st.dragging && Math.abs(wx - x) < cw / 2 && Math.abs(wy - y) < ch / 2;
        if (isHover) hover = { idx, cx: x, cy: y, w: cw, h: ch, vw: W, vh: H };
        const u = mats[n].uniforms;
        u.uHover.value += ((isHover ? 1 : 0) - u.uHover.value) * (1 - Math.exp(-dt * 10));
        u.uVel.value.set(pos.vx, pos.vy);
      }
    }
    st.hover = hover;
  });

  return (
    <group>
      {mats.map((mat, n) => (
        <mesh key={n} ref={(el) => { meshes[n] = el; }} geometry={geo} material={mat} frustumCulled={false} />
      ))}
    </group>
  );
}

export default function GalleryScene({ g }: { g: React.RefObject<GalleryState> }) {
  return (
    <View className="absolute inset-0">
      <OrthographicCamera makeDefault position={[0, 0, 100]} near={0.1} far={1000} />
      <Suspense fallback={null}>
        <Cards g={g} />
      </Suspense>
    </View>
  );
}
