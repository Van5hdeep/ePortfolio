"use client";
/* eslint-disable react-hooks/immutability, react-hooks/purity -- R3F idiom: per-frame uniform mutation, deliberately outside React state. */
import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { nameU } from "@/lib/hero";
import type { HeroState, PulseShared } from "./HeroScene";

// Layers 3 + 4 of the ambient light field: cursor light and signal pulse. They only ADD light on top of the
// CSS dot grid (same 28px grid, dot centred in each cell, fixed to the viewport), so nothing doubles.
const VERT = /* glsl */ `
  void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const FRAG = /* glsl */ `
  uniform vec2 uRes, uMouse, uPulseOrigin;
  uniform float uDpr, uTime, uIntensity, uMouseOn, uPulseStart;
  void main() {
    vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr; // CSS px from the viewport's top-left
    vec2 cell = mod(css, 28.0) - 14.0;
    float dotMask = 1.0 - smoothstep(1.1, 2.0, length(cell));          // radius ~1.6px
    vec2 centre = css - cell;
    float cursor = smoothstep(220.0, 0.0, distance(centre, uMouse)) * uMouseOn;
    float age = uTime - uPulseStart;
    float ring = exp(-pow((distance(centre, uPulseOrigin) - age * 650.0) / 55.0, 2.0)) * clamp(1.0 - age / 2.5, 0.0, 1.0) * step(0.0, age);
    float light = dotMask * (cursor * 0.20 + ring * 0.30);
    gl_FragColor = vec4(0.62, 0.85, 1.0, light * uIntensity);
  }
`;

export default function HeroLight({ g, pulse }: { g: React.RefObject<HeroState>; pulse: PulseShared }) {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const S = useMemo(() => ({ mouse: new THREE.Vector2(-1e5, -1e5), timer: 10 + Math.random() * 2, buf: new THREE.Vector2() }), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uTime: { value: 0 }, uIntensity: { value: 0 },
          uMouse: { value: new THREE.Vector2(-1e5, -1e5) }, uMouseOn: { value: 0 },
          uPulseOrigin: pulse.uPulseOrigin, uPulseStart: pulse.uPulseStart,
        },
      }),
    [pulse],
  );
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  useFrame(({ clock }, dt0) => {
    const dt = Math.min(dt0, 0.1);
    const u = material.uniforms;
    const st = g.current;
    const W = size.width, H = size.height;
    gl.getDrawingBufferSize(S.buf);
    u.uRes.value.copy(S.buf);
    u.uDpr.value = gl.getPixelRatio();
    u.uTime.value = clock.elapsedTime;
    const scroll = Math.min(Math.max(window.scrollY / (H * 0.85), 0), 1);
    u.uIntensity.value = nameU.uReveal.value * (1 - scroll);

    // cursor light: lagged, desktop only (touch gets tap pulses instead)
    const hasMouse = st.pointer.inside && !st.pointer.touch;
    if (hasMouse) {
      if (S.mouse.x < -1e4) S.mouse.set(st.pointer.cx, st.pointer.cy);
      else {
        const k = 1 - Math.exp(-dt * 6);
        S.mouse.x += (st.pointer.cx - S.mouse.x) * k;
        S.mouse.y += (st.pointer.cy - S.mouse.y) * k;
      }
    }
    u.uMouse.value.copy(S.mouse);
    u.uMouseOn.value += ((hasMouse ? 1 : 0) - u.uMouseOn.value) * (1 - Math.exp(-dt * 6));
    if (!hasMouse && u.uMouseOn.value < 0.01) S.mouse.set(-1e5, -1e5);

    // signal pulses: requests (tap, tagline finished forming) and a random one every 10-12 s
    const fire = (cx: number, cy: number) => {
      const r = st.sectionEl?.getBoundingClientRect();
      if (!r) return;
      pulse.uPulseOrigin.value.set(cx, cy);
      pulse.uPulseLocal.value.set(cx - r.left - W / 2, H / 2 - (cy - r.top)); // same pulse in the name's world space
      pulse.uPulseStart.value = clock.elapsedTime;
    };
    const req = st.pulseReq.shift();
    if (req) fire(req.cx, req.cy);
    if (nameU.uReveal.value >= 1) {
      S.timer -= dt;
      if (S.timer <= 0) {
        S.timer = 10 + Math.random() * 2;
        const r = st.sectionEl?.getBoundingClientRect();
        if (r) fire(r.left + Math.random() * r.width, r.top + Math.random() * r.height);
      }
    }
  });

  return (
    <mesh geometry={geometry} material={material} position={[0, 0, -10]} scale={[size.width, size.height, 1]} frustumCulled={false} renderOrder={-1} />
  );
}
