"use client";
import { useSyncExternalStore } from "react";

export type Caps = {
  ready: boolean;
  webgl: boolean; // WebGL usable and GPU tier > 0
  reduced: boolean; // prefers-reduced-motion
  mobile: boolean; // < 768px
  tier: number;
};

const SERVER: Caps = { ready: false, webgl: false, reduced: false, mobile: false, tier: 0 };
let state: Caps = SERVER;
const subs = new Set<() => void>();
const set = (next: Partial<Caps>) => {
  state = { ...state, ...next };
  subs.forEach((s) => s());
};

let started = false;
export async function initCaps() {
  if (started || typeof window === "undefined") return;
  started = true;
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mob = window.matchMedia("(max-width: 767px)");
  mq.addEventListener("change", () => set({ reduced: mq.matches }));
  mob.addEventListener("change", () => set({ mobile: mob.matches }));
  const force = new URLSearchParams(location.search).get("gl"); // ?gl=off | ?gl=force (testing aid)

  let hasWebgl = false;
  try {
    const c = document.createElement("canvas");
    hasWebgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    hasWebgl = false;
  }
  let tier = 2;
  if (hasWebgl && force !== "force" && force !== "off") {
    try {
      const { getGPUTier } = await import("detect-gpu");
      const res = await Promise.race([
        getGPUTier(),
        new Promise<{ tier: number }>((r) => setTimeout(() => r({ tier: 1 }), 2500)),
      ]);
      tier = res.tier;
    } catch {
      tier = 1;
    }
  }
  const webgl = force === "off" ? false : force === "force" ? hasWebgl : hasWebgl && tier > 0;
  set({ ready: true, webgl, tier, reduced: mq.matches, mobile: mob.matches });
}

export function useCaps(): Caps {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => state,
    () => SERVER,
  );
}

/** True when the WebGL experience should run (not reduced-motion, WebGL OK). */
export const canUseGL = (c: Caps) => c.ready && c.webgl && !c.reduced;
