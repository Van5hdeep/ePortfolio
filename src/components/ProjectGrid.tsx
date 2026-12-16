import Link from "next/link";
import { projects } from "@/content/projects";
import ProjectLogo from "./ProjectLogo";
import { TechList } from "./TechBadge";

/** Plain responsive grid of project cards. Columns fill in as more projects are added. Logos only, no screenshots. */
export default function ProjectGrid() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-5">
      {projects.map((p) => (
        <li key={p.slug} className="min-w-0">
          <Link
            href={`/work/${p.slug}`}
            className="group flex h-full flex-col border border-line p-6 transition-colors hover:border-accent/50"
          >
            <div className="flex items-start justify-between gap-4">
              <ProjectLogo project={p} className="size-14 transition-transform duration-500 group-hover:scale-105" />
              <span className="text-sm text-muted">{p.year}</span>
            </div>
            <h3 className="mt-8 font-display text-3xl font-medium transition-colors group-hover:text-accent">{p.title}</h3>
            <p className="mt-3 text-muted line-clamp-3">{p.summary}</p>
            <TechList ids={p.stack.slice(0, 4)} label={`${p.title} main tech`} className="mt-6" />
            <span className="mt-auto flex items-center gap-2 pt-8 text-xs uppercase tracking-[0.18em] text-muted transition-colors group-hover:text-accent">
              View project <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
