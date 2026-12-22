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
import ReadingProgress from "@/components/ReadingProgress";
import { ViewTransition } from "react";
import { siGithub } from "simple-icons";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return { title: site.name };
  const title = `${p.title} | ${site.name}`;
  return { title, description: p.summary, openGraph: { type: "article", siteName: site.name, url: `/work/${slug}`, title, description: p.summary, images: [{ url: `/projects/${slug}/share.jpg`, width: 1200, height: 630, alt: p.slides[0].alt }] } };
}

export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const next = getNextProject(slug);

  const btn = "inline-flex items-center gap-2 min-h-11 border border-line px-5 text-xs uppercase tracking-[0.16em] transition-colors hover:border-accent hover:text-accent";

  return (
    <main data-article id="main" tabIndex={-1} className="outline-none">
      <ReadingProgress />
      {/* Everything a busy reader needs: what, problem, role, result, links */}
      <header className="relative w-full">
        <div className="container-x w-full pt-28 md:pt-36 pb-10">
          <Link href="/#work" className="label hover:text-fg transition-colors">← All work</Link>
          <div className="mt-6 flex items-center gap-4 md:gap-6">
            <ProjectLogo project={project} className="size-12 md:size-20" />
            <SplitHeading as="h1" trigger={false} delay={0.3} className="font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold">
              {project.title}
            </SplitHeading>
          </div>
          <p className="mt-6 max-w-3xl text-lg md:text-xl">{project.summary}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {project.links.live && (
              <a href={project.links.live} target="_blank" rel="noopener noreferrer" className={`${btn} border-fg/60`}>
                Live site <span aria-hidden="true">↗</span>
              </a>
            )}
            <a href={project.links.repo} target="_blank" rel="noopener noreferrer" className={btn}>
              <BrandIcon icon={siGithub} className="size-3.5" /> Code <span aria-hidden="true">↗</span>
            </a>
            {project.demo && <p className="text-sm text-muted">Demo login: ID <b className="text-fg">{project.demo.id}</b>, password <b className="text-fg">{project.demo.pass}</b></p>}
          </div>
          <dl className="mt-10 grid gap-6 border-t border-line pt-7 md:grid-cols-[2fr_1fr_2fr] md:gap-12">
            <div><dt className="label mb-2">Problem</dt><dd>{project.problem}</dd></div>
            <div><dt className="label mb-2">Role</dt><dd>{project.role}, {project.year}</dd></div>
            <div><dt className="label mb-2">Result</dt><dd>{project.outcome}</dd></div>
          </dl>
        </div>
      </header>

      <div className="container-x pb-12">
        {/* Screens: slideshow in a browser window */}
        <section aria-label="Screens" className="pb-14">
          <h2 className="sr-only">Screens</h2>
          <ViewTransition name={`shot-${project.slug}`} share="shot-grow" default="none">
          <div className="mx-auto max-w-6xl">
            <BrowserSlideshow slides={project.slides} url={project.links.live ?? `${project.title} demo`} label={`${project.title} screenshots`} />
          </div>
          </ViewTransition>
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
