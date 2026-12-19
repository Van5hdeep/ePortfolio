"use client";
import { useSyncExternalStore } from "react";
import { getLenis } from "./lenis";

/** Which journey stop is on screen (for the hotbar), and how to fly the camera to one. */
let active = 0;
let targets: Record<string, number> = {};
const subs = new Set<() => void>();
export const setActivePlace = (i: number) => {
  if (i === active) return;
  active = i;
  subs.forEach((s) => s());
};
export const useActivePlace = () =>
  useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => active, () => 0);

/** Page scroll position (px) at which the camera rests at each stop. Set by the journey. */
export const setStopTargets = (t: Record<string, number>) => { targets = t; };

export function flyTo(id: string) {
  const y = targets[id];
  if (y === undefined) return;
  const lenis = getLenis();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) lenis.scrollTo(y, { duration: reduced ? 0 : 2.4, immediate: reduced });
  else window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
}
