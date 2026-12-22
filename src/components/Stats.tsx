"use client";
import { useRef } from "react";
import type { Achievement } from "@/content/site";
import { gsap, useGSAP } from "@/lib/gsap";

const show = (n: number) => Math.round(n).toLocaleString("en-US");

/** Big numbers on an achievement card. They count once: amounts up, a rank down. Readers and search always get the real value. */
export default function Stats({ facts }: { facts: NonNullable<Achievement["stats"]> }) {
  const root = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const all = gsap.utils.toArray<HTMLElement>("[data-n]");
        all.forEach((el) => {
          const v = { n: Number(el.dataset.from) };
          gsap.to(v, { n: Number(el.dataset.n), duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%", once: true }, onUpdate: () => { el.textContent = show(v.n); } });
        });
        return () => all.forEach((el) => { el.textContent = show(Number(el.dataset.n)); });
      });
    },
    { scope: root },
  );
  return (
    <span ref={root} className="mt-6 flex w-full flex-wrap gap-x-8 gap-y-4 md:mt-8 md:gap-x-12">
      {facts.map((f) => (
        <span key={f.label} className="block">
          <span className="block whitespace-nowrap font-display text-3xl font-semibold tabular-nums lg:text-5xl">
            <span className="sr-only">{f.before}{show(f.n)}{f.after} </span>
            <span aria-hidden="true">{f.before}<span data-n={f.n} data-from={f.from}>{show(f.n)}</span>{f.after}</span>
          </span>
          <span className="mt-1 block text-sm text-muted md:text-base">{f.label}</span>
        </span>
      ))}
    </span>
  );
}
