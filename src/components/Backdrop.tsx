"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";

// Section strength of the ambient light field (opacity only).
const STRENGTH: Record<string, number> = { hero: 1, work: 0.4, experience: 0.6, about: 0.6, contact: 0.6 };

/**
 * Layers 1-2 of the ambient light field + vignette: a faint 28px dot grid, two very large slow-drifting glows
 * (transform keyframes only, no blur filter) and darker edges. Pure CSS, so it also shows with no WebGL.
 * Layers 3-4 (cursor light, signal pulse) live in the hero's WebGL view and line up with this grid.
 */
export default function Backdrop() {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const to = (v: number) => (reduced ? gsap.set(el, { opacity: v }) : gsap.to(el, { opacity: v, duration: 0.6, overwrite: true }));
    if (pathname !== "/") { to(0.4); return; } // case studies: quiet, no hero effects
    const triggers = Object.entries(STRENGTH).flatMap(([id, v]) => {
      const node = document.getElementById(id);
      if (!node) return [];
      return [ScrollTrigger.create({ trigger: node, start: "top 55%", end: "bottom 55%", onToggle: (self) => self.isActive && to(v) })];
    });
    return () => triggers.forEach((t) => t.kill());
  }, [pathname]);

  return (
    <div ref={ref} aria-hidden="true" className="backdrop">
      <div data-intro-hide className="absolute inset-0">
        <div className="backdrop-grid" />
        <div className="backdrop-glow backdrop-glow-a" />
        <div className="backdrop-glow backdrop-glow-b" />
        <div className="backdrop-vignette" />
      </div>
    </div>
  );
}
