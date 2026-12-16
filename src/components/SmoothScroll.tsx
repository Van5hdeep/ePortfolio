"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { setLenis } from "@/lib/lenis";
import { useCaps } from "@/lib/caps";

/** The one animation loop: Lenis is driven by gsap.ticker, ScrollTrigger follows Lenis. */
export default function SmoothScroll() {
  const caps = useCaps();
  const enabled = caps.ready && !caps.reduced;

  useEffect(() => {
    if (!enabled) return;
    // lerp 0.12: smooth, but catches up with the wheel a little faster than the 0.1 default (feels less laggy).
    const lenis = new Lenis({ autoRaf: false, anchors: true, smoothWheel: true, lerp: 0.12, wheelMultiplier: 1 });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, [enabled]);

  return null;
}
