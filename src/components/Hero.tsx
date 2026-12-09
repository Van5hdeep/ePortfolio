"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { canUseGL, useCaps } from "@/lib/caps";
import { useViewVisibility } from "@/lib/visibility";
import { gsap } from "@/lib/gsap";
import { introReady } from "@/lib/intro";
import SplitHeading from "./SplitHeading";
import type { HeroState } from "./HeroScene";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

export default function Hero() {
  const caps = useCaps();
  const gl = canUseGL(caps);
  const sec = useRef<HTMLElement>(null);
  const h1 = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const g = useRef<HeroState>({ pointer: { x: 0, y: 0, inside: false }, fontFamily: "sans-serif", slotEl: null, sectionEl: null });
  useViewVisibility("hero", sec, gl);

  useEffect(() => {
    if (h1.current) g.current.fontFamily = getComputedStyle(h1.current).fontFamily;
    g.current.slotEl = slot.current;
    g.current.sectionEl = sec.current;
    const el = sec.current!;
    const st = g.current;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      st.pointer.x = e.clientX - r.left;
      st.pointer.y = e.clientY - r.top;
      st.pointer.inside = true;
    };
    const leave = () => { st.pointer.inside = false; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  // Scroll hint fades in after the intro.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.set(hint.current, { opacity: 0 });
    let dead = false;
    introReady.then(() => {
      if (!dead) gsap.to(hint.current, { opacity: 1, duration: 1, delay: 0.6, ease: "power3.out" });
    });
    return () => { dead = true; };
  }, []);

  return (
    <section ref={sec} aria-label="Introduction" className="relative h-[100svh] min-h-[600px] overflow-hidden">
      {!gl && (
        // Static hero: CSS dot pattern behind the name.
        <div aria-hidden="true" className="absolute inset-0 dot-pattern opacity-60 [mask-image:radial-gradient(ellipse_at_30%_50%,#000,transparent_70%)]" />
      )}
      {gl && <HeroScene g={g} mobile={caps.mobile} />}
      <div className="absolute inset-0 container-x flex items-center justify-center">
        <div className="w-fit text-center">
          <SplitHeading as="h1" afterIntro className="font-display text-[clamp(2.4rem,7.2vw,7rem)] leading-[1] font-light uppercase tracking-normal text-center">
            <span ref={h1} data-hero-name>{site.name}</span>
          </SplitHeading>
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
      <p ref={hint} className="label hidden sm:flex items-center gap-3 absolute right-[clamp(1.25rem,4vw,4rem)] bottom-14 md:bottom-16" aria-hidden="true">
        Scroll <span className="inline-block h-px w-10 bg-muted" />
      </p>
    </section>
  );
}
