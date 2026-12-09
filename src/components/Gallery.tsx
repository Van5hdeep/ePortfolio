"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { projects } from "@/content/projects";
import { useViewVisibility } from "@/lib/visibility";
import { startZoom } from "@/lib/zoom";
import { gsap } from "@/lib/gsap";
import type { GalleryState } from "./GalleryScene";

const GalleryScene = dynamic(() => import("./GalleryScene"), { ssr: false });

/** DOM side of the infinite gallery: owns pointer input, hover label, click -> zoom. */
export default function Gallery() {
  const wrap = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const g = useRef<GalleryState>({
    pointer: { x: -9999, y: -9999, inside: false },
    target: { x: 0, y: 0 },
    dragging: false,
    hover: null,
    speed: 0,
  });
  useViewVisibility("gallery", wrap);

  useEffect(() => {
    const el = wrap.current!;
    const st = g.current;
    let down = false;
    let moved = 0;
    let lx = 0, ly = 0, vx = 0, vy = 0, lt = 0;
    let shown = -2;
    const titleEl = label.current!.querySelector<HTMLElement>("[data-t]")!;
    const yearEl = label.current!.querySelector<HTMLElement>("[data-y]")!;

    const rel = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      st.pointer.x = e.clientX - r.left;
      st.pointer.y = e.clientY - r.top;
      st.pointer.inside = true;
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      down = true; moved = 0; vx = vy = 0;
      lx = e.clientX; ly = e.clientY; lt = performance.now();
      rel(e);
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      rel(e);
      if (!down) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      const now = performance.now();
      const dt = Math.max(now - lt, 1);
      vx = vx * 0.6 + (dx / dt) * 16 * 0.4;
      vy = vy * 0.6 + (dy / dt) * 16 * 0.4;
      lx = e.clientX; ly = e.clientY; lt = now;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 5) st.dragging = true;
      st.target.x += dx;
      st.target.y -= dy; // world y is up
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (st.dragging) {
        // inertia
        st.target.x += vx * 14;
        st.target.y -= vy * 14;
        st.dragging = false;
        return;
      }
      const h = st.hover;
      // click: use the card under the pointer from the last frame
      if (h) {
        const r = el.getBoundingClientRect();
        const p = projects[h.idx];
        const rect = { x: r.left + h.cx - h.w / 2 + h.vw / 2, y: r.top + h.vh / 2 - h.cy - h.h / 2, w: h.w, h: h.h };
        const href = `/work/${p.slug}`;
        if (!startZoom({ src: p.cover, rect, href })) router.push(href);
      }
    };
    const onLeave = () => { if (!down) st.pointer.inside = false; };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("pointerleave", onLeave);

    // Hover label + cursor state follow the scene's hover result, driven by the shared ticker.
    const tick = () => {
      const h = st.hover;
      const idx = h && st.speed < 18 ? h.idx : -1;
      if (idx !== shown) {
        shown = idx;
        el.dataset.cursor = idx >= 0 ? "view" : "drag";
        if (idx >= 0) {
          titleEl.textContent = projects[idx].title;
          yearEl.textContent = projects[idx].year;
        }
        gsap.to(label.current, { opacity: idx >= 0 ? 1 : 0, duration: 0.25, overwrite: true });
      }
      if (h && idx >= 0 && label.current) {
        label.current.style.transform = `translate3d(${h.cx - h.w / 2 + h.vw / 2}px, ${h.vh / 2 - h.cy + h.h / 2 + 10}px, 0)`;
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [router]);

  return (
    <div className="relative">
      <div ref={wrap} data-cursor="drag" className="relative h-[calc(100svh-11rem)] min-h-[360px] select-none" style={{ touchAction: "none" }}>
        <GalleryScene g={g} />
        <div ref={label} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 opacity-0 will-change-transform">
          <div className="flex items-baseline gap-3 text-sm">
            <span data-t className="font-display text-lg font-medium" />
            <span data-y className="text-muted" />
          </div>
        </div>
      </div>
      {/* Every project stays a real link for keyboard and assistive tech. */}
      <ul className="sr-only-list">
        {projects.map((p) => (
          <li key={p.slug}>
            <a href={`/work/${p.slug}`}>{p.title}, {p.year}</a>
          </li>
        ))}
      </ul>
      {/* Touch users: a strip outside the gallery that scrolls the page normally. */}
      <div className="md:hidden flex items-center justify-center gap-2 py-4 text-xs label" style={{ touchAction: "pan-y" }}>
        Scroll <span aria-hidden="true">↓</span>
      </div>
    </div>
  );
}
