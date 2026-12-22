"use client";
/* eslint-disable react-hooks/immutability, react-hooks/purity -- R3F idiom: per-frame uniform/attribute mutation, deliberately outside React state. */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { introReady } from "@/lib/intro";
import { markSceneReady, nameU } from "@/lib/hero";
import { site } from "@/content/site";
import { loadScriptFont, measureName, samplePixels, type NameLayout } from "@/lib/namePixels";
import type { HeroState, PulseShared } from "./HeroScene";

/** Name cycle timings in seconds. Tune here. */
const NAME_CYCLE = { englishHold: 11, otherHold: 3.5, morph: 1.6 };

const VERT = /* glsl */ `
  attribute vec2 aFrom;
  attribute vec2 aTo;
  attribute vec2 aOn;
  attribute vec3 aSeed;
  uniform float uTime, uMorph, uForm, uAppear, uHover, uPx, uStep, uScroll, uSweep, uPulseStart, uBoxH;
  uniform vec2 uCenter, uMouse, uView, uBoxX, uOrigin, uPulseLocal;
  varying float vB, vTint, vInfl;

  float easeIO(float t) { return t < 0.5 ? 2.0 * t * t : 1.0 - pow(-2.0 * t + 2.0, 2.0) / 2.0; }

  void main() {
    // morph between two names: left-to-right stagger, slight arc, bright while moving
    float dx = clamp((aFrom.x - uBoxX.x) / uBoxX.y, 0.0, 1.0);
    float local = clamp((uMorph - dx * 0.31) / 0.69, 0.0, 1.0);
    float e = easeIO(local);
    vec2 rel = mix(aFrom, aTo, e);
    float mv = sin(3.14159265 * local);
    rel.y += mv * (10.0 + 10.0 * aSeed.x);
    float on = mix(aOn.x, aOn.y, e);

    vec2 p = uCenter + rel;

    // intro formation: scattered -> name, staggered per pixel
    float f = smoothstep(aSeed.z * 0.55, aSeed.z * 0.55 + 0.45, uForm);
    f = easeIO(f);
    vec2 scatter = (aSeed.xy - 0.5) * uView * 1.2;
    p = mix(scatter, p, f);

    // hover: shine, scale up, lift and a gentle bob near the cursor
    float infl = smoothstep(110.0, 0.0, length(p - uMouse)) * uHover;
    p.y += infl * (6.0 + 2.0 * sin(uTime * 2.0 + aSeed.y * 6.2832));

    // always-on twinkle: each pixel dips for a moment at its own rhythm
    float sp = 0.3 + 0.9 * fract(aSeed.x * 7.13);
    float s = sin(uTime * sp * 6.2832 + aSeed.y * 6.2832);
    float flick = 1.0 - 0.75 * smoothstep(0.93, 0.97, s);
    float base = 0.55 + 0.35 * fract(aSeed.z * 5.37);

    // diagonal shine sweep
    float q = (rel.x - uBoxX.x - rel.y * 0.5) / (uBoxX.y + 0.5 * uBoxH);
    float sweepPos = mix(-0.25, 1.25, uSweep);
    float sweep = smoothstep(0.12, 0.0, abs(q - sweepPos)) * step(0.001, uSweep) * (1.0 - step(0.999, uSweep));

    // background signal pulse brightens pixels as its ring passes
    float age = uTime - uPulseStart;
    float ring = exp(-pow((distance(p, uPulseLocal) - age * 650.0) / 55.0, 2.0)) * clamp(1.0 - age / 2.5, 0.0, 1.0) * step(0.0, age);

    float b = base * flick * on * uAppear * (1.0 - uScroll);
    b += (sweep * 0.6 + ring * 0.5) * on * uAppear;
    b = mix(b, 1.0, infl * on);
    vB = b;
    vTint = clamp(infl + sweep * 0.7 + ring * 0.8 + mv, 0.0, 1.0);
    vInfl = infl;

    float size = uStep * 0.75 * (1.0 + 0.5 * infl) * 2.0; // sprite is 2x the pixel so the halo has room
    gl_PointSize = max(size * uPx, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  varying float vB, vTint, vInfl;
  void main() {
    vec2 uv = (gl_PointCoord - 0.5) * 2.0; // -1..1 over the sprite
    float h = 0.5;                          // the pixel itself fills half of the sprite
    float r = 0.3 * h;                      // soft rounded square
    vec2 q = abs(uv) - vec2(h - r);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    float core = 1.0 - smoothstep(-0.03, 0.03, d);
    float halo = exp(-max(d, 0.0) * 9.0) * (0.25 + 0.5 * vInfl) * (1.0 - core);
    vec3 col = mix(vec3(0.93), vec3(0.62, 0.85, 1.0), vTint);
    float a = (core + halo) * vB;
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
  }
`;

