"use client";
import Link from "next/link";
import { useRef, ViewTransition } from "react";
import { siGithub } from "simple-icons";
import { projects } from "@/content/projects";
import { gsap, useGSAP } from "@/lib/gsap";
import ProjectLogo from "./ProjectLogo";
import BrandIcon from "./BrandIcon";
import { TechList } from "./TechBadge";

const btn = "inline-flex min-h-11 items-center gap-2 whitespace-nowrap border px-3.5 text-xs uppercase tracking-[0.1em] sm:px-5 sm:tracking-[0.16em] transition-colors hover:border-accent hover:text-accent";

/** One large row per project: screenshot, what it is, what came of it, and where to go. */
export default function ProjectRows() {
  const root = useRef<HTMLUListElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-shot]").forEach((el) => {
          gsap.fromTo(el, { yPercent: -4 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        });
      });
    },
    { scope: root },
  );
  return (
    <ul ref={root} className="flex flex-col gap-11 md:gap-28">
      {projects.map((p, i) => (
        <li key={p.slug} className="grid items-center gap-6 md:grid-cols-12 md:gap-12">
          <Link href={`/work/${p.slug}`} tabIndex={-1} aria-hidden="true" className={`group relative block overflow-hidden rounded-lg border border-line bg-[#141416] transition-colors hover:border-accent/50 md:col-span-7 ${i % 2 ? "md:order-2" : ""}`}>
            <ViewTransition name={`shot-${p.slug}`} share="shot-grow" default="none">
              <div className="aspect-[8/5] overflow-hidden">
                <div data-shot className="size-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.slides[0].src} alt="" width={1600} height={1000} loading="lazy" className="size-full scale-[1.09] object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.12]" />
                </div>
              </div>
            </ViewTransition>
          </Link>
          <div className="min-w-0 md:col-span-5">
            <div className="flex items-center gap-4">
              <ProjectLogo project={p} className="size-11 md:size-12" />
              <h3 className="font-display text-4xl font-medium md:text-5xl">{p.title}</h3>
              <span className="ml-auto text-sm text-muted">{p.year}</span>
            </div>
            <p className="mt-4 text-muted md:mt-5 md:text-lg">{p.short}</p>
            <p className="mt-4 border-l-2 border-accent pl-4 md:mt-5 md:text-lg">{p.result}</p>
            <TechList ids={p.stack.slice(0, 4)} label={`${p.title} main tech`} className="mt-5 max-md:hidden" />
            <div className="mt-5 flex flex-wrap gap-2 md:mt-6 sm:gap-3">
              <Link href={`/work/${p.slug}`} className={`${btn} border-fg/60`}>Case study<span className="sr-only">: {p.title}</span> <span aria-hidden="true">→</span></Link>
              {p.links.live && <a href={p.links.live} target="_blank" rel="noopener noreferrer" className={`${btn} border-line`}>Live<span className="sr-only"> site of {p.title} (new tab)</span> <span aria-hidden="true">↗</span></a>}
              <a href={p.links.repo} target="_blank" rel="noopener noreferrer" className={`${btn} border-line`}><BrandIcon icon={siGithub} className="size-3.5" /> Code<span className="sr-only"> of {p.title} (new tab)</span></a>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
