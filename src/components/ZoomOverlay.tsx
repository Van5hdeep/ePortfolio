"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { onZoom } from "@/lib/zoom";
import { getLenis } from "@/lib/lenis";

/**
 * Walkthrough zoom. A fixed image sits exactly over the clicked card, then scales (transform only)
 * until it covers the viewport, which is the case study hero. Fades out once the new route mounts.
 */
export default function ZoomOverlay() {
  const wrap = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const active = useRef(false);
  const fromPath = useRef(pathname);

  useEffect(() => {
    onZoom((r) => {
      if (active.current) return;
      const w = wrap.current!;
      const i = img.current!;
      active.current = true;
      fromPath.current = window.location.pathname;
      getLenis()?.stop();
      i.src = r.src;
      gsap.set(i, { width: r.rect.w, height: r.rect.h, x: r.rect.x, y: r.rect.y, scale: 1, transformOrigin: "0 0" });
      gsap.set(w, { opacity: 1, visibility: "visible" });
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const s = Math.max(vw / r.rect.w, vh / r.rect.h);
      // Dim in step with the expand so it lands at the case study header's darkness (no bright flash).
      gsap.fromTo(dim.current, { opacity: 0 }, { opacity: 0.72, duration: 0.9, ease: "power2.in" });
      gsap.to(i, {
        scale: s,
        x: (vw - r.rect.w * s) / 2,
        y: (vh - r.rect.h * s) / 2,
        duration: 0.9,
        ease: "expo.inOut",
        onComplete: () => router.push(r.href),
      });
    });
    return () => onZoom(null);
  }, [router]);

  // Route changed while zoomed: reveal the page by fading the overlay out.
  useEffect(() => {
    if (!active.current || pathname === fromPath.current) return;
    const w = wrap.current!;
    // two frames so the new hero image has painted
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        window.scrollTo(0, 0);
        gsap.to(w, {
          opacity: 0,
          duration: 0.5,
          ease: "power2.out",
          onComplete: () => {
            gsap.set(w, { visibility: "hidden" });
            active.current = false;
            getLenis()?.start();
          },
        });
      }),
    );
  }, [pathname]);

  return (
    <div ref={wrap} aria-hidden="true" className="fixed inset-0 z-[80] pointer-events-none overflow-hidden" style={{ visibility: "hidden", opacity: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} alt="" className="absolute left-0 top-0 max-w-none object-cover" />
      <div ref={dim} className="absolute inset-0 bg-bg opacity-0" />
    </div>
  );
}
