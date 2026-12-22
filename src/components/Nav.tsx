"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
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

  // Which section is under the middle of the screen: marks its link.
  const path = usePathname(), [seen, setHere] = useState(""), here = path === "/" ? seen : "";
  useEffect(() => {
    if (path !== "/") return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setHere(e.target.id); }), { rootMargin: "-45% 0px -54% 0px" });
    ["hero", "work", "achievements", "experience", "about", "education", "contact"].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [path]);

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
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between container-x py-3 border-b ${
          scrolled ? "border-line bg-bg/90" : "border-transparent"
        }`}
      >
        <Link href="/" aria-label={`${site.monogram}, ${site.name}, home`} className="inline-flex min-h-11 items-center font-display text-xl font-semibold tracking-wide" onClick={() => setOpen(false)}>
          {site.monogram}
        </Link>
        <nav aria-label="Primary" className="hidden md:flex gap-4 lg:gap-8 xl:gap-10">
          {site.nav.map((n) => (
            <Link key={n.label} href={n.href} aria-current={here && n.href === `/#${here}` ? "location" : undefined} className="nav-link text-sm text-muted hover:text-fg transition-colors">
              {n.label}
            </Link>
          ))}
          {site.resumes[0] && <Link href="/resume" aria-current={path === "/resume" ? "page" : undefined} className="nav-link text-sm text-muted hover:text-fg transition-colors">Resume</Link>}
        </nav>
        <button
          type="button"
          className="-my-2 -mr-2 min-h-11 px-2 md:hidden text-sm text-fg"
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
        {site.resumes[0] && <Link href="/resume" onClick={() => setOpen(false)} className="font-display text-5xl font-semibold">Resume</Link>}
      </div>
    </>
  );
}
