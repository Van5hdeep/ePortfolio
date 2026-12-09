"use client";
import { useState } from "react";
import { canUseGL, useCaps } from "@/lib/caps";
import SplitHeading from "./SplitHeading";
import Gallery from "./Gallery";
import ProjectList from "./ProjectList";
import StaticGrid from "./StaticGrid";

export default function Work() {
  const caps = useCaps();
  const [view, setView] = useState<"grid" | "list">("grid");
  const gl = canUseGL(caps);

  const btn = (v: "grid" | "list", text: string) => (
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
    <section id="work" aria-labelledby="work-title" className="relative pt-24">
      <div className="container-x flex items-end justify-between pb-6">
        <div>
          <p className="label mb-2">Selected Work</p>
          <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold" >
            <span id="work-title">Projects</span>
          </SplitHeading>
        </div>
        <div role="group" aria-label="View" className="flex border border-line">
          {btn("grid", "Grid")}
          {btn("list", "List")}
        </div>
      </div>
      {view === "list" ? (
        <div className="container-x pb-10"><ProjectList /></div>
      ) : !caps.ready ? (
        <div className="h-[calc(100svh-11rem)] min-h-[360px]" />
      ) : gl ? (
        <Gallery />
      ) : (
        <StaticGrid />
      )}
    </section>
  );
}
