"use client";
/* eslint-disable react-hooks/immutability, react-hooks/purity -- R3F idiom: per-frame uniform/position mutation and one-time random buffers, deliberately outside React state. */
import { Suspense, useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera, View } from "@react-three/drei";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { introReady } from "@/lib/intro";
import { getQuality, useQuality } from "@/lib/quality";
import { site } from "@/content/site";
import HeroLight from "./HeroLight";
import NamePixels from "./NamePixels";

export type HeroState = {
  pointer: { x: number; y: number; inside: boolean; cx: number; cy: number; touch: boolean }; // x/y: view-local px; cx/cy: viewport px
  fontFamily: string;
  slotEl: HTMLElement | null; // the tagline slot the particles form inside
  sectionEl: HTMLElement | null; // hero section (= the view rect)
  h1El: HTMLElement | null; // the transparent hero name (layout source for the pixel name)
  langEl: HTMLElement | null; // quiet language label above the name
  pulseReq: { cx: number; cy: number }[]; // background pulse requests (viewport px)
};
export type PulseShared = {
  uPulseOrigin: { value: THREE.Vector2 }; // viewport css px
  uPulseLocal: { value: THREE.Vector2 }; // same point in the hero view's world px
  uPulseStart: { value: number };
};

const VERT = /* glsl */ `
  attribute vec2 aTarget;
  attribute vec3 aSeed;
  uniform float uTime, uForm, uScroll, uScale, uPx, uSize, uRepel;
  uniform vec2 uCenter, uMouse, uView;
  varying float vAlpha;
  varying float vMix;
  void main() {
    vec2 p = aTarget * uScale + uCenter;
    p += vec2(sin(uTime * 0.7 + aSeed.x * 6.283), cos(uTime * 0.6 + aSeed.y * 6.283)) * 1.4;

    // form: scattered dust -> monogram, staggered per particle
    float f = smoothstep(aSeed.z * 0.55, aSeed.z * 0.55 + 0.45, uForm);
    f = 1.0 - pow(1.0 - f, 3.0);
    vec2 scatter = (aSeed.xy - 0.5) * uView * 1.3;
    p = mix(scatter, p, f);

    // cursor repel
    vec2 d = p - uMouse;
    float r = length(d);
    float push = smoothstep(uRepel, 0.0, r);
    p += (d / max(r, 0.001)) * push * push * uRepel * 0.55;

    // scroll dissolve: noise drift + fade
    float s = uScroll;
    vec2 drift = vec2(sin(aSeed.x * 40.0 + uTime * 0.3), cos(aSeed.y * 40.0 + uTime * 0.25));
    p += (drift * 120.0 + (aSeed.xy - 0.5) * 520.0) * s * s + vec2(0.0, 260.0 * s * aSeed.z);

    vAlpha = f * (1.0 - s) * (0.55 + 0.45 * aSeed.z);
    vMix = aSeed.z;
    gl_PointSize = uSize * (0.6 + aSeed.z * 0.9) * uPx * (1.0 + push * 0.6);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }
`;
const FRAG = /* glsl */ `
  varying float vAlpha;
  varying float vMix;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d) * vAlpha;
    if (a < 0.01) discard;
    vec3 c = mix(vec3(0.93), vec3(0.62, 0.85, 1.0), vMix);
    gl_FragColor = vec4(c, a);
  }
`;

const MAX = 12000;

/** Sample the tagline into slot-sized pixel space (origin = slot centre, y up). Centred, tracked out to fill the slot. */
async function sampleTagline(text: string, family: string, w: number, h: number, mobile: boolean, count: number) {
  try { await document.fonts.load(`500 100px ${family}`); } catch {}
  const cw = Math.max(Math.round(w), 8), ch = Math.max(Math.round(h), 8);
  const c = document.createElement("canvas");
  c.width = cw; c.height = ch;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const lines = mobile ? text.split(".").map((p, i, arr) => (i < arr.length - 1 ? p + "." : p)) : [text];
  const fs = (ch * 0.8) / lines.length;
  x.font = `500 ${fs}px ${family}`;
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff";
  lines.forEach((l, i) => {
    x.letterSpacing = "0px";
    const base = x.measureText(l).width;
    const spacing = Math.min(Math.max((cw - base) / Math.max(l.length - 1, 1), 0), fs * 0.3);
    x.letterSpacing = spacing + "px";
    x.fillText(l, cw / 2 + spacing / 2, (i + 0.5) * (ch / lines.length));
  });
  const data = x.getImageData(0, 0, cw, ch).data;
  const pts: number[] = [];
  for (let j = 0; j < ch; j++)
    for (let i = 0; i < cw; i++)
      if (data[(j * cw + i) * 4 + 3] > 128) pts.push(i - cw / 2, ch / 2 - j);
  const n = Math.max(pts.length / 2, 1);
  const out = new Float32Array(count * 2);
  // shuffle-pick so any prefix (drawRange) still covers the whole shape evenly
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const k = (Math.random() * (i + 1)) | 0; [order[i], order[k]] = [order[k], order[i]]; }
  for (let i = 0; i < count; i++) {
    const sI = order[i % n];
    const jitter = i >= n ? 1.2 : 0;
    out[i * 2] = (pts[sI * 2] ?? 0) + (Math.random() - 0.5) * jitter;
    out[i * 2 + 1] = (pts[sI * 2 + 1] ?? 0) + (Math.random() - 0.5) * jitter;
  }
  return out;
}

