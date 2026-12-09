"use client";
import { useRef } from "react";
import { site } from "@/content/site";
import { gsap, useGSAP } from "@/lib/gsap";
import SplitHeading from "./SplitHeading";

export default function Experience() {
  const root = useRef<HTMLElement>(null);
  const line = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          line.current,
          { scaleY: 0 },
          { scaleY: 1, ease: "none", scrollTrigger: { trigger: "[data-tl]", start: "top 70%", end: "bottom 70%", scrub: true } },
        );
        gsap.utils.toArray<HTMLElement>("[data-entry]").forEach((el) => {
          gsap.from(el, { opacity: 0, y: 40, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="experience" aria-labelledby="exp-title" className="container-x py-32">
      <p className="label mb-2">Experience</p>
      <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-16">
        <span id="exp-title">Where I&apos;ve worked</span>
      </SplitHeading>
      <div data-tl className="relative pl-8 md:pl-12">
        <div className="absolute left-0 top-0 h-full w-px bg-line" aria-hidden="true" />
        <div ref={line} className="absolute left-0 top-0 h-full w-px bg-accent origin-top" aria-hidden="true" />
        <ol className="flex flex-col gap-14">
          {site.experience.map((e) => (
            <li key={e.company} data-entry className="relative">
              <span aria-hidden="true" className="absolute -left-8 md:-left-12 top-3 size-2 -translate-x-1/2 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]" />
              <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-1">
                <h3 className="font-display text-2xl md:text-3xl font-medium">{e.company}</h3>
                <span className="label">{e.years}</span>
              </div>
              <p className="text-fg mt-1">{e.role}</p>
              <p className="text-muted mt-2 max-w-xl">{e.line}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
