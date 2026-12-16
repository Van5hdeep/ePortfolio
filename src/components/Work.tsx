"use client";
import { useState } from "react";
import SplitHeading from "./SplitHeading";
import ProjectList from "./ProjectList";
import ProjectGrid from "./ProjectGrid";

export default function Work() {
  const [view, setView] = useState<"list" | "grid">("grid");

  const btn = (v: "list" | "grid", text: string) => (
    <button
      type="button"
      aria-pressed={view === v}
      onClick={() => setView(v)}
      className={`px-4 py-2 text-xs uppercase tracking-[0.18em] transition-colors ${
        view === v ? "bg-fg text-bg" : "text-muted hover:text-fg"
      }`}
    >
      {text}
    </button>
  );

  return (
    <section id="work" aria-labelledby="work-title" className="relative pt-24 pb-10">
      <div className="container-x flex items-end justify-between pb-6">
        <div>
          <p className="label mb-2">Selected Work</p>
          <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold">
            <span id="work-title">Projects</span>
          </SplitHeading>
        </div>
        <div role="group" aria-label="View" className="flex border border-line">
          {btn("grid", "Grid")}
          {btn("list", "List")}
        </div>
      </div>
      <div className="container-x">{view === "list" ? <ProjectList /> : <ProjectGrid />}</div>
    </section>
  );
}
