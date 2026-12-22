import Link from "next/link";
import { notFound } from "next/navigation";
import ResumeSheet from "@/components/ResumeSheet";
import { site } from "@/content/site";

const about = `The resume of ${site.name}. ${site.intro}`;
export const metadata = {
  title: `Resume | ${site.name}`, description: about,
  openGraph: { type: "website" as const, siteName: site.name, url: "/resume", title: `Resume | ${site.name}`, description: about, images: "/opengraph-image.png" },
};

/** The CV, shown inside the site (same tab, like a project page) instead of opening a new tab. */
export default function ResumePage() {
  const r = site.resumes.find((x) => x.primary) ?? site.resumes[0];
  if (!r) notFound();
  const btn = "inline-flex items-center gap-2 min-h-11 border border-line px-5 text-xs uppercase tracking-[0.18em] transition-colors hover:border-accent hover:text-accent";
  return (
    <main id="main" tabIndex={-1} className="case-fade outline-none container-x pt-36 md:pt-44 pb-24">
      <Link href="/#about" className="label hover:text-fg transition-colors">← Back</Link>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="label mb-2">Updated {r.updated}</p>
          <h1 className="font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold">Resume</h1>
        </div>
        <a href={r.file} download className={btn}>Download <span aria-hidden="true">↓</span></a>
      </div>
      <ResumeSheet file={r.file} label={r.label} />
    </main>
  );
}
