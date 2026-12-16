"use client";
import { useRef, useState } from "react";
import { site } from "@/content/site";
import SplitHeading from "./SplitHeading";
import Link from "next/link";
import { getLenis } from "@/lib/lenis";
import { getProject } from "@/content/projects";
import ProjectLogo from "./ProjectLogo";

type Cert = { src: string; label: string };

export default function Achievements() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Cert | null>(null);

  const show = (c: Cert) => {
    setOpen(c);
    getLenis()?.stop();
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  return (
    <section id="achievements" aria-labelledby="ach-title" className="container-x py-32">
      <p className="label mb-2">Achievements</p>
      <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-16">
        <span id="ach-title">Hackathons &amp; MUNs</span>
      </SplitHeading>

      <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {site.achievements.map((a) => (
          <li key={a.title} className="flex min-w-0 flex-col border border-line p-5 md:p-8">
            <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:justify-between">
              <div>
                <p className="label">{a.org}</p>
                <h3 className="mt-2 font-display text-2xl md:text-3xl font-medium">{a.title}</h3>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 border border-accent/40 px-3 py-1 text-xs uppercase tracking-[0.18em] text-accent">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
                {a.result}
              </span>
            </div>
            <p className="mt-4 text-muted">{a.line}</p>
            {a.project && getProject(a.project) && (() => {
              const p = getProject(a.project)!;
              return (
                <Link href={`/work/${p.slug}`} className="group mt-8 flex items-center gap-4 border border-line p-4 transition-colors hover:border-accent/50">
                  <ProjectLogo project={p} className="size-12" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-xl font-medium transition-colors group-hover:text-accent">{p.title}</span>
                    <span className="block truncate text-sm text-muted">The project that reached the finals</span>
                  </span>
                  <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                </Link>
              );
            })()}

            <div className="mt-auto pt-8">
              {a.certificates.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {a.certificates.map((c) => (
                    <button
                      key={c.src}
                      type="button"
                      onClick={() => show(c)}
                      aria-label={`View certificate: ${c.label}`}
                      className="group text-left"
                    >
                      <span className="block overflow-hidden border border-line aspect-[842/595] bg-white/5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.src}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover opacity-80 transition-[opacity,transform] duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
                        />
                      </span>
                      <span className="mt-2 block text-xs text-muted transition-colors group-hover:text-fg">{c.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted">
                  <span aria-hidden="true" className="soon-dot size-1.5 rounded-full bg-muted" />
                  {a.note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={open ? `Certificate: ${open.label}` : "Certificate"}
        onClose={() => { getLenis()?.start(); setOpen(null); }}
        onClick={(e) => { if (e.target === dialog.current) close(); }}
        className="m-auto max-h-[92svh] max-w-[92vw] overflow-visible bg-transparent p-0 text-fg backdrop:bg-black/85"
      >
        {open && (
          <figure className="w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.src} alt={`Certificate: ${open.label}`} className="block h-auto max-h-[80svh] w-auto max-w-[min(92vw,1100px)]" />
            <figcaption className="mt-4 flex items-center justify-between gap-4 text-sm text-muted">
              <span>{open.label}</span>
              <button type="button" onClick={close} className="border border-line px-4 py-2 text-xs uppercase tracking-[0.18em] text-fg hover:border-accent hover:text-accent">
                Close
              </button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </section>
  );
}
