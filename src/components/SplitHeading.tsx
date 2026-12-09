"use client";
import { useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { introPlayed, introReady } from "@/lib/intro";

type Props = { children: React.ReactNode; as?: "h1" | "h2" | "h3" | "p"; className?: string; delay?: number; trigger?: boolean; afterIntro?: boolean };

/** Line-by-line masked reveal. Real HTML text stays in the DOM. */
export default function SplitHeading({ children, as: Tag = "h2", className, delay = 0, trigger = true, afterIntro = false }: Props) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        let split: SplitText | undefined;
        Promise.all([document.fonts.ready, afterIntro ? introReady : Promise.resolve()]).then(() => {
          if (!ref.current) return;
          // The dot intro already placed this text exactly: no second animation.
          if (afterIntro && introPlayed()) return;
          split = SplitText.create(el, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                yPercent: 110,
                duration: 1,
                ease: "power4.out",
                stagger: 0.09,
                delay,
                ...(trigger ? { scrollTrigger: { trigger: el, start: "top 88%", once: true } } : {}),
              }),
          });
        });
        return () => split?.revert();
      });
    },
    { scope: ref },
  );

  const C = Tag as React.ElementType;
  return <C ref={ref} className={className}>{children}</C>;
}
