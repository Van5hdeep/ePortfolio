"use client";
import { useRef, useState } from "react";
import { site } from "@/content/site";
import SplitHeading from "./SplitHeading";
import Magnetic from "./Magnetic";
import { gsap } from "@/lib/gsap";

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useRef<HTMLDivElement>(null);

  const copy = async () => {
    try { await navigator.clipboard.writeText(site.email); } catch {}
    setCopied(true);
    gsap.fromTo(toast.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out", overwrite: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      gsap.to(toast.current, { opacity: 0, y: 12, duration: 0.3, onComplete: () => setCopied(false) });
    }, 1800);
  };

  const pill = "block border border-line px-8 py-4 text-sm uppercase tracking-[0.18em] hover:border-accent hover:text-accent transition-colors";

  return (
    <footer id="contact" className="container-x pt-32 pb-10">
      <p className="label mb-4">Contact</p>
      <SplitHeading as="h2" className="font-display text-[clamp(3rem,11vw,10rem)] leading-[0.95] font-semibold tracking-tight">
        {site.footerLine}
      </SplitHeading>
      <div className="mt-14 flex flex-wrap gap-3 -m-3 p-3">
        <Magnetic>
          <button type="button" onClick={copy} className={pill} aria-label={`Copy email address ${site.email}`}>
            Email
          </button>
        </Magnetic>
        {site.socials.map((s) => (
          <Magnetic key={s.label}>
            <a href={s.href} className={pill}>{s.label}</a>
          </Magnetic>
        ))}
      </div>
      <div ref={toast} role="status" aria-live="polite" className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[60] border border-line bg-bg px-5 py-3 text-sm opacity-0">
        {copied ? `Copied ${site.email}` : ""}
      </div>
      <div className="mt-28 flex items-center justify-between border-t border-line pt-6 text-sm text-muted">
        <span>© 2026 {site.name}</span>
        <span className="label">Placeholder content</span>
      </div>
    </footer>
  );
}
