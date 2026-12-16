import Link from "next/link";
import { notFound } from "next/navigation";
import { getNextProject, getProject, projects } from "@/content/projects";
import { site } from "@/content/site";
import SplitHeading from "@/components/SplitHeading";
import NextProject from "@/components/NextProject";
import Contact from "@/components/Contact";
import ProjectLogo from "@/components/ProjectLogo";
import BrowserSlideshow from "@/components/BrowserSlideshow";
import { TechList } from "@/components/TechBadge";
import BrandIcon from "@/components/BrandIcon";
import { siGithub } from "simple-icons";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  return { title: p ? `${p.title} — ${site.name}` : site.name, description: p?.summary };
}

export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const next = getNextProject(slug);

  const block = (title: string, body: string) => (
    <div className="grid md:grid-cols-[1fr_2fr] gap-6 py-12 border-t border-line">
      <h2 className="label pt-2">{title}</h2>
      <p className="text-xl text-muted max-w-2xl">{body}</p>
    </div>
  );

  const btn = "inline-flex items-center gap-2 border border-line px-5 py-2.5 text-xs uppercase tracking-[0.18em] transition-colors hover:border-accent hover:text-accent";

  return (
    <main className="case-fade">
      {/* Header: logo-led, no screenshot (screenshots live only in the Screens section) */}
      <header className="relative w-full">
        <div className="container-x w-full pt-36 md:pt-44 pb-12">
          <Link href="/#work" className="label hover:text-fg transition-colors">← All work</Link>
          <div className="mt-6 flex items-center gap-4 md:gap-6">
            <ProjectLogo project={project} className="size-12 md:size-20" />
            <SplitHeading as="h1" trigger={false} delay={0.3} className="font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold">
              {project.title}
            </SplitHeading>
          </div>
          <p className="mt-6 max-w-2xl text-lg text-muted">{project.summary}</p>
          <dl className="mt-8 flex flex-wrap items-end gap-x-12 gap-y-5 text-sm">
            <div><dt className="label">Role</dt><dd>{project.role}</dd></div>
            <div><dt className="label">Year</dt><dd>{project.year}</dd></div>
            <div className="flex flex-wrap gap-3">
              {project.links.live && (
                <a href={project.links.live} target="_blank" rel="noopener noreferrer" className={btn}>
                  Live site <span aria-hidden="true">↗</span>
                </a>
              )}
              <a href={project.links.repo} target="_blank" rel="noopener noreferrer" className={btn}>
                <BrandIcon icon={siGithub} className="size-3.5" /> Code <span aria-hidden="true">↗</span>
              </a>
            </div>
          </dl>
        </div>
      </header>

      <div className="container-x py-24">
        {block("Problem", project.problem)}

        {/* Screens: slideshow in a browser window */}
        <section aria-label="Screens" className="py-16 border-t border-line">
          <h2 className="label mb-10">Screens</h2>
          <div className="mx-auto max-w-5xl">
            <BrowserSlideshow slides={project.slides} url={project.links.live ?? `${project.title} demo`} label={`${project.title} screenshots`} />
          </div>
        </section>

        <div className="py-12 border-t border-line">
          <h2 className="label mb-10">Process</h2>
          <ol className="grid gap-12 md:grid-cols-3 md:gap-10">
            {project.process.map((s, i) => (
              <li key={s.title}>
                <p className="label mb-3">0{i + 1}</p>
                <h3 className="font-display text-2xl md:text-3xl font-medium mb-3">{s.title}</h3>
                <p className="text-muted text-lg">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>

        {block("Outcome", project.outcome)}

        <div className="grid md:grid-cols-[1fr_2fr] gap-6 py-12 border-t border-line">
          <h2 className="label pt-2">Built with</h2>
          <TechList ids={project.stack} label={`${project.title} tech stack`} />
        </div>
      </div>

      <NextProject project={next} />
      <Contact />
    </main>
  );
}
