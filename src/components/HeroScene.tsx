"use client";
import { Suspense, useMemo } from "react";
import { OrthographicCamera, View } from "@react-three/drei";
import * as THREE from "three";
import HeroLight from "./HeroLight";
import NamePixels from "./NamePixels";
import { useMode } from "@/lib/mode";

export type HeroState = {
  pointer: { x: number; y: number; inside: boolean; cx: number; cy: number; touch: boolean }; // x/y: view-local px; cx/cy: viewport px
  fontFamily: string;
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

export default function HeroScene({ g, mobile }: { g: React.RefObject<HeroState>; mobile: boolean }) {
  const mode = useMode(); // block-world mode has its own scenery: no cursor light
  // Pulse state shared by the background light and the name pixels.
  const pulse = useMemo<PulseShared>(
    () => ({ uPulseOrigin: { value: new THREE.Vector2(-1e5, -1e5) }, uPulseLocal: { value: new THREE.Vector2(-1e5, -1e5) }, uPulseStart: { value: -100 } }),
    [],
  );
  return (
    <View className="absolute inset-0">
      <OrthographicCamera makeDefault position={[0, 0, 100]} near={0.1} far={1000} />
      <Suspense fallback={null}>
        {mode === "normal" && <HeroLight g={g} pulse={pulse} />}
        <NamePixels g={g} mobile={mobile} pulse={pulse} />
      </Suspense>
    </View>
  );
}
