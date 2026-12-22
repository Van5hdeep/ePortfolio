"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { gsap } from "@/lib/gsap";
import { introReady } from "@/lib/intro";
import { canUseGL, useCaps } from "@/lib/caps";
import { useViewVisibility } from "@/lib/visibility";
import NameFallback from "./NameFallback";
import type { HeroState } from "./HeroScene";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

export default function Hero() {
  const caps = useCaps();
  const [failed, setFailed] = useState(false); // the WebGL scene never came up: use the static pixel name
  const gl = canUseGL(caps) && !failed;
  const sec = useRef<HTMLElement>(null);
  const h1 = useRef<HTMLSpanElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const lang = useRef<HTMLParagraphElement>(null);
  const g = useRef<HeroState>({
    pointer: { x: 0, y: 0, inside: false, cx: 0, cy: 0, touch: false },
    fontFamily: "sans-serif", sectionEl: null, h1El: null, langEl: null, pulseReq: [],
  });
  useViewVisibility("hero", sec, gl);

  // Who, what and where to go: surfaces as the name settles.
  useEffect(() => {
    const el = tag.current;
    if (!el) return;
    let alive = true;
    introReady.then(() => { if (alive) gsap.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }); });
    return () => { alive = false; gsap.killTweensOf(el); };
  }, []);

  useEffect(() => {
    const st = g.current;
    st.fontFamily = h1.current ? getComputedStyle(h1.current).fontFamily : st.fontFamily;
    st.sectionEl = sec.current; st.h1El = h1.current; st.langEl = lang.current;
    const el = sec.current!;
    const set = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      st.pointer.x = e.clientX - r.left; st.pointer.y = e.clientY - r.top;
      st.pointer.cx = e.clientX; st.pointer.cy = e.clientY;
      st.pointer.touch = e.pointerType === "touch";
      st.pointer.inside = true;
    };
    const down = (e: PointerEvent) => {
      set(e);
      if (e.pointerType === "touch") st.pulseReq.push({ cx: e.clientX, cy: e.clientY }); // tap = background pulse
    };
    const leave = () => { st.pointer.inside = false; };
    const up = (e: PointerEvent) => { if (e.pointerType === "touch") leave(); };
    const onFail = () => setFailed(true);
    el.addEventListener("pointermove", set);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", leave);
    el.addEventListener("pointerleave", leave);
    window.addEventListener("hero:fallback", onFail);
    return () => {
      el.removeEventListener("pointermove", set);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", leave);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("hero:fallback", onFail);
    };
  }, []);

  return (
    <section id="hero" ref={sec} aria-label="Introduction" className="relative h-[100svh] min-h-[600px] overflow-hidden">
      {gl && <HeroScene g={g} mobile={caps.mobile} />}
      {caps.ready && !gl && <NameFallback g={g} mobile={caps.mobile} />}
      <div className="absolute inset-0 container-x flex items-center justify-center">
        <div className="w-fit text-center">
          {/* Quiet label for the language the pixel name currently shows (decorative) */}
          <p ref={lang} data-intro-hide aria-hidden="true" className="label h-4 mb-5 text-center" />
          {/* The real name: invisible but kept in layout. The pixel name is drawn exactly over it. */}
          <h1 className="font-display text-[clamp(2.2rem,6.6vw,7rem)] leading-[1] font-medium uppercase tracking-normal text-center text-transparent">
            <span ref={h1} data-hero-name>{site.name}</span>
          </h1>
          <div ref={tag} style={{ opacity: 0 }}>
            <p className="mt-6 font-display text-[clamp(0.95rem,1.4vw,1.3rem)] font-light leading-none tracking-[0.18em] text-muted">{site.tagline}</p>
            <p className="mx-auto mt-7 max-w-[34rem] text-balance text-lg leading-snug md:text-xl">{site.intro}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a href="#work" className="inline-flex min-h-12 items-center border border-fg bg-fg px-7 text-sm font-medium text-bg transition-colors hover:border-accent hover:bg-accent">View projects</a>
              <Link href="/resume" className="inline-flex min-h-12 items-center border border-fg/40 px-7 text-sm font-medium transition-colors hover:border-accent hover:text-accent">Resume</Link>
            </div>
          </div>
        </div>
      </div>
      <ul data-intro-hide aria-label="At a glance" className="absolute inset-x-0 bottom-6 container-x flex flex-col items-center gap-1.5 text-center text-sm text-muted md:bottom-8 md:flex-row md:justify-center md:gap-0 md:divide-x md:divide-white/15">
        {site.facts.map((f) => <li key={f} className="md:px-6">{f}</li>)}
      </ul>
    </section>
  );
}
