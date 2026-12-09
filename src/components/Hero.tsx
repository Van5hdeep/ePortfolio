"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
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
  const slot = useRef<HTMLDivElement>(null);
  const lang = useRef<HTMLParagraphElement>(null);
  const g = useRef<HeroState>({
    pointer: { x: 0, y: 0, inside: false, cx: 0, cy: 0, touch: false },
    fontFamily: "sans-serif", slotEl: null, sectionEl: null, h1El: null, langEl: null, pulseReq: [],
  });
  useViewVisibility("hero", sec, gl);

  useEffect(() => {
    const st = g.current;
    st.fontFamily = h1.current ? getComputedStyle(h1.current).fontFamily : st.fontFamily;
    st.slotEl = slot.current; st.sectionEl = sec.current; st.h1El = h1.current; st.langEl = lang.current;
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
          {/* Tagline slot: the particles form the tagline here. Real text stays for assistive tech. */}
          <div ref={slot} className="relative mt-4 h-[5.5rem] md:h-[clamp(3.5rem,7vw,6.5rem)] w-full">
            {caps.ready && !gl ? (
              <p className="font-display font-light text-[clamp(1.5rem,3.4vw,3.25rem)] leading-none text-muted text-center">{site.tagline}</p>
            ) : (
              <p className="sr-only">{site.tagline}</p>
            )}
          </div>
        </div>
      </div>
      <p data-intro-hide className="label hidden sm:flex items-center gap-3 absolute right-[clamp(1.25rem,4vw,4rem)] bottom-14 md:bottom-16" aria-hidden="true">
        Scroll <span className="inline-block h-px w-10 bg-muted" />
      </p>
    </section>
  );
}
