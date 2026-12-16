"use client";
import Link from "next/link";
import { projects } from "@/content/projects";
import ProjectLogo from "./ProjectLogo";

export default function ProjectList() {
  return (
    <ul className="border-t border-line">
      {projects.map((p, i) => (
        <li key={p.slug} className="border-b border-line">
          <Link
            href={`/work/${p.slug}`}
            className="group grid grid-cols-[2rem_1fr_auto] md:grid-cols-[3rem_1fr_minmax(0,26rem)_4rem_2rem] items-center gap-4 py-6 transition-colors hover:text-accent"
          >
            <span className="label">{String(i + 1).padStart(2, "0")}</span>
            <span className="flex items-center gap-4">
              <ProjectLogo project={p} className="size-9 md:size-11" />
              <span className="font-display text-2xl md:text-4xl font-medium">{p.title}</span>
            </span>
            <span className="hidden md:block text-sm text-muted line-clamp-2">{p.summary}</span>
            <span className="text-sm text-muted">{p.year}</span>
            <span aria-hidden="true" className="hidden md:block transition-transform duration-300 group-hover:translate-x-1">→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
