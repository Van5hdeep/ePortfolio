"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { site, type Achievement, type Certificate } from "@/content/site";
import { getProject } from "@/content/projects";
import { getLenis } from "@/lib/lenis";
import SplitHeading from "./SplitHeading";
import ProjectLogo from "./ProjectLogo";
import Stats from "./Stats";

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex w-fit shrink-0 items-center gap-2 border border-accent/40 px-3 py-1 text-xs uppercase tracking-[0.18em] text-accent">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
      {children}
    </span>
  );
}

/** A certificate in a gallery-style frame: dark moulding, light mat, then the certificate. */
export function FramedCertificate({ c }: { c: Certificate }) {
  return (
    <figure>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h4 className="font-display text-xl md:text-2xl font-medium">{c.title}</h4>
        <span className="label">{c.type}</span>
      </div>
      <div className="rounded-[3px] bg-gradient-to-br from-[#2c2c31] via-[#1a1a1d] to-[#26262a] p-2.5 md:p-3.5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-black/60">
        <div className="bg-[#efece4] p-2.5 md:p-5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.src} alt={`${c.title}: ${c.caption}`} loading="lazy" className="block h-auto w-full ring-1 ring-black/10" />
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-muted">{c.caption}</figcaption>
    </figure>
  );
}

export default function Achievements() {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState<Achievement | null>(null);

  const show = (a: Achievement, btn: HTMLButtonElement) => {
    opener.current = btn;
    setOpen(a);
    getLenis()?.stop();
    dialog.current?.showModal();
    dialog.current?.scrollTo({ top: 0 });
  };
  const close = () => dialog.current?.close();
  const project = open?.project ? getProject(open.project) : undefined;

  return (
    <section id="achievements" aria-labelledby="ach-title" className="container-x scroll-mt-10 pt-16 pb-10 md:pt-28 md:pb-24">
      <p className="label mb-2">Achievements</p>
      <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-8 md:mb-12">
        <span id="ach-title">Hackathons &amp; MUNs</span>
      </SplitHeading>

      <ul className="grid grid-cols-1 gap-4 md:gap-6 md:grid-cols-2">
        {site.achievements.map((a) => (
          <li key={a.id} className="min-w-0">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={(e) => show(a, e.currentTarget)}
              className="group flex h-full w-full flex-col border border-line p-5 text-left transition-colors hover:border-accent/50 md:p-8"
            >
              <div className="flex w-full flex-col-reverse items-start gap-4 sm:max-md:flex-row sm:max-md:justify-between lg:flex-row lg:justify-between">
                <div>
                  <p className="label">{a.org} · {a.kind}</p>
                  <h3 className="mt-2 font-display text-2xl md:text-3xl font-medium transition-colors group-hover:text-accent">{a.title}</h3>
                </div>
                <Badge>{a.result}</Badge>
              </div>
              {a.stats && <Stats facts={a.stats} />}
              <p className="mt-4 text-muted">{a.short ?? a.line}</p>
              <div className="mt-auto flex w-full items-center justify-between gap-4 pt-4 md:pt-10">
                <span className="font-display text-2xl tabular-nums text-fg/80">{a.year}</span>
                <span className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted transition-colors group-hover:text-accent">
                  View details <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        data-lenis-prevent
        aria-labelledby="ach-dialog-title"
        onClose={() => {
          getLenis()?.start();
          setOpen(null);
          opener.current?.focus();
        }}
        onClick={(e) => { if (e.target === dialog.current) close(); }}
        className="m-auto max-h-[92svh] w-[min(94vw,62rem)] overflow-y-auto outline-none overscroll-contain border border-line bg-bg p-0 text-fg backdrop:bg-black/85"
      >
        {open && (
          <article className="p-6 md:p-12">
            <div className="flex items-start justify-between gap-6">
              <div className="min-w-0">
                <p className="label">{open.org} · {open.kind}</p>
                <h3 id="ach-dialog-title" className="mt-3 font-display text-4xl md:text-6xl font-semibold leading-[0.95]">{open.title}</h3>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="grid size-10 shrink-0 place-items-center border border-line text-muted transition-colors hover:border-accent hover:text-accent"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            <dl className="mt-8 flex flex-wrap items-end gap-x-12 gap-y-5 text-sm">
              <div><dt className="label">Year</dt><dd className="mt-1 font-display text-2xl tabular-nums">{open.year}</dd></div>
              <div><dt className="label">Date of participation</dt><dd className="mt-1">{open.dates}</dd></div>
              <div><dt className="label mb-1.5">Result</dt><dd><Badge>{open.result}</Badge></dd></div>
            </dl>

            <div className="mt-10 grid gap-6 border-t border-line pt-8 md:grid-cols-[1fr_2fr]">
              <h4 className="label pt-1">About the event</h4>
              <div className="flex flex-col gap-4 text-lg text-muted">
                {open.about.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </div>

            {project && (
              <Link
                href={`/work/${project.slug}`}
                onClick={close}
                className="group mt-8 flex items-center gap-4 border border-line p-4 transition-colors hover:border-accent/50"
              >
                <ProjectLogo project={project} className="size-12" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl font-medium transition-colors group-hover:text-accent">{project.title}</span>
                  <span className="block truncate text-sm text-muted">The project I entered with</span>
                </span>
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
              </Link>
            )}

            <div className="mt-12 border-t border-line pt-8">
              <h4 className="label mb-8">{open.certificates.length > 1 ? "Certificates" : "Certificate"}</h4>
              <div className="flex flex-col gap-14">
                {open.certificates.map((c) => <FramedCertificate key={c.src} c={c} />)}
              </div>
            </div>
          </article>
        )}
      </dialog>
    </section>
  );
}
