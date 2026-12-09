"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const LABELS: Record<string, string> = { drag: "Drag", view: "View" };

export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = ref.current!;
    document.documentElement.classList.add("has-cursor");
    const xTo = gsap.quickTo(el, "x", { duration: 0.22, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.22, ease: "power3" });
    let state = "";
    const move = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      el.classList.add("is-on");
      const t = (e.target as Element | null)?.closest?.("[data-cursor],a,button,input,textarea");
      const s = t ? (t.getAttribute("data-cursor") ?? "link") : "";
      if (s !== state) {
        state = s;
        el.dataset.state = s;
        if (label.current) label.current.textContent = LABELS[s] ?? "";
      }
    };
    const leave = () => el.classList.remove("is-on");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <div ref={ref} className="cursor" aria-hidden="true">
      <span className="cursor-ring" />
      <span ref={label} className="cursor-label" />
    </div>
  );
}
