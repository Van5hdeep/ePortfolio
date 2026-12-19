"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { getLenis } from "@/lib/lenis";

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // IntersectionObserver sentinel: no scroll listener.
    const s = document.createElement("div");
    s.style.cssText = "position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none";
    document.body.prepend(s);
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(s);
    return () => { io.disconnect(); s.remove(); };
  }, []);

  useEffect(() => {
    const l = getLenis();
    if (open) l?.stop();
    else l?.start();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); getLenis()?.start(); };
  }, [open]);

  return (
    <>
      <header data-normal-only
        data-intro-hide
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between container-x py-5 border-b ${
          scrolled ? "border-line bg-bg/90" : "border-transparent"
        }`}
      >
        <Link href="/" aria-label={`${site.name}, home`} className="font-display text-xl font-semibold tracking-wide" onClick={() => setOpen(false)}>
          {site.monogram}
        </Link>
        <nav aria-label="Primary" className="hidden md:flex gap-4 lg:gap-8 xl:gap-10">
          {site.nav.map((n) => (
            <Link key={n.label} href={n.href} className="text-sm text-muted hover:text-fg transition-colors">
              {n.label}
            </Link>
          ))}
          {site.resumes[0] && <a href={site.resumes[0].file} target="_blank" rel="noopener noreferrer" className="text-sm text-muted hover:text-fg transition-colors">Resume ↗</a>}
        </nav>
        <button
          type="button"
          className="md:hidden text-sm text-fg"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <div
        id="mobile-menu"
        data-normal-only
        className={`fixed inset-0 z-40 bg-bg md:hidden flex flex-col justify-center gap-6 container-x transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!open}
        inert={!open}
      >
        {site.nav.map((n) => (
          <Link key={n.label} href={n.href} onClick={() => setOpen(false)} className="font-display text-5xl font-semibold">
            {n.label}
          </Link>
        ))}
        {site.resumes[0] && <a href={site.resumes[0].file} target="_blank" rel="noopener noreferrer" className="font-display text-5xl font-semibold">Resume ↗</a>}
      </div>
    </>
  );
}
