"use client";
import { useState } from "react";
import { site } from "@/content/site";
import SplitHeading from "./SplitHeading";
import { TechList } from "./TechBadge";

export default function About() {
  const [more, setMore] = useState(false); // phones show the first paragraph, then the rest on request
  return (
    <section id="about" aria-labelledby="about-title" className="container-x scroll-mt-10 py-10 md:py-28">
      <div className="grid gap-8 md:grid-cols-2 md:gap-20 items-start">
        {/* Until the photo arrives: the VM mark in the site's dots of light */}
        <div aria-hidden="true" className="relative grid aspect-[5/2] w-full place-items-center overflow-hidden border border-line bg-[radial-gradient(ellipse_at_30%_20%,#1c2a35,#0a0a0b_70%)] md:sticky md:top-28 md:aspect-[4/5]">
          <div className="absolute inset-0 dot-pattern opacity-40" />
          <span className="vm-dots font-display text-[clamp(6rem,21vw,20rem)] font-semibold leading-none">{site.monogram}</span>
        </div>
        <div>
          <p className="label mb-2">About</p>
          <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-5 md:mb-8">
            <span id="about-title">{site.aboutHeading}</span>
          </SplitHeading>
          <div className="flex flex-col gap-4 text-muted md:gap-5 md:text-lg max-w-xl">
            {site.about.map((p, i) => <p key={i} className={i && !more ? "max-md:hidden" : ""}>{p}</p>)}
            {!more && <button type="button" onClick={() => setMore(true)} className="min-h-11 w-fit text-accent underline underline-offset-4 md:hidden">Read more</button>}
          </div>
          <p className="label mt-6 mb-4 md:mt-10 md:mb-5">Skills</p>
          <dl className="flex flex-col gap-3 md:gap-5">
            {site.skillGroups.map((g) => (
              <div key={g.label} className="grid gap-1.5 sm:gap-2.5 sm:grid-cols-[7rem_1fr]">
                <dt className="pt-1.5 text-sm">{g.label}</dt>
                <dd><TechList ids={g.ids} label={g.label} /></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
