import { site } from "@/content/site";
import SplitHeading from "./SplitHeading";
import { TechList } from "./TechBadge";

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="container-x py-32">
      <div className="grid gap-12 md:grid-cols-2 md:gap-20 items-start">
        <div
          role="img"
          aria-label="Portrait placeholder"
          className="relative aspect-[4/5] w-full overflow-hidden border border-line bg-[radial-gradient(ellipse_at_30%_20%,#1c2a35,#0a0a0b_70%)]"
        >
          <div className="absolute inset-0 dot-pattern opacity-70" />
          <span className="absolute bottom-5 left-5 label">Portrait placeholder</span>
        </div>
        <div>
          <p className="label mb-2">About</p>
          <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-8">
            <span id="about-title">{site.aboutHeading}</span>
          </SplitHeading>
          <div className="flex flex-col gap-5 text-lg text-muted max-w-xl">
            {site.about.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <p className="label mt-12 mb-4">Skills</p>
          <TechList ids={site.skills} label="Skills" />
          {site.resumes[0] && (
            <div className="mt-10 flex flex-wrap gap-3">
              <a href={site.resumes[0].file} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 border border-line px-7 py-4 text-sm uppercase tracking-[0.18em] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">View CV ↗</a>
              <a href={site.resumes[0].file} download className="inline-flex items-center gap-3 border border-line px-7 py-4 text-sm uppercase tracking-[0.18em] text-muted transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">Download</a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
