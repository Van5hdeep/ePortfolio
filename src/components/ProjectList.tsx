"use client";
import Link from "next/link";
import { projects } from "@/content/projects";

export default function ProjectList() {
  return (
    <ul className="border-t border-line">
      {projects.map((p, i) => (
        <li key={p.slug} className="border-b border-line">
          <Link
            href={`/work/${p.slug}`}
            className="group grid grid-cols-[2.5rem_1fr_auto] md:grid-cols-[4rem_1fr_16rem_6rem_2rem] items-baseline gap-4 py-6 transition-colors hover:text-accent"
          >
            <span className="label">{String(i + 1).padStart(2, "0")}</span>
            <span className="font-display text-2xl md:text-4xl font-medium">{p.title}</span>
            <span className="hidden md:block text-sm text-muted">{p.role}</span>
            <span className="text-sm text-muted">{p.year}</span>
            <span aria-hidden="true" className="hidden md:block transition-transform duration-300 group-hover:translate-x-1">→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
