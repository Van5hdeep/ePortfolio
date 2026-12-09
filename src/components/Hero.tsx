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
  const h1 = useRef<HTMLHeadingElement>(null);
  const sub = useRef<HTMLDivElement>(null);
  const g = useRef<HeroState>({ pointer: { x: 0, y: 0, inside: false }, fontFamily: "sans-serif" });
  useViewVisibility("hero", sec, gl);

  useEffect(() => {
    if (h1.current) g.current.fontFamily = getComputedStyle(h1.current).fontFamily;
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

  // Sub-copy fades in after the intro.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.set(sub.current, { opacity: 0, y: 16 });
    let dead = false;
    introReady.then(() => {
      if (!dead) gsap.to(sub.current, { opacity: 1, y: 0, duration: 1, delay: 0.6, ease: "power3.out" });
    });
    return () => { dead = true; };
  }, []);

  return (
    <section ref={sec} aria-label="Introduction" className="relative h-[100svh] min-h-[600px] overflow-hidden">
      {gl ? (
        <HeroScene g={g} mobile={caps.mobile} />
      ) : (
        // Static hero: CSS dot pattern behind the name.
        <div aria-hidden="true" className="absolute inset-0 dot-pattern opacity-60 [mask-image:radial-gradient(ellipse_at_30%_50%,#000,transparent_70%)]" />
      )}
      <div className="absolute inset-x-0 bottom-0 container-x pb-14 md:pb-16 flex flex-col gap-6">
        <SplitHeading as="h1" afterIntro className="font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold tracking-tight">
          <span ref={h1}>{site.name}</span>
        </SplitHeading>
        <div ref={sub} className="flex items-end justify-between gap-6">
          <p className="max-w-md text-lg text-muted">{site.tagline}</p>
          <p className="label hidden sm:flex items-center gap-3" aria-hidden="true">
            Scroll <span className="inline-block h-px w-10 bg-muted" />
          </p>
        </div>
      </div>
    </section>
  );
}
