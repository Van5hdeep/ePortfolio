"use client";
import { useState } from "react";
import SplitHeading from "./SplitHeading";
import ProjectList from "./ProjectList";
import ProjectRows from "./ProjectRows";

export default function Work() {
  const [view, setView] = useState<"list" | "large">("large");

  const btn = (v: "list" | "large", text: string) => (
    <button
      type="button"
      aria-pressed={view === v}
      onClick={() => setView(v)}
      className={`min-h-11 px-4 text-xs uppercase tracking-[0.18em] transition-colors ${
        view === v ? "bg-fg text-bg" : "text-muted hover:text-fg"
      }`}
    >
      {text}
    </button>
  );

  return (
    <section id="work" aria-labelledby="work-title" className="relative scroll-mt-16 pt-16 pb-6 md:pt-28 md:pb-10">
      <div className="container-x flex items-end justify-between pb-8 md:pb-14">
        <div>
          <p className="label mb-2">Selected Work</p>
          <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold">
            <span id="work-title">Projects</span>
          </SplitHeading>
        </div>
        <div role="group" aria-label="View" className="flex border border-line">
          {btn("large", "Large")}
          {btn("list", "List")}
        </div>
      </div>
      <div className="container-x">{view === "list" ? <ProjectList /> : <ProjectRows />}</div>
    </section>
  );
}
