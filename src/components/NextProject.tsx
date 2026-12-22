import Link from "next/link";
import type { Project } from "@/content/projects";
import ProjectLogo from "./ProjectLogo";

export default function NextProject({ project }: { project: Project }) {
  return (
    <section aria-label="Next project" className="container-x py-16 md:py-24">
      <p className="label mb-6">Next project</p>
      <Link href={`/work/${project.slug}`} className="group block border-t border-line pt-10">
        <div className="flex items-center gap-4 md:gap-6">
          <ProjectLogo project={project} className="size-10 md:size-16" />
          <h2 className="font-display text-[clamp(2.5rem,9vw,8rem)] leading-none font-semibold transition-colors group-hover:text-accent">
            {project.title}
          </h2>
          <span aria-hidden="true" className="ml-auto hidden text-4xl text-muted transition-[color,transform] duration-300 group-hover:translate-x-2 group-hover:text-accent md:block">→</span>
        </div>
        <p className="mt-6 max-w-2xl text-muted">{project.short}</p>
      </Link>
    </section>
  );
}
