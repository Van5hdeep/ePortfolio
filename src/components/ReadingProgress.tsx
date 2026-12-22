"use client";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/** A thin line at the top of a case study showing how far down it you are. */
export default function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    gsap.fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: "[data-article]", start: "top top", end: "bottom bottom", scrub: true } });
  });
  return <div ref={bar} aria-hidden="true" className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left scale-x-0 bg-accent" />;
}
