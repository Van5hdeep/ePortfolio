"use client";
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
  // the email copy notice sits right under the Email button; other copies (Discord) keep the bottom toast
  const [emailMessage, setEmailMessage] = useState("");
  const emailToast = useRef<HTMLSpanElement>(null);

  const copy = async (text: string, what: string, underEmail = false) => {
    try { await navigator.clipboard.writeText(text); } catch {}
    const el = underEmail ? emailToast : toast;
    const set = underEmail ? setEmailMessage : setMessage;
    const dy = underEmail ? -6 : 12;
    set(`Copied ${what}: ${text}`);
    gsap.fromTo(el.current, { opacity: 0, y: dy }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out", overwrite: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      gsap.to(el.current, { opacity: 0, y: dy, duration: 0.3, onComplete: () => set("") });
    }, 2000);
  };

  const pill = "inline-flex items-center gap-3 border border-line px-7 py-4 text-sm uppercase tracking-[0.18em] transition-colors hover:border-[var(--brand,var(--accent))] hover:text-[var(--brand,var(--accent))]";
  const primary = site.socials.filter((s) => s.label === "GitHub" || s.label === "LinkedIn");
  const icon = "grid size-10 place-items-center border border-line text-muted transition-colors hover:border-[var(--brand,var(--accent))] hover:text-[var(--brand,var(--accent))]";

  return (
    <footer id="contact" className="container-x pt-32 pb-10">
      <p className="label mb-4">Contact</p>
      <SplitHeading as="h2" className="font-display text-[clamp(3rem,11vw,10rem)] leading-[0.95] font-semibold tracking-tight">
        {site.footerLine}
      </SplitHeading>
      <div className="mt-14 flex flex-wrap gap-3 -m-3 p-3">
        <Magnetic>
          <span className="relative inline-block">
            <button type="button" onClick={() => copy(site.email, "email", true)} style={brandVar(mailIcon)} className={pill} aria-label={`Copy email address ${site.email}`}>
              <BrandIcon icon={mailIcon} /> Email
            </button>
            {/* the copy notice sits directly under the Email button */}
            <span ref={emailToast} role="status" aria-live="polite" className="pointer-events-none absolute left-0 top-full z-10 mt-2 whitespace-nowrap border border-line bg-bg px-4 py-2 text-sm opacity-0">{emailMessage}</span>
          </span>
        </Magnetic>
        {site.resumes[0] && (
          <Magnetic>
            <a href={site.resumes[0].file} target="_blank" rel="noopener noreferrer" className={pill}>Resume ↗</a>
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
      <p className="mt-6 text-sm text-muted">{site.email}</p>
      <div ref={toast} role="status" aria-live="polite" className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[60] border border-line bg-bg px-5 py-3 text-sm opacity-0">
        {message}
      </div>
      <div className="mt-28 flex flex-col-reverse gap-6 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 {site.name}</span>
        <ul aria-label="Social profiles" className="flex flex-wrap gap-2">
          {site.socials.map((s) => (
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
