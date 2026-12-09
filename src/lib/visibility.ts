"use client";
import { useEffect } from "react";
import { useSyncExternalStore } from "react";

// Which canvas views are currently on screen. The shared canvas only renders when any is.
const ids = new Set<string>();
let any = false;
const subs = new Set<() => void>();
const recompute = () => {
  const next = ids.size > 0;
  if (next !== any) {
    any = next;
    subs.forEach((s) => s());
  }
};
export const setViewVisible = (id: string, v: boolean) => {
  if (v) ids.add(id);
  else ids.delete(id);
  recompute();
};
export const isAnyViewVisible = () => any;
export function useAnyViewVisible() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => any, () => false);
}

/** Register a DOM element as a canvas view; reports on/off-screen to the store. */
export function useViewVisibility(id: string, el: React.RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const node = el.current;
    if (!node || !enabled) return;
    const io = new IntersectionObserver(([e]) => setViewVisible(id, e.isIntersecting), { rootMargin: "100px" });
    io.observe(node);
    return () => {
      io.disconnect();
      setViewVisible(id, false);
    };
  }, [id, el, enabled]);
}
