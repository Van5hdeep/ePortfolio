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
    let px = -1, py = -1;
    const move = (e: PointerEvent) => {
      px = e.clientX; py = e.clientY;
      xTo(px); yTo(py);
      el.classList.add("is-on");
    };
    // State is re-read every tick (single gsap loop) so it follows content that moves under a still pointer.
    const tick = () => {
      if (px < 0) return;
      const t = document.elementFromPoint(px, py)?.closest("[data-cursor],a,button,input,textarea");
      const s = t ? (t.getAttribute("data-cursor") ?? "link") : "";
      if (s !== state) {
        state = s;
        el.dataset.state = s;
        if (label.current) label.current.textContent = LABELS[s] ?? "";
      }
    };
    gsap.ticker.add(tick);
    const leave = () => el.classList.remove("is-on");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      gsap.ticker.remove(tick);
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
