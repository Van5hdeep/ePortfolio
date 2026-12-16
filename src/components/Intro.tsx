"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { markIntroDone } from "@/lib/intro";
import { useCaps } from "@/lib/caps";
import { isSceneReady, nameU, sceneReady } from "@/lib/hero";
import { site } from "@/content/site";

const KEY = "intro-played";

/** All intro timings in seconds. Tune here. */
const INTRO_TIMING = {
  sceneWaitMax: 1.5, // max time to keep the black screen while fonts + WebGL get ready
  appearEnd: 1.8, // 0 -> 1.2: scattered pixels fade in and twinkle
  formEnd: 8.2, // 1.2 -> 5.2: they drift slowly into the name
  sweepAt: 8.2, // 5.2 -> 6.2: hold, with one shine sweep
  revealAt: 9.6, // 6.2 -> 7.2: nav, tagline particles, hint and backdrop fade in
  end: 10.6,
  quickForm: 1.5, // later visits in the same session: the name forms quickly, no curtain
};

/**
 * The intro is a curtain, not a drawing. The pixel name itself is the hero scene's `NamePixels`; this component only
 * keeps the screen black until the scene is ready, hides everything but the name, drives the formation uniforms,
 * then reveals the rest. Nothing can jump because the intro pixels ARE the final name.
 */
export default function Intro() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const caps = useCaps();
  const gl = caps.ready && caps.webgl && !caps.reduced;
  const ready = caps.ready;
  const [phase, setPhase] = useState<"black" | "playing" | "done">(isHome ? "black" : "done");
  const wrap = useRef<HTMLDivElement>(null);
  const hasMouseSkip = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isHome) { markIntroDone(); return; }
    if (!ready) return; // stay black until we know whether WebGL is usable
    const root = document.documentElement;
    const u = nameU;

    if (!gl) {
      // No WebGL / reduced motion: the static pixel name is already there. No curtain.
      u.uAppear.value = 1; u.uForm.value = 1; u.uReveal.value = 1;
      if (wrap.current) wrap.current.style.display = "none"; // no state: avoids a cascading render
      markIntroDone();
      return;
    }

    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch {}
    const first = !seen;
    let alive = true;
    let skipped = false;
    let tl: gsap.core.Timeline | null = null;

    if (first) {
      root.style.overflow = "hidden";
      window.scrollTo(0, 0);
      root.classList.add("intro-hide");
    }

    const finish = () => {
      if (!alive) return;
      try { sessionStorage.setItem(KEY, "1"); } catch {} // set on completion so dev StrictMode remounts still play it
      root.style.overflow = "";
      root.style.removeProperty("--intro-fade");
      setPhase("done");
    };
    const reveal = (fast = false) => {
      if (fast) root.style.setProperty("--intro-fade", "0.3s");
      root.classList.remove("intro-hide");
      gsap.to(u.uReveal, { value: 1, duration: fast ? 0.3 : 1 });
      markIntroDone();
    };
    const skip = () => {
      if (!first || !alive || skipped) return;
      skipped = true;
      tl?.kill();
      gsap.to([u.uAppear, u.uForm], { value: 1, duration: 0.3 });
      window.dispatchEvent(new Event("hero:sweep"));
      reveal(true);
      gsap.delayedCall(0.35, finish);
      // if still on the black screen, drop it too
      gsap.to(wrap.current, { opacity: 0, duration: 0.2, onComplete: () => setPhase((p) => (p === "black" ? "playing" : p)) });
    };
    hasMouseSkip.current = skip;
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);

    const T = INTRO_TIMING;
    (async () => {
      await Promise.race([sceneReady, new Promise((r) => setTimeout(r, T.sceneWaitMax * 1000))]);
      if (!alive || skipped) return;
      gsap.to(wrap.current, { opacity: 0, duration: 0.25, onComplete: () => setPhase(first ? "playing" : "done") });

      if (first) {
        tl = gsap.timeline({ onComplete: finish });
        tl.to(u.uAppear, { value: 1, duration: T.appearEnd, ease: "power1.out" }, 0)
          .to(u.uForm, { value: 1, duration: T.formEnd - T.appearEnd, ease: "none" }, T.appearEnd)
          .call(() => window.dispatchEvent(new Event("hero:sweep")), undefined, T.sweepAt)
          .call(() => reveal(), undefined, T.revealAt)
          .to({}, { duration: T.end - T.revealAt }, T.revealAt);
        // QA aid: ?introAt=<seconds> freezes the intro at that time (the in-app browser stalls frames when hidden).
        const at = new URLSearchParams(location.search).get("introAt");
        if (at !== null && !Number.isNaN(parseFloat(at))) { tl.pause(); tl.time(parseFloat(at), false); }
      } else {
        tl = gsap.timeline();
        tl.to(u.uAppear, { value: 1, duration: 0.5, ease: "power1.out" }, 0)
          .to(u.uForm, { value: 1, duration: T.quickForm, ease: "power2.inOut" }, 0)
          .call(() => { window.dispatchEvent(new Event("hero:sweep")); }, undefined, T.quickForm);
        u.uReveal.value = 1;
        markIntroDone();
      }
    })();

    // If the scene never comes up (no context etc.), fall back to the static pixel name.
    const bail = setTimeout(() => { if (!isSceneReady()) window.dispatchEvent(new Event("hero:fallback")); }, 8000);

    return () => {
      alive = false;
      clearTimeout(bail);
      tl?.kill();
      gsap.killTweensOf([u.uAppear, u.uForm, u.uReveal]);
      u.uAppear.value = 0; u.uForm.value = 0; u.uReveal.value = 0;
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      root.classList.remove("intro-hide");
      root.style.overflow = "";
    };
  }, [isHome, ready, gl]);

  return (
    <>
      {phase === "black" && <div ref={wrap} className="intro fixed inset-0 z-[95] bg-bg" role="presentation" />}
      {phase === "playing" && (
        <button
          type="button"
          className="fixed bottom-8 right-[clamp(1.25rem,4vw,4rem)] z-[96] label hover:text-fg transition-colors"
          onClick={(e) => { e.stopPropagation(); hasMouseSkip.current?.(); }}
        >
          Skip
        </button>
      )}
      <span className="sr-only">{phase !== "done" ? site.name : ""}</span>
      <noscript><style>{`.intro{display:none}`}</style></noscript>
    </>
  );
}
