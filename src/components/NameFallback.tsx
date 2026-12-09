"use client";
import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { measureName, samplePixels } from "@/lib/namePixels";
import type { HeroState } from "./HeroScene";

/** No-WebGL / reduced-motion: the same pixel name, drawn once on a small 2D canvas (no twinkle, no hover). */
export default function NameFallback({ g, mobile }: { g: React.RefObject<HeroState>; mobile: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const sec = cv.parentElement as HTMLElement;
    let dead = false;
    const draw = async () => {
      const h1 = g.current.h1El;
      if (!h1) return;
      try { await document.fonts.load(`500 100px ${getComputedStyle(h1).fontFamily}`); } catch {}
      if (dead) return;
      const L = measureName(h1, sec, mobile);
      if (!L) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = sec.getBoundingClientRect();
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      cv.style.width = r.width + "px"; cv.style.height = r.height + "px";
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      const pts = samplePixels(L, site.nameScripts[0], L.family);
      const s = L.step * 0.75, rad = s * 0.28;
      ctx.fillStyle = "rgba(237,237,237,0.92)";
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) ctx.roundRect(L.box.cx + pts[i] - s / 2, L.box.cy - pts[i + 1] - s / 2, s, s, rad);
      ctx.fill();
    };
    draw();
    let t: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, 120); });
    ro.observe(sec);
    return () => { dead = true; clearTimeout(t); ro.disconnect(); };
  }, [g, mobile]);

  return <canvas ref={ref} aria-hidden="true" className="absolute left-0 top-0 pointer-events-none" />;
}
