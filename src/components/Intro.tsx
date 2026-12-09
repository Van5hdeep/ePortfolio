"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { markIntroDone } from "@/lib/intro";
import { site } from "@/content/site";

const KEY = "intro-played";

/** Effect 1: the name forms out of glowing dots, settles to solid type, then the site fades in. Max ~1.7s. */
export default function Intro() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [mounted, setMounted] = useState(isHome);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch {}
    if (!isHome || reduced || seen) {
      if (wrap.current) wrap.current.style.display = "none"; // no state: avoids a cascading render
      markIntroDone();
      return;
    }

    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    let alive = true;
    let tl: gsap.core.Timeline | null = null;
    let wantSkip = false;

    const finish = () => {
      if (!alive) return;
      alive = false;
      try { sessionStorage.setItem(KEY, "1"); } catch {} // set on completion so dev StrictMode remounts still play it
      root.style.overflow = "";
      markIntroDone();
      setMounted(false);
    };
    const skip = () => {
      if (!alive) return;
      wantSkip = true;
      tl?.kill();
      gsap.to(wrap.current, { opacity: 0, duration: 0.2, onComplete: finish });
    };
    window.addEventListener("keydown", skip);

    const family = getComputedStyle(document.body).getPropertyValue("--font-display") || "sans-serif";
    const run = async () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth, H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + "px"; cv.style.height = H + "px";
      try { await document.fonts.load(`600 100px ${family}`); } catch {}
      if (!alive || wantSkip) return;

      // Draw the name to an offscreen canvas and sample it on a grid.
      const mobile = W < 768;
      const lines = mobile ? site.name.toUpperCase().split(" ") : [site.name.toUpperCase()];
      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      let fs = mobile ? W * 0.2 : Math.min(W * 0.085, 150);
      o.font = `600 ${fs}px ${family}`;
      const widest = Math.max(...lines.map((l) => o.measureText(l).width));
      if (widest > W * 0.88) { fs *= (W * 0.88) / widest; o.font = `600 ${fs}px ${family}`; }
      o.fillStyle = "#fff"; o.textAlign = "center"; o.textBaseline = "middle";
      lines.forEach((l, i) => o.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.05));
      const data = o.getImageData(0, 0, W, H).data;
      const step = mobile ? 5 : 6;
      const dots: { x: number; y: number; sx: number; sy: number; d: number; r: number }[] = [];
      for (let y = 0; y < H; y += step)
        for (let x = 0; x < W; x += step)
          if (data[(y * W + x) * 4 + 3] > 128)
            dots.push({ x, y, sx: Math.random() * W, sy: Math.random() * H, d: Math.random() * 0.45, r: step * 0.28 });

      const st = { t: 0, solid: 0 };
      const draw = () => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "#9fd8ff";
        ctx.shadowColor = "#9fd8ff";
        ctx.shadowBlur = 6;
        for (const p of dots) {
          const k = Math.min(Math.max((st.t - p.d) / 0.55, 0), 1);
          const e = 1 - Math.pow(1 - k, 3);
          const x = p.sx + (p.x - p.sx) * e;
          const y = p.sy + (p.y - p.sy) * e;
          ctx.globalAlpha = (0.15 + 0.85 * e) * (1 - st.solid * 0.5);
          ctx.beginPath();
          ctx.arc(x, y, p.r * (0.6 + 0.4 * e), 0, 6.2832);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        if (st.solid > 0) {
          ctx.globalAlpha = st.solid;
          ctx.fillStyle = "#ededed";
          ctx.font = `600 ${fs}px ${family}`;
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.05));
        }
        ctx.globalAlpha = 1;
      };

      tl = gsap.timeline({ onUpdate: draw, onComplete: finish });
      tl.to(st, { t: 1, duration: 1.0, ease: "power2.inOut" })
        .to(st, { solid: 1, duration: 0.25, ease: "none" }, ">-0.05")
        .to(wrap.current, { opacity: 0, duration: 0.35, ease: "power1.out" }, ">0.05");
    };
    run();

    return () => {
      alive = false;
      tl?.kill();
      window.removeEventListener("keydown", skip);
      root.style.overflow = "";
    };
  }, [isHome]);

  if (!mounted) return null;
  return (
    <div
      ref={wrap}
      className="intro fixed inset-0 z-[95] bg-bg cursor-pointer"
      role="presentation"
      onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))}
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0" />
      <span className="sr-only">{site.name}</span>
      <button
        type="button"
        className="absolute bottom-8 right-[clamp(1.25rem,4vw,4rem)] label hover:text-fg transition-colors"
        onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); }}
      >
        Skip
      </button>
      <noscript><style>{`.intro{display:none}`}</style></noscript>
    </div>
  );
}