function Particles({ g, mobile }: { g: React.RefObject<HeroState>; mobile: boolean }) {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const q = useQuality();
  const count = mobile ? 3000 : MAX;
  const slot = useMemo(() => ({ x: 0, y: 0, w: 1, h: 1 }), []);

  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("aTarget", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    geometry.setDrawRange(0, 0);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uForm: { value: 0 }, uScroll: { value: 0 }, uScale: { value: 1 }, uPx: { value: 1 },
        uSize: { value: mobile ? 2.3 : 1.9 }, uRepel: { value: 90 }, uCenter: { value: new THREE.Vector2() },
        uMouse: { value: new THREE.Vector2(-1e5, -1e5) }, uView: { value: new THREE.Vector2(1, 1) },
      },
    });
    return { geometry, material };
  }, [count, mobile]);

  // Measure the slot with a ResizeObserver (never per frame); re-sample the tagline when its size changes.
  useEffect(() => {
    const st = g.current;
    const slotEl = st.slotEl, secEl = st.sectionEl;
    if (!slotEl || !secEl) return;
    let dead = false;
    let seq = 0;
    let lastW = 0, lastH = 0;
    let formed = false;

    const measure = () => {
      const sr = slotEl.getBoundingClientRect();
      const vr = secEl.getBoundingClientRect();
      slot.x = sr.left - vr.left; slot.y = sr.top - vr.top; slot.w = sr.width; slot.h = sr.height;
      if (Math.abs(sr.width - lastW) < 1 && Math.abs(sr.height - lastH) < 1) return;
      lastW = sr.width; lastH = sr.height;
      const my = ++seq;
      sampleTagline(site.tagline, st.fontFamily, sr.width, sr.height, mobile, count).then((pos) => {
        if (dead || my !== seq) return;
        (geometry.getAttribute("aTarget") as THREE.BufferAttribute).set(pos);
        geometry.getAttribute("aTarget").needsUpdate = true;
        geometry.setDrawRange(0, Math.floor(count * getQuality().particleScale));
        if (!formed) {
          formed = true;
          introReady.then(() => {
            if (dead) return;
            gsap.to(material.uniforms.uForm, {
              value: 1, duration: 2.2, ease: "power2.inOut",
              // one background pulse from the tagline centre the moment it finishes forming
              onComplete: () => { const r = st.slotEl?.getBoundingClientRect(); if (r) st.pulseReq.push({ cx: r.left + r.width / 2, cy: r.top + r.height / 2 }); },
            });
          });
        }
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(slotEl);
    ro.observe(secEl);
    measure();
    return () => { dead = true; ro.disconnect(); gsap.killTweensOf(material.uniforms.uForm); };
  }, [g, slot, geometry, material, count, mobile]);

  useEffect(() => {
    geometry.setDrawRange(0, Math.floor(count * q.particleScale));
  }, [q.particleScale, count, geometry]);

  const mouse = useMemo(() => new THREE.Vector2(-1e5, -1e5), []);

  useFrame(({ clock }, dt) => {
    const u = material.uniforms;
    const W = size.width, H = size.height;
    u.uTime.value = clock.elapsedTime;
    u.uPx.value = gl.getPixelRatio();
    u.uView.value.set(W, H);
    u.uScale.value = 1;
    u.uCenter.value.set(slot.x + slot.w / 2 - W / 2, H / 2 - (slot.y + slot.h / 2));
    u.uRepel.value = Math.max(50, slot.h * 0.9);
    const st = g.current;
    if (!st.pointer.inside) mouse.set(-1e5, -1e5);
    else {
      const tx = st.pointer.x - W / 2;
      const ty = H / 2 - st.pointer.y;
      if (mouse.x < -1e4) mouse.set(tx, ty);
      else {
        const k = 1 - Math.exp(-dt * 12);
        mouse.x += (tx - mouse.x) * k;
        mouse.y += (ty - mouse.y) * k;
      }
    }
    u.uMouse.value.copy(mouse);
    u.uScroll.value = Math.min(Math.max(window.scrollY / (H * 0.85), 0), 1);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />;
}

export default function HeroScene({ g, mobile }: { g: React.RefObject<HeroState>; mobile: boolean }) {
  // Pulse state shared by the background light and the name pixels.
  const pulse = useMemo<PulseShared>(
    () => ({ uPulseOrigin: { value: new THREE.Vector2(-1e5, -1e5) }, uPulseLocal: { value: new THREE.Vector2(-1e5, -1e5) }, uPulseStart: { value: -100 } }),
    [],
  );
  return (
    <View className="absolute inset-0">
      <OrthographicCamera makeDefault position={[0, 0, 100]} near={0.1} far={1000} />
      <Suspense fallback={null}>
        <HeroLight g={g} pulse={pulse} />
        <NamePixels g={g} mobile={mobile} pulse={pulse} />
        <Particles g={g} mobile={mobile} />
      </Suspense>
    </View>
  );
}
