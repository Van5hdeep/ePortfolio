"use client";
import Link from "next/link";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { projects } from "@/content/projects";
import { startZoom } from "@/lib/zoom";
import { useCaps } from "@/lib/caps";
import ProjectLogo from "./ProjectLogo";

/** No-WebGL / reduced-motion fallback: plain CSS grid, real links, same zoom when motion is allowed. */
export default function StaticGrid() {
  const caps = useCaps();
  const router = useRouter();
  const imgs = useRef<Record<string, HTMLImageElement | null>>({});

  return (
    <ul className="grid gap-5 sm:grid-cols-2 container-x pb-10">
      {projects.map((p) => (
        <li key={p.slug}>
          <Link
            href={`/work/${p.slug}`}
            className="group block"
            onClick={(e) => {
              if (caps.reduced || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              const img = imgs.current[p.slug];
              if (!img) return;
              e.preventDefault();
              const r = img.getBoundingClientRect();
              const href = `/work/${p.slug}`;
              if (!startZoom({ src: p.cover, rect: { x: r.left, y: r.top, w: r.width, h: r.height }, href })) router.push(href);
            }}
          >
            <div className="relative overflow-hidden border border-line aspect-[8/5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={(el) => { imgs.current[p.slug] = el; }}
                src={p.cover}
                alt=""
                loading="lazy"
                className="size-full object-cover opacity-70 transition-[opacity,transform] duration-500 group-hover:opacity-100 group-hover:scale-[1.03]"
              />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="flex items-center gap-3">
                <ProjectLogo project={p} className="size-7" />
                <span className="font-display text-lg font-medium">{p.title}</span>
              </span>
              <span className="text-sm text-muted">{p.year}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