type Pool = {
  cap: number;
  size: number; // points in use (max pixel count over sampled names)
  curPos: Float32Array;
  curOn: Uint8Array;
};

export default function NamePixels({ g, mobile, pulse }: { g: React.RefObject<HeroState>; mobile: boolean; pulse: PulseShared }) {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const CAP = mobile ? 3500 : 6000;
  const scripts = site.nameScripts;

  const S = useMemo(
    () => ({
      layout: null as NameLayout | null,
      families: new Map<string, string>(), // script id -> css family
      lists: new Map<string, Float32Array>(),
      pool: { cap: CAP, size: 0, curPos: new Float32Array(CAP * 2), curOn: new Uint8Array(CAP) } as Pool,
      current: 0, // index into scripts
      hold: 0,
      morphing: false,
      active: false,
      tween: null as gsap.core.Tween | null,
      hover: 0,
      hoverTarget: 0,
      mouse: new THREE.Vector2(-1e5, -1e5),
      seq: 0,
    }),
    [CAP],
  );

  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const mk = (n: number) => new THREE.BufferAttribute(new Float32Array(CAP * n), n);
    geometry.setAttribute("position", mk(3));
    geometry.setAttribute("aFrom", mk(2));
    geometry.setAttribute("aTo", mk(2));
    geometry.setAttribute("aOn", mk(2));
    const seed = mk(3);
    for (let i = 0; i < seed.array.length; i++) (seed.array as Float32Array)[i] = Math.random();
    geometry.setAttribute("aSeed", seed);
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
        uTime: { value: 0 }, uMorph: { value: 0 }, uHover: { value: 0 }, uPx: { value: 1 }, uStep: { value: 5 },
        uScroll: { value: 0 }, uBoxH: { value: 100 },
        uCenter: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(-1e5, -1e5) },
        uView: { value: new THREE.Vector2(1, 1) }, uBoxX: { value: new THREE.Vector2(-100, 200) }, uOrigin: { value: new THREE.Vector2() },
        // shared with the DOM intro and the background light:
        uForm: nameU.uForm, uAppear: nameU.uAppear, uSweep: nameU.uSweep,
        uPulseStart: pulse.uPulseStart, uPulseLocal: pulse.uPulseLocal,
      },
    });
    return { geometry, material };
  }, [CAP, pulse]);

  useEffect(() => {
    const st = g.current;
    const h1 = st.h1El, sec = st.sectionEl;
    if (!h1 || !sec) return;
    let dead = false;
    const u = material.uniforms;
    const attr = (n: string) => geometry.getAttribute(n) as THREE.BufferAttribute;
    const P = S.pool;

    const showLabel = (text: string, instant = false) => {
      const el = st.langEl;
      if (!el) return;
      if (instant) { el.textContent = text; return; }
      gsap.killTweensOf(el);
      gsap.to(el, { opacity: 0, duration: 0.2, onComplete: () => { el.textContent = text; gsap.to(el, { opacity: 1, duration: 0.35 }); } });
    };

    const growPool = (n: number) => {
      if (n > P.size) { P.size = Math.min(n, P.cap); geometry.setDrawRange(0, P.size); }
    };

    /** Place a name instantly (first show, resize). */
    const setInstant = (list: Float32Array) => {
      const n = list.length / 2;
      growPool(n);
      const from = attr("aFrom").array as Float32Array, to = attr("aTo").array as Float32Array, on = attr("aOn").array as Float32Array;
      for (let k = 0; k < P.cap; k++) {
        const live = k < n;
        const x = live ? list[k * 2] : 0, y = live ? list[k * 2 + 1] : 0;
        P.curPos[k * 2] = x; P.curPos[k * 2 + 1] = y; P.curOn[k] = live ? 1 : 0;
        from[k * 2] = to[k * 2] = x; from[k * 2 + 1] = to[k * 2 + 1] = y;
        on[k * 2] = on[k * 2 + 1] = live ? 1 : 0;
      }
      attr("aFrom").needsUpdate = attr("aTo").needsUpdate = attr("aOn").needsUpdate = true;
      u.uMorph.value = 0;
    };

    /** Fly the same pixels from the current name into another one. */
    const transitionTo = (index: number) => {
      const B = S.lists.get(scripts[index].id);
      if (!B || S.morphing) return;
      const b = B.length / 2;
      growPool(b);
      const from = attr("aFrom").array as Float32Array, to = attr("aTo").array as Float32Array, on = attr("aOn").array as Float32Array;
      const act: number[] = [], inact: number[] = [];
      for (let k = 0; k < P.size; k++) (P.curOn[k] ? act : inact).push(k);
      act.sort((p, q) => P.curPos[p * 2] - P.curPos[q * 2] || P.curPos[p * 2 + 1] - P.curPos[q * 2 + 1]);
      const a = act.length;
      const onTo = new Uint8Array(P.cap);
      // default: everything stays where it is
      for (let k = 0; k < P.cap; k++) {
        from[k * 2] = to[k * 2] = P.curPos[k * 2]; from[k * 2 + 1] = to[k * 2 + 1] = P.curPos[k * 2 + 1];
        on[k * 2] = P.curOn[k]; onTo[k] = P.curOn[k]; // placeholders, set below
      }
      const taken = new Uint8Array(a);
      let spare = 0;
      if (a > 0) {
        for (let j = 0; j < b; j++) {
          const i = Math.min(a - 1, Math.floor(((j + 0.5) * a) / b));
          let k: number;
          if (!taken[i]) { taken[i] = 1; k = act[i]; }
          else {
            k = inact[spare++]; // split off from its nearest old pixel
            from[k * 2] = P.curPos[act[i] * 2]; from[k * 2 + 1] = P.curPos[act[i] * 2 + 1];
            on[k * 2] = 0;
          }
          to[k * 2] = B[j * 2]; to[k * 2 + 1] = B[j * 2 + 1];
          onTo[k] = 1;
        }
        for (let i = 0; i < a; i++) {
          if (taken[i]) continue; // leftovers fly to a nearby new pixel and fade out there
          const k = act[i], j = Math.min(b - 1, Math.round((i * b) / a));
          to[k * 2] = B[j * 2]; to[k * 2 + 1] = B[j * 2 + 1];
          onTo[k] = 0;
        }
      }
      for (let k = 0; k < P.cap; k++) on[k * 2 + 1] = onTo[k];
      attr("aFrom").needsUpdate = attr("aTo").needsUpdate = attr("aOn").needsUpdate = true;

      S.morphing = true;
      S.current = index;
      showLabel(scripts[index].label);
      u.uMorph.value = 0;
      S.tween = gsap.to(u.uMorph, {
        value: 1,
        duration: NAME_CYCLE.morph,
        ease: "none",
        onComplete: () => {
          for (let k = 0; k < P.cap; k++) { P.curPos[k * 2] = to[k * 2]; P.curPos[k * 2 + 1] = to[k * 2 + 1]; P.curOn[k] = onTo[k]; }
          S.morphing = false;
          S.hold = 0;
        },
      });
    };
    (S as unknown as { transitionTo: typeof transitionTo }).transitionTo = transitionTo;

    // Measure + sample (English first, then any other loaded names). Re-run on resize.
    const resample = async () => {
      const my = ++S.seq;
      const L = measureName(h1, sec, mobile);
      if (!L || dead) return;
      S.layout = L;
      u.uStep.value = L.step;
      S.lists.set("en", samplePixels(L, scripts[0], L.family));
      for (const s of scripts.slice(1)) {
        const fam = S.families.get(s.id);
        if (fam) S.lists.set(s.id, samplePixels(L, s, fam));
      }
      if (my !== S.seq || dead) return;
      S.tween?.kill();
      S.morphing = false;
      setInstant(S.lists.get(scripts[S.current].id) ?? S.lists.get("en")!);
      growPool(Math.max(...Array.from(S.lists.values()).map((l) => l.length / 2)));
    };

    let first = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(resample, 140);
    };
    (async () => {
      try { await document.fonts.load(`500 100px ${getComputedStyle(h1).fontFamily}`); } catch {}
      if (dead) return;
      await resample();
      if (dead) return;
      showLabel(scripts[0].label, true);
      if (first) { first = false; markSceneReady(); }
    })();
    const ro = new ResizeObserver(() => { if (!first) schedule(); });
    ro.observe(h1);
    ro.observe(sec);

    // After the intro: load the other languages' fonts in idle time, sample them, start the cycle.
    introReady.then(async () => {
      if (dead) return;
      S.active = true;
      S.hold = 0;
      const idle = (fn: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(fn) : setTimeout(fn, 60));
      for (const s of scripts.slice(1)) {
        await new Promise<void>((r) => idle(() => r()));
        if (dead) return;
        const fam = await loadScriptFont(s);
        if (!fam || dead || !S.layout) continue; // font failed: skip that language
        S.families.set(s.id, fam);
        S.lists.set(s.id, samplePixels(S.layout, s, fam));
        growPool(S.lists.get(s.id)!.length / 2);
      }
    });

    // Shine sweep: once when the intro hands over, then every ~8 s.
    let sweepCall: gsap.core.Tween | undefined;
    const sweep = () => {
      u.uSweep.value = 0;
      gsap.to(u.uSweep, {
        value: 1, duration: 1.6, ease: "power1.inOut",
        onComplete: () => { u.uSweep.value = 0; sweepCall = gsap.delayedCall(8, sweep); },
      });
    };
    const onSweep = () => { sweepCall?.kill(); sweep(); };
    window.addEventListener("hero:sweep", onSweep, { once: true });

    return () => {
      dead = true;
      clearTimeout(timer);
      ro.disconnect();
      S.tween?.kill();
      sweepCall?.kill();
      gsap.killTweensOf(u.uSweep);
      window.removeEventListener("hero:sweep", onSweep);
    };
  }, [g, S, scripts, mobile, geometry, material]);

  const last = useRef(0);
  useFrame(({ clock }, dt0) => {
    // Real seconds for the language holds: the shared canvas runs on its own, faster clock.
    const now = performance.now(), real = Math.min((now - last.current) / 1000, 0.25);
    last.current = now;
    const L = S.layout;
    if (!L) return;
    const dt = Math.min(dt0, 0.1);
    const u = material.uniforms;
    const W = size.width, H = size.height;
    const st = g.current;
    u.uTime.value = clock.elapsedTime;
    u.uPx.value = gl.getPixelRatio();
    u.uView.value.set(W, H);
    u.uCenter.value.set(L.box.cx - W / 2, H / 2 - L.box.cy);
    u.uBoxX.value.set(-L.box.w / 2, L.box.w);
    u.uBoxH.value = L.box.h;
    u.uScroll.value = Math.min(Math.max(window.scrollY / (H * 0.85), 0), 1);

    // pointer (view-local px -> world), hover easing
    let near = false;
    if (st.pointer.inside) {
      const tx = st.pointer.x - W / 2, ty = H / 2 - st.pointer.y;
      if (S.mouse.x < -1e4) S.mouse.set(tx, ty);
      else {
        const k = 1 - Math.exp(-dt * 14);
        S.mouse.x += (tx - S.mouse.x) * k;
        S.mouse.y += (ty - S.mouse.y) * k;
      }
      const cx = L.box.cx - W / 2, cy = H / 2 - L.box.cy;
      near = Math.abs(tx - cx) < L.box.w / 2 + 110 && Math.abs(ty - cy) < L.box.h / 2 + 110;
    } else S.mouse.set(-1e5, -1e5);
    u.uMouse.value.copy(S.mouse);
    S.hoverTarget = near ? 1 : 0;
    S.hover += (S.hoverTarget - S.hover) * (1 - Math.exp(-dt * (near ? 10 : 5))); // settles back in ~0.6 s
    u.uHover.value = S.hover;

    // language cycle: paused while the cursor/finger is on the name or a morph is running
    if (S.active && !S.morphing && !near && S.lists.size > 1) {
      S.hold += real;
      const limit = S.current === 0 ? NAME_CYCLE.englishHold : NAME_CYCLE.otherHold;
      if (S.hold >= limit) {
        for (let step = 1; step <= scripts.length; step++) {
          const next = (S.current + step) % scripts.length;
          if (S.lists.has(scripts[next].id)) {
            (S as unknown as { transitionTo: (i: number) => void }).transitionTo(next);
            break;
          }
        }
        S.hold = 0;
      }
    }
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={1} />;
}
