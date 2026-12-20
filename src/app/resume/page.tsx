import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/content/site";

export const metadata = { title: `Resume — ${site.name}` };

/** The CV, shown inside the site (same tab, like a project page) instead of opening a new tab. */
export default function ResumePage() {
  const r = site.resumes.find((x) => x.primary) ?? site.resumes[0];
  if (!r) notFound();
  const btn = "inline-flex items-center gap-2 border border-line px-5 py-2.5 text-xs uppercase tracking-[0.18em] transition-colors hover:border-accent hover:text-accent";
  return (
    <main className="case-fade container-x pt-36 md:pt-44 pb-24">
      <Link href="/#about" className="label hover:text-fg transition-colors">← Back</Link>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="label mb-2">Updated {r.updated}</p>
          <h1 className="font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold">Resume</h1>
        </div>
        <a href={r.file} download className={btn}>Download <span aria-hidden="true">↓</span></a>
      </div>
      <iframe
        src={`${r.file}#view=FitH&pagemode=none`}
        title={r.label}
        className="mt-10 h-[80vh] w-full border border-line bg-[#2a2a2a]"
      />
    </main>
  );
}
