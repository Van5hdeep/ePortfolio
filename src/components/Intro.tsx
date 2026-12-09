"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { markIntroDone, markIntroPlayed } from "@/lib/intro";
import { site } from "@/content/site";

const KEY = "intro-played";

/** All intro timings in seconds (cumulative). Tune here. */
const INTRO_TIMING = {
  twinkleEnd: 1.2, // 0 -> 1.2: scattered dots fade in and twinkle (no movement)
  moveEnd: 5.2, // 1.2 -> 5.2: dots drift slowly into the letters
  holdEnd: 6.4, // 5.2 -> 6.4: hold on the glowing dot-matrix name
  solidEnd: 7.4, // 6.4 -> 7.4: dots fill in to solid type
  fadeEnd: 8.2, // 7.4 -> 8.2: background fades out, page revealed
  travel: 2.2, // time each dot takes to travel (start times are spread over the move window)
};

type Dot = { x: number; y: number; sx: number; sy: number; d: number; ph: number };
type Line = { text: string; left: number; top: number };

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);

/** Measure the hero name's rendered lines so the intro draws it exactly where the h1 sits. */
function measureHeroName() {
  const el = document.querySelector<HTMLElement>("[data-hero-name]");
  const node = el?.firstChild;
  if (!el || !node || node.nodeType !== Node.TEXT_NODE) return null;
  const text = (node as Text).data;
  const range = document.createRange();
  const lines: Line[] = [];
  for (const m of text.matchAll(/\S+/g)) {
    range.setStart(node, m.index!);
    range.setEnd(node, m.index! + m[0].length);
    const r = range.getBoundingClientRect();
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - r.top) < r.height / 2) last.text += " " + m[0];
    else lines.push({ text: m[0], left: r.left, top: r.top });
  }
  const cs = getComputedStyle(el);
  return { lines: lines.map((l) => ({ ...l, text: l.text.toUpperCase() })), fontSize: parseFloat(cs.fontSize), family: cs.fontFamily, weight: cs.fontWeight };
}

/** Effect 1: the name forms out of glowing dots exactly where the hero heading sits, then the page is revealed. */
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
    window.scrollTo(0, 0);
    markIntroPlayed();
    let alive = true;
    let tween: gsap.core.Tween | null = null;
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
      if (!alive || wantSkip) return;
      wantSkip = true;
      tween?.kill();
      gsap.to(wrap.current, { opacity: 0, duration: 0.25, onComplete: finish });
    };
    window.addEventListener("keydown", skip);
    // Layout changed for real (not just the scrollbar disappearing): jump to the end.
    const w0 = window.innerWidth, h0 = window.innerHeight;
    const onResize = () => {
      if (Math.abs(window.innerWidth - w0) > 40 || Math.abs(window.innerHeight - h0) > 150) skip();
    };
    window.addEventListener("resize", onResize);

    const run = async () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth, H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + "px"; cv.style.height = H + "px";

      // Wait for the hero heading's font, then measure where its lines are laid out.
      let m = measureHeroName();
      if (m) { try { await document.fonts.load(`300 100px ${m.family}`); } catch {} }
      if (!alive || wantSkip) return;
      m = measureHeroName();
      if (!m) { skip(); return; }
      const font = `300 ${m.fontSize}px ${m.family}`;

      // Draw the lines left-aligned on the alphabetic baseline, offscreen, and sample them.
      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      o.font = font; o.textAlign = "left"; o.textBaseline = "alphabetic"; o.fillStyle = "#fff";
      const placed = m.lines.map((l) => ({ ...l, y: l.top + o.measureText(l.text).fontBoundingBoxAscent }));
      placed.forEach((l) => o.fillText(l.text, l.left, l.y));
      const data = o.getImageData(0, 0, W, H).data;

      // Light strokes are thin: sample densely (step scales with type size) and keep dots small.
      const step = Math.max(2, Math.round(m.fontSize / 34));
      const r = Math.max(0.7, step * 0.42);
      const T = INTRO_TIMING;
      const dots: Dot[] = [];
      for (let y = 0; y < H; y += step)
        for (let x = 0; x < W; x += step)
          if (data[(y * W + x) * 4 + 3] > 110)
            dots.push({ x, y, sx: Math.random() * W, sy: Math.random() * H, d: Math.random() * (T.moveEnd - T.twinkleEnd - T.travel), ph: Math.random() * 6.283 });

      const st = { t: 0 };
      const draw = () => {
        const t = st.t;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "#9fd8ff";
        const solid = clamp01((t - T.holdEnd) / (T.solidEnd - T.holdEnd));
        const appear = clamp01(t / T.twinkleEnd);
        const holdK = clamp01((t - T.moveEnd) / 0.5);
        for (const p of dots) {
          const k = clamp01((t - T.twinkleEnd - p.d) / T.travel);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // power2.inOut
          const x = p.sx + (p.x - p.sx) * e;
          const y = p.sy + (p.y - p.sy) * e;
          const tw = Math.sin(t * 3 + p.ph);
          // faint twinkle while scattered, brighter when placed, gentle shimmer while holding
          let a = (0.1 + 0.12 * (0.5 + 0.5 * tw)) * appear * (1 - e) + (0.55 + 0.45 * e) * e;
          let s = r * (0.7 + 0.3 * e);
          if (holdK > 0) { a *= 1 + 0.18 * Math.sin(t * 2.2 + p.ph) * holdK; s *= 1 + 0.25 * Math.sin(t * 2.6 + p.ph * 1.7) * holdK; }
          ctx.globalAlpha = Math.min(a, 1) * (1 - solid);
          if (ctx.globalAlpha <= 0.01) continue;
          ctx.fillRect(x - s, y - s, s * 2, s * 2);
        }
        if (solid > 0) {
          ctx.globalAlpha = solid;
          ctx.fillStyle = "#ededed";
          ctx.font = font; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
          placed.forEach((l) => ctx.fillText(l.text, l.left, l.y));
        }
        ctx.globalAlpha = 1;
        if (wrap.current) wrap.current.style.opacity = String(1 - clamp01((t - T.solidEnd) / (T.fadeEnd - T.solidEnd)));
      };
      tween = gsap.to(st, { t: T.fadeEnd, duration: T.fadeEnd, ease: "none", onUpdate: draw, onComplete: finish });
      // QA aid: ?introAt=7.3 freezes the intro at that time (seconds) for screenshots and measurements.
      const at = new URLSearchParams(location.search).get("introAt");
      if (at !== null && !Number.isNaN(parseFloat(at))) { tween.pause(); tween.time(parseFloat(at)); }
      draw();
    };
    run().catch((e) => { console.error("[intro]", e); skip(); });

    return () => {
      alive = false;
      tween?.kill();
      window.removeEventListener("keydown", skip);
      window.removeEventListener("resize", onResize);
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
