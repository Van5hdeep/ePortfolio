"use client";
import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { View, PerformanceMonitor } from "@react-three/drei";
import { gsap } from "@/lib/gsap";
import { useAnyViewVisible } from "@/lib/visibility";
import { degrade, improve, useQuality } from "@/lib/quality";

// @react-three/fiber 9.x still constructs THREE.Clock, which three flags as deprecated. Upstream issue:
// drop only that one warning (nothing else) until R3F updates.
if (typeof window !== "undefined") {
  const warn = console.warn;
  console.warn = (...a: unknown[]) => {
    if (typeof a[0] === "string" && a[0].includes("THREE.Clock: This module has been deprecated")) return;
    warn.apply(console, a);
  };
}

/** Renders frames from the single gsap ticker, only while a view is on screen. */
function Driver() {
  const advance = useThree((s) => s.advance);
  const visible = useAnyViewVisible();
  useEffect(() => {
    if (!visible) return;
    const tick = (time: number) => {
      if (!document.hidden) advance(time * 1000);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [advance, visible]);
  return null;
}

export default function CanvasScene() {
  const q = useQuality();
  return (
    <Canvas
      frameloop="never"
      dpr={[1, q.dpr]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0 }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={degrade} onIncline={improve} flipflops={3} />
      <Driver />
      <View.Port />
    </Canvas>
  );
}
