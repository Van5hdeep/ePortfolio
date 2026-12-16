"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Slide = { src: string; alt: string };
type Props = { slides: Slide[]; url: string; label: string; interval?: number };

/**
 * Project screenshots as a slideshow inside a macOS-style browser window
 * (traffic-light dots + address bar). Crossfades with CSS opacity only.
 * Auto-advances unless reduced motion is on; pauses on hover/focus, off screen and in hidden tabs.
 */
export default function BrowserSlideshow({ slides, url, label, interval = 4500 }: Props) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const many = n > 1;

  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setReduced(mq.matches);
    set();
    mq.addEventListener("change", set);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    return () => { mq.removeEventListener("change", set); io.disconnect(); };
  }, []);

  useEffect(() => {
    if (!many || paused || !visible || reduced) return;
    const t = setInterval(() => { if (!document.hidden) go(1); }, interval);
    return () => clearInterval(t);
  }, [many, paused, visible, reduced, interval, go]);

  const host = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const secure = /^https?:\/\//.test(url);
  const arrow = "absolute top-1/2 -translate-y-1/2 grid size-10 place-items-center rounded-full border border-white/15 bg-black/55 text-fg opacity-0 transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-black/75";

  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="group/win"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      }}
    >
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#141416] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.02)]">
        {/* Title bar */}
        <div className="relative flex h-10 items-center border-b border-white/[0.06] bg-[#1c1c1f] px-4">
          <div className="flex gap-2" aria-hidden="true">
            <span className="size-3 rounded-full bg-[#ff5f57]" />
            <span className="size-3 rounded-full bg-[#febc2e]" />
            <span className="size-3 rounded-full bg-[#28c840]" />
          </div>
          <div className="absolute left-1/2 top-1/2 flex max-w-[60%] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 truncate rounded-md bg-white/[0.06] px-3 py-1 text-xs text-muted">
            {secure && (
              <svg viewBox="0 0 24 24" className="size-3 shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M17 9V7A5 5 0 0 0 7 7v2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2zM9 7a3 3 0 0 1 6 0v2H9z" />
              </svg>
            )}
            <span className="truncate">{host}</span>
          </div>
          {many && (
            <span className="ml-auto text-xs tabular-nums text-muted" aria-hidden="true">
              {i + 1} / {n}
            </span>
          )}
        </div>

        {/* Slides */}
        <div
          className="group relative aspect-[8/5] w-full bg-bg"
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touch.current === null || !many) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            touch.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
        >
          {slides.map((s, k) => (
            <div
              key={s.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${k + 1} of ${n}`}
              aria-hidden={k !== i}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${k === i ? "opacity-100" : "opacity-0"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.src} alt={s.alt} loading={k === 0 ? "eager" : "lazy"} className="size-full object-cover object-top" />
            </div>
          ))}
          {many && (
            <>
              <button type="button" aria-label="Previous screenshot" onClick={() => go(-1)} className={`${arrow} left-3`}>
                <span aria-hidden="true">←</span>
              </button>
              <button type="button" aria-label="Next screenshot" onClick={() => go(1)} className={`${arrow} right-3`}>
                <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>
      </div>

      {many && (
        <div className="mt-5 flex items-center justify-center gap-2">
          {slides.map((s, k) => (
            <button
              key={s.src}
              type="button"
              aria-label={`Show screenshot ${k + 1}: ${s.alt}`}
              aria-current={k === i}
              onClick={() => setI(k)}
              className="grid h-6 place-items-center px-1"
            >
              <span className={`block h-1 rounded-full transition-all duration-500 ${k === i ? "w-8 bg-accent" : "w-3 bg-white/20 hover:bg-white/40"}`} />
            </button>
          ))}
        </div>
      )}
      <p className="sr-only" aria-live={paused || reduced ? "polite" : "off"}>{slides[i]?.alt}</p>
    </div>
  );
}
