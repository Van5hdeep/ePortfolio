"use client";
import { useSyncExternalStore } from "react";

// Adaptive quality, driven by drei <PerformanceMonitor>. Discrete changes only.
export type Quality = { dpr: number; particleScale: number };
let state: Quality = { dpr: 1.75, particleScale: 1 };
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

export const getQuality = () => state;
export function setQuality(q: Partial<Quality>) {
  state = { ...state, ...q };
  emit();
}
/** Step quality down: dpr to 1 first, then particles. */
export function degrade() {
  if (state.dpr > 1) setQuality({ dpr: 1 });
  else if (state.particleScale > 0.4) setQuality({ particleScale: Math.max(0.4, state.particleScale - 0.3) });
}
export function improve() {
  if (state.particleScale < 1) setQuality({ particleScale: Math.min(1, state.particleScale + 0.3) });
  else if (state.dpr < 1.75) setQuality({ dpr: 1.75 });
}
export function useQuality() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}
