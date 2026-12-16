"use client";
import Link from "next/link";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import type { Project } from "@/content/projects";
import { startZoom } from "@/lib/zoom";
import { useCaps } from "@/lib/caps";
import ProjectLogo from "./ProjectLogo";

export default function NextProject({ project }: { project: Project }) {
  const img = useRef<HTMLImageElement>(null);
  const router = useRouter();
  const caps = useCaps();
  const href = `/work/${project.slug}`;
  return (
    <section aria-label="Next project" className="container-x py-32">
      <p className="label mb-6">Next project</p>
      <Link
        href={href}
        data-cursor="view"
        className="group block"
        onClick={(e) => {
          if (caps.reduced || e.metaKey || e.ctrlKey || e.shiftKey || !img.current) return;
          e.preventDefault();
          const r = img.current.getBoundingClientRect();
          if (!startZoom({ src: project.cover, rect: { x: r.left, y: r.top, w: r.width, h: r.height }, href })) router.push(href);
        }}
      >
        <div className="mb-8 flex items-center gap-4 md:gap-6">
          <ProjectLogo project={project} className="size-10 md:size-16" />
          <h2 className="font-display text-[clamp(2.5rem,9vw,8rem)] leading-none font-semibold transition-colors group-hover:text-accent">
            {project.title}
          </h2>
        </div>
        <div className="relative overflow-hidden border border-line aspect-[8/5] max-w-3xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={img} src={project.cover} alt="" loading="lazy" className="size-full object-cover opacity-70 transition-[opacity,transform] duration-700 group-hover:opacity-100 group-hover:scale-[1.03]" />
        </div>
      </Link>
    </section>
  );
}
