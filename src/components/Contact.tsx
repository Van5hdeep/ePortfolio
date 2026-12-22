"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { mailIcon, site } from "@/content/site";
import SplitHeading from "./SplitHeading";
import Magnetic from "./Magnetic";
import BrandIcon, { brandVar } from "./BrandIcon";
import { gsap } from "@/lib/gsap";

export default function Contact() {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useRef<HTMLDivElement>(null);

  const copy = async (text: string, what: string) => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { ok = false; }
    setMessage(ok ? `Copied ${what}: ${text}` : `Your browser blocked copying. The ${what} is ${text}`);
    gsap.fromTo(toast.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out", overwrite: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      gsap.to(toast.current, { opacity: 0, y: 12, duration: 0.3, onComplete: () => setMessage("") });
    }, 2000);
  };

  const pill = "inline-flex items-center gap-3 border border-line px-5 py-3.5 text-sm md:px-7 md:py-4 uppercase tracking-[0.18em] transition-colors hover:border-[var(--brand,var(--accent))] hover:text-[var(--brand,var(--accent))]";
  const primary = site.socials.filter((s) => s.label === "GitHub" || s.label === "LinkedIn");
  const icon = "grid size-10 place-items-center border border-line text-muted transition-colors hover:border-[var(--brand,var(--accent))] hover:text-[var(--brand,var(--accent))]";

  return (
    <footer id="contact" className="container-x scroll-mt-10 pt-10 pb-8 md:pt-28">
      <p className="label mb-4">Contact</p>
      <SplitHeading as="h2" className="font-display text-[clamp(3rem,11vw,10rem)] leading-[0.95] font-semibold tracking-tight">
        {site.footerLine}
      </SplitHeading>
      <div className="mt-7 md:mt-10 flex flex-wrap gap-3 -m-3 p-3">
        <Magnetic>
          <button type="button" onClick={() => copy(site.email, "email")} style={brandVar(mailIcon)} className={pill} aria-label={`Copy email address ${site.email}`}>
            <BrandIcon icon={mailIcon} /> Copy email
          </button>
        </Magnetic>
        {site.resumes[0] && (
          <Magnetic>
            <Link href="/resume" className={pill}>Resume</Link>
          </Magnetic>
        )}
        {primary.map((s) =>
          "href" in s ? (
            <Magnetic key={s.label}>
              <a href={s.href} target="_blank" rel="noopener noreferrer" style={brandVar(s.icon)} className={pill}>
                <BrandIcon icon={s.icon} /> {s.label}
              </a>
            </Magnetic>
          ) : null,
        )}
      </div>
      <p className="mt-4"><a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center underline decoration-white/30 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent">{site.email}</a></p>
      <div ref={toast} role="status" aria-live="polite" className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[60] border border-line bg-bg px-5 py-3 text-sm opacity-0">
        {message}
      </div>
      <div className="mt-10 md:mt-16 flex flex-col-reverse gap-6 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 {site.name}</span>
        <ul aria-label="Social profiles" className="flex flex-wrap gap-2">
          {/* GitHub and LinkedIn already have their own buttons above */}
          {site.socials.filter((s) => s.label !== "GitHub" && s.label !== "LinkedIn").map((s) => (
            <li key={s.label} style={brandVar(s.icon)}>
              {"href" in s ? (
                <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label} className={icon}>
                  <BrandIcon icon={s.icon} />
                </a>
              ) : (
                <button type="button" onClick={() => copy(s.copy, `${s.label} username`)} aria-label={`Copy ${s.label} username ${s.copy}`} title={`${s.label}: ${s.copy}`} className={icon}>
                  <BrandIcon icon={s.icon} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
