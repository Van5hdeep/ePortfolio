import Link from "next/link";
import { notFound } from "next/navigation";
import { getNextProject, getProject, projects } from "@/content/projects";
import { site } from "@/content/site";
import SplitHeading from "@/components/SplitHeading";
import NextProject from "@/components/NextProject";
import Contact from "@/components/Contact";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  return { title: p ? `${p.title} — ${site.name}` : site.name };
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

  return (
    <main className="case-fade">
      {/* Hero cover: target of the walkthrough zoom (object-cover, same file as the gallery texture) */}
      <header className="relative h-[100svh] w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={project.cover} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 container-x pb-12">
          <Link href="/#work" className="label hover:text-fg transition-colors">← All work</Link>
          <SplitHeading as="h1" trigger={false} delay={0.3} className="font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold mt-4">
            {project.title}
          </SplitHeading>
          <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-3 text-sm">
            <div><dt className="label">Role</dt><dd>{project.role}</dd></div>
            <div><dt className="label">Year</dt><dd>{project.year}</dd></div>
            <div><dt className="label">Stack</dt><dd>{project.stack.join(" · ")}</dd></div>
          </dl>
        </div>
      </header>

      <div className="container-x py-24">
        {block("Overview", project.summary)}
        {block("Problem", "Placeholder describing the problem this project set out to solve.")}

        {/* Process: sticky media on one side, text scrolling on the other */}
        <div className="grid md:grid-cols-2 gap-10 py-12 border-t border-line">
          <div className="md:sticky md:top-28 self-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={project.gallery[0]} alt="" loading="lazy" className="w-full border border-line aspect-[8/5] object-cover" />
          </div>
          <div className="flex flex-col gap-24 py-4">
            <h2 className="label">Process</h2>
            {["Step one placeholder", "Step two placeholder", "Step three placeholder"].map((s, i) => (
              <div key={s}>
                <p className="label mb-3">0{i + 1}</p>
                <h3 className="font-display text-3xl font-medium mb-3">{s}</h3>
                <p className="text-muted text-lg max-w-md">Placeholder text describing this step of the process, what was tried and what was learned.</p>
              </div>
            ))}
          </div>
        </div>

        {block("Outcome", "Placeholder describing the result and what changed because of this project.")}

        <div className="grid gap-5 md:grid-cols-3 pt-12 border-t border-line">
          {project.gallery.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" loading="lazy" className="w-full border border-line aspect-[8/5] object-cover" />
          ))}
        </div>
      </div>

      <NextProject project={next} />
      <Contact />
    </main>
  );
}
